"""
AES MARKET — Tâches Celery : Notifications (Étape 9)
Alertes nouvelles annonces, notifications push FCM.
"""
import logging
from celery import shared_task
from django.utils import timezone

logger = logging.getLogger('apps.notifications')


@shared_task
def send_listing_alerts():
    """
    Envoie des alertes aux utilisateurs abonnés à des catégories
    quand de nouvelles annonces correspondantes sont publiées.
    Planifiée toutes les heures via Celery Beat.
    """
    from apps.notifications.models import Notification, CategorySubscription
    from apps.listings.models import Listing
    from datetime import timedelta

    # Annonces publiées dans la dernière heure
    since = timezone.now() - timedelta(hours=1)
    new_listings = Listing.objects.filter(
        status='active',
        is_deleted=False,
        created_at__gte=since,
    ).select_related('category', 'user')

    if not new_listings.exists():
        return 0

    alerts_sent = 0
    for listing in new_listings:
        # Trouver les abonnés à cette catégorie
        subs = CategorySubscription.objects.filter(
            category=listing.category
        ).exclude(user=listing.user).select_related('user')

        for sub in subs:
            # Vérifier les filtres de l'abonnement
            if sub.max_price and listing.price and listing.price > sub.max_price:
                continue
            if sub.city and sub.city.lower() not in listing.city.lower():
                continue
            if sub.keywords:
                keywords = [k.strip().lower() for k in sub.keywords.split(',')]
                title_lower = listing.title.lower()
                if not any(kw in title_lower for kw in keywords):
                    continue

            # Éviter les doublons
            already_sent = Notification.objects.filter(
                recipient=sub.user,
                notif_type='listing_approved',
                data__listing_id=str(listing.id),
            ).exists()

            if not already_sent:
                Notification.objects.create(
                    recipient=sub.user,
                    notif_type='listing_approved',
                    title=f'Nouvelle annonce : {listing.category.name}',
                    body=f'« {listing.title} » vient d\'être publiée à {listing.city}.',
                    action_url=f'/annonces/{listing.slug}',
                    data={'listing_id': str(listing.id)},
                )
                alerts_sent += 1

    logger.info(f'Alertes envoyées : {alerts_sent}')
    return alerts_sent


@shared_task
def send_push_notification(user_id: str, title: str, body: str, data: dict = None):
    """
    Envoie une notification push FCM à un utilisateur.
    Appelé après création d'une notification in-app.
    """
    from apps.notifications.models import PushToken
    from django.conf import settings

    tokens = PushToken.objects.filter(
        user_id=user_id, is_active=True
    ).values_list('token', flat=True)

    if not tokens:
        return 0

    if settings.DEBUG:
        logger.info(f'[FCM DEV] → user={user_id} | {title}: {body} | tokens={len(tokens)}')
        return len(tokens)

    # Production : appel Firebase Admin SDK
    try:
        import firebase_admin
        from firebase_admin import messaging

        messages = [
            messaging.Message(
                notification=messaging.Notification(title=title, body=body),
                data={k: str(v) for k, v in (data or {}).items()},
                token=token,
            )
            for token in tokens
        ]
        response = messaging.send_each(messages)
        logger.info(f'FCM envoyé : {response.success_count} succès, {response.failure_count} échecs')

        # Désactiver les tokens invalides
        for i, resp in enumerate(response.responses):
            if not resp.success and 'registration-token-not-registered' in str(resp.exception):
                PushToken.objects.filter(token=list(tokens)[i]).update(is_active=False)

        return response.success_count
    except Exception as e:
        logger.error(f'FCM error: {e}')
        return 0


@shared_task
def notify_user(user_id: str, notif_type: str, title: str, body: str,
                action_url: str = '', data: dict = None):
    """
    Crée une notification in-app + envoie le push si token disponible.
    Tâche unifiée appelable depuis n'importe quelle app.
    """
    from apps.notifications.models import Notification

    Notification.objects.create(
        recipient_id=user_id,
        notif_type=notif_type,
        title=title,
        body=body,
        action_url=action_url,
        data=data or {},
    )

    # Envoyer le push en asynchrone
    send_push_notification.delay(user_id, title, body, data or {})
