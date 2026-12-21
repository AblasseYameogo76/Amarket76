"""AES MARKET — Administration : Messagerie"""
from django.contrib import admin
from .models import Conversation, Message


class MessageInline(admin.TabularInline):
    model = Message
    extra = 0
    readonly_fields = ['sender', 'message_type', 'content', 'is_read', 'created_at']
    fields = ['sender', 'message_type', 'content', 'is_read', 'created_at']
    ordering = ['created_at']


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    inlines = [MessageInline]
    list_display = [
        'id', 'listing', 'buyer', 'seller',
        'unread_count_buyer', 'unread_count_seller',
        'last_message_at', 'created_at',
    ]
    list_filter = ['created_at']
    search_fields = ['listing__title', 'buyer__email', 'seller__email']
    readonly_fields = ['created_at', 'updated_at', 'last_message_at']


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'conversation', 'sender', 'message_type',
        'content_preview', 'is_read', 'created_at',
    ]
    list_filter = ['message_type', 'is_read', 'created_at']
    search_fields = ['content', 'sender__email']
    readonly_fields = ['created_at', 'read_at']

    def content_preview(self, obj):
        return obj.content[:60] + '...' if len(obj.content) > 60 else obj.content
    content_preview.short_description = 'Message'
