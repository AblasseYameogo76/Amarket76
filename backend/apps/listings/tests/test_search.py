"""
AES MARKET — Tests : Recherche et filtres avancés (Étape 4)
"""
import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def user(django_user_model):
    return django_user_model.objects.create_user(
        email='search@test.com', password='Pass123!',
        first_name='Test', last_name='User',
        email_verified=True, status='active',
    )


@pytest.fixture
def category():
    from apps.categories.models import Category
    cat, _ = Category.objects.get_or_create(
        slug='vehicles-search-test',
        defaults={'name': 'Véhicules Test', 'icon': '🚗', 'order': 1},
    )
    return cat


@pytest.fixture
def listings(user, category):
    from apps.listings.models import Listing
    items = [
        Listing.objects.create(
            user=user, category=category,
            title='Toyota Yaris 2019 climatisée',
            slug='toyota-yaris-2019-test',
            description='Belle voiture en très bon état, entretien régulier, faible kilométrage.',
            price=4500000, currency='XOF',
            city='Abidjan', country='CI',
            status=Listing.Status.ACTIVE,
            reference_number='AES-S001',
        ),
        Listing.objects.create(
            user=user, category=category,
            title='iPhone 14 Pro Max neuf',
            slug='iphone-14-test',
            description='Téléphone neuf jamais utilisé, boîte scellée, garantie Apple 1 an.',
            price=380000, currency='XOF',
            city='Dakar', country='SN',
            status=Listing.Status.ACTIVE,
            reference_number='AES-S002',
        ),
        Listing.objects.create(
            user=user, category=category,
            title='Terrain à vendre à Lomé',
            slug='terrain-lome-test',
            description='Beau terrain viabilisé en zone résidentielle, titre foncier disponible.',
            price=12000000, currency='XOF',
            city='Lomé', country='TG',
            status=Listing.Status.ACTIVE,
            reference_number='AES-S003',
        ),
    ]
    return items


@pytest.mark.django_db
class TestSearchFilters:

    def test_search_by_query(self, api, listings):
        """Recherche par mot-clé dans le titre."""
        url = reverse('listing-list')
        response = api.get(url, {'q': 'Toyota'})
        assert response.status_code == status.HTTP_200_OK
        titles = [r['title'] for r in response.data['results']]
        assert any('Toyota' in t for t in titles)

    def test_filter_by_city(self, api, listings):
        """Filtre par ville."""
        url = reverse('listing-list')
        response = api.get(url, {'city': 'Abidjan'})
        assert response.status_code == status.HTTP_200_OK
        cities = [r.get('city', '') for r in response.data['results']]
        assert all('Abidjan' in c for c in cities)

    def test_filter_by_country(self, api, listings):
        """Filtre par pays."""
        url = reverse('listing-list')
        response = api.get(url, {'country': 'SN'})
        assert response.status_code == status.HTTP_200_OK

    def test_filter_by_min_price(self, api, listings):
        """Filtre par prix minimum."""
        url = reverse('listing-list')
        response = api.get(url, {'min_price': 1000000})
        assert response.status_code == status.HTTP_200_OK
        for r in response.data['results']:
            if r.get('price'):
                assert float(r['price']) >= 1000000

    def test_filter_by_max_price(self, api, listings):
        """Filtre par prix maximum."""
        url = reverse('listing-list')
        response = api.get(url, {'max_price': 500000})
        assert response.status_code == status.HTTP_200_OK
        for r in response.data['results']:
            if r.get('price'):
                assert float(r['price']) <= 500000

    def test_filter_by_price_range(self, api, listings):
        """Filtre par fourchette de prix."""
        url = reverse('listing-list')
        response = api.get(url, {'min_price': 100000, 'max_price': 5000000})
        assert response.status_code == status.HTTP_200_OK

    def test_sort_by_price_asc(self, api, listings):
        """Tri par prix croissant."""
        url = reverse('listing-list')
        response = api.get(url, {'ordering': 'price'})
        assert response.status_code == status.HTTP_200_OK
        prices = [float(r['price']) for r in response.data['results'] if r.get('price')]
        assert prices == sorted(prices)

    def test_sort_by_price_desc(self, api, listings):
        """Tri par prix décroissant."""
        url = reverse('listing-list')
        response = api.get(url, {'ordering': '-price'})
        assert response.status_code == status.HTTP_200_OK
        prices = [float(r['price']) for r in response.data['results'] if r.get('price')]
        assert prices == sorted(prices, reverse=True)

    def test_sort_by_newest(self, api, listings):
        """Tri par date (plus récentes en premier)."""
        url = reverse('listing-list')
        response = api.get(url, {'ordering': '-created_at'})
        assert response.status_code == status.HTTP_200_OK

    def test_pagination_page_size(self, api, listings):
        """Le paramètre page_size est respecté."""
        url = reverse('listing-list')
        response = api.get(url, {'page_size': 2})
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) <= 2

    def test_pagination_structure(self, api, listings):
        """La réponse contient la structure de pagination."""
        url = reverse('listing-list')
        response = api.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert 'pagination' in response.data
        assert 'count' in response.data['pagination']
        assert 'total_pages' in response.data['pagination']
        assert 'current_page' in response.data['pagination']
        assert 'results' in response.data


@pytest.mark.django_db
class TestSearchEndpoints:

    def test_suggestions_empty_query(self, api):
        """Moins de 2 caractères → liste vide."""
        url = reverse('search-suggestions')
        response = api.get(url, {'q': 'a'})
        assert response.status_code == status.HTTP_200_OK
        assert response.data['suggestions'] == []

    def test_suggestions_with_results(self, api, listings):
        """Une vraie requête retourne des suggestions."""
        url = reverse('search-suggestions')
        response = api.get(url, {'q': 'Toyota'})
        assert response.status_code == status.HTTP_200_OK
        assert 'suggestions' in response.data

    def test_stats_endpoint(self, api, listings):
        """L'endpoint stats retourne les bonnes clés."""
        url = reverse('search-stats')
        response = api.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert 'total_listings' in response.data
        assert 'total_cities' in response.data
        assert 'top_categories' in response.data

    def test_price_range_endpoint(self, api, listings):
        """L'endpoint price-range retourne min, max, avg."""
        url = reverse('search-price-range')
        response = api.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert 'min_price' in response.data
        assert 'max_price' in response.data
        assert 'avg_price' in response.data

    def test_popular_searches_endpoint(self, api):
        """L'endpoint popular retourne les bonnes clés."""
        url = reverse('search-popular')
        response = api.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert 'popular_categories' in response.data
        assert 'trending_keywords' in response.data
