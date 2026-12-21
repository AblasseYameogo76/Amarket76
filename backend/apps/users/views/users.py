"""
AES MARKET — Vues API : Profil utilisateur
"""
from django.contrib.auth import get_user_model
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.users.serializers import UserSerializer, UserPublicSerializer
from apps.listings.serializers import ListingListSerializer
from apps.listings.models import Listing

User = get_user_model()


class MeView(generics.RetrieveUpdateAPIView):
    """
    GET  /users/me/ → Voir son propre profil
    PATCH/PUT /users/me/ → Modifier son profil
    """
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user

    @extend_schema(summary='Mon profil', tags=['users'])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(summary='Modifier mon profil', tags=['users'])
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)


class PublicProfileView(generics.RetrieveAPIView):
    """
    GET /users/<id>/ → Profil public d'un vendeur
    """
    serializer_class = UserPublicSerializer
    permission_classes = [permissions.AllowAny]
    queryset = User.objects.filter(is_active=True)
    lookup_field = 'id'

    @extend_schema(summary='Profil public d\'un vendeur', tags=['users'])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


@extend_schema(summary='Annonces d\'un vendeur', tags=['users'])
@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def user_listings(request, id):
    """Liste les annonces actives d'un utilisateur."""
    try:
        user = User.objects.get(id=id, is_active=True)
    except User.DoesNotExist:
        return Response({'error': 'Utilisateur introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    listings = Listing.objects.filter(
        user=user,
        status=Listing.Status.ACTIVE,
        is_deleted=False,
    ).select_related('category').prefetch_related('images').order_by('-created_at')

    serializer = ListingListSerializer(listings, many=True, context={'request': request})
    return Response({
        'count': listings.count(),
        'results': serializer.data,
    })


@extend_schema(summary='Supprimer mon compte', tags=['users'])
@api_view(['DELETE'])
@permission_classes([permissions.IsAuthenticated])
def delete_account(request):
    """Désactive le compte de l'utilisateur connecté."""
    user = request.user
    user.is_active = False
    user.save(update_fields=['is_active'])
    return Response({'success': True, 'message': 'Compte désactivé avec succès.'})
