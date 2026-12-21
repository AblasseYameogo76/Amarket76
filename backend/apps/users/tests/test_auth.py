"""
AES MARKET — Tests : Authentification utilisateurs
Lance avec : pytest apps/users/tests/ -v
"""
import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from django.utils import timezone
from datetime import timedelta


# ─── Fixtures ────────────────────────────────────────────────────────────────

@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def user_data():
    return {
        'email': 'test@aesmarket.com',
        'first_name': 'Kouassi',
        'last_name': 'Ake',
        'password': 'SecurePass123!',
        'password_confirm': 'SecurePass123!',
    }


@pytest.fixture
def verified_user(django_user_model, user_data):
    """Crée un utilisateur avec l'email vérifié."""
    user = django_user_model.objects.create_user(
        email=user_data['email'],
        first_name=user_data['first_name'],
        last_name=user_data['last_name'],
        password=user_data['password'],
        email_verified=True,
    )
    return user


@pytest.fixture
def auth_client(api, verified_user):
    """Client API authentifié."""
    api.force_authenticate(user=verified_user)
    return api


# ─── Tests : Inscription ─────────────────────────────────────────────────────

@pytest.mark.django_db
class TestRegister:

    def test_register_success(self, api, user_data):
        """L'inscription doit créer un utilisateur et retourner des tokens JWT."""
        url = reverse('auth-register')
        response = api.post(url, user_data, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert response.data['user']['email'] == user_data['email']

    def test_register_duplicate_email(self, api, user_data, verified_user):
        """L'inscription avec un email existant doit échouer."""
        url = reverse('auth-register')
        response = api.post(url, user_data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_password_mismatch(self, api, user_data):
        """Les mots de passe qui ne correspondent pas doivent échouer."""
        user_data['password_confirm'] = 'DifferentPassword!'
        url = reverse('auth-register')
        response = api.post(url, user_data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'password_confirm' in str(response.data)

    def test_register_short_password(self, api, user_data):
        """Un mot de passe trop court doit être rejeté."""
        user_data['password'] = '123'
        user_data['password_confirm'] = '123'
        url = reverse('auth-register')
        response = api.post(url, user_data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_invalid_email(self, api, user_data):
        """Un email invalide doit être rejeté."""
        user_data['email'] = 'pas-un-email'
        url = reverse('auth-register')
        response = api.post(url, user_data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_email_normalized(self, api, user_data):
        """L'email doit être normalisé en minuscules."""
        user_data['email'] = 'TEST@AESMarket.COM'
        url = reverse('auth-register')
        response = api.post(url, user_data, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['user']['email'] == 'test@aesmarket.com'


# ─── Tests : Connexion ───────────────────────────────────────────────────────

@pytest.mark.django_db
class TestLogin:

    def test_login_success(self, api, verified_user, user_data):
        """La connexion doit retourner access + refresh + données user."""
        url = reverse('auth-login')
        response = api.post(url, {
            'email': user_data['email'],
            'password': user_data['password'],
        }, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert 'user' in response.data

    def test_login_wrong_password(self, api, verified_user, user_data):
        """Un mauvais mot de passe doit être rejeté."""
        url = reverse('auth-login')
        response = api.post(url, {
            'email': user_data['email'],
            'password': 'wrong-password',
        }, format='json')

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_nonexistent_user(self, api):
        """Un email inexistant doit être rejeté."""
        url = reverse('auth-login')
        response = api.post(url, {
            'email': 'nobody@example.com',
            'password': 'password123',
        }, format='json')

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_inactive_user(self, api, verified_user, user_data):
        """Un compte désactivé doit être bloqué."""
        verified_user.is_active = False
        verified_user.save()

        url = reverse('auth-login')
        response = api.post(url, {
            'email': user_data['email'],
            'password': user_data['password'],
        }, format='json')

        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─── Tests : Vérification email ──────────────────────────────────────────────

@pytest.mark.django_db
class TestEmailVerification:

    def test_verify_email_success(self, api, verified_user):
        """La vérification avec un code valide doit fonctionner."""
        from apps.users.models import UserVerification

        # L'utilisateur n'est pas encore vérifié
        verified_user.email_verified = False
        verified_user.save()

        verification = UserVerification.objects.create(
            user=verified_user,
            verification_type=UserVerification.VerificationType.EMAIL,
            code='123456',
            expires_at=timezone.now() + timedelta(hours=24),
        )

        url = reverse('auth-verify-email')
        response = api.post(url, {
            'token': str(verification.token),
            'code': '123456',
        }, format='json')

        assert response.status_code == status.HTTP_200_OK
        verified_user.refresh_from_db()
        assert verified_user.email_verified is True

    def test_verify_email_wrong_code(self, api, verified_user):
        """Un mauvais code doit être rejeté."""
        from apps.users.models import UserVerification

        verified_user.email_verified = False
        verified_user.save()

        verification = UserVerification.objects.create(
            user=verified_user,
            verification_type=UserVerification.VerificationType.EMAIL,
            code='123456',
            expires_at=timezone.now() + timedelta(hours=24),
        )

        url = reverse('auth-verify-email')
        response = api.post(url, {
            'token': str(verification.token),
            'code': '999999',
        }, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_verify_email_expired_code(self, api, verified_user):
        """Un code expiré doit être rejeté."""
        from apps.users.models import UserVerification

        verified_user.email_verified = False
        verified_user.save()

        verification = UserVerification.objects.create(
            user=verified_user,
            verification_type=UserVerification.VerificationType.EMAIL,
            code='123456',
            expires_at=timezone.now() - timedelta(hours=1),  # Déjà expiré
        )

        url = reverse('auth-verify-email')
        response = api.post(url, {
            'token': str(verification.token),
            'code': '123456',
        }, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST


# ─── Tests : Mot de passe ────────────────────────────────────────────────────

@pytest.mark.django_db
class TestPasswordManagement:

    def test_change_password_success(self, auth_client, verified_user):
        """Changer son mot de passe avec l'ancien correct."""
        url = reverse('auth-change-password')
        response = auth_client.post(url, {
            'old_password': 'SecurePass123!',
            'new_password': 'NewSecurePass456!',
            'new_password_confirm': 'NewSecurePass456!',
        }, format='json')

        assert response.status_code == status.HTTP_200_OK
        verified_user.refresh_from_db()
        assert verified_user.check_password('NewSecurePass456!')

    def test_change_password_wrong_old(self, auth_client):
        """Changer le mot de passe avec l'ancien incorrect doit échouer."""
        url = reverse('auth-change-password')
        response = auth_client.post(url, {
            'old_password': 'wrong-old-password',
            'new_password': 'NewSecurePass456!',
            'new_password_confirm': 'NewSecurePass456!',
        }, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_request_password_reset_existing_email(self, api, verified_user):
        """La demande de reset doit réussir même si l'email n'existe pas (sécurité)."""
        url = reverse('auth-password-reset-request')
        response = api.post(url, {'email': verified_user.email}, format='json')
        assert response.status_code == status.HTTP_200_OK

    def test_request_password_reset_unknown_email(self, api):
        """La réponse doit être identique même pour un email inconnu (anti-énumération)."""
        url = reverse('auth-password-reset-request')
        response = api.post(url, {'email': 'unknown@example.com'}, format='json')
        assert response.status_code == status.HTTP_200_OK


# ─── Tests : Profil ──────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestUserProfile:

    def test_get_my_profile(self, auth_client, verified_user):
        """Un utilisateur connecté doit pouvoir voir son profil."""
        url = reverse('user-me')
        response = auth_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert response.data['email'] == verified_user.email

    def test_update_my_profile(self, auth_client):
        """Un utilisateur doit pouvoir modifier son profil."""
        url = reverse('user-me')
        response = auth_client.patch(url, {
            'first_name': 'Nouveau',
            'city': 'Abidjan',
        }, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['first_name'] == 'Nouveau'
        assert response.data['city'] == 'Abidjan'

    def test_get_my_profile_unauthenticated(self, api):
        """Un utilisateur non connecté ne peut pas accéder à son profil."""
        url = reverse('user-me')
        response = api.get(url)

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_get_public_profile(self, api, verified_user):
        """Le profil public d'un utilisateur est accessible sans connexion."""
        url = reverse('user-public-profile', kwargs={'id': verified_user.id})
        response = api.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert 'email' not in response.data  # Email non exposé publiquement


# ─── Tests : Déconnexion ─────────────────────────────────────────────────────

@pytest.mark.django_db
class TestLogout:

    def test_logout_success(self, api, verified_user, user_data):
        """La déconnexion doit blacklister le refresh token."""
        # Se connecter d'abord
        login_url = reverse('auth-login')
        login_resp = api.post(login_url, {
            'email': user_data['email'],
            'password': user_data['password'],
        }, format='json')

        access = login_resp.data['access']
        refresh = login_resp.data['refresh']

        # Se déconnecter
        api.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        logout_url = reverse('auth-logout')
        logout_resp = api.post(logout_url, {'refresh': refresh}, format='json')

        assert logout_resp.status_code == status.HTTP_200_OK
