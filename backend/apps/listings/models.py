"""
AES MARKET — Modèle Annonce (Listing)
Cœur de la plateforme
"""
from django.db import models
from django.contrib.gis.db import models as gis_models
from django.utils.translation import gettext_lazy as _
from django.utils import timezone
from django.conf import settings
from apps.core.models import SoftDeleteModel


class Listing(SoftDeleteModel):
    """Modèle principal des annonces."""

    class Status(models.TextChoices):
        DRAFT = 'draft', _('Brouillon')
        PENDING = 'pending', _('En attente de validation')
        ACTIVE = 'active', _('Active')
        PAUSED = 'paused', _('Mise en pause')
        SOLD = 'sold', _('Vendu / Loué')
        EXPIRED = 'expired', _('Expirée')
        REJECTED = 'rejected', _('Rejetée')

    class Condition(models.TextChoices):
        NEW = 'new', _('Neuf')
        LIKE_NEW = 'like_new', _('Comme neuf')
        GOOD = 'good', _('Bon état')
        FAIR = 'fair', _('État moyen')
        POOR = 'poor', _('Mauvais état')

    class TransactionType(models.TextChoices):
        SELL = 'sell', _('Vente')
        RENT = 'rent', _('Location')
        GIVE = 'give', _('Don')
        EXCHANGE = 'exchange', _('Échange')
        SERVICE = 'service', _('Service')

    # Propriétaire
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='listings', verbose_name=_('vendeur')
    )

    # Contenu
    title = models.CharField(_('titre'), max_length=150, db_index=True)
    slug = models.SlugField(_('slug'), max_length=200, unique=True)
    description = models.TextField(_('description'))
    category = models.ForeignKey(
        'categories.Category', on_delete=models.PROTECT,
        related_name='listings', verbose_name=_('catégorie')
    )

    # Prix
    price = models.DecimalField(_('prix'), max_digits=15, decimal_places=2, null=True, blank=True)
    currency = models.CharField(_('devise'), max_length=3, default='XOF')
    price_negotiable = models.BooleanField(_('prix négociable'), default=False)
    price_on_request = models.BooleanField(_('prix sur demande'), default=False)

    # Type & état
    transaction_type = models.CharField(
        _('type transaction'), max_length=20,
        choices=TransactionType.choices, default=TransactionType.SELL
    )
    condition = models.CharField(
        _('état'), max_length=20,
        choices=Condition.choices, default=Condition.GOOD
    )

    # Localisation
    country = models.CharField(_('pays'), max_length=2, default='CI')
    city = models.CharField(_('ville'), max_length=100, db_index=True)
    address = models.CharField(_('adresse'), max_length=255, blank=True)
    location = gis_models.PointField(_('coordonnées GPS'), null=True, blank=True, srid=4326)
    zip_code = models.CharField(_('code postal'), max_length=10, blank=True)

    # Statut
    status = models.CharField(
        _('statut'), max_length=20,
        choices=Status.choices, default=Status.PENDING,
        db_index=True
    )
    rejection_reason = models.TextField(_('raison du rejet'), blank=True)

    # Boost / Mise en avant
    is_featured = models.BooleanField(_('mise en avant'), default=False, db_index=True)
    is_urgent = models.BooleanField(_('urgent'), default=False)
    is_top = models.BooleanField(_('en tête de liste'), default=False)
    featured_until = models.DateTimeField(_('mise en avant jusqu\'au'), null=True, blank=True)
    boost_level = models.PositiveSmallIntegerField(_('niveau de boost'), default=0)

    # Expiration
    expires_at = models.DateTimeField(_('expire le'), null=True, blank=True)

    # Contact
    contact_phone = models.CharField(_('téléphone contact'), max_length=20, blank=True)
    contact_whatsapp = models.CharField(_('WhatsApp contact'), max_length=20, blank=True)
    show_phone = models.BooleanField(_('afficher téléphone'), default=True)

    # Stats
    views_count = models.PositiveIntegerField(_('vues'), default=0, db_index=True)
    favorites_count = models.PositiveIntegerField(_('favoris'), default=0)
    messages_count = models.PositiveIntegerField(_('messages'), default=0)

    # Métadonnées
    reference_number = models.CharField(_('numéro de référence'), max_length=20, unique=True)

    class Meta:
        verbose_name = _('annonce')
        verbose_name_plural = _('annonces')
        ordering = ['-is_featured', '-is_top', '-created_at']
        indexes = [
            models.Index(fields=['status', 'is_deleted']),
            models.Index(fields=['category', 'status']),
            models.Index(fields=['user', 'status']),
            models.Index(fields=['city', 'status']),
            models.Index(fields=['price']),
            models.Index(fields=['is_featured', 'status']),
            models.Index(fields=['created_at']),
            models.Index(fields=['expires_at']),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.reference_number:
            self.reference_number = self._generate_reference()
        if not self.expires_at and self.status == self.Status.ACTIVE:
            from datetime import timedelta
            days = settings.AES_SETTINGS.get('LISTING_EXPIRY_DAYS', 60)
            self.expires_at = timezone.now() + timedelta(days=days)
        super().save(*args, **kwargs)

    def _generate_reference(self):
        import shortuuid
        return f'AES-{shortuuid.ShortUUID().random(length=8).upper()}'

    def increment_views(self):
        Listing.objects.filter(pk=self.pk).update(views_count=models.F('views_count') + 1)

    @property
    def is_expired(self):
        return self.expires_at and timezone.now() > self.expires_at

    @property
    def is_boost_active(self):
        return self.is_featured and (
            not self.featured_until or self.featured_until > timezone.now()
        )

    @property
    def formatted_price(self):
        if self.price_on_request:
            return 'Prix sur demande'
        if self.price is None:
            return 'Gratuit'
        return f'{self.price:,.0f} {self.currency}'


class ListingImage(models.Model):
    """Images d'une annonce."""

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(_('image'), upload_to='listings/images/')
    cloudinary_url = models.URLField(_('URL Cloudinary'), blank=True)
    is_cover = models.BooleanField(_('image principale'), default=False)
    order = models.PositiveSmallIntegerField(_('ordre'), default=0)
    alt_text = models.CharField(_('texte alternatif'), max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('image annonce')
        ordering = ['-is_cover', 'order']

    def __str__(self):
        return f'Image {self.order} - {self.listing.title}'


class ListingVideo(models.Model):
    """Vidéo associée à une annonce."""

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name='videos')
    video = models.FileField(_('vidéo'), upload_to='listings/videos/')
    cloudinary_url = models.URLField(_('URL Cloudinary'), blank=True)
    thumbnail = models.ImageField(_('miniature'), upload_to='listings/thumbnails/', blank=True, null=True)
    duration = models.PositiveIntegerField(_('durée (secondes)'), null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('vidéo annonce')


class ListingAttribute(models.Model):
    """Attributs spécifiques par catégorie (ex: kilométrage pour voitures)."""

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name='attributes')
    name = models.CharField(_('attribut'), max_length=100)
    value = models.CharField(_('valeur'), max_length=255)
    unit = models.CharField(_('unité'), max_length=20, blank=True)

    class Meta:
        verbose_name = _('attribut annonce')
        unique_together = [('listing', 'name')]

    def __str__(self):
        return f'{self.name}: {self.value} {self.unit}'


class ListingFavorite(models.Model):
    """Favoris utilisateur."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='favorites'
    )
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name='favorited_by')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('favori')
        unique_together = [('user', 'listing')]

    def __str__(self):
        return f'{self.user.email} → {self.listing.title}'


class ListingReport(models.Model):
    """Signalement d'une annonce frauduleuse."""

    class Reason(models.TextChoices):
        SPAM = 'spam', _('Spam')
        FRAUD = 'fraud', _('Arnaque / Fraude')
        PROHIBITED = 'prohibited', _('Article interdit')
        INAPPROPRIATE = 'inappropriate', _('Contenu inapproprié')
        DUPLICATE = 'duplicate', _('Annonce dupliquée')
        WRONG_CATEGORY = 'wrong_category', _('Mauvaise catégorie')
        OTHER = 'other', _('Autre')

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reports_made'
    )
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name='reports')
    reason = models.CharField(_('raison'), max_length=20, choices=Reason.choices)
    description = models.TextField(_('description'), blank=True)
    is_resolved = models.BooleanField(_('résolu'), default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('signalement')
        unique_together = [('reporter', 'listing')]
