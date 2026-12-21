"""AES MARKET — Serializers Catégories"""
from rest_framework import serializers
from .models import Category


class CategoryChildSerializer(serializers.ModelSerializer):
    """Sous-catégorie (sans enfants pour éviter la récursion infinie)."""
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'icon', 'listing_count', 'order']


class CategorySerializer(serializers.ModelSerializer):
    """Catégorie avec ses sous-catégories directes."""
    children = CategoryChildSerializer(many=True, read_only=True)
    full_path = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id', 'name', 'slug', 'icon', 'image',
            'description', 'listing_count', 'order',
            'full_path', 'children',
        ]

    def get_full_path(self, obj):
        return obj.get_full_path()


class CategoryTreeSerializer(serializers.ModelSerializer):
    """Arbre complet des catégories (pour le menu de navigation)."""
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'icon', 'listing_count', 'order', 'children']

    def get_children(self, obj):
        # Seulement les enfants directs actifs
        children = obj.get_children().filter(is_active=True)
        return CategoryTreeSerializer(children, many=True).data
