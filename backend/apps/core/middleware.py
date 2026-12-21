"""
AES MARKET — Middlewares Sécurité (Étape 10)
"""
import logging
import time
from django.http import JsonResponse
from django.core.cache import cache
from django.conf import settings

logger = logging.getLogger('apps')


class SecurityHeadersMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response['X-Content-Type-Options'] = 'nosniff'
        response['X-Frame-Options']        = 'DENY'
        response['X-XSS-Protection']       = '1; mode=block'
        response['Referrer-Policy']        = 'strict-origin-when-cross-origin'
        if not settings.DEBUG:
            response['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload'
        return response


class RequestLoggingMiddleware:
    SLOW_THRESHOLD = 2.0

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start    = time.time()
        response = self.get_response(request)
        duration = time.time() - start
        if request.path.startswith('/api/'):
            level = logging.WARNING if duration > self.SLOW_THRESHOLD else logging.DEBUG
            logger.log(level, f'{request.method} {request.path} → {response.status_code} ({duration:.3f}s)')
        return response


class BotDetectionMiddleware:
    MAX_RPM       = 120
    BLOCK_SECS    = 3600

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        ip = self._get_ip(request)
        if cache.get(f'blocked_ip_{ip}'):
            return JsonResponse({'error': 'Accès temporairement bloqué.'}, status=429)
        key   = f'rpm_{ip}'
        count = cache.get(key, 0)
        cache.set(key, count + 1, 60)
        if count > self.MAX_RPM:
            cache.set(f'blocked_ip_{ip}', True, self.BLOCK_SECS)
            logger.warning(f'IP bloquée flood : {ip}')
            return JsonResponse({'error': 'Trop de requêtes.'}, status=429)
        return self.get_response(request)

    @staticmethod
    def _get_ip(request):
        fwd = request.META.get('HTTP_X_FORWARDED_FOR')
        return fwd.split(',')[0].strip() if fwd else request.META.get('REMOTE_ADDR', '0.0.0.0')


class MaintenanceModeMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if cache.get('maintenance_mode') and not request.path.startswith('/admin/'):
            return JsonResponse({'error': 'Maintenance en cours.', 'maintenance': True}, status=503)
        return self.get_response(request)
