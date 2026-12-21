"""
AES MARKET — Vues Notifications (Étape 9)
Notifications in-app, push tokens, abonnements catégories, recommandations.
"""
import logging
from django.db.models import Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Notification, PushToken, CategorySubscription
from .serializers import (
    NotificationSerializer, PushTokenSerializer, CategorySubscriptionSerializer,
)

logger = logging.getLogger('apps.notifications')


# ─── Notifications in-app ─────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_notifications(request):
    """Liste les notifications de l'utilisateur (max 50, non supprimées)."""
    notifs = Notification.objects.filter(
        recipient=request.user
    ).order_by('-created_at')[:50]

    unread_count = notifs.filter(is_read=False).count()

    return Response({
        'results':      NotificationSerializer(notifs, many=True).data,
        'unread_count': unread_count,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_read(request):
    """Marque toutes les notifications comme lues."""
    updated = Notification.objects.filter(
        recipient=request.user, is_read=False
    ).update(is_read=True)
    return Response({'success': True, 'marked_read': updated})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notif_id):
    """Marque une notification spécifique comme lue."""
    try:
        notif = Notification.objects.get(id=notif_id, recipient=request.user)
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'success': True})
    except Notification.DoesNotExist:
        return Response({'error': 'Notification introuvable.'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_notification(request, notif_id):
    """Supprime une notification."""
    try:
        Notification.objects.get(id=notif_id, recipient=request.user).delete()
        return Response({'success': True})
    except Notification.DoesNotExist:
        return Response({'error': 'Introuvable.'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_count(request):
    """Retourne le nombre de notifications non lues (pour le badge)."""
    count = Notification.objects.filter(
        recipient=request.user, is_read=False
    ).count()
    return Response({'unread_count': count})


# ─── Push tokens ──────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def register_push_token(request):
    """Enregistre un token FCM pour les notifications push."""
    serializer = PushTokenSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    token, created = PushToken.objects.update_or_create(
        token=serializer.validated_data['token'],
        defaults={
            'user':      request.user,
            'platform':  serializer.validated_data['platform'],
            'is_active': True,
        }
    )
    return Response({
        'success': True,
        'created': created,
        'message': 'Token push enregistré.',
    })


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def unregister_push_token(request):
    """Supprime le token push (déconnexion ou désactivation)."""
    token = request.data.get('token', '')
    PushToken.objects.filter(user=request.user, token=token).delete()
    return Response({'success': True})


# ─── Abonnements catégories ───────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_subscriptions(request):
    """Liste les abonnements aux catégories de l'utilisateur."""
    subs = CategorySubscription.objects.filter(
        user=request.user
    ).select_related('category').order_by('-created_at')
    return Response(CategorySubscriptionSerializer(subs, many=True).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def subscribe_category(request):
    """S'abonne à une catégorie pour recevoir des alertes."""
    serializer = CategorySubscriptionSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    sub, created = CategorySubscription.objects.get_or_create(
        user=request.user,
        category=serializer.validated_data['category'],
        defaults={
            'keywords':  serializer.validated_data.get('keywords', ''),
            'max_price': serializer.validated_data.get('max_price'),
            'city':      serializer.validated_data.get('city', ''),
        }
    )

    if not created:
        return Response(
            {'error': 'Vous êtes déjà abonné à cette catégorie.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    return Response({
        'success': True,
        'message': f'Abonné à {sub.category.name} ✅',
        'subscription': CategorySubscriptionSerializer(sub).data,
    }, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def unsubscribe_category(request, category_id):
    """Se désabonne d'une catégorie."""
    deleted, _ = CategorySubscription.objects.filter(
        user=request.user, category_id=category_id
    ).delete()

    if not deleted:
        return Response({'error': 'Abonnement introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    return Response({'success': True, 'message': 'Désabonné avec succès.'})


# ─── Recommandations ──────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def recommendations(request):
    """
    Recommandations personnalisées basées sur :
    - Les favoris de l'utilisateur
    - Ses abonnements de catégories
    - Sa ville
    """
    from apps.listings.models import Listing, ListingFavorite
    from apps.listings.serializers import ListingListSerializer

    user = request.user

    # 1. Catégories des favoris
    fav_category_ids = list(
        ListingFavorite.objects.filter(user=user)
        .values_list('listing__category_id', flat=True)
        .distinct()[:5]
    )

    # 2. Catégories des abonnements
    sub_category_ids = list(
        CategorySubscription.objects.filter(user=user)
        .values_list('category_id', flat=True)
    )

    category_ids = list(set(fav_category_ids + sub_category_ids))

    # 3. Construire la requête
    qs = Listing.objects.filter(
        status='active',
        is_deleted=False,
    ).select_related('user', 'category').prefetch_related('images')

    if category_ids:
        qs = qs.filter(category_id__in=category_ids)
    if user.city:
        qs = qs.filter(city__icontains=user.city)

    # Exclure ses propres annonces
    qs = qs.exclude(user=user).order_by('-is_featured', '-created_at')[:12]

    # Fallback : annonces récentes si pas assez de résultats
    if qs.count() < 4:
        qs = Listing.objects.filter(
            status='active', is_deleted=False
        ).exclude(user=user).order_by('-created_at')[:12]

    serializer = ListingListSerializer(qs, many=True, context={'request': request})
    return Response({
        'results':       serializer.data,
        'personalized':  bool(category_ids),
    })
