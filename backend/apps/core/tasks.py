"""
AES MARKET — Tâches de maintenance (Étape 10)
Sauvegarde DB, nettoyage, optimisations planifiées.
"""
import logging
import subprocess
from celery import shared_task
from django.utils import timezone
from django.conf import settings

logger = logging.getLogger('apps.core')


@shared_task
def backup_database():
    """
    Sauvegarde automatique quotidienne de PostgreSQL.
    Stocke le dump dans /backups/ avec horodatage.
    """
    timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
    filename  = f'/backups/aes_market_{timestamp}.sql'

    try:
        import os
        os.makedirs('/backups', exist_ok=True)

        db = settings.DATABASES['default']
        env = {
            'PGPASSWORD': db['PASSWORD'],
            'PATH': '/usr/bin:/bin',
        }
        result = subprocess.run([
            'pg_dump',
            '-h', db['HOST'],
            '-p', str(db['PORT']),
            '-U', db['USER'],
            '-d', db['NAME'],
            '-f', filename,
            '--no-password',
        ], env={**env}, capture_output=True, text=True, timeout=300)

        if result.returncode == 0:
            logger.info(f'Backup réussi : {filename}')
            # Supprimer les backups de plus de 7 jours
            _cleanup_old_backups('/backups/', max_days=7)
            return {'success': True, 'file': filename}
        else:
            logger.error(f'Backup échoué : {result.stderr}')
            return {'success': False, 'error': result.stderr}

    except Exception as e:
        logger.error(f'Backup exception : {e}')
        return {'success': False, 'error': str(e)}


def _cleanup_old_backups(backup_dir: str, max_days: int = 7):
    """Supprime les fichiers de backup plus anciens que max_days."""
    import os
    from datetime import timedelta

    cutoff = timezone.now() - timedelta(days=max_days)
    deleted = 0
    for filename in os.listdir(backup_dir):
        filepath = os.path.join(backup_dir, filename)
        if os.path.isfile(filepath):
            mtime = timezone.datetime.fromtimestamp(
                os.path.getmtime(filepath),
                tz=timezone.get_current_timezone()
            )
            if mtime < cutoff:
                os.remove(filepath)
                deleted += 1
    if deleted:
        logger.info(f'Backups supprimés : {deleted}')


@shared_task
def cleanup_expired_tokens():
    """Nettoie les tokens JWT et OTP expirés."""
    from apps.users.models import UserVerification

    deleted, _ = UserVerification.objects.filter(
        expires_at__lt=timezone.now()
    ).delete()

    logger.info(f'Tokens expirés supprimés : {deleted}')
    return deleted


@shared_task
def cleanup_old_notifications():
    """Supprime les notifications lues de plus de 30 jours."""
    from apps.notifications.models import Notification
    from datetime import timedelta

    cutoff = timezone.now() - timedelta(days=30)
    deleted, _ = Notification.objects.filter(
        is_read=True,
        created_at__lt=cutoff,
    ).delete()

    logger.info(f'Notifications supprimées : {deleted}')
    return deleted


@shared_task
def warm_cache():
    """
    Pré-charge le cache Redis avec les données fréquemment accédées.
    Exécuté au démarrage et toutes les 6 heures.
    """
    from django.core.cache import cache
    from apps.categories.models import Category
    from apps.categories.serializers import CategoryTreeSerializer

    try:
        # Cache des catégories
        roots = Category.objects.filter(parent=None, is_active=True).prefetch_related('children')
        data  = CategoryTreeSerializer(roots, many=True).data
        cache.set('categories_tree', data, 3600)

        logger.info(f'Cache préchauffé : {len(data)} catégories')
        return {'categories': len(data)}
    except Exception as e:
        logger.error(f'Erreur warm_cache : {e}')
        return {}
