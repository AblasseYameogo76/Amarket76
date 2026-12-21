"""
AES MARKET — Commande : Sauvegarde de la base de données
Usage : python manage.py backup_db
"""
import os
import subprocess
from datetime import datetime
from django.core.management.base import BaseCommand
from django.conf import settings


class Command(BaseCommand):
    help = 'Sauvegarde la base de données PostgreSQL'

    def add_arguments(self, parser):
        parser.add_argument('--output-dir', type=str, default='/backups', help='Dossier de destination')

    def handle(self, *args, **options):
        output_dir = options['output_dir']
        os.makedirs(output_dir, exist_ok=True)

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename  = f'aes_market_backup_{timestamp}.sql.gz'
        filepath  = os.path.join(output_dir, filename)

        db = settings.DATABASES['default']

        env = os.environ.copy()
        env['PGPASSWORD'] = db.get('PASSWORD', '')

        cmd = [
            'pg_dump',
            '-h', db.get('HOST', 'localhost'),
            '-p', str(db.get('PORT', 5432)),
            '-U', db.get('USER', 'postgres'),
            '-d', db.get('NAME', 'aes_market'),
            '--no-owner',
            '--no-acl',
        ]

        try:
            with open(filepath, 'wb') as f:
                dump    = subprocess.Popen(cmd, stdout=subprocess.PIPE, env=env)
                gzip    = subprocess.Popen(['gzip'], stdin=dump.stdout, stdout=f)
                dump.stdout.close()
                gzip.communicate()

            size = os.path.getsize(filepath) / (1024 * 1024)
            self.stdout.write(self.style.SUCCESS(
                f'✅ Backup créé : {filepath} ({size:.1f} Mo)'
            ))

            # Supprimer les backups de plus de 7 jours
            self._cleanup_old_backups(output_dir, max_days=7)

        except Exception as e:
            self.stderr.write(f'❌ Erreur lors du backup : {e}')

    def _cleanup_old_backups(self, directory, max_days):
        import time
        now = time.time()
        cutoff = now - (max_days * 86400)
        cleaned = 0
        for filename in os.listdir(directory):
            if filename.startswith('aes_market_backup_') and filename.endswith('.sql.gz'):
                filepath = os.path.join(directory, filename)
                if os.path.getmtime(filepath) < cutoff:
                    os.remove(filepath)
                    cleaned += 1
        if cleaned:
            self.stdout.write(f'🗑️  {cleaned} ancien(s) backup(s) supprimé(s)')
