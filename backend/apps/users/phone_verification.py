"""
AES MARKET — Vérification par SMS (OTP)
Compatible avec Twilio, Africa's Talking, ou tout opérateur SMS.
En développement, le code est simplement affiché dans les logs.
"""
import logging
from datetime import timedelta
from django.utils import timezone
from django.conf import settings
from apps.core.utils import generate_otp

logger = logging.getLogger('apps.users')


def send_phone_otp(user) -> dict:
    """
    Génère un OTP et l'envoie par SMS au numéro de l'utilisateur.
    Retourne {'success': True, 'token': str} ou {'success': False, 'error': str}.
    """
    from apps.users.models import UserVerification

    if not user.phone:
        return {'success': False, 'error': 'Aucun numéro de téléphone associé au compte.'}

    # Invalider les anciens codes
    UserVerification.objects.filter(
        user=user,
        verification_type=UserVerification.VerificationType.PHONE,
        is_used=False,
    ).update(is_used=True)

    # Créer le nouveau code OTP
    code = generate_otp(6)
    verification = UserVerification.objects.create(
        user=user,
        verification_type=UserVerification.VerificationType.PHONE,
        code=code,
        expires_at=timezone.now() + timedelta(minutes=10),
    )

    phone_number = str(user.phone)
    message = f"AES Market - Votre code de vérification : {code}\nValable 10 minutes."

    # En développement : afficher dans les logs
    if settings.DEBUG:
        logger.info(f"[SMS DEV] → {phone_number} : {message}")
        logger.info(f"[SMS DEV] Token: {verification.token} | Code: {code}")
        return {'success': True, 'token': str(verification.token)}

    # En production : utiliser Africa's Talking (exemple)
    try:
        _send_via_africas_talking(phone_number, message)
        return {'success': True, 'token': str(verification.token)}
    except Exception as e:
        logger.error(f"Erreur envoi SMS vers {phone_number}: {e}")
        verification.delete()
        return {'success': False, 'error': "Erreur d'envoi du SMS. Réessayez."}


def _send_via_africas_talking(phone: str, message: str):
    """
    Intégration Africa's Talking (à configurer en production).
    Décommentez et installez : pip install africastalking
    """
    # import africastalking
    # africastalking.initialize(
    #     settings.AT_USERNAME,
    #     settings.AT_API_KEY,
    # )
    # sms = africastalking.SMS
    # response = sms.send(message, [phone])
    # if response['SMSMessageData']['Recipients'][0]['status'] != 'Success':
    #     raise Exception("Africa's Talking n'a pas pu envoyer le SMS.")
    raise NotImplementedError("Configurez un fournisseur SMS en production.")


def verify_phone_otp(user, token: str, code: str) -> dict:
    """
    Vérifie le token OTP saisi par l'utilisateur.
    Retourne {'success': True} ou {'success': False, 'error': str}.
    """
    from apps.users.models import UserVerification
    import uuid

    try:
        token_uuid = uuid.UUID(token)
    except ValueError:
        return {'success': False, 'error': 'Token invalide.'}

    try:
        verification = UserVerification.objects.get(
            token=token_uuid,
            user=user,
            verification_type=UserVerification.VerificationType.PHONE,
        )
    except UserVerification.DoesNotExist:
        return {'success': False, 'error': 'Token introuvable.'}

    if not verification.is_valid:
        return {'success': False, 'error': 'Ce code a expiré ou a déjà été utilisé.'}

    if verification.code != code:
        return {'success': False, 'error': 'Code incorrect.'}

    # Marquer comme utilisé et valider le téléphone
    verification.is_used = True
    verification.save(update_fields=['is_used'])

    user.phone_verified = True
    user.save(update_fields=['phone_verified'])

    return {'success': True}
