"""
AES MARKET — Vues API Authentification
Inscription, connexion, vérification, mot de passe
"""
import logging
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from datetime import timedelta
import secrets

from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from drf_spectacular.utils import extend_schema, OpenApiResponse

from apps.users.serializers import (
    RegisterSerializer, UserSerializer, ChangePasswordSerializer,
    RequestPasswordResetSerializer, ResetPasswordSerializer, VerifyEmailSerializer,
    CustomTokenObtainPairSerializer,
)
from apps.users.models import UserVerification
from apps.users.tasks import send_verification_email, send_password_reset_email

User = get_user_model()
logger = logging.getLogger('apps.users')


class LoginThrottle(AnonRateThrottle):
    rate = '10/hour'
    scope = 'login'


class RegisterThrottle(AnonRateThrottle):
    rate = '5/hour'
    scope = 'register'
# ─────────────────────────────────────────────
# Connexion / JWT
# ─────────────────────────────────────────────
class LoginView(TokenObtainPairView):
    """Connexion → retourne access + refresh tokens + données user."""
    serializer_class = CustomTokenObtainPairSerializer
    throttle_classes = [LoginThrottle]

    @extend_schema(
        summary='Connexion utilisateur',
        tags=['auth'],
        responses={200: OpenApiResponse(description='Tokens JWT + données user')},
    )
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            user = User.objects.get(email=request.data.get('email').lower())
            user.update_last_seen()
            logger.info(f'Connexion réussie: {user.email}')
        return response


# ─────────────────────────────────────────────
# Inscription
# ─────────────────────────────────────────────
class RegisterView(generics.CreateAPIView):
    """Inscription d'un nouvel utilisateur."""
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [RegisterThrottle]

    @extend_schema(summary='Inscription', tags=['auth'])
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Envoyer l'email de vérification
        send_verification_email.delay(str(user.id))

        # Générer les tokens JWT
        refresh = RefreshToken.for_user(user)
        return Response({
            'success': True,
            'message': _('Compte créé avec succès. Vérifiez votre email.'),
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user, context={'request': request}).data,
        }, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────
# Vérification Email
# ─────────────────────────────────────────────
class VerifyEmailView(generics.GenericAPIView):
    """Vérifier l'email avec le token + code reçu par email."""
    serializer_class = VerifyEmailSerializer
    permission_classes = [permissions.AllowAny]

    @extend_schema(summary='Vérification email', tags=['auth'])
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            verification = UserVerification.objects.get(
                token=serializer.validated_data['token'],
                verification_type=UserVerification.VerificationType.EMAIL,
            )
        except UserVerification.DoesNotExist:
            return Response({'error': _('Token invalide.')}, status=status.HTTP_400_BAD_REQUEST)

        if not verification.is_valid:
            return Response({'error': _('Ce code a expiré ou a déjà été utilisé.')}, status=status.HTTP_400_BAD_REQUEST)

        if verification.code != serializer.validated_data['code']:
            return Response({'error': _('Code incorrect.')}, status=status.HTTP_400_BAD_REQUEST)

        verification.is_used = True
        verification.save()

        user = verification.user
        user.email_verified = True
        user.save(update_fields=['email_verified'])

        return Response({'success': True, 'message': _('Email vérifié avec succès.')})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def resend_verification_email(request):
    """Renvoyer l'email de vérification."""
    user = request.user
    if user.email_verified:
        return Response({'message': _('Email déjà vérifié.')})
    send_verification_email.delay(str(user.id))
    return Response({'success': True, 'message': _('Email de vérification envoyé.')})


# ─────────────────────────────────────────────
# Mot de passe
# ─────────────────────────────────────────────
class ChangePasswordView(generics.GenericAPIView):
    """Changer son mot de passe (connecté)."""
    serializer_class = ChangePasswordSerializer
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(summary='Changer le mot de passe', tags=['auth'])
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        return Response({'success': True, 'message': _('Mot de passe mis à jour.')})


class RequestPasswordResetView(generics.GenericAPIView):
    """Demander un lien de réinitialisation."""
    serializer_class = RequestPasswordResetSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [LoginThrottle]

    @extend_schema(summary='Demander réinitialisation mot de passe', tags=['auth'])
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].lower()

        try:
            user = User.objects.get(email=email)
            send_password_reset_email.delay(str(user.id))
        except User.DoesNotExist:
            pass  # Ne pas révéler si l'email existe

        return Response({
            'success': True,
            'message': _('Si cet email existe, un lien de réinitialisation a été envoyé.')
        })


class ResetPasswordView(generics.GenericAPIView):
    """Réinitialiser le mot de passe avec token + code."""
    serializer_class = ResetPasswordSerializer
    permission_classes = [permissions.AllowAny]

    @extend_schema(summary='Réinitialiser le mot de passe', tags=['auth'])
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            verification = UserVerification.objects.get(
                token=serializer.validated_data['token'],
                verification_type=UserVerification.VerificationType.PASSWORD_RESET,
            )
        except UserVerification.DoesNotExist:
            return Response({'error': _('Token invalide.')}, status=status.HTTP_400_BAD_REQUEST)

        if not verification.is_valid:
            return Response({'error': _('Ce lien a expiré ou a déjà été utilisé.')}, status=status.HTTP_400_BAD_REQUEST)

        if verification.code != serializer.validated_data['code']:
            return Response({'error': _('Code incorrect.')}, status=status.HTTP_400_BAD_REQUEST)

        verification.is_used = True
        verification.save()

        user = verification.user
        user.set_password(serializer.validated_data['new_password'])
        user.save()

        return Response({'success': True, 'message': _('Mot de passe réinitialisé avec succès.')})


# ─────────────────────────────────────────────
# Déconnexion
# ─────────────────────────────────────────────
@extend_schema(summary='Déconnexion (blacklist du refresh token)', tags=['auth'])
@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def logout_view(request):
    """Blacklister le refresh token."""
    try:
        refresh_token = request.data.get('refresh')
        token = RefreshToken(refresh_token)
        token.blacklist()
        return Response({'success': True, 'message': _('Déconnexion réussie.')})
    except Exception:
        return Response({'error': _('Token invalide.')}, status=status.HTTP_400_BAD_REQUEST)
