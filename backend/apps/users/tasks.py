"""
AES MARKET — Tâches Celery : Users
Envoi d'emails de vérification, réinitialisation de mot de passe, etc.
"""
import logging
from datetime import timedelta
from celery import shared_task
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger('apps.users')


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_verification_email(self, user_id: str):
    """
    Génère un code OTP et envoie l'email de vérification d'adresse.
    """
    try:
        from django.contrib.auth import get_user_model
        from apps.users.models import UserVerification
        from apps.core.utils import generate_otp

        User = get_user_model()
        user = User.objects.get(id=user_id)

        # Invalider les anciens codes non utilisés
        UserVerification.objects.filter(
            user=user,
            verification_type=UserVerification.VerificationType.EMAIL,
            is_used=False,
        ).update(is_used=True)

        # Créer un nouveau code
        code = generate_otp(6)
        verification = UserVerification.objects.create(
            user=user,
            verification_type=UserVerification.VerificationType.EMAIL,
            code=code,
            expires_at=timezone.now() + timedelta(hours=24),
        )

        # Envoyer l'email
        subject = 'Vérifiez votre adresse email — AES Market'
        message = (
            f'Bonjour {user.get_short_name()},\n\n'
            f'Votre code de vérification AES Market est : {code}\n\n'
            f'Ce code est valable 24 heures.\n'
            f'Token de session : {verification.token}\n\n'
            f'Si vous n\'avez pas créé de compte, ignorez cet email.\n\n'
            f'— L\'équipe AES Market'
        )
        send_mail(
            subject, message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        logger.info(f'Email de vérification envoyé à {user.email}')

    except Exception as exc:
        logger.error(f'Erreur envoi email vérification (user_id={user_id}): {exc}')
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_password_reset_email(self, user_id: str):
    """
    Génère un code OTP et envoie l'email de réinitialisation de mot de passe.
    """
    try:
        from django.contrib.auth import get_user_model
        from apps.users.models import UserVerification
        from apps.core.utils import generate_otp

        User = get_user_model()
        user = User.objects.get(id=user_id)

        # Invalider les anciens codes
        UserVerification.objects.filter(
            user=user,
            verification_type=UserVerification.VerificationType.PASSWORD_RESET,
            is_used=False,
        ).update(is_used=True)

        code = generate_otp(6)
        verification = UserVerification.objects.create(
            user=user,
            verification_type=UserVerification.VerificationType.PASSWORD_RESET,
            code=code,
            expires_at=timezone.now() + timedelta(hours=1),
        )

        subject = 'Réinitialisation de votre mot de passe — AES Market'
        message = (
            f'Bonjour {user.get_short_name()},\n\n'
            f'Votre code de réinitialisation est : {code}\n'
            f'Token : {verification.token}\n\n'
            f'Ce code expire dans 1 heure.\n'
            f'Si vous n\'avez pas fait cette demande, ignorez cet email.\n\n'
            f'— L\'équipe AES Market'
        )
        send_mail(
            subject, message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        logger.info(f'Email de réinitialisation envoyé à {user.email}')

    except Exception as exc:
        logger.error(f'Erreur envoi email reset (user_id={user_id}): {exc}')
        raise self.retry(exc=exc)


@shared_task
def clean_expired_tokens():
    """Nettoie les tokens de vérification expirés (planifié hebdomadairement)."""
    from apps.users.models import UserVerification
    cutoff = timezone.now()
    deleted_count, _ = UserVerification.objects.filter(
        expires_at__lt=cutoff,
        is_used=False,
    ).delete()
    logger.info(f'Tokens expirés supprimés : {deleted_count}')
    return deleted_count
