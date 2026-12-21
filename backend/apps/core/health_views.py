"""
AES MARKET — Endpoint Healthcheck (Étape 10)
Utilisé par Docker, Nginx, load balancers pour vérifier l'état de l'API.
"""
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET
from django.utils import timezone


@never_cache
@require_GET
def health_check(request):
    """
    GET /health/ → Vérification rapide de santé.
    Retourne 200 si tout est OK, 503 sinon.
    """
    checks = {}
    healthy = True

    # Base de données
    try:
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
        checks['database'] = 'ok'
    except Exception as e:
        checks['database'] = f'error: {str(e)[:50]}'
        healthy = False

    # Cache Redis
    try:
        from django.core.cache import cache
        cache.set('hc', '1', 5)
        assert cache.get('hc') == '1'
        checks['cache'] = 'ok'
    except Exception as e:
        checks['cache'] = f'error: {str(e)[:50]}'
        healthy = False

    status_code = 200 if healthy else 503
    return JsonResponse({
        'status':    'healthy' if healthy else 'unhealthy',
        'timestamp': timezone.now().isoformat(),
        'checks':    checks,
        'version':   '1.0.0',
    }, status=status_code)


@never_cache
@require_GET
def ping(request):
    """GET /ping/ → Réponse ultra-rapide pour vérifier que l'app tourne."""
    return JsonResponse({'pong': True, 'time': timezone.now().isoformat()})
