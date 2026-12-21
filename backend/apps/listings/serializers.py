"""
AES MARKET — Serializers Annonces (Étape 3 enrichi)
Validation complète, upload images, attributs dynamiques.
"""
from rest_framework import serializers
from django.utils.text import slugify
import shortuuid

from .models import Listing, ListingImage, ListingVideo, ListingAttribute, ListingFavorite
from .validators import validate_image_size, validate_image_extension, validate_listing_images_count
from apps.users.serializers import UserMinimalSerializer
from apps.categories.serializers import CategorySerializer


# ─── Images ───────────────────────────────────────────────────────────────────

class ListingImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ListingImage
        fields = ['id', 'image', 'cloudinary_url', 'url', 'is_cover', 'order', 'alt_text']
        read_only_fields = ['id', 'url']

    def get_url(self, obj):
        if obj.cloudinary_url:
            return obj.cloudinary_url
        request = self.context.get('request')
        if request and obj.image:
            return request.build_absolute_uri(obj.image.url)
        return None

    def validate_image(self, value):
        validate_image_size(value)
        validate_image_extension(value)
        return value


class ListingImageUploadSerializer(serializers.Serializer):
    """Utilisé pour l'upload d'une image seule."""
    image = serializers.ImageField()
    is_cover = serializers.BooleanField(default=False)
    order = serializers.IntegerField(default=0)
    alt_text = serializers.CharField(max_length=200, required=False, allow_blank=True)

    def validate_image(self, value):
        validate_image_size(value)
        validate_image_extension(value)
        return value


# ─── Attributs ────────────────────────────────────────────────────────────────

class ListingAttributeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingAttribute
        fields = ['id', 'name', 'value', 'unit']
        read_only_fields = ['id']

    def validate_name(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Le nom de l'attribut est trop court.")
        return value.strip()

    def validate_value(self, value):
        if len(value.strip()) < 1:
            raise serializers.ValidationError("La valeur de l'attribut ne peut pas être vide.")
        return value.strip()


# ─── Liste (léger) ────────────────────────────────────────────────────────────

class ListingListSerializer(serializers.ModelSerializer):
    """Serializer léger pour les listes et grilles d'annonces."""
    cover_image     = serializers.SerializerMethodField()
    seller          = UserMinimalSerializer(source='user', read_only=True)
    category_name   = serializers.CharField(source='category.name', read_only=True)
    category_icon   = serializers.CharField(source='category.icon', read_only=True)
    formatted_price = serializers.ReadOnlyField()

    class Meta:
        model = Listing
        fields = [
            'id', 'title', 'slug', 'cover_image', 'formatted_price',
            'price', 'currency', 'price_negotiable', 'price_on_request',
            'city', 'country', 'category_name', 'category_icon',
            'is_featured', 'is_urgent', 'is_top', 'condition',
            'transaction_type', 'views_count', 'favorites_count',
            'seller', 'created_at', 'status', 'reference_number',
        ]

    def get_cover_image(self, obj):
        cover = obj.images.filter(is_cover=True).first() or obj.images.first()
        if cover:
            if cover.cloudinary_url:
                return cover.cloudinary_url
            request = self.context.get('request')
            if request and cover.image:
                return request.build_absolute_uri(cover.image.url)
        return None


# ─── Détail (complet) ─────────────────────────────────────────────────────────

class ListingDetailSerializer(serializers.ModelSerializer):
    """Serializer complet pour la page détail."""
    images          = ListingImageSerializer(many=True, read_only=True)
    attributes      = ListingAttributeSerializer(many=True, read_only=True)
    seller          = UserMinimalSerializer(source='user', read_only=True)
    category        = CategorySerializer(read_only=True)
    formatted_price = serializers.ReadOnlyField()
    is_favorited    = serializers.SerializerMethodField()
    images_count    = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            'id', 'title', 'slug', 'description', 'reference_number',
            'seller', 'category',
            'price', 'currency', 'price_negotiable', 'price_on_request', 'formatted_price',
            'transaction_type', 'condition',
            'city', 'country', 'address',
            'status', 'is_featured', 'is_urgent', 'is_top', 'boost_level',
            'contact_phone', 'contact_whatsapp', 'show_phone',
            'views_count', 'favorites_count', 'messages_count',
            'images', 'images_count', 'attributes',
            'is_favorited', 'expires_at', 'created_at', 'updated_at',
        ]

    def get_is_favorited(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return ListingFavorite.objects.filter(user=request.user, listing=obj).exists()
        return False

    def get_images_count(self, obj):
        return obj.images.count()


# ─── Création / Modification ──────────────────────────────────────────────────

class ListingCreateSerializer(serializers.ModelSerializer):
    """Création d'une annonce avec validation complète."""
    attributes = ListingAttributeSerializer(many=True, required=False)

    class Meta:
        model = Listing
        fields = [
            'title', 'description', 'category',
            'price', 'currency', 'price_negotiable', 'price_on_request',
            'transaction_type', 'condition',
            'city', 'country', 'address',
            'contact_phone', 'contact_whatsapp', 'show_phone',
            'attributes',
        ]

    def validate_title(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError(
                "Le titre doit contenir au moins 10 caractères."
            )
        if len(value) > 150:
            raise serializers.ValidationError(
                "Le titre ne peut pas dépasser 150 caractères."
            )
        return value

    def validate_description(self, value):
        value = value.strip()
        if len(value) < 20:
            raise serializers.ValidationError(
                "La description doit contenir au moins 20 caractères."
            )
        return value

    def validate_price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Le prix ne peut pas être négatif.")
        return value

    def validate(self, attrs):
        # Si pas prix sur demande et pas don, le prix est recommandé
        transaction_type = attrs.get('transaction_type', 'sell')
        price_on_request = attrs.get('price_on_request', False)
        price = attrs.get('price')

        if transaction_type not in ('give',) and not price_on_request and price is None:
            raise serializers.ValidationError({
                'price': "Indiquez un prix ou cochez « Prix sur demande »."
            })
        return attrs

    def create(self, validated_data):
        attributes_data = validated_data.pop('attributes', [])
        user = self.context['request'].user

        # Slug unique
        base_slug = slugify(validated_data['title'])
        suffix = shortuuid.ShortUUID().random(length=6).lower()
        validated_data['slug'] = f'{base_slug}-{suffix}'

        listing = Listing.objects.create(user=user, **validated_data)

        for attr in attributes_data:
            ListingAttribute.objects.create(listing=listing, **attr)

        return listing

    def update(self, instance, validated_data):
        attributes_data = validated_data.pop('attributes', None)
        instance = super().update(instance, validated_data)

        if attributes_data is not None:
            instance.attributes.all().delete()
            for attr in attributes_data:
                ListingAttribute.objects.create(listing=instance, **attr)

        return instance


class ListingUpdateStatusSerializer(serializers.Serializer):
    """Pour changer le statut (pause, réactiver, marquer comme vendu)."""
    status = serializers.ChoiceField(choices=[
        ('active', 'Active'),
        ('paused', 'En pause'),
        ('sold', 'Vendu'),
    ])
