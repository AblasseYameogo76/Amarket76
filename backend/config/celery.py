"""
AES MARKET — Configuration Celery
"""
import os
from celery import Celery
from django.conf import settings

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('aes_market')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks(lambda: settings.INSTALLED_APPS)

# Tâches planifiées
app.conf.beat_schedule = {
    # Expirer les annonces périmées (tous les jours à minuit)
    'expire-old-listings': {
        'task': 'apps.listings.tasks.expire_old_listings',
        'schedule': 86400,  # 24h
    },
    # Nettoyer les tokens JWT expirés (chaque semaine)
    'clean-expired-tokens': {
        'task': 'apps.users.tasks.clean_expired_tokens',
        'schedule': 604800,  # 7 jours
    },
    # Envoyer les alertes de nouvelles annonces (toutes les heures)
    'send-listing-alerts': {
        'task': 'apps.notifications.tasks.send_listing_alerts',
        'schedule': 3600,  # 1h
    },
}

@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f'Request: {self.request!r}')
