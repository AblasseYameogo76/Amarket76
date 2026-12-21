"""
AES MARKET — Modèles Notifications
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from apps.core.models import TimestampedModel


class Notification(TimestampedModel):
    """Notification in-app pour un utilisateur."""

    class NotifType(models.TextChoices):
        NEW_MESSAGE = 'new_message', _('Nouveau message')
        LISTING_APPROVED = 'listing_approved', _('Annonce approuvée')
        LISTING_REJECTED = 'listing_rejected', _('Annonce rejetée')
        LISTING_EXPIRED = 'listing_expired', _('Annonce expirée')
        NEW_OFFER = 'new_offer', _('Nouvelle offre')
        FAVORITE_LISTING = 'favorite_listing', _('Annonce mise en favori')
        PRICE_DROP = 'price_drop', _('Baisse de prix')
        SYSTEM = 'system', _('Système')

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='notifications', verbose_name=_('destinataire')
    )
    notif_type = models.CharField(max_length=30, choices=NotifType.choices)
    title = models.CharField(_('titre'), max_length=150)
    body = models.TextField(_('message'))
    is_read = models.BooleanField(_('lu'), default=False, db_index=True)
    action_url = models.CharField(_('lien action'), max_length=255, blank=True)
    data = models.JSONField(_('données'), default=dict, blank=True)

    class Meta:
        verbose_name = _('notification')
        ordering = ['-created_at']
        indexes = [models.Index(fields=['recipient', 'is_read'])]

    def __str__(self):
        return f'{self.recipient.get_short_name()} — {self.title}'


class PushToken(TimestampedModel):
    """Token FCM pour les notifications push mobiles."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='push_tokens'
    )
    token = models.TextField(unique=True)
    platform = models.CharField(max_length=10, choices=[('ios', 'iOS'), ('android', 'Android'), ('web', 'Web')])
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('token push')


class CategorySubscription(models.Model):
    """Abonnement d'un utilisateur à une catégorie d'annonces."""
    user     = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='category_subscriptions')
    category = models.ForeignKey('categories.Category', on_delete=models.CASCADE, related_name='subscribers')
    keywords = models.CharField(max_length=200, blank=True, help_text='Mots-clés supplémentaires')
    max_price = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    city     = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('user', 'category')]
        verbose_name = 'abonnement catégorie'

    def __str__(self):
        return f'{self.user.email} → {self.category.name}'
