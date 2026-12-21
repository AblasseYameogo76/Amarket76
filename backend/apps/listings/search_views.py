"""
AES MARKET — Vues de recherche avancée (Étape 4)
Recherche instantanée, suggestions, statistiques.
"""
from django.db.models import Q, Count, Min, Max, Avg
from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status

from .models import Listing
from .serializers import ListingListSerializer
from apps.categories.models import Category


@api_view(['GET'])
@permission_classes([AllowAny])
def search_suggestions(request):
    """
    Recherche instantanée (autocomplete).
    Retourne des suggestions de titres, villes et catégories.
    Utilisé pour la barre de recherche en temps réel.
    """
    query = request.query_params.get('q', '').strip()

    if len(query) < 2:
        return Response({'suggestions': []})

    cache_key = f'search_suggestions_{query.lower()[:50]}'
    cached = cache.get(cache_key)
    if cached:
        return Response({'suggestions': cached})

    suggestions = []

    # Titres d'annonces correspondants
    listings = Listing.objects.filter(
        title__icontains=query,
        status=Listing.Status.ACTIVE,
        is_deleted=False,
    ).values('title', 'category__name', 'category__slug')[:5]

    for l in listings:
        suggestions.append({
            'type': 'listing',
            'label': l['title'],
            'sublabel': l['category__name'],
            'url': f"/annonces?q={l['title']}",
        })

    # Catégories correspondantes
    categories = Category.objects.filter(
        name__icontains=query,
        is_active=True,
    ).values('name', 'slug', 'icon')[:3]

    for cat in categories:
        suggestions.append({
            'type': 'category',
            'label': f"{cat['icon']} {cat['name']}",
            'sublabel': 'Catégorie',
            'url': f"/categorie/{cat['slug']}",
        })

    # Villes correspondantes
    cities = Listing.objects.filter(
        city__icontains=query,
        status=Listing.Status.ACTIVE,
        is_deleted=False,
    ).values_list('city', flat=True).distinct()[:3]

    for city in cities:
        suggestions.append({
            'type': 'city',
            'label': f"📍 {city}",
            'sublabel': 'Ville',
            'url': f"/annonces?city={city}",
        })

    # Mettre en cache 2 minutes
    cache.set(cache_key, suggestions, 120)

    return Response({'suggestions': suggestions})


@api_view(['GET'])
@permission_classes([AllowAny])
def search_stats(request):
    """
    Statistiques de la plateforme pour la page d'accueil.
    Retourne : total annonces, villes, catégories actives, etc.
    """
    cache_key = 'platform_stats'
    cached = cache.get(cache_key)
    if cached:
        return Response(cached)

    total_listings = Listing.objects.filter(
        status=Listing.Status.ACTIVE, is_deleted=False
    ).count()

    total_cities = Listing.objects.filter(
        status=Listing.Status.ACTIVE, is_deleted=False
    ).values('city').distinct().count()

    total_categories = Category.objects.filter(
        is_active=True, parent=None
    ).count()

    # Top catégories par nombre d'annonces
    top_categories = list(
        Category.objects.filter(is_active=True)
        .order_by('-listing_count')
        .values('name', 'slug', 'icon', 'listing_count')[:8]
    )

    # Top villes
    top_cities = list(
        Listing.objects.filter(status=Listing.Status.ACTIVE, is_deleted=False)
        .values('city', 'country')
        .annotate(count=Count('id'))
        .order_by('-count')[:10]
    )

    data = {
        'total_listings': total_listings,
        'total_cities': total_cities,
        'total_categories': total_categories,
        'top_categories': top_categories,
        'top_cities': top_cities,
    }

    # Cache 10 minutes
    cache.set(cache_key, data, 600)

    return Response(data)


@api_view(['GET'])
@permission_classes([AllowAny])
def price_range(request):
    """
    Retourne le min/max des prix pour une catégorie ou une recherche.
    Utilisé pour initialiser le slider de prix dans les filtres.
    """
    category_slug = request.query_params.get('category')
    city = request.query_params.get('city')

    qs = Listing.objects.filter(
        status=Listing.Status.ACTIVE,
        is_deleted=False,
        price__isnull=False,
        price__gt=0,
    )

    if category_slug:
        qs = qs.filter(category__slug=category_slug)
    if city:
        qs = qs.filter(city__icontains=city)

    result = qs.aggregate(
        min_price=Min('price'),
        max_price=Max('price'),
        avg_price=Avg('price'),
    )

    return Response({
        'min_price': float(result['min_price'] or 0),
        'max_price': float(result['max_price'] or 0),
        'avg_price': round(float(result['avg_price'] or 0)),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def popular_searches(request):
    """
    Retourne les recherches et catégories populaires du moment.
    """
    cache_key = 'popular_searches'
    cached = cache.get(cache_key)
    if cached:
        return Response(cached)

    # Catégories avec le plus d'annonces actives
    popular_categories = list(
        Category.objects.filter(is_active=True, level=0)
        .order_by('-listing_count')
        .values('name', 'slug', 'icon', 'listing_count')[:8]
    )

    # Villes les plus actives
    popular_cities = list(
        Listing.objects.filter(status=Listing.Status.ACTIVE, is_deleted=False)
        .values('city')
        .annotate(count=Count('id'))
        .order_by('-count')
        .values('city', 'count')[:6]
    )

    # Mots-clés populaires (statiques pour l'instant, dynamiques en étape 10)
    trending_keywords = [
        'iPhone', 'Toyota', 'Appartement', 'MacBook',
        'Samsung', 'Moto', 'Terrain', 'Emploi',
    ]

    data = {
        'popular_categories': popular_categories,
        'popular_cities': popular_cities,
        'trending_keywords': trending_keywords,
    }

    cache.set(cache_key, data, 300)  # Cache 5 minutes

    return Response(data)
