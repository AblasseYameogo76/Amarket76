"""AES MARKET — Vues Catégories"""
from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page
from drf_spectacular.utils import extend_schema

from .models import Category
from .serializers import CategorySerializer, CategoryTreeSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Liste et détail des catégories.
    Résultats mis en cache 15 minutes (données rarement modifiées).
    """
    queryset = Category.objects.filter(is_active=True, parent=None)
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action == 'tree':
            return CategoryTreeSerializer
        return CategorySerializer

    @extend_schema(summary='Liste des catégories principales', tags=['categories'])
    @method_decorator(cache_page(60 * 15))  # Cache 15 min
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(summary='Détail d\'une catégorie', tags=['categories'])
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(summary='Arbre complet des catégories', tags=['categories'])
    @action(detail=False, methods=['get'])
    @method_decorator(cache_page(60 * 15))
    def tree(self, request):
        """Retourne l'arbre complet catégorie/sous-catégories."""
        roots = Category.objects.filter(
            parent=None, is_active=True
        ).prefetch_related('children')
        serializer = CategoryTreeSerializer(roots, many=True)
        return Response(serializer.data)
