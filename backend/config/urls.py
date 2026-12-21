"""
AES MARKET — Configuration des URLs
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerUIView, SpectacularRedocView
from apps.core.health_views import health_check, ping

API_V1 = 'api/v1/'

urlpatterns = [
    # ── Santé système ──────────────────────────
    path('health/', health_check, name='health-check'),
    path('ping/',   ping,         name='ping'),

    # ── Admin ─────────────────────────────────
    path('admin/', admin.site.urls),

    # ── Documentation API ─────────────────────
    path(f'{API_V1}schema/', SpectacularAPIView.as_view(), name='schema'),
    path(f'{API_V1}docs/', SpectacularSwaggerUIView.as_view(url_name='schema'), name='swagger-ui'),
    path(f'{API_V1}redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # ── Auth ──────────────────────────────────
    path(f'{API_V1}auth/', include('apps.users.urls.auth')),

    # ── Applications ──────────────────────────
    path(f'{API_V1}users/', include('apps.users.urls.users')),
    path(f'{API_V1}categories/', include('apps.categories.urls')),
    path(f'{API_V1}listings/', include('apps.listings.urls')),
    path(f'{API_V1}messages/', include('apps.messaging.urls')),
    path(f'{API_V1}payments/', include('apps.payments.urls')),
    path(f'{API_V1}notifications/', include('apps.notifications.urls')),
    path(f'{API_V1}geo/', include('apps.geo.urls')),
]

# Fichiers médias en développement
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# Configuration du titre admin
admin.site.site_header = 'AES Market Administration'
admin.site.site_title = 'AES Market'
admin.site.index_title = 'Tableau de bord'
