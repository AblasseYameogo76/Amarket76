"""AES MARKET — Administration : Notifications"""
from django.contrib import admin
from .models import Notification, PushToken, CategorySubscription


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display  = ['recipient', 'notif_type', 'title', 'is_read', 'created_at']
    list_filter   = ['notif_type', 'is_read', 'created_at']
    search_fields = ['recipient__email', 'title', 'body']
    readonly_fields = ['created_at']
    list_editable = ['is_read']


@admin.register(PushToken)
class PushTokenAdmin(admin.ModelAdmin):
    list_display  = ['user', 'platform', 'is_active', 'created_at']
    list_filter   = ['platform', 'is_active']
    search_fields = ['user__email']
    list_editable = ['is_active']


@admin.register(CategorySubscription)
class CategorySubscriptionAdmin(admin.ModelAdmin):
    list_display  = ['user', 'category', 'city', 'max_price', 'created_at']
    list_filter   = ['category']
    search_fields = ['user__email', 'category__name']
