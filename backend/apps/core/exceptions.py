"""
AES MARKET — Gestionnaire d'exceptions global
Référencé dans settings.py : REST_FRAMEWORK['EXCEPTION_HANDLER']
"""
import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger('apps')


def custom_exception_handler(exc, context):
    """
    Retourne toujours une réponse JSON uniforme :
    {
        "success": false,
        "status_code": 400,
        "message": "...",
        "errors": { ... }
    }
    """
    response = exception_handler(exc, context)

    if response is not None:
        messages_map = {
            400: 'Données invalides.',
            401: 'Authentification requise.',
            403: 'Accès refusé. Vous n\'avez pas les droits nécessaires.',
            404: 'La ressource demandée est introuvable.',
            405: 'Méthode HTTP non autorisée.',
            409: 'Conflit avec une ressource existante.',
            429: 'Trop de requêtes. Veuillez réessayer dans quelques instants.',
            500: 'Erreur interne du serveur. Notre équipe a été notifiée.',
        }

        response.data = {
            'success': False,
            'status_code': response.status_code,
            'message': messages_map.get(response.status_code, 'Une erreur est survenue.'),
            'errors': response.data,
        }

        # Logger les erreurs 5xx
        if response.status_code >= 500:
            logger.error(
                f'Erreur {response.status_code} | '
                f'Vue: {context.get("view")} | '
                f'Exc: {exc}'
            )

    return response
