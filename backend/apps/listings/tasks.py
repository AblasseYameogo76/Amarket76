"""
AES MARKET — Tâches Celery : Annonces
"""
import logging
from celery import shared_task
from django.utils import timezone

logger = logging.getLogger('apps.listings')


@shared_task
def expire_old_listings():
    """
    Passe au statut 'expired' les annonces dont la date d'expiration est dépassée.
    Planifiée quotidiennement via Celery Beat.
    """
    from apps.listings.models import Listing

    expired_count = Listing.objects.filter(
        status=Listing.Status.ACTIVE,
        expires_at__lt=timezone.now(),
        is_deleted=False,
    ).update(status=Listing.Status.EXPIRED)

    logger.info(f'Annonces expirées : {expired_count}')
    return expired_count


@shared_task
def update_listing_counts():
    """
    Recalcule le nombre d'annonces actives par catégorie.
    Planifiée toutes les heures.
    """
    from apps.categories.models import Category
    from apps.listings.models import Listing

    updated = 0
    for category in Category.objects.all():
        count = Listing.objects.filter(
            category=category,
            status=Listing.Status.ACTIVE,
            is_deleted=False,
        ).count()
        Category.objects.filter(pk=category.pk).update(listing_count=count)
        updated += 1

    logger.info(f'Compteurs catégories mis à jour : {updated} catégories')
    return updated


@shared_task
def update_user_listing_stats(user_id: str):
    """
    Met à jour le compteur d'annonces d'un utilisateur.
    Appelé après création/suppression d'une annonce.
    """
    from django.contrib.auth import get_user_model
    from apps.listings.models import Listing

    User = get_user_model()
    try:
        user = User.objects.get(id=user_id)
        count = Listing.objects.filter(
            user=user,
            status=Listing.Status.ACTIVE,
            is_deleted=False,
        ).count()
        User.objects.filter(pk=user.pk).update(total_listings=count)
    except User.DoesNotExist:
        logger.warning(f'Utilisateur introuvable : {user_id}')
