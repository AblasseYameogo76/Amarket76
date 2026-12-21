"""
AES MARKET — Vues Admin : Dashboard + Modération (Étape 8)
Accessible uniquement aux membres du staff.
"""
import logging
from django.db.models import Count, Sum, Q
from django.utils import timezone
from datetime import timedelta
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status

from apps.users.permissions import IsAdminUser
from .models import Listing, ListingReport

logger = logging.getLogger('apps.listings')


# ─── Dashboard statistiques ───────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_dashboard(request):
    """
    Statistiques globales de la plateforme.
    Utilisé par le dashboard d'administration.
    """
    from django.contrib.auth import get_user_model
    from apps.payments.models import Payment
    from apps.messaging.models import Message

    User = get_user_model()
    now  = timezone.now()
    last_7d  = now - timedelta(days=7)
    last_30d = now - timedelta(days=30)

    # ── Utilisateurs ──────────────────────────────
    total_users   = User.objects.count()
    new_users_7d  = User.objects.filter(created_at__gte=last_7d).count()
    new_users_30d = User.objects.filter(created_at__gte=last_30d).count()
    premium_users = User.objects.filter(is_premium=True).count()

    # ── Annonces ──────────────────────────────────
    total_listings   = Listing.objects.filter(is_deleted=False).count()
    active_listings  = Listing.objects.filter(status='active', is_deleted=False).count()
    pending_listings = Listing.objects.filter(status='pending', is_deleted=False).count()
    new_listings_7d  = Listing.objects.filter(created_at__gte=last_7d, is_deleted=False).count()

    # ── Signalements ──────────────────────────────
    open_reports     = ListingReport.objects.filter(is_resolved=False).count()
    resolved_reports = ListingReport.objects.filter(is_resolved=True).count()

    # ── Messages ──────────────────────────────────
    total_messages  = Message.objects.count()
    messages_7d     = Message.objects.filter(created_at__gte=last_7d).count()

    # ── Revenus ───────────────────────────────────
    total_revenue = Payment.objects.filter(
        status='success'
    ).aggregate(total=Sum('amount'))['total'] or 0

    revenue_30d = Payment.objects.filter(
        status='success', created_at__gte=last_30d
    ).aggregate(total=Sum('amount'))['total'] or 0

    # ── Annonces par statut ────────────────────────
    listings_by_status = list(
        Listing.objects.filter(is_deleted=False)
        .values('status')
        .annotate(count=Count('id'))
        .order_by('-count')
    )

    # ── Top catégories ────────────────────────────
    top_categories = list(
        Listing.objects.filter(status='active', is_deleted=False)
        .values('category__name', 'category__icon')
        .annotate(count=Count('id'))
        .order_by('-count')[:8]
    )

    # ── Top villes ────────────────────────────────
    top_cities = list(
        Listing.objects.filter(status='active', is_deleted=False)
        .values('city')
        .annotate(count=Count('id'))
        .order_by('-count')[:10]
    )

    # ── Inscriptions par jour (7 derniers jours) ──
    registrations_chart = []
    for i in range(6, -1, -1):
        day = (now - timedelta(days=i)).date()
        count = User.objects.filter(created_at__date=day).count()
        registrations_chart.append({'date': str(day), 'count': count})

    return Response({
        'users': {
            'total':    total_users,
            'new_7d':   new_users_7d,
            'new_30d':  new_users_30d,
            'premium':  premium_users,
        },
        'listings': {
            'total':    total_listings,
            'active':   active_listings,
            'pending':  pending_listings,
            'new_7d':   new_listings_7d,
            'by_status': listings_by_status,
        },
        'reports': {
            'open':     open_reports,
            'resolved': resolved_reports,
        },
        'messages': {
            'total':   total_messages,
            'new_7d':  messages_7d,
        },
        'revenue': {
            'total':    float(total_revenue),
            'last_30d': float(revenue_30d),
        },
        'charts': {
            'registrations': registrations_chart,
            'top_categories': top_categories,
            'top_cities': top_cities,
        },
    })


# ─── Modération des annonces ──────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_pending_listings(request):
    """Liste les annonces en attente de validation."""
    from .serializers import ListingListSerializer

    qs = Listing.objects.filter(
        status='pending', is_deleted=False
    ).select_related('user', 'category').prefetch_related('images').order_by('created_at')

    from apps.core.pagination import StandardResultsSetPagination
    paginator = StandardResultsSetPagination()
    page = paginator.paginate_queryset(qs, request)
    serializer = ListingListSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_approve_listing(request, listing_id):
    """Approuve une annonce en attente."""
    try:
        listing = Listing.objects.get(id=listing_id, status='pending')
    except Listing.DoesNotExist:
        return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    listing.status = 'active'
    listing.save(update_fields=['status'])

    # Notifier le vendeur
    _notify_listing_status(listing, approved=True)

    logger.info(f'Admin {request.user.email} a approuvé l\'annonce {listing.reference_number}')
    return Response({'success': True, 'message': f'Annonce {listing.reference_number} approuvée.'})


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_reject_listing(request, listing_id):
    """Rejette une annonce avec une raison."""
    try:
        listing = Listing.objects.get(id=listing_id)
    except Listing.DoesNotExist:
        return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    reason = request.data.get('reason', 'Non conforme aux règles de la plateforme.')
    listing.status           = 'rejected'
    listing.rejection_reason = reason
    listing.save(update_fields=['status', 'rejection_reason'])

    _notify_listing_status(listing, approved=False, reason=reason)

    logger.info(f'Admin {request.user.email} a rejeté {listing.reference_number}: {reason}')
    return Response({'success': True, 'message': f'Annonce {listing.reference_number} rejetée.'})


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def admin_delete_listing(request, listing_id):
    """Supprime définitivement une annonce frauduleuse."""
    try:
        listing = Listing.objects.get(id=listing_id)
    except Listing.DoesNotExist:
        return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    ref = listing.reference_number
    listing.is_deleted = True
    listing.status = 'rejected'
    listing.save(update_fields=['is_deleted', 'status'])

    logger.warning(f'Admin {request.user.email} a supprimé l\'annonce {ref}')
    return Response({'success': True, 'message': f'Annonce {ref} supprimée.'})


# ─── Gestion des signalements ─────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_reports(request):
    """Liste les signalements non résolus."""
    resolved = request.query_params.get('resolved', 'false') == 'true'
    reports  = ListingReport.objects.filter(
        is_resolved=resolved
    ).select_related('reporter', 'listing', 'listing__user').order_by('-created_at')[:100]

    data = [{
        'id':            r.id,
        'reason':        r.reason,
        'description':   r.description,
        'is_resolved':   r.is_resolved,
        'created_at':    r.created_at,
        'reporter':      {'id': str(r.reporter.id), 'email': r.reporter.email},
        'listing': {
            'id':    str(r.listing.id),
            'title': r.listing.title,
            'slug':  r.listing.slug,
            'ref':   r.listing.reference_number,
            'seller_email': r.listing.user.email,
        },
    } for r in reports]

    return Response({'results': data, 'count': len(data)})


@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_resolve_report(request, report_id):
    """Marque un signalement comme résolu."""
    try:
        report = ListingReport.objects.get(id=report_id)
    except ListingReport.DoesNotExist:
        return Response({'error': 'Signalement introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    report.is_resolved = True
    report.save(update_fields=['is_resolved'])
    return Response({'success': True, 'message': 'Signalement résolu.'})


# ─── Fonction utilitaire ──────────────────────────────────────────────────────

def _notify_listing_status(listing, approved: bool, reason: str = ''):
    """Crée une notification pour le vendeur."""
    try:
        from apps.notifications.models import Notification
        Notification.objects.create(
            recipient=listing.user,
            notif_type='listing_approved' if approved else 'listing_rejected',
            title='Annonce approuvée ✅' if approved else 'Annonce rejetée ❌',
            body=(
                f'Votre annonce "{listing.title}" a été approuvée et est maintenant visible.'
                if approved else
                f'Votre annonce "{listing.title}" a été rejetée. Raison : {reason}'
            ),
            action_url=f'/annonces/{listing.slug}' if approved else '/mes-annonces',
        )
    except Exception as e:
        logger.warning(f'Impossible de créer la notification: {e}')
