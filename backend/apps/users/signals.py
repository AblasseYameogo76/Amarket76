"""
AES MARKET — Signaux utilisateurs
Crée automatiquement un UserProfile à l'inscription.
"""
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth import get_user_model

User = get_user_model()


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Crée le profil étendu dès qu'un utilisateur est créé."""
    if created:
        from apps.users.models import UserProfile
        UserProfile.objects.get_or_create(user=instance)


@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """Sauvegarde le profil si l'utilisateur est modifié."""
    if hasattr(instance, 'profile'):
        instance.profile.save()
