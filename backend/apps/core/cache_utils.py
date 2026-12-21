"""
AES MARKET — Utilitaires de Cache (Étape 10)
Fonctions helper pour la mise en cache optimisée.
"""
from django.core.cache import cache
from functools import wraps
import hashlib
import json


def cache_key(*args, **kwargs) -> str:
    """Génère une clé de cache unique à partir des arguments."""
    data = json.dumps({'args': args, 'kwargs': kwargs}, sort_keys=True, default=str)
    return hashlib.md5(data.encode()).hexdigest()


def cached_response(timeout: int = 300, prefix: str = 'view'):
    """
    Décorateur pour mettre en cache la réponse d'une vue.
    Usage :
        @cached_response(timeout=600, prefix='listings')
        def my_view(request):
            ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(request, *args, **kwargs):
            # Ne pas cacher les requêtes authentifiées ou non-GET
            if request.method != 'GET' or request.user.is_authenticated:
                return func(request, *args, **kwargs)

            key = f'{prefix}_{cache_key(request.path, dict(request.GET))}'
            cached = cache.get(key)
            if cached is not None:
                from rest_framework.response import Response
                return Response(cached)

            response = func(request, *args, **kwargs)
            if hasattr(response, 'data') and response.status_code == 200:
                cache.set(key, response.data, timeout)
            return response
        return wrapper
    return decorator


def invalidate_listing_cache(listing_id: str = None):
    """Invalide les caches liés aux annonces."""
    keys = [
        'platform_stats',
        'popular_searches',
    ]
    if listing_id:
        keys.append(f'listing_{listing_id}')
    cache.delete_many(keys)


def invalidate_category_cache():
    """Invalide les caches des catégories."""
    cache.delete_many(['geo_countries', 'aes_categories'])
    # Supprimer tous les caches de villes
    for code in ['CI', 'SN', 'BJ', 'TG', 'BF', 'ML', 'GN', 'CM', 'GH', 'NG']:
        cache.delete(f'geo_cities_{code}__False')
        cache.delete(f'geo_cities_{code}__True')


def get_or_set_cache(key: str, func, timeout: int = 300):
    """
    Récupère depuis le cache ou exécute la fonction et met en cache.
    Usage :
        data = get_or_set_cache('my_key', lambda: expensive_query(), 600)
    """
    result = cache.get(key)
    if result is None:
        result = func()
        cache.set(key, result, timeout)
    return result
