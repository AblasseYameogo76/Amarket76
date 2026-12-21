"""
AES MARKET — Settings Production (Étape 10)
Hérite des settings de base et renforce la sécurité.
Usage : DJANGO_SETTINGS_MODULE=config.settings_production
"""
from .settings import *  # noqa

# ─── Sécurité renforcée ───────────────────────────────────────────────────────
DEBUG = False
ALLOWED_HOSTS = env.list('ALLOWED_HOSTS', default=['aesmarket.com', 'www.aesmarket.com'])

SECRET_KEY = env('SECRET_KEY')  # Obligatoire en production

# HTTPS
SECURE_SSL_REDIRECT             = True
SECURE_PROXY_SSL_HEADER         = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_HSTS_SECONDS             = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS  = True
SECURE_HSTS_PRELOAD             = True
SECURE_CONTENT_TYPE_NOSNIFF     = True
SECURE_BROWSER_XSS_FILTER       = True
SESSION_COOKIE_SECURE           = True
SESSION_COOKIE_HTTPONLY         = True
SESSION_COOKIE_SAMESITE         = 'Lax'
CSRF_COOKIE_SECURE              = True
CSRF_COOKIE_HTTPONLY            = True
X_FRAME_OPTIONS                 = 'DENY'

# ─── Middlewares supplémentaires ──────────────────────────────────────────────
MIDDLEWARE = [
    'apps.core.middleware.MaintenanceModeMiddleware',
    'apps.core.middleware.SecurityHeadersMiddleware',
    'apps.core.middleware.BotDetectionMiddleware',
    'apps.core.middleware.RequestLoggingMiddleware',
] + MIDDLEWARE  # Ajouter avant les middlewares Django

# ─── Base de données (pool de connexions en prod) ────────────────────────────
DATABASES['default'].update({
    'CONN_MAX_AGE': 600,
    'OPTIONS': {
        'connect_timeout': 10,
        'options': '-c statement_timeout=30000',  # 30s max par requête
    },
})

# ─── Cache Redis (TTL plus longs en prod) ────────────────────────────────────
CACHES['default']['TIMEOUT'] = 600  # 10 minutes

# ─── Médias : Cloudinary obligatoire ─────────────────────────────────────────
DEFAULT_FILE_STORAGE = 'cloudinary_storage.storage.MediaCloudinaryStorage'

# ─── Rate limiting plus strict en prod ───────────────────────────────────────
REST_FRAMEWORK['DEFAULT_THROTTLE_RATES'] = {
    'anon':            '60/hour',
    'user':            '500/hour',
    'login':           '10/hour',
    'register':        '5/hour',
    'create_listing':  '20/hour',
    'search':          '200/hour',
    'message':         '60/hour',
    'password_reset':  '5/hour',
    'upload':          '50/hour',
    'payment':         '10/hour',
}

# ─── Logging en production ────────────────────────────────────────────────────
LOGGING['handlers']['file']['filename'] = '/var/log/aes_market/app.log'
LOGGING['root']['level'] = 'WARNING'

# ─── Sentry (monitoring des erreurs) ─────────────────────────────────────────
SENTRY_DSN = env('SENTRY_DSN', default='')
if SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.django import DjangoIntegration
    from sentry_sdk.integrations.celery import CeleryIntegration
    from sentry_sdk.integrations.redis import RedisIntegration

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration(), CeleryIntegration(), RedisIntegration()],
        traces_sample_rate=0.1,
        send_default_pii=False,
        environment='production',
        release=env('APP_VERSION', default='1.0.0'),
    )

# ─── Email en production ──────────────────────────────────────────────────────
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
