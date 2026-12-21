"""AES MARKET — Administration : Catégories"""
from django.contrib import admin
from mptt.admin import DraggableMPTTAdmin
from .models import Category


@admin.register(Category)
class CategoryAdmin(DraggableMPTTAdmin):
    list_display = ['tree_actions', 'indented_title', 'slug', 'listing_count', 'is_active', 'order']
    list_display_links = ['indented_title']
    list_editable = ['is_active', 'order']
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ['name', 'slug']
    list_filter = ['is_active', 'level']
    mptt_level_indent = 20
