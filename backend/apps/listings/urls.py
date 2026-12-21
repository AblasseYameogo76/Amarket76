"""AES MARKET — URLs Annonces + Recherche + Admin (Étape 8)"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ListingViewSet
from .search_views import (
    search_suggestions, search_stats, price_range, popular_searches,
)
from .admin_views import (
    admin_dashboard, admin_pending_listings,
    admin_approve_listing, admin_reject_listing, admin_delete_listing,
    admin_reports, admin_resolve_report,
)

router = DefaultRouter()
router.register(r'', ListingViewSet, basename='listing')

urlpatterns = [
    # Recherche
    path('search/suggestions/', search_suggestions, name='search-suggestions'),
    path('search/stats/',        search_stats,       name='search-stats'),
    path('search/price-range/',  price_range,        name='search-price-range'),
    path('search/popular/',      popular_searches,   name='search-popular'),

    # Administration
    path('admin/dashboard/',                         admin_dashboard,        name='admin-dashboard'),
    path('admin/pending/',                           admin_pending_listings, name='admin-pending'),
    path('admin/<uuid:listing_id>/approve/',         admin_approve_listing,  name='admin-approve'),
    path('admin/<uuid:listing_id>/reject/',          admin_reject_listing,   name='admin-reject'),
    path('admin/<uuid:listing_id>/delete/',          admin_delete_listing,   name='admin-delete'),
    path('admin/reports/',                           admin_reports,          name='admin-reports'),
    path('admin/reports/<int:report_id>/resolve/',   admin_resolve_report,   name='admin-resolve-report'),

    # CRUD annonces
    path('', include(router.urls)),
]
