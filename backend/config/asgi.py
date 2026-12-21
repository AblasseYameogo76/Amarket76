"""
AES MARKET — Configuration ASGI
Support HTTP + WebSockets (Django Channels)
"""
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from channels.security.websocket import AllowedHostsOriginValidator

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Init Django avant d'importer les routes
django_asgi_app = get_asgi_application()

from apps.messaging.routing import websocket_urlpatterns
from apps.notifications.routing import notification_urlpatterns

application = ProtocolTypeRouter({
    # HTTP → Django classique
    'http': django_asgi_app,

    # WebSocket → Django Channels
    'websocket': AllowedHostsOriginValidator(
        AuthMiddlewareStack(
            URLRouter(
                websocket_urlpatterns + notification_urlpatterns
            )
        )
    ),
})
