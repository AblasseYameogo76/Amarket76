"""AES MARKET — URLs Géolocalisation (Étape 6)"""
from django.urls import path
from .views import countries, cities, nearby_listings, listings_on_map, geocode_city

urlpatterns = [
    path('countries/',      countries,       name='geo-countries'),
    path('cities/',         cities,          name='geo-cities'),
    path('nearby/',         nearby_listings, name='geo-nearby'),
    path('map-points/',     listings_on_map, name='geo-map-points'),
    path('geocode/',        geocode_city,    name='geo-geocode'),
]
