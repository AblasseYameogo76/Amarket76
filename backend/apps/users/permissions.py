"""
AES MARKET — Permissions utilisateurs
Gestion fine des droits d'accès par rôle et état du compte.
"""
from rest_framework import permissions


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Autorise uniquement le propriétaire du compte ou un admin.
    Utilisé pour modifier / supprimer un profil.
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj == request.user or request.user.is_staff


class IsEmailVerified(permissions.BasePermission):
    """
    Bloque l'accès si l'email n'est pas encore vérifié.
    Utilisé pour publier des annonces ou envoyer des messages.
    """
    message = "Veuillez vérifier votre adresse email avant de continuer."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.email_verified
        )


class IsActiveUser(permissions.BasePermission):
    """
    Bloque les comptes suspendus ou bannis.
    """
    message = "Votre compte est suspendu ou banni. Contactez le support."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.status == 'active'
        )


class IsPremiumUser(permissions.BasePermission):
    """
    Réservé aux utilisateurs premium actifs.
    """
    message = "Cette fonctionnalité est réservée aux membres Premium."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_premium_active
        )


class IsAdminUser(permissions.BasePermission):
    """
    Réservé aux membres du staff Django.
    """
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
        )


class IsVerifiedAndActive(permissions.BasePermission):
    """
    Combinaison : email vérifié + compte actif.
    La plus utilisée pour les actions sensibles.
    """
    message = "Compte non vérifié ou inactif."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.email_verified
            and request.user.status == 'active'
        )
