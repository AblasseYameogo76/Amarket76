"""Settings de test local (Termux) : SQLite, sans Redis, sans PostGIS."""
from .settings import *  # noqa

DEBUG = True
ALLOWED_HOSTS = ['*']

_retire = {
    'django.contrib.gis', 'cloudinary', 'cloudinary_storage',
    'allauth', 'allauth.account', 'allauth.socialaccount',
    'dj_rest_auth', 'dj_rest_auth.registration',
    'django_celery_beat', 'django_celery_results',
}
INSTALLED_APPS = [a for a in INSTALLED_APPS if a not in _retire]
MIDDLEWARE = [m for m in MIDDLEWARE if 'allauth' not in m]

DATABASES = {'default': {
    'ENGINE': 'django.db.backends.sqlite3',
    'NAME': BASE_DIR / 'db.sqlite3',
}}
CACHES = {'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}}
SESSION_ENGINE = 'django.contrib.sessions.backends.db'
CHANNEL_LAYERS = {'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}}

# Celery exécuté sur place (pas de broker) ; les codes OTP s'affichent dans le terminal
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = False
CELERY_BROKER_URL = 'memory://'
CELERY_RESULT_BACKEND = 'cache+memory://'
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

STATICFILES_STORAGE = 'django.contrib.staticfiles.storage.StaticFilesStorage'
DEFAULT_FILE_STORAGE = 'django.core.files.storage.FileSystemStorage'
