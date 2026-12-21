"""AES MARKET — Serializers Messagerie (Étape 5)"""
from rest_framework import serializers
from .models import Conversation, Message
from apps.users.serializers import UserMinimalSerializer


class MessageSerializer(serializers.ModelSerializer):
    sender = UserMinimalSerializer(read_only=True)
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            'id', 'sender', 'is_mine', 'message_type',
            'content', 'image', 'offer_amount',
            'is_read', 'read_at', 'created_at',
        ]
        read_only_fields = ['id', 'sender', 'is_read', 'read_at', 'created_at']

    def get_is_mine(self, obj):
        request = self.context.get('request')
        return request and obj.sender_id == request.user.id

    def validate(self, attrs):
        msg_type = attrs.get('message_type', 'text')
        if msg_type == 'text' and not attrs.get('content', '').strip():
            raise serializers.ValidationError({'content': 'Le message ne peut pas être vide.'})
        if msg_type == 'offer':
            if not attrs.get('offer_amount'):
                raise serializers.ValidationError({'offer_amount': 'Montant requis pour une offre.'})
            if attrs['offer_amount'] <= 0:
                raise serializers.ValidationError({'offer_amount': 'Le montant doit être positif.'})
        return attrs


class MessageCreateSerializer(serializers.Serializer):
    content      = serializers.CharField(max_length=2000, required=False, allow_blank=True)
    message_type = serializers.ChoiceField(
        choices=['text', 'image', 'offer'], default='text'
    )
    offer_amount = serializers.DecimalField(
        max_digits=15, decimal_places=2, required=False, allow_null=True
    )

    def validate(self, attrs):
        if attrs.get('message_type', 'text') == 'text':
            if not attrs.get('content', '').strip():
                raise serializers.ValidationError({'content': 'Le message ne peut pas être vide.'})
        if attrs.get('message_type') == 'offer':
            if not attrs.get('offer_amount'):
                raise serializers.ValidationError({'offer_amount': 'Montant requis.'})
        return attrs


class ConversationSerializer(serializers.ModelSerializer):
    other_user   = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    listing_info = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'listing_info', 'other_user',
            'last_message', 'unread_count',
            'last_message_at', 'created_at',
        ]

    def get_other_user(self, obj):
        request = self.context.get('request')
        if not request:
            return None
        other = obj.get_other_participant(request.user)
        return UserMinimalSerializer(other, context=self.context).data

    def get_last_message(self, obj):
        last = obj.messages.filter(is_deleted=False).last()
        if not last:
            return None
        return {
            'content':      last.content[:80] if last.content else '',
            'message_type': last.message_type,
            'created_at':   last.created_at,
            'is_mine':      last.sender_id == self.context.get('request', {}).user.id
                            if self.context.get('request') else False,
        }

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if not request:
            return 0
        if request.user == obj.buyer:
            return obj.unread_count_buyer
        return obj.unread_count_seller

    def get_listing_info(self, obj):
        listing = obj.listing
        cover = listing.images.filter(is_cover=True).first() or listing.images.first()
        cover_url = None
        if cover:
            cover_url = cover.cloudinary_url or (
                self.context['request'].build_absolute_uri(cover.image.url)
                if self.context.get('request') and cover.image else None
            )
        return {
            'id':             str(listing.id),
            'title':          listing.title,
            'slug':           listing.slug,
            'cover_image':    cover_url,
            'formatted_price': listing.formatted_price,
            'status':         listing.status,
        }


class ConversationStartSerializer(serializers.Serializer):
    listing_id      = serializers.UUIDField()
    initial_message = serializers.CharField(max_length=2000)

    def validate_initial_message(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError('Le message est trop court.')
        return value.strip()
