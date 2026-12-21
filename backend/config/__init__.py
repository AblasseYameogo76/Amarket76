# Ce fichier garantit que Celery est chargé quand Django démarre,
# ce qui permet aux décorateurs @shared_task de fonctionner correctement.
from .celery import app as celery_app

__all__ = ('celery_app',)
