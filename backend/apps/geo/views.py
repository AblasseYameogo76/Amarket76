"""
AES MARKET — Vues Géolocalisation (Étape 6)
Pays, villes, annonces proches, géocodage.
"""
from django.core.cache import cache
from django.db.models import Q, Count, F
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
import math

from .models import Country, City
from .serializers import CountrySerializer, CitySerializer


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calcule la distance en km entre deux coordonnées GPS."""
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) *
         math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


@api_view(['GET'])
@permission_classes([AllowAny])
def countries(request):
    """Liste des pays actifs avec leur préfixe et devise."""
    cache_key = 'geo_countries'
    data = cache.get(cache_key)
    if not data:
        qs = Country.objects.filter(is_active=True)
        data = CountrySerializer(qs, many=True).data
        cache.set(cache_key, data, 3600)  # Cache 1h
    return Response(data)


@api_view(['GET'])
@permission_classes([AllowAny])
def cities(request):
    """
    Liste des villes d'un pays.
    ?country=CI → villes de Côte d'Ivoire
    ?q=Abi → autocomplétion
    ?major=true → capitales et grandes villes seulement
    """
    country_code = request.query_params.get('country', 'CI')
    query        = request.query_params.get('q', '').strip()
    major_only   = request.query_params.get('major', 'false') == 'true'

    cache_key = f'geo_cities_{country_code}_{query}_{major_only}'
    data = cache.get(cache_key)
    if data:
        return Response(data)

    qs = City.objects.filter(country_id=country_code)
    if query:
        qs = qs.filter(name__icontains=query)
    if major_only:
        qs = qs.filter(is_major=True)

    qs = qs.order_by('-is_major', 'name')[:50]
    data = CitySerializer(qs, many=True).data
    cache.set(cache_key, data, 1800)  # Cache 30 min
    return Response(data)


@api_view(['GET'])
@permission_classes([AllowAny])
def nearby_listings(request):
    """
    Annonces proches d'une position GPS.
    ?lat=5.36&lng=-4.01&radius=20&category=vehicles
    Retourne les annonces dans le rayon (km) donné.
    """
    try:
        lat    = float(request.query_params.get('lat', 0))
        lng    = float(request.query_params.get('lng', 0))
        radius = float(request.query_params.get('radius', 20))  # km
    except ValueError:
        return Response(
            {'error': 'Paramètres lat/lng/radius invalides.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not (-90 <= lat <= 90) or not (-180 <= lng <= 180):
        return Response(
            {'error': 'Coordonnées GPS hors limites.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Filtre approximatif par bounding box (1° ≈ 111 km)
    delta = radius / 111.0
    from apps.listings.models import Listing
    qs = Listing.objects.filter(
        status='active',
        is_deleted=False,
        location__isnull=False,
    )

    category = request.query_params.get('category')
    if category:
        qs = qs.filter(category__slug=category)

    # Filtrer par bounding box via le champ location GIS
    # (nécessite PostGIS — fallback sur city si location non disponible)
    try:
        from django.contrib.gis.geos import Point
        from django.contrib.gis.measure import Distance
        point = Point(lng, lat, srid=4326)
        qs = qs.filter(location__distance_lte=(point, Distance(km=radius)))
    except Exception:
        # Fallback : recherche par ville la plus proche
        closest_city = _find_closest_city(lat, lng, radius)
        if closest_city:
            qs = qs.filter(city__icontains=closest_city)
        else:
            return Response({'results': [], 'count': 0, 'radius_km': radius})

    from apps.listings.serializers import ListingListSerializer
    serializer = ListingListSerializer(
        qs.select_related('user', 'category').prefetch_related('images')[:20],
        many=True,
        context={'request': request}
    )
    return Response({
        'results':   serializer.data,
        'count':     qs.count(),
        'radius_km': radius,
        'center':    {'lat': lat, 'lng': lng},
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def listings_on_map(request):
    """
    Points GPS des annonces actives pour affichage sur carte.
    ?category=vehicles&country=CI
    Retourne les coordonnées légères (pas les détails complets).
    """
    from apps.listings.models import Listing

    qs = Listing.objects.filter(
        status='active',
        is_deleted=False,
    ).select_related('category')

    country  = request.query_params.get('country')
    city     = request.query_params.get('city')
    category = request.query_params.get('category')

    if country:  qs = qs.filter(country=country)
    if city:     qs = qs.filter(city__icontains=city)
    if category: qs = qs.filter(category__slug=category)

    # Limiter à 200 points pour la carte
    qs = qs[:200]

    # Récupérer les villes avec leurs coords
    city_coords = {
        c.name.lower(): {'lat': c.latitude, 'lng': c.longitude}
        for c in City.objects.filter(latitude__isnull=False)
    }

    points = []
    for listing in qs:
        coords = city_coords.get(listing.city.lower())
        if coords:
            points.append({
                'id':    str(listing.id),
                'slug':  listing.slug,
                'title': listing.title[:60],
                'price': listing.formatted_price,
                'lat':   coords['lat'],
                'lng':   coords['lng'],
                'city':  listing.city,
                'category_icon': listing.category.icon if listing.category else '📦',
            })

    return Response({'points': points, 'count': len(points)})


@api_view(['GET'])
@permission_classes([AllowAny])
def geocode_city(request):
    """
    Retourne les coordonnées GPS d'une ville.
    ?name=Abidjan&country=CI
    """
    name    = request.query_params.get('name', '').strip()
    country = request.query_params.get('country', '')

    if not name:
        return Response({'error': 'Paramètre name requis.'}, status=400)

    qs = City.objects.filter(name__icontains=name)
    if country:
        qs = qs.filter(country_id=country)

    city = qs.first()
    if not city:
        return Response({'error': f'Ville "{name}" introuvable.'}, status=404)

    return Response({
        'name':    city.name,
        'country': city.country_id,
        'lat':     city.latitude,
        'lng':     city.longitude,
    })


def _find_closest_city(lat, lng, max_radius_km):
    """Trouve la ville la plus proche dans le rayon donné."""
    cities = City.objects.filter(latitude__isnull=False, longitude__isnull=False)
    closest = None
    min_dist = float('inf')
    for city in cities:
        dist = haversine_distance(lat, lng, city.latitude, city.longitude)
        if dist < min_dist and dist <= max_radius_km:
            min_dist = dist
            closest = city.name
    return closest
