"""
AES MARKET — Vues REST : Messagerie (Étape 5)
Conversations + Messages + lecture des messages.
"""
import logging
from django.utils import timezone
from django.db.models import Q
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Conversation, Message
from .serializers import (
    ConversationSerializer, MessageSerializer,
    MessageCreateSerializer, ConversationStartSerializer,
)
from apps.listings.models import Listing
from apps.core.pagination import SmallResultsSetPagination

logger = logging.getLogger('apps.messaging')


class ConversationViewSet(viewsets.GenericViewSet):
    """
    Gestion des conversations.
    POST /messages/start/               → Démarrer une conversation
    GET  /messages/                     → Mes conversations
    GET  /messages/<id>/messages/       → Messages d'une conversation
    POST /messages/<id>/send/           → Envoyer un message
    POST /messages/<id>/read/           → Marquer comme lu
    POST /messages/<id>/archive/        → Archiver
    """
    permission_classes = [permissions.IsAuthenticated]
    pagination_class   = SmallResultsSetPagination

    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(
            Q(buyer=user) | Q(seller=user)
        ).select_related('listing', 'buyer', 'seller').prefetch_related(
            'listing__images', 'messages'
        ).order_by('-last_message_at')

    # ── Liste des conversations ───────────────────────────────────────────
    def list(self, request):
        """Toutes les conversations de l'utilisateur connecté."""
        qs = self.get_queryset()

        # Filtre par archivé
        show_archived = request.query_params.get('archived', 'false') == 'true'
        if request.user == qs.first().buyer if qs.exists() else False:
            qs = qs.filter(is_archived_by_buyer=show_archived)

        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = ConversationSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = ConversationSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    # ── Démarrer une conversation ─────────────────────────────────────────
    @action(detail=False, methods=['post'])
    def start(self, request):
        """Démarre une conversation avec le vendeur d'une annonce."""
        serializer = ConversationStartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        listing_id = serializer.validated_data['listing_id']
        initial_msg = serializer.validated_data['initial_message']

        # Récupérer l'annonce
        try:
            listing = Listing.objects.get(id=listing_id, status='active', is_deleted=False)
        except Listing.DoesNotExist:
            return Response(
                {'error': 'Annonce introuvable ou inactive.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Interdire de se parler à soi-même
        if listing.user == request.user:
            return Response(
                {'error': 'Vous ne pouvez pas envoyer un message sur votre propre annonce.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Créer ou récupérer la conversation
        conversation, created = Conversation.objects.get_or_create(
            listing=listing,
            buyer=request.user,
            seller=listing.user,
        )

        # Créer le message initial
        msg = Message.objects.create(
            conversation=conversation,
            sender=request.user,
            message_type='text',
            content=initial_msg,
        )

        # Mettre à jour les compteurs
        conversation.last_message_at = msg.created_at
        conversation.unread_count_seller += 1
        conversation.save(update_fields=['last_message_at', 'unread_count_seller'])

        # Mettre à jour le compteur de messages de l'annonce
        Listing.objects.filter(pk=listing.pk).update(
            messages_count=listing.messages_count + 1
        )

        serializer = ConversationSerializer(conversation, context={'request': request})
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )

    # ── Messages d'une conversation ───────────────────────────────────────
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Retourne tous les messages d'une conversation."""
        conversation = self._get_conversation_or_404(pk, request.user)

        msgs = conversation.messages.filter(
            is_deleted=False
        ).select_related('sender').order_by('created_at')

        page = self.paginate_queryset(msgs)
        if page is not None:
            serializer = MessageSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = MessageSerializer(msgs, many=True, context={'request': request})
        return Response(serializer.data)

    # ── Envoyer un message ────────────────────────────────────────────────
    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser, FormParser, JSONParser])
    def send(self, request, pk=None):
        """Envoie un message dans une conversation."""
        conversation = self._get_conversation_or_404(pk, request.user)

        serializer = MessageCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        msg = Message.objects.create(
            conversation=conversation,
            sender=request.user,
            **serializer.validated_data,
        )

        # Mettre à jour last_message_at et compteurs non lus
        is_buyer = request.user == conversation.buyer
        update_fields = {'last_message_at': msg.created_at}
        if is_buyer:
            update_fields['unread_count_seller'] = conversation.unread_count_seller + 1
        else:
            update_fields['unread_count_buyer'] = conversation.unread_count_buyer + 1

        Conversation.objects.filter(pk=conversation.pk).update(**update_fields)

        return Response(
            MessageSerializer(msg, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )

    # ── Marquer comme lu ──────────────────────────────────────────────────
    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        """Marque tous les messages non lus comme lus."""
        conversation = self._get_conversation_or_404(pk, request.user)

        # Marquer les messages de l'autre participant comme lus
        updated = Message.objects.filter(
            conversation=conversation,
            is_read=False,
        ).exclude(sender=request.user).update(
            is_read=True,
            read_at=timezone.now(),
        )

        # Remettre à zéro le compteur non lus
        is_buyer = request.user == conversation.buyer
        if is_buyer:
            Conversation.objects.filter(pk=conversation.pk).update(unread_count_buyer=0)
        else:
            Conversation.objects.filter(pk=conversation.pk).update(unread_count_seller=0)

        return Response({'success': True, 'messages_read': updated})

    # ── Archiver ──────────────────────────────────────────────────────────
    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        """Archive ou désarchive une conversation."""
        conversation = self._get_conversation_or_404(pk, request.user)

        is_buyer = request.user == conversation.buyer
        if is_buyer:
            conversation.is_archived_by_buyer = not conversation.is_archived_by_buyer
            conversation.save(update_fields=['is_archived_by_buyer'])
            archived = conversation.is_archived_by_buyer
        else:
            conversation.is_archived_by_seller = not conversation.is_archived_by_seller
            conversation.save(update_fields=['is_archived_by_seller'])
            archived = conversation.is_archived_by_seller

        return Response({
            'success': True,
            'archived': archived,
            'message': 'Conversation archivée.' if archived else 'Conversation désarchivée.',
        })

    # ── Nombre de messages non lus (badge) ───────────────────────────────
    @action(detail=False, methods=['get'], url_path='unread-count')
    def unread_count(self, request):
        """Retourne le total de messages non lus (pour le badge navbar)."""
        user = request.user
        buyer_unread = sum(
            c.unread_count_buyer
            for c in Conversation.objects.filter(buyer=user)
        )
        seller_unread = sum(
            c.unread_count_seller
            for c in Conversation.objects.filter(seller=user)
        )
        total = buyer_unread + seller_unread
        return Response({'unread_count': total})

    # ── Méthode privée ────────────────────────────────────────────────────
    def _get_conversation_or_404(self, pk, user):
        try:
            return Conversation.objects.get(
                pk=pk,
                **{'buyer': user} if Conversation.objects.filter(pk=pk, buyer=user).exists()
                else {'seller': user}
            )
        except Conversation.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound('Conversation introuvable.')
