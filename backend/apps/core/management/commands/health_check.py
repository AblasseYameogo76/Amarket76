"""
AES MARKET — Commande : Vérification de santé du système
Usage : python manage.py health_check
"""
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'Vérifie la santé de tous les composants du système'

    def handle(self, *args, **options):
        self.stdout.write('\n🏥 AES Market — Vérification système\n' + '─' * 40)
        all_ok = True

        # ── Base de données ──────────────────────────
        try:
            from django.db import connection
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1')
            self.stdout.write('  ✅ PostgreSQL       : OK')
        except Exception as e:
            self.stdout.write(f'  ❌ PostgreSQL       : ERREUR — {e}')
            all_ok = False

        # ── Redis ────────────────────────────────────
        try:
            from django.core.cache import cache
            cache.set('health_check', 'ok', 10)
            val = cache.get('health_check')
            assert val == 'ok'
            self.stdout.write('  ✅ Redis (cache)    : OK')
        except Exception as e:
            self.stdout.write(f'  ❌ Redis (cache)    : ERREUR — {e}')
            all_ok = False

        # ── Celery ───────────────────────────────────
        try:
            from config.celery import app
            result = app.control.ping(timeout=2)
            if result:
                self.stdout.write('  ✅ Celery           : OK')
            else:
                self.stdout.write('  ⚠️  Celery           : Aucun worker actif')
        except Exception as e:
            self.stdout.write(f'  ❌ Celery           : ERREUR — {e}')

        # ── Migrations ───────────────────────────────
        try:
            from django.db.migrations.executor import MigrationExecutor
            from django.db import connection
            executor = MigrationExecutor(connection)
            plan = executor.migration_plan(executor.loader.graph.leaf_nodes())
            if plan:
                self.stdout.write(f'  ⚠️  Migrations       : {len(plan)} migration(s) en attente')
            else:
                self.stdout.write('  ✅ Migrations       : À jour')
        except Exception as e:
            self.stdout.write(f'  ❌ Migrations       : ERREUR — {e}')
            all_ok = False

        # ── Données de base ──────────────────────────
        try:
            from apps.categories.models import Category
            cat_count = Category.objects.count()
            self.stdout.write(f'  ✅ Catégories       : {cat_count} créées')
        except Exception as e:
            self.stdout.write(f'  ❌ Catégories       : ERREUR — {e}')

        try:
            from apps.geo.models import Country
            country_count = Country.objects.count()
            self.stdout.write(f'  ✅ Pays             : {country_count} créés')
        except Exception as e:
            self.stdout.write(f'  ❌ Pays             : ERREUR — {e}')

        try:
            from apps.payments.models import PricingPlan
            plan_count = PricingPlan.objects.count()
            self.stdout.write(f'  ✅ Plans tarifaires : {plan_count} créés')
        except Exception as e:
            self.stdout.write(f'  ❌ Plans tarifaires : ERREUR — {e}')

        # ── Stats ────────────────────────────────────
        try:
            from apps.listings.models import Listing
            from django.contrib.auth import get_user_model
            User = get_user_model()
            self.stdout.write(f'\n  📊 Utilisateurs     : {User.objects.count()}')
            self.stdout.write(f'  📊 Annonces actives : {Listing.objects.filter(status="active").count()}')
        except Exception:
            pass

        # ── Résultat ─────────────────────────────────
        self.stdout.write('\n' + '─' * 40)
        if all_ok:
            self.stdout.write(self.style.SUCCESS('  🎉 Système OK — AES Market est opérationnel\n'))
        else:
            self.stdout.write(self.style.ERROR('  ⚠️  Des problèmes ont été détectés\n'))
