"""
AES MARKET — Modèles Paiements (Étape 7)
Orange Money, Moov Money, Stripe, abonnements Premium, boosts.
"""
import uuid
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from django.utils import timezone
from apps.core.models import TimestampedModel


class Payment(TimestampedModel):
    """Paiement générique : boost, abonnement, mise en avant."""

    class Status(models.TextChoices):
        PENDING   = 'pending',   _('En attente')
        INITIATED = 'initiated', _('Initié')
        SUCCESS   = 'success',   _('Succès')
        FAILED    = 'failed',    _('Échoué')
        CANCELLED = 'cancelled', _('Annulé')
        REFUNDED  = 'refunded',  _('Remboursé')
        EXPIRED   = 'expired',   _('Expiré')

    class Provider(models.TextChoices):
        ORANGE_MONEY = 'orange_money', _('Orange Money')
        MOOV_MONEY   = 'moov_money',   _('Moov Money')
        STRIPE       = 'stripe',       _('Carte bancaire / Stripe')
        FREE         = 'free',         _('Gratuit')

    class PaymentType(models.TextChoices):
        BOOST     = 'boost',        _('Mise en avant annonce')
        PREMIUM   = 'premium',      _('Abonnement Premium')
        TOP       = 'top_listing',  _('Annonce en tête de liste')
        URGENT    = 'urgent',       _('Badge Urgent')

    id              = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user            = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payments')
    listing         = models.ForeignKey('listings.Listing', on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    payment_type    = models.CharField(max_length=20, choices=PaymentType.choices)
    provider        = models.CharField(max_length=20, choices=Provider.choices)
    status          = models.CharField(max_length=15, choices=Status.choices, default=Status.PENDING, db_index=True)
    amount          = models.DecimalField(max_digits=12, decimal_places=2)
    currency        = models.CharField(max_length=3, default='XOF')
    # Référence côté fournisseur
    provider_ref    = models.CharField(max_length=200, blank=True, db_index=True)
    provider_data   = models.JSONField(default=dict, blank=True)
    # Numéro de téléphone (Orange/Moov)
    phone_number    = models.CharField(max_length=20, blank=True)
    description     = models.CharField(max_length=255, blank=True)
    # Durée du service acheté (jours)
    duration_days   = models.PositiveSmallIntegerField(default=7)
    # Expiration du service
    service_expires_at = models.DateTimeField(null=True, blank=True)
    # Callback URL renvoyée par le fournisseur
    callback_data   = models.JSONField(default=dict, blank=True)

    class Meta:
        verbose_name = _('paiement')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['provider', 'provider_ref']),
        ]

    def __str__(self):
        return f'{self.user.email} | {self.payment_type} | {self.amount} {self.currency} | {self.status}'

    @property
    def is_successful(self):
        return self.status == self.Status.SUCCESS

    def activate_service(self):
        """Active le service acheté (boost, premium, etc.) après paiement réussi."""
        from datetime import timedelta
        self.status = self.Status.SUCCESS
        self.service_expires_at = timezone.now() + timedelta(days=self.duration_days)
        self.save(update_fields=['status', 'service_expires_at'])

        if self.payment_type == self.PaymentType.PREMIUM:
            self.user.is_premium = True
            self.user.premium_expires_at = self.service_expires_at
            self.user.save(update_fields=['is_premium', 'premium_expires_at'])

        elif self.listing and self.payment_type in (
            self.PaymentType.BOOST,
            self.PaymentType.TOP,
            self.PaymentType.URGENT,
        ):
            update = {'featured_until': self.service_expires_at}
            if self.payment_type == self.PaymentType.BOOST:
                update['is_featured'] = True
            elif self.payment_type == self.PaymentType.TOP:
                update['is_top'] = True
            elif self.payment_type == self.PaymentType.URGENT:
                update['is_urgent'] = True
            type(self.listing).objects.filter(pk=self.listing.pk).update(**update)


class PricingPlan(TimestampedModel):
    """Tarification des services."""

    class PlanType(models.TextChoices):
        BOOST   = 'boost',   _('Boost annonce')
        PREMIUM = 'premium', _('Premium mensuel')
        TOP     = 'top',     _('En tête de liste')
        URGENT  = 'urgent',  _('Badge Urgent')

    name          = models.CharField(max_length=100)
    plan_type     = models.CharField(max_length=20, choices=PlanType.choices, unique=True)
    price_xof     = models.DecimalField(max_digits=10, decimal_places=2, help_text='Prix en FCFA')
    price_usd     = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    duration_days = models.PositiveSmallIntegerField(default=7)
    description   = models.TextField(blank=True)
    is_active     = models.BooleanField(default=True)
    features      = models.JSONField(default=list, blank=True, help_text='Liste des avantages')

    class Meta:
        verbose_name = _('plan tarifaire')

    def __str__(self):
        return f'{self.name} — {self.price_xof} XOF'

    @classmethod
    def get_default_plans(cls):
        return [
            {
                'plan_type': 'boost',
                'name': 'Boost Annonce',
                'price_xof': 1000,
                'price_usd': 1.50,
                'duration_days': 7,
                'description': 'Mettez votre annonce en avant pendant 7 jours',
                'features': ['Annonce mise en avant', 'Badge "À la une"', 'Position prioritaire', '3x plus de vues'],
            },
            {
                'plan_type': 'top',
                'name': 'En tête de liste',
                'price_xof': 500,
                'price_usd': 0.75,
                'duration_days': 3,
                'description': 'Votre annonce en première position pendant 3 jours',
                'features': ['Position #1 de la liste', '2x plus de clics'],
            },
            {
                'plan_type': 'urgent',
                'name': 'Badge Urgent',
                'price_xof': 300,
                'price_usd': 0.45,
                'duration_days': 7,
                'description': 'Badge "Urgent" pendant 7 jours',
                'features': ['Badge rouge "Urgent"', 'Attire plus l\'attention'],
            },
            {
                'plan_type': 'premium',
                'name': 'Compte Premium',
                'price_xof': 5000,
                'price_usd': 7.50,
                'duration_days': 30,
                'description': 'Accès illimité à toutes les fonctionnalités premium',
                'features': [
                    'Annonces illimitées',
                    '5 boosts gratuits/mois',
                    'Badge Premium',
                    'Support prioritaire',
                    'Statistiques avancées',
                ],
            },
        ]
