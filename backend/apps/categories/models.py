"""
AES MARKET — Modèle Catégories
Arborescence avec django-mptt (parent/enfant illimité)
"""
from django.db import models
from django.utils.translation import gettext_lazy as _
from mptt.models import MPTTModel, TreeForeignKey
from apps.core.models import TimestampedModel


class Category(MPTTModel, TimestampedModel):
    """
    Catégorie hiérarchique pour les annonces.
    Exemple : Véhicules > Voitures > SUV
    """

    ICONS = {
        'vehicles': '🚗',
        'real_estate': '🏠',
        'jobs': '💼',
        'services': '🛠️',
        'electronics': '📱',
        'fashion': '👕',
        'furniture': '🪑',
        'agriculture': '🐄',
        'sport': '⚽',
        'children': '🧸',
        'animals': '🐾',
        'other': '📦',
    }

    name = models.CharField(_('nom'), max_length=100)
    name_en = models.CharField(_('nom (anglais)'), max_length=100, blank=True)
    slug = models.SlugField(_('slug'), max_length=120, unique=True)
    parent = TreeForeignKey(
        'self', on_delete=models.CASCADE, null=True, blank=True,
        related_name='children', verbose_name=_('catégorie parente')
    )
    icon = models.CharField(_('icône'), max_length=10, blank=True)
    image = models.ImageField(_('image'), upload_to='categories/', blank=True, null=True)
    description = models.TextField(_('description'), blank=True)
    is_active = models.BooleanField(_('active'), default=True)
    order = models.PositiveIntegerField(_('ordre'), default=0)
    listing_count = models.PositiveIntegerField(_('nombre d\'annonces'), default=0)

    class MPTTMeta:
        order_insertion_by = ['order', 'name']

    class Meta:
        verbose_name = _('catégorie')
        verbose_name_plural = _('catégories')
        ordering = ['order', 'name']

    def __str__(self):
        return self.name

    def get_full_path(self):
        """Retourne le chemin complet : Véhicules > Voitures > SUV"""
        ancestors = self.get_ancestors(include_self=True)
        return ' > '.join(a.name for a in ancestors)

    def get_icon(self):
        return self.icon or self.ICONS.get(self.slug, '📦')

    @classmethod
    def get_default_categories(cls):
        """Retourne les données initiales des catégories principales."""
        return [
            {'name': 'Véhicules', 'slug': 'vehicles', 'icon': '🚗', 'order': 1},
            {'name': 'Immobilier', 'slug': 'real_estate', 'icon': '🏠', 'order': 2},
            {'name': 'Emplois & Recrutements', 'slug': 'jobs', 'icon': '💼', 'order': 3},
            {'name': 'Services', 'slug': 'services', 'icon': '🛠️', 'order': 4},
            {'name': 'Téléphones & Électronique', 'slug': 'electronics', 'icon': '📱', 'order': 5},
            {'name': 'Mode & Accessoires', 'slug': 'fashion', 'icon': '👕', 'order': 6},
            {'name': 'Maison & Mobilier', 'slug': 'furniture', 'icon': '🪑', 'order': 7},
            {'name': 'Agriculture & Élevage', 'slug': 'agriculture', 'icon': '🐄', 'order': 8},
            {'name': 'Sports & Loisirs', 'slug': 'sport', 'icon': '⚽', 'order': 9},
            {'name': 'Enfants & Bébés', 'slug': 'children', 'icon': '🧸', 'order': 10},
            {'name': 'Animaux', 'slug': 'animals', 'icon': '🐾', 'order': 11},
            {'name': 'Autres', 'slug': 'other', 'icon': '📦', 'order': 12},
        ]
