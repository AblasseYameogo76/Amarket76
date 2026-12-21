"""
AES MARKET — Tests : Publication des annonces (Étape 3)
Lance avec : pytest apps/listings/tests/ -v
"""
import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status


# ─── Fixtures ─────────────────────────────────────────────────────────────────

@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def verified_user(django_user_model):
    return django_user_model.objects.create_user(
        email='seller@aesmarket.com',
        first_name='Vendeur',
        last_name='Test',
        password='Pass123!',
        email_verified=True,
        status='active',
    )


@pytest.fixture
def other_user(django_user_model):
    return django_user_model.objects.create_user(
        email='buyer@aesmarket.com',
        first_name='Acheteur',
        last_name='Test',
        password='Pass123!',
        email_verified=True,
        status='active',
    )


@pytest.fixture
def category():
    from apps.categories.models import Category
    cat, _ = Category.objects.get_or_create(
        slug='electronics-test',
        defaults={'name': 'Électronique Test', 'icon': '📱', 'order': 1},
    )
    return cat


@pytest.fixture
def listing(verified_user, category):
    from apps.listings.models import Listing
    return Listing.objects.create(
        user=verified_user,
        title='iPhone 14 Pro Max 256Go comme neuf',
        slug='iphone-14-pro-max-test',
        description='Téléphone en parfait état, acheté il y a 6 mois. Vendu avec boîte et accessoires.',
        category=category,
        price=350000,
        currency='XOF',
        city='Abidjan',
        country='CI',
        status=Listing.Status.ACTIVE,
        reference_number='AES-TEST001',
    )


@pytest.fixture
def auth_seller(api, verified_user):
    api.force_authenticate(user=verified_user)
    return api


@pytest.fixture
def auth_buyer(api, other_user):
    api.force_authenticate(user=other_user)
    return api


# ─── Tests : Création d'annonce ───────────────────────────────────────────────

@pytest.mark.django_db
class TestCreateListing:

    def test_create_success(self, auth_seller, category):
        """Un utilisateur vérifié peut créer une annonce."""
        url = reverse('listing-list')
        data = {
            'title': 'MacBook Pro M3 en excellent état',
            'description': 'Ordinateur portable Apple MacBook Pro M3, acheté neuf il y a 3 mois.',
            'category': str(category.id),
            'price': 850000,
            'currency': 'XOF',
            'city': 'Abidjan',
            'country': 'CI',
            'transaction_type': 'sell',
            'condition': 'like_new',
        }
        response = auth_seller.post(url, data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert 'slug' in response.data
        assert response.data['title'] == data['title']

    def test_create_requires_auth(self, api, category):
        """Un utilisateur non connecté ne peut pas créer d'annonce."""
        url = reverse('listing-list')
        response = api.post(url, {
            'title': 'Test annonce',
            'description': 'Description test pour cette annonce.',
            'category': str(category.id),
            'city': 'Abidjan',
        }, format='json')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_create_title_too_short(self, auth_seller, category):
        """Un titre trop court doit être rejeté."""
        url = reverse('listing-list')
        response = auth_seller.post(url, {
            'title': 'Court',
            'description': 'Description suffisamment longue pour passer la validation.',
            'category': str(category.id),
            'city': 'Abidjan',
            'price': 5000,
        }, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_description_too_short(self, auth_seller, category):
        """Une description trop courte doit être rejetée."""
        url = reverse('listing-list')
        response = auth_seller.post(url, {
            'title': 'Titre suffisamment long pour passer',
            'description': 'Trop court',
            'category': str(category.id),
            'city': 'Abidjan',
            'price': 5000,
        }, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_without_price_non_gift(self, auth_seller, category):
        """Sans prix et sans price_on_request, la création doit échouer."""
        url = reverse('listing-list')
        response = auth_seller.post(url, {
            'title': 'Titre suffisamment long pour valider',
            'description': 'Description suffisamment longue pour passer la validation.',
            'category': str(category.id),
            'city': 'Abidjan',
            'transaction_type': 'sell',
        }, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_gift_no_price_ok(self, auth_seller, category):
        """Un don (give) peut être créé sans prix."""
        url = reverse('listing-list')
        response = auth_seller.post(url, {
            'title': 'Vieux canapé à donner en bon état',
            'description': 'Canapé 3 places à donner, très bon état général, déménagement oblige.',
            'category': str(category.id),
            'city': 'Abidjan',
            'transaction_type': 'give',
        }, format='json')
        assert response.status_code == status.HTTP_201_CREATED

    def test_create_with_attributes(self, auth_seller, category):
        """Création avec des attributs spécifiques."""
        url = reverse('listing-list')
        response = auth_seller.post(url, {
            'title': 'Toyota Yaris 2019 essence climatisée',
            'description': 'Voiture en excellent état, faible kilométrage, entretien régulier chez Toyota.',
            'category': str(category.id),
            'price': 4500000,
            'city': 'Abidjan',
            'transaction_type': 'sell',
            'condition': 'good',
            'attributes': [
                {'name': 'Kilométrage', 'value': '45000', 'unit': 'km'},
                {'name': 'Année', 'value': '2019', 'unit': ''},
                {'name': 'Carburant', 'value': 'Essence', 'unit': ''},
            ],
        }, format='json')
        assert response.status_code == status.HTTP_201_CREATED


# ─── Tests : Lecture d'annonces ───────────────────────────────────────────────

@pytest.mark.django_db
class TestReadListings:

    def test_list_public(self, api, listing):
        """La liste des annonces est publique."""
        url = reverse('listing-list')
        response = api.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert 'results' in response.data

    def test_detail_public(self, api, listing):
        """Le détail d'une annonce active est public."""
        url = reverse('listing-detail', kwargs={'slug': listing.slug})
        response = api.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['title'] == listing.title
        assert response.data['reference_number'] == listing.reference_number

    def test_detail_increments_views(self, api, listing, other_user):
        """La vue détail incrémente le compteur de vues (sauf pour le propriétaire)."""
        api.force_authenticate(user=other_user)
        initial_views = listing.views_count
        url = reverse('listing-detail', kwargs={'slug': listing.slug})
        api.get(url)
        listing.refresh_from_db()
        assert listing.views_count == initial_views + 1

    def test_detail_owner_no_increment(self, auth_seller, listing):
        """Le propriétaire ne génère pas de vue sur sa propre annonce."""
        initial_views = listing.views_count
        url = reverse('listing-detail', kwargs={'slug': listing.slug})
        auth_seller.get(url)
        listing.refresh_from_db()
        assert listing.views_count == initial_views

    def test_filter_by_city(self, api, listing):
        """Filtre par ville."""
        url = reverse('listing-list')
        response = api.get(url, {'city': 'Abidjan'})
        assert response.status_code == status.HTTP_200_OK

    def test_filter_by_price_range(self, api, listing):
        """Filtre par fourchette de prix."""
        url = reverse('listing-list')
        response = api.get(url, {'min_price': 100000, 'max_price': 500000})
        assert response.status_code == status.HTTP_200_OK

    def test_my_listings(self, auth_seller, listing):
        """Un utilisateur peut voir ses propres annonces."""
        url = reverse('listing-my-listings')
        response = auth_seller.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['pagination']['count'] >= 1


# ─── Tests : Modification et suppression ──────────────────────────────────────

@pytest.mark.django_db
class TestModifyListing:

    def test_update_own_listing(self, auth_seller, listing):
        """Le propriétaire peut modifier son annonce."""
        url = reverse('listing-detail', kwargs={'slug': listing.slug})
        response = auth_seller.patch(url, {'title': 'iPhone 14 Pro Max modifié'}, format='json')
        assert response.status_code == status.HTTP_200_OK

    def test_update_other_listing_forbidden(self, auth_buyer, listing):
        """Un autre utilisateur ne peut pas modifier l'annonce."""
        url = reverse('listing-detail', kwargs={'slug': listing.slug})
        response = auth_buyer.patch(url, {'title': 'Titre modifié par hacker'}, format='json')
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_soft_delete_own_listing(self, auth_seller, listing):
        """Le propriétaire peut supprimer (soft delete) son annonce."""
        url = reverse('listing-detail', kwargs={'slug': listing.slug})
        response = auth_seller.delete(url)
        assert response.status_code == status.HTTP_200_OK
        listing.refresh_from_db()
        assert listing.is_deleted is True

    def test_update_status_to_sold(self, auth_seller, listing):
        """Le propriétaire peut marquer son annonce comme vendue."""
        url = reverse('listing-update-status', kwargs={'slug': listing.slug})
        response = auth_seller.post(url, {'status': 'sold'}, format='json')
        assert response.status_code == status.HTTP_200_OK
        listing.refresh_from_db()
        assert listing.status == 'sold'

    def test_update_status_other_forbidden(self, auth_buyer, listing):
        """Un autre utilisateur ne peut pas changer le statut."""
        url = reverse('listing-update-status', kwargs={'slug': listing.slug})
        response = auth_buyer.post(url, {'status': 'sold'}, format='json')
        assert response.status_code == status.HTTP_403_FORBIDDEN


# ─── Tests : Favoris ──────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestFavorites:

    def test_add_to_favorites(self, auth_buyer, listing):
        """Un utilisateur peut ajouter une annonce aux favoris."""
        url = reverse('listing-toggle-favorite', kwargs={'slug': listing.slug})
        response = auth_buyer.post(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['favorited'] is True

    def test_remove_from_favorites(self, auth_buyer, listing):
        """Double appel = retirer des favoris."""
        url = reverse('listing-toggle-favorite', kwargs={'slug': listing.slug})
        auth_buyer.post(url)  # Ajouter
        response = auth_buyer.post(url)  # Retirer
        assert response.data['favorited'] is False

    def test_favorites_list(self, auth_buyer, listing):
        """La liste des favoris retourne les annonces ajoutées."""
        toggle_url = reverse('listing-toggle-favorite', kwargs={'slug': listing.slug})
        auth_buyer.post(toggle_url)
        fav_url = reverse('listing-favorites')
        response = auth_buyer.get(fav_url)
        assert response.status_code == status.HTTP_200_OK


# ─── Tests : Signalement ──────────────────────────────────────────────────────

@pytest.mark.django_db
class TestReports:

    def test_report_listing(self, auth_buyer, listing):
        """Un acheteur peut signaler une annonce."""
        url = reverse('listing-report', kwargs={'slug': listing.slug})
        response = auth_buyer.post(url, {
            'reason': 'fraud',
            'description': 'Prix suspect et photos copiées.',
        }, format='json')
        assert response.status_code == status.HTTP_200_OK

    def test_cannot_report_own_listing(self, auth_seller, listing):
        """Le vendeur ne peut pas signaler sa propre annonce."""
        url = reverse('listing-report', kwargs={'slug': listing.slug})
        response = auth_seller.post(url, {'reason': 'spam'}, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_cannot_report_twice(self, auth_buyer, listing):
        """Un utilisateur ne peut signaler une annonce qu'une seule fois."""
        url = reverse('listing-report', kwargs={'slug': listing.slug})
        auth_buyer.post(url, {'reason': 'fraud'}, format='json')
        response = auth_buyer.post(url, {'reason': 'spam'}, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
