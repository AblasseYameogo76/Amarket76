"""
AES MARKET — Utilitaires partagés
"""
import random
import string
from django.utils.text import slugify as django_slugify


def generate_otp(length: int = 6) -> str:
    """Génère un code OTP numérique."""
    return ''.join(random.choices(string.digits, k=length))


def unique_slugify(model_class, title: str, slug_field: str = 'slug') -> str:
    """
    Génère un slug unique pour un modèle.
    Si le slug existe déjà, ajoute un suffixe aléatoire.
    """
    base_slug = django_slugify(title)
    slug = base_slug
    counter = 1
    while model_class.objects.filter(**{slug_field: slug}).exists():
        slug = f'{base_slug}-{counter}'
        counter += 1
    return slug


def format_price(amount, currency: str = 'XOF') -> str:
    """Formate un prix avec sa devise."""
    if amount is None:
        return 'Gratuit'
    try:
        return f'{float(amount):,.0f} {currency}'.replace(',', ' ')
    except (ValueError, TypeError):
        return f'{amount} {currency}'


def mask_phone(phone: str) -> str:
    """Cache partiellement un numéro de téléphone. Ex: +225 07 *** ** 45"""
    if not phone:
        return ''
    s = str(phone)
    if len(s) >= 8:
        return s[:4] + '*' * (len(s) - 6) + s[-2:]
    return s


def success_response(data=None, message: str = 'Succès.', status_code: int = 200) -> dict:
    """Construit une réponse de succès uniforme."""
    response = {'success': True, 'message': message}
    if data is not None:
        response['data'] = data
    return response
