"""AES MARKET — URLs Auth (Étape 2 : ajout vérification téléphone)"""
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from apps.users.views.auth import (
    LoginView, RegisterView, VerifyEmailView,
    ChangePasswordView, RequestPasswordResetView, ResetPasswordView,
    logout_view, resend_verification_email,
)
from apps.users.views.phone import send_phone_otp_view, verify_phone_otp_view

urlpatterns = [
    # Connexion / Déconnexion
    path('login/',          LoginView.as_view(),        name='auth-login'),
    path('logout/',         logout_view,                name='auth-logout'),
    path('token/refresh/',  TokenRefreshView.as_view(), name='auth-token-refresh'),

    # Inscription
    path('register/', RegisterView.as_view(), name='auth-register'),

    # Vérification email
    path('verify-email/',      VerifyEmailView.as_view(),    name='auth-verify-email'),
    path('resend-verification/', resend_verification_email,  name='auth-resend-verification'),

    # Vérification téléphone (OTP SMS) — NOUVEAU étape 2
    path('send-phone-otp/',   send_phone_otp_view,   name='auth-send-phone-otp'),
    path('verify-phone-otp/', verify_phone_otp_view, name='auth-verify-phone-otp'),

    # Mot de passe
    path('change-password/',         ChangePasswordView.as_view(),        name='auth-change-password'),
    path('password-reset/request/',  RequestPasswordResetView.as_view(),  name='auth-password-reset-request'),
    path('password-reset/confirm/',  ResetPasswordView.as_view(),         name='auth-password-reset-confirm'),
]
