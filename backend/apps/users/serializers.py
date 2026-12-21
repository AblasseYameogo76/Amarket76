"""
AES MARKET — Serializers Utilisateurs & Auth
"""
from django.contrib.auth import get_user_model
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import UserProfile, UserVerification

User = get_user_model()


# ─────────────────────────────────────────────
# JWT Token personnalisé
# ─────────────────────────────────────────────
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Ajoute des données utilisateur dans le token JWT."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Données custom dans le payload JWT
        token['email'] = user.email
        token['full_name'] = user.get_full_name()
        token['account_type'] = user.account_type
        token['is_premium'] = user.is_premium_active
        token['is_verified'] = user.email_verified
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        # Ajouter les infos utilisateur dans la réponse
        data['user'] = UserMinimalSerializer(self.user).data
        return data


# ─────────────────────────────────────────────
# Serializers Utilisateurs
# ─────────────────────────────────────────────
class UserMinimalSerializer(serializers.ModelSerializer):
    """Serializer minimaliste (pour les tokens, listes annonces)."""

    full_name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'full_name', 'avatar_url', 'is_premium', 'account_type', 'city', 'rating']

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_avatar_url(self, obj):
        if obj.avatar:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.avatar.url)
        return None


class UserProfileSerializer(serializers.ModelSerializer):
    """Profil étendu (company info)."""

    class Meta:
        model = UserProfile
        fields = ['company_name', 'company_description', 'website', 'facebook', 'whatsapp', 'show_phone', 'show_email']


class UserSerializer(serializers.ModelSerializer):
    """Serializer complet — utilisé pour voir/modifier son profil."""

    profile = UserProfileSerializer(required=False)
    full_name = serializers.SerializerMethodField(read_only=True)
    is_premium_active = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name', 'username',
            'phone', 'avatar', 'bio', 'account_type', 'country', 'city', 'address',
            'email_verified', 'phone_verified', 'identity_verified',
            'is_premium', 'is_premium_active', 'premium_expires_at',
            'total_listings', 'total_sales', 'rating', 'rating_count',
            'last_seen', 'status', 'created_at', 'profile',
        ]
        read_only_fields = [
            'id', 'email', 'email_verified', 'phone_verified', 'identity_verified',
            'is_premium', 'premium_expires_at', 'total_listings', 'total_sales',
            'rating', 'rating_count', 'status', 'created_at',
        ]

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_is_premium_active(self, obj):
        return obj.is_premium_active

    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', None)
        instance = super().update(instance, validated_data)
        if profile_data:
            UserProfile.objects.update_or_create(user=instance, defaults=profile_data)
        return instance


class UserPublicSerializer(serializers.ModelSerializer):
    """Vue publique d'un profil (pour les visiteurs)."""

    full_name = serializers.SerializerMethodField()
    profile = UserProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'full_name', 'avatar', 'account_type', 'city', 'country',
            'rating', 'rating_count', 'total_listings', 'total_sales',
            'is_premium', 'identity_verified', 'phone_verified',
            'last_seen', 'created_at', 'profile',
        ]

    def get_full_name(self, obj):
        return obj.get_full_name()


# ─────────────────────────────────────────────
# Inscription
# ─────────────────────────────────────────────
class RegisterSerializer(serializers.ModelSerializer):
    """Inscription d'un nouvel utilisateur."""

    password = serializers.CharField(
        write_only=True, min_length=8,
        style={'input_type': 'password'},
        help_text='Minimum 8 caractères'
    )
    password_confirm = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'}
    )

    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'phone', 'password', 'password_confirm', 'account_type']

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(_('Cet email est déjà utilisé.'))
        return value.lower()

    def validate(self, attrs):
        if attrs['password'] != attrs.pop('password_confirm'):
            raise serializers.ValidationError({'password_confirm': _('Les mots de passe ne correspondent pas.')})
        return attrs

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user


# ─────────────────────────────────────────────
# Changement / Réinitialisation de mot de passe
# ─────────────────────────────────────────────
class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    new_password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': _('Les mots de passe ne correspondent pas.')})
        return attrs

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError(_('Mot de passe actuel incorrect.'))
        return value


class RequestPasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.UUIDField()
    code = serializers.CharField(max_length=6)
    new_password = serializers.CharField(min_length=8)
    new_password_confirm = serializers.CharField()

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': _('Les mots de passe ne correspondent pas.')})
        return attrs


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.UUIDField()
    code = serializers.CharField(max_length=6)
