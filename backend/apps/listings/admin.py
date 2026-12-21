"""AES MARKET — Administration : Annonces"""
from django.contrib import admin
from django.utils.html import format_html
from .models import Listing, ListingImage, ListingFavorite, ListingReport


class ListingImageInline(admin.TabularInline):
    model = ListingImage
    extra = 0
    readonly_fields = ['preview']
    fields = ['image', 'cloudinary_url', 'is_cover', 'order', 'preview']

    def preview(self, obj):
        url = obj.cloudinary_url or (obj.image.url if obj.image else None)
        if url:
            return format_html('<img src="{}" height="50" style="border-radius:4px"/>', url)
        return '—'
    preview.short_description = 'Aperçu'


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    inlines = [ListingImageInline]
    list_display = [
        'reference_number', 'title', 'user', 'category',
        'formatted_price', 'status', 'is_featured', 'city', 'views_count', 'created_at',
    ]
    list_filter = ['status', 'is_featured', 'is_urgent', 'category', 'country', 'transaction_type']
    search_fields = ['title', 'reference_number', 'user__email', 'city']
    readonly_fields = ['id', 'reference_number', 'views_count', 'favorites_count', 'created_at', 'updated_at']
    ordering = ['-created_at']
    date_hierarchy = 'created_at'
    list_editable = ['status', 'is_featured']

    fieldsets = (
        ('Informations principales', {'fields': (
            'id', 'reference_number', 'user', 'title', 'slug', 'description', 'category',
        )}),
        ('Prix', {'fields': ('price', 'currency', 'price_negotiable', 'price_on_request')}),
        ('Type & État', {'fields': ('transaction_type', 'condition')}),
        ('Localisation', {'fields': ('country', 'city', 'address', 'location')}),
        ('Statut & Boost', {'fields': ('status', 'rejection_reason', 'is_featured', 'is_urgent', 'is_top', 'boost_level', 'featured_until', 'expires_at')}),
        ('Contact', {'fields': ('contact_phone', 'contact_whatsapp', 'show_phone')}),
        ('Statistiques', {'fields': ('views_count', 'favorites_count', 'messages_count')}),
        ('Dates', {'fields': ('created_at', 'updated_at')}),
    )

    def formatted_price(self, obj):
        return obj.formatted_price
    formatted_price.short_description = 'Prix'


@admin.register(ListingReport)
class ListingReportAdmin(admin.ModelAdmin):
    list_display = ['listing', 'reporter', 'reason', 'is_resolved', 'created_at']
    list_filter = ['reason', 'is_resolved']
    list_editable = ['is_resolved']
    search_fields = ['listing__title', 'reporter__email']
