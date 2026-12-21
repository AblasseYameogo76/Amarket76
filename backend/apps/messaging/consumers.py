"""
AES MARKET — Consumer WebSocket : Chat temps réel (Étape 5)
Utilise Django Channels + Redis Channel Layer.
"""
import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone

logger = logging.getLogger('apps.messaging')


class ChatConsumer(AsyncWebsocketConsumer):
    """
    Consumer WebSocket pour le chat privé.
    URL : ws/chat/<conversation_id>/
    """

    async def connect(self):
        self.conversation_id = self.scope['url_route']['kwargs']['conversation_id']
        self.room_group_name = f'chat_{self.conversation_id}'
        self.user = self.scope.get('user')

        # Refuser les connexions non authentifiées
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return

        # Vérifier que l'utilisateur fait partie de la conversation
        if not await self._is_participant():
            await self.close(code=4003)
            return

        # Rejoindre le groupe Redis
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()
        logger.info(f'WS connect: user={self.user.id} conv={self.conversation_id}')

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
        logger.info(f'WS disconnect: user={self.user.id} code={close_code}')

    async def receive(self, text_data):
        """Reçoit un message du client WebSocket."""
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            await self.send_error('Format JSON invalide.')
            return

        action = data.get('action', 'send_message')

        if action == 'send_message':
            await self._handle_send_message(data)
        elif action == 'mark_read':
            await self._handle_mark_read()
        elif action == 'typing':
            await self._handle_typing(data)
        else:
            await self.send_error(f'Action inconnue : {action}')

    # ── Envoyer un message ────────────────────────────────────────────────
    async def _handle_send_message(self, data):
        content = data.get('content', '').strip()
        msg_type = data.get('message_type', 'text')
        offer_amount = data.get('offer_amount')

        if not content and msg_type == 'text':
            await self.send_error('Le message ne peut pas être vide.')
            return

        # Sauvegarder en base
        message = await self._save_message(content, msg_type, offer_amount)

        # Diffuser à tous les participants (groupe Redis)
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type':         'chat_message',
                'message_id':   message['id'],
                'sender_id':    str(self.user.id),
                'sender_name':  self.user.get_full_name(),
                'content':      message['content'],
                'message_type': message['message_type'],
                'offer_amount': str(message['offer_amount']) if message['offer_amount'] else None,
                'created_at':   message['created_at'],
            }
        )

    # ── Indicateur "en train d'écrire" ────────────────────────────────────
    async def _handle_typing(self, data):
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type':      'user_typing',
                'user_id':   str(self.user.id),
                'user_name': self.user.get_short_name(),
                'is_typing': data.get('is_typing', True),
            }
        )

    # ── Marquer comme lu ──────────────────────────────────────────────────
    async def _handle_mark_read(self):
        count = await self._mark_messages_read()
        await self.send(text_data=json.dumps({
            'type':          'messages_read',
            'messages_read': count,
        }))

    # ── Handlers de groupe Redis ──────────────────────────────────────────
    async def chat_message(self, event):
        """Reçoit un message du groupe Redis et l'envoie au client WS."""
        await self.send(text_data=json.dumps({
            'type':         'message',
            'id':           event['message_id'],
            'sender_id':    event['sender_id'],
            'sender_name':  event['sender_name'],
            'content':      event['content'],
            'message_type': event['message_type'],
            'offer_amount': event.get('offer_amount'),
            'created_at':   event['created_at'],
            'is_mine':      event['sender_id'] == str(self.user.id),
        }))

    async def user_typing(self, event):
        """Diffuse l'indicateur de frappe (sauf à soi-même)."""
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({
                'type':      'typing',
                'user_id':   event['user_id'],
                'user_name': event['user_name'],
                'is_typing': event['is_typing'],
            }))

    # ── Méthodes DB (sync → async) ────────────────────────────────────────
    @database_sync_to_async
    def _is_participant(self):
        from apps.messaging.models import Conversation
        return Conversation.objects.filter(
            id=self.conversation_id,
        ).filter(
            buyer=self.user
        ).exists() or Conversation.objects.filter(
            id=self.conversation_id,
            seller=self.user
        ).exists()

    @database_sync_to_async
    def _save_message(self, content, msg_type, offer_amount):
        from apps.messaging.models import Conversation, Message
        conversation = Conversation.objects.get(id=self.conversation_id)

        msg = Message.objects.create(
            conversation=conversation,
            sender=self.user,
            message_type=msg_type,
            content=content,
            offer_amount=offer_amount,
        )

        # Mettre à jour last_message_at et non-lus
        is_buyer = self.user == conversation.buyer
        if is_buyer:
            Conversation.objects.filter(pk=conversation.pk).update(
                last_message_at=msg.created_at,
                unread_count_seller=conversation.unread_count_seller + 1,
            )
        else:
            Conversation.objects.filter(pk=conversation.pk).update(
                last_message_at=msg.created_at,
                unread_count_buyer=conversation.unread_count_buyer + 1,
            )

        return {
            'id':           msg.id,
            'content':      msg.content,
            'message_type': msg.message_type,
            'offer_amount': msg.offer_amount,
            'created_at':   msg.created_at.isoformat(),
        }

    @database_sync_to_async
    def _mark_messages_read(self):
        from apps.messaging.models import Conversation, Message
        conversation = Conversation.objects.get(id=self.conversation_id)
        updated = Message.objects.filter(
            conversation=conversation,
            is_read=False,
        ).exclude(sender=self.user).update(
            is_read=True,
            read_at=timezone.now(),
        )
        is_buyer = self.user == conversation.buyer
        if is_buyer:
            Conversation.objects.filter(pk=conversation.pk).update(unread_count_buyer=0)
        else:
            Conversation.objects.filter(pk=conversation.pk).update(unread_count_seller=0)
        return updated

    async def send_error(self, message):
        await self.send(text_data=json.dumps({'type': 'error', 'message': message}))
