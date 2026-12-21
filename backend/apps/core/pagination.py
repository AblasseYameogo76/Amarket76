"""
AES MARKET — Utilitaires API : pagination, exceptions, permissions
"""
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import exception_handler
from rest_framework import status, permissions


# ─────────────────────────────────────────────
# Pagination
# ─────────────────────────────────────────────
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response({
            'pagination': {
                'count': self.page.paginator.count,
                'total_pages': self.page.paginator.num_pages,
                'current_page': self.page.number,
                'next': self.get_next_link(),
                'previous': self.get_previous_link(),
            },
            'results': data,
        })

    def get_paginated_response_schema(self, schema):
        return {
            'type': 'object',
            'properties': {
                'pagination': {
                    'type': 'object',
                    'properties': {
                        'count': {'type': 'integer'},
                        'total_pages': {'type': 'integer'},
                        'current_page': {'type': 'integer'},
                        'next': {'type': 'string', 'nullable': True},
                        'previous': {'type': 'string', 'nullable': True},
                    },
                },
                'results': schema,
            },
        }


class SmallResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


# ─────────────────────────────────────────────
# Gestion des exceptions
# ─────────────────────────────────────────────
def custom_exception_handler(exc, context):
    """Handler d'exceptions unifié retournant une réponse cohérente."""
    response = exception_handler(exc, context)

    if response is not None:
        error_data = {
            'success': False,
            'status_code': response.status_code,
            'errors': response.data,
        }

        # Ajouter un message lisible selon le code HTTP
        messages = {
            400: 'Données invalides.',
            401: 'Authentification requise.',
            403: 'Accès refusé.',
            404: 'Ressource introuvable.',
            405: 'Méthode non autorisée.',
            429: 'Trop de requêtes. Réessayez plus tard.',
            500: 'Erreur interne du serveur.',
        }
        error_data['message'] = messages.get(response.status_code, 'Une erreur est survenue.')
        response.data = error_data

    return response


# ─────────────────────────────────────────────
# Permissions personnalisées
# ─────────────────────────────────────────────
class IsOwnerOrReadOnly(permissions.BasePermission):
    """Lecture publique, modification uniquement par le propriétaire."""

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        owner = getattr(obj, 'user', getattr(obj, 'owner', None))
        return owner == request.user


class IsOwner(permissions.BasePermission):
    """Accès exclusif au propriétaire."""

    def has_object_permission(self, request, view, obj):
        owner = getattr(obj, 'user', getattr(obj, 'owner', None))
        return owner == request.user


class IsVerifiedUser(permissions.BasePermission):
    """Utilisateur avec email vérifié."""
    message = 'Veuillez vérifier votre email avant de continuer.'

    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.email_verified
        )


class IsAdminOrReadOnly(permissions.BasePermission):
    """Lecture publique, modification uniquement par les admins."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_staff
