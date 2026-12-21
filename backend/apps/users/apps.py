from django.apps import AppConfig


class UsersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.users'
    verbose_name = 'Utilisateurs'

    def ready(self):
        # Connecter les signaux au démarrage
        import apps.users.signals  # noqa
