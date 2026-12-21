"""
AES MARKET — Validators pour les fichiers uploadés
Images et vidéos des annonces.
"""
from django.core.exceptions import ValidationError
from django.conf import settings


def validate_image_size(file):
    """
    Refuse les images dépassant MAX_IMAGE_SIZE_MB (défaut 5 Mo).
    """
    max_mb = settings.AES_SETTINGS.get('MAX_IMAGE_SIZE_MB', 5)
    max_bytes = max_mb * 1024 * 1024

    if file.size > max_bytes:
        raise ValidationError(
            f"L'image est trop lourde ({file.size / (1024*1024):.1f} Mo). "
            f"Maximum autorisé : {max_mb} Mo."
        )


def validate_image_extension(file):
    """
    Refuse les fichiers qui ne sont pas des images reconnues.
    """
    allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif']
    import os
    ext = os.path.splitext(file.name)[1].lower()
    if ext not in allowed:
        raise ValidationError(
            f"Format d'image non supporté : {ext}. "
            f"Formats acceptés : {', '.join(allowed)}"
        )


def validate_video_size(file):
    """
    Refuse les vidéos dépassant MAX_VIDEO_SIZE_MB (défaut 50 Mo).
    """
    max_mb = settings.AES_SETTINGS.get('MAX_VIDEO_SIZE_MB', 50)
    max_bytes = max_mb * 1024 * 1024

    if file.size > max_bytes:
        raise ValidationError(
            f"La vidéo est trop lourde ({file.size / (1024*1024):.1f} Mo). "
            f"Maximum autorisé : {max_mb} Mo."
        )


def validate_listing_images_count(listing):
    """
    Refuse si l'annonce a déjà atteint la limite d'images.
    """
    max_images = settings.AES_SETTINGS.get('MAX_IMAGES_PER_LISTING', 10)
    current_count = listing.images.count()

    if current_count >= max_images:
        raise ValidationError(
            f"Vous avez déjà {current_count} images. "
            f"Maximum autorisé : {max_images} images par annonce."
        )
