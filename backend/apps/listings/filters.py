"""
AES MARKET — Filtres avancés pour les annonces (Étape 4)
"""
import django_filters
from django.db.models import Q
from .models import Listing


class ListingFilter(django_filters.FilterSet):

    # Prix
    min_price = django_filters.NumberFilter(field_name='price', lookup_expr='gte')
    max_price = django_filters.NumberFilter(field_name='price', lookup_expr='lte')
    currency  = django_filters.CharFilter(field_name='currency', lookup_expr='iexact')

    # Localisation
    city    = django_filters.CharFilter(field_name='city', lookup_expr='icontains')
    country = django_filters.CharFilter(field_name='country', lookup_expr='iexact')

    # Catégorie
    category    = django_filters.CharFilter(field_name='category__slug')
    category_id = django_filters.UUIDFilter(field_name='category__id')

    # État
    condition = django_filters.MultipleChoiceFilter(
        field_name='condition',
        choices=Listing.Condition.choices
    )

    # Type de transaction
    transaction_type = django_filters.MultipleChoiceFilter(
        field_name='transaction_type',
        choices=Listing.TransactionType.choices
    )

    # Boost
    is_featured = django_filters.BooleanFilter(field_name='is_featured')
    is_urgent   = django_filters.BooleanFilter(field_name='is_urgent')

    # Vendeur
    seller = django_filters.UUIDFilter(field_name='user__id')

    # Dates
    date_from = django_filters.DateFilter(field_name='created_at', lookup_expr='date__gte')
    date_to   = django_filters.DateFilter(field_name='created_at', lookup_expr='date__lte')

    # Recherche texte libre (titre + description + ville + catégorie)
    q = django_filters.CharFilter(method='filter_search')

    # Prix gratuit
    is_free = django_filters.BooleanFilter(method='filter_free')

    # Prix négociable
    price_negotiable = django_filters.BooleanFilter(field_name='price_negotiable')

    class Meta:
        model = Listing
        fields = [
            'min_price', 'max_price', 'currency',
            'city', 'country',
            'category', 'category_id',
            'condition', 'transaction_type',
            'is_featured', 'is_urgent', 'is_free',
            'price_negotiable', 'seller',
            'date_from', 'date_to', 'q',
        ]

    def filter_search(self, queryset, name, value):
        """Recherche dans titre, description, ville et catégorie."""
        return queryset.filter(
            Q(title__icontains=value) |
            Q(description__icontains=value) |
            Q(city__icontains=value) |
            Q(category__name__icontains=value)
        )

    def filter_free(self, queryset, name, value):
        """Filtre les annonces gratuites (prix = 0 ou type = don)."""
        if value:
            return queryset.filter(
                Q(price=0) | Q(price__isnull=True) | Q(transaction_type='give')
            )
        return queryset
