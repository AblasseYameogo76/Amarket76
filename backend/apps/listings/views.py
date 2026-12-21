"""
AES MARKET — ViewSets Annonces (Étape 3 complet)
Publication, upload images/vidéos, gestion statuts, favoris, signalement.
"""
import logging
from django.db.models import F
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets, status, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Listing, ListingImage, ListingFavorite, ListingReport
from .serializers import (
    ListingListSerializer, ListingDetailSerializer,
    ListingCreateSerializer, ListingImageSerializer,
    ListingImageUploadSerializer, ListingUpdateStatusSerializer,
)
from .filters import ListingFilter
from .validators import validate_listing_images_count
from apps.core.pagination import StandardResultsSetPagination
from apps.core.permissions import IsOwnerOrReadOnly
from apps.users.permissions import IsVerifiedAndActive

logger = logging.getLogger('apps.listings')


class ListingViewSet(viewsets.ModelViewSet):
    """
    ViewSet complet pour les annonces.
    GET    /listings/              → liste publique
    POST   /listings/              → créer (auth + email vérifié)
    GET    /listings/<slug>/       → détail (incrémente les vues)
    PATCH  /listings/<slug>/       → modifier (propriétaire)
    DELETE /listings/<slug>/       → supprimer soft (propriétaire)
    POST   /listings/<slug>/upload_image/    → ajouter image
    DELETE /listings/<slug>/delete_image/    → supprimer image
    POST   /listings/<slug>/set_cover/       → définir image principale
    POST   /listings/<slug>/toggle_favorite/ → favoris
    POST   /listings/<slug>/update_status/   → changer statut
    POST   /listings/<slug>/report/          → signaler
    GET    /listings/<slug>/similar/         → annonces similaires
    GET    /listings/my-listings/            → mes annonces
    GET    /listings/favorites/              → mes favoris
    """
    pagination_class = StandardResultsSetPagination
    filter_backends  = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class  = ListingFilter
    search_fields    = ['title', 'description', 'city', 'category__name']
    ordering_fields  = ['created_at', 'price', 'views_count', 'favorites_count']
    ordering         = ['-is_featured', '-created_at']
    parser_classes   = [MultiPartParser, FormParser, JSONParser]

    # ── Queryset ──────────────────────────────────────────────────────────
    def get_queryset(self):
        qs = Listing.objects.filter(is_deleted=False).select_related(
            'user', 'category'
        ).prefetch_related('images')

        if self.action in ['list', 'retrieve']:
            if not (self.request.user.is_authenticated and self.request.user.is_staff):
                qs = qs.filter(status=Listing.Status.ACTIVE)

        return qs

    def get_serializer_class(self):
        if self.action == 'list':
            return ListingListSerializer
        if self.action in ['create', 'update', 'partial_update']:
            return ListingCreateSerializer
        return ListingDetailSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.IsAuthenticated(), IsVerifiedAndActive()]
        if self.action in ['update', 'partial_update', 'destroy',
                           'upload_image', 'delete_image', 'set_cover', 'update_status']:
            return [permissions.IsAuthenticated(), IsOwnerOrReadOnly()]
        if self.action in ['toggle_favorite', 'report', 'my_listings', 'favorites']:
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    # ── Retrieve : incrémente les vues ────────────────────────────────────
    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user != instance.user:
            instance.increment_views()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    # ── Destroy : soft delete ─────────────────────────────────────────────
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()  # Soft delete via SoftDeleteModel
        return Response(
            {'success': True, 'message': 'Annonce supprimée.'},
            status=status.HTTP_200_OK
        )

    # ── Upload image ──────────────────────────────────────────────────────
    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser],
            url_path='upload-image')
    def upload_image(self, request, *args, **kwargs):
        """Ajoute une image à l'annonce (max 10)."""
        listing = self.get_object()

        try:
            validate_listing_images_count(listing)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        serializer = ListingImageUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        is_cover = serializer.validated_data.get('is_cover', False)
        # Première image = cover automatiquement
        if not listing.images.exists():
            is_cover = True

        # Si on définit une nouvelle cover, retirer l'ancienne
        if is_cover:
            listing.images.filter(is_cover=True).update(is_cover=False)

        image_obj = ListingImage.objects.create(
            listing=listing,
            image=serializer.validated_data['image'],
            is_cover=is_cover,
            order=serializer.validated_data.get('order', listing.images.count()),
            alt_text=serializer.validated_data.get('alt_text', ''),
        )

        return Response(
            ListingImageSerializer(image_obj, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )

    # ── Supprimer image ───────────────────────────────────────────────────
    @action(detail=True, methods=['delete'], url_path='delete-image/(?P<image_id>[0-9]+)')
    def delete_image(self, request, image_id=None, *args, **kwargs):
        """Supprime une image de l'annonce."""
        listing = self.get_object()
        try:
            image = listing.images.get(id=image_id)
        except ListingImage.DoesNotExist:
            return Response({'error': 'Image introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        was_cover = image.is_cover
        image.delete()

        # Redéfinir une cover si on vient de supprimer l'ancienne
        if was_cover:
            first = listing.images.first()
            if first:
                first.is_cover = True
                first.save(update_fields=['is_cover'])

        return Response({'success': True, 'message': 'Image supprimée.'})

    # ── Définir image principale ──────────────────────────────────────────
    @action(detail=True, methods=['post'], url_path='set-cover/(?P<image_id>[0-9]+)')
    def set_cover(self, request, image_id=None, *args, **kwargs):
        """Définit une image comme photo principale de l'annonce."""
        listing = self.get_object()
        try:
            image = listing.images.get(id=image_id)
        except ListingImage.DoesNotExist:
            return Response({'error': 'Image introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        listing.images.filter(is_cover=True).update(is_cover=False)
        image.is_cover = True
        image.save(update_fields=['is_cover'])

        return Response({'success': True, 'message': 'Image principale définie.'})

    # ── Changer le statut ─────────────────────────────────────────────────
    @action(detail=True, methods=['post'], url_path='update-status')
    def update_status(self, request, *args, **kwargs):
        """
        Permet au propriétaire de mettre en pause, réactiver
        ou marquer son annonce comme vendue.
        """
        listing = self.get_object()
        serializer = ListingUpdateStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_status = serializer.validated_data['status']
        old_status = listing.status
        listing.status = new_status
        listing.save(update_fields=['status'])

        logger.info(f'Annonce {listing.reference_number} : {old_status} → {new_status}')
        return Response({
            'success': True,
            'message': f'Statut mis à jour : {new_status}',
            'status': new_status,
        })

    # ── Favoris ───────────────────────────────────────────────────────────
    @action(detail=True, methods=['post'], url_path='toggle-favorite')
    def toggle_favorite(self, request, *args, **kwargs):
        """Ajoute ou retire l'annonce des favoris."""
        listing = self.get_object()
        favorite, created = ListingFavorite.objects.get_or_create(
            user=request.user, listing=listing
        )
        if not created:
            favorite.delete()
            Listing.objects.filter(pk=listing.pk).update(
                favorites_count=F('favorites_count') - 1
            )
            return Response({'favorited': False, 'message': 'Retiré des favoris.'})

        Listing.objects.filter(pk=listing.pk).update(
            favorites_count=F('favorites_count') + 1
        )
        return Response({'favorited': True, 'message': 'Ajouté aux favoris ❤️'})

    # ── Signaler ──────────────────────────────────────────────────────────
    @action(detail=True, methods=['post'])
    def report(self, request, *args, **kwargs):
        """Signale une annonce frauduleuse."""
        listing = self.get_object()

        if listing.user == request.user:
            return Response(
                {'error': 'Vous ne pouvez pas signaler votre propre annonce.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        reason = request.data.get('reason', 'other')
        description = request.data.get('description', '')

        report, created = ListingReport.objects.get_or_create(
            reporter=request.user,
            listing=listing,
            defaults={'reason': reason, 'description': description},
        )

        if not created:
            return Response(
                {'error': 'Vous avez déjà signalé cette annonce.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response({'success': True, 'message': 'Annonce signalée. Merci !'})

    # ── Annonces similaires ───────────────────────────────────────────────
    @action(detail=True, methods=['get'])
    def similar(self, request, *args, **kwargs):
        """Retourne 8 annonces de la même catégorie."""
        listing = self.get_object()
        similar_qs = Listing.objects.filter(
            category=listing.category,
            status=Listing.Status.ACTIVE,
            is_deleted=False,
        ).exclude(pk=listing.pk).order_by('-is_featured', '-created_at')[:8]

        serializer = ListingListSerializer(
            similar_qs, many=True, context={'request': request}
        )
        return Response({'results': serializer.data})

    # ── Mes annonces ──────────────────────────────────────────────────────
    @action(detail=False, methods=['get'], url_path='my-listings')
    def my_listings(self, request):
        """Liste toutes les annonces de l'utilisateur connecté."""
        qs = Listing.objects.filter(
            user=request.user, is_deleted=False
        ).select_related('category').prefetch_related('images').order_by('-created_at')

        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = ListingListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = ListingListSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    # ── Mes favoris ───────────────────────────────────────────────────────
    @action(detail=False, methods=['get'])
    def favorites(self, request):
        """Liste les annonces favorites de l'utilisateur connecté."""
        ids = ListingFavorite.objects.filter(
            user=request.user
        ).values_list('listing_id', flat=True)

        qs = Listing.objects.filter(
            id__in=ids, is_deleted=False, status=Listing.Status.ACTIVE
        ).select_related('user', 'category').prefetch_related('images')

        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = ListingListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = ListingListSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)
