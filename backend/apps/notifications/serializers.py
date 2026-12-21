"""AES MARKET — Serializers Notifications (Étape 9)"""
from rest_framework import serializers
from .models import Notification, PushToken, CategorySubscription


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'notif_type', 'title', 'body', 'is_read', 'action_url', 'data', 'created_at']
        read_only_fields = fields


class PushTokenSerializer(serializers.ModelSerializer):
    class Meta:
        model = PushToken
        fields = ['id', 'token', 'platform']

    def validate_token(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError('Token invalide.')
        return value.strip()


class CategorySubscriptionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_icon = serializers.CharField(source='category.icon', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)

    class Meta:
        model = CategorySubscription
        fields = ['id', 'category', 'category_name', 'category_icon', 'category_slug',
                  'keywords', 'max_price', 'city', 'created_at']
        read_only_fields = ['id', 'created_at', 'category_name', 'category_icon', 'category_slug']
