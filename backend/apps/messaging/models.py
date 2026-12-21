"""
AES MARKET — Modèles Messagerie
Chat privé entre acheteur et vendeur, lié à une annonce.
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from apps.core.models import TimestampedModel


class Conversation(TimestampedModel):
    """
    Fil de discussion entre deux utilisateurs à propos d'une annonce.
    Une seule conversation par paire (acheteur + vendeur + annonce).
    """
    listing = models.ForeignKey(
        'listings.Listing', on_delete=models.CASCADE,
        related_name='conversations', verbose_name=_('annonce')
    )
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='conversations_as_buyer', verbose_name=_('acheteur')
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='conversations_as_seller', verbose_name=_('vendeur')
    )
    is_archived_by_buyer = models.BooleanField(default=False)
    is_archived_by_seller = models.BooleanField(default=False)
    last_message_at = models.DateTimeField(null=True, blank=True, db_index=True)
    unread_count_buyer = models.PositiveSmallIntegerField(default=0)
    unread_count_seller = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name = _('conversation')
        unique_together = [('listing', 'buyer', 'seller')]
        ordering = ['-last_message_at']

    def __str__(self):
        return f'{self.buyer.get_short_name()} ↔ {self.seller.get_short_name()} | {self.listing.title}'

    def get_other_participant(self, user):
        return self.seller if user == self.buyer else self.buyer


class Message(TimestampedModel):
    """Message individuel dans une conversation."""

    class MessageType(models.TextChoices):
        TEXT = 'text', _('Texte')
        IMAGE = 'image', _('Image')
        OFFER = 'offer', _('Offre de prix')
        SYSTEM = 'system', _('Système')

    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE,
        related_name='messages', verbose_name=_('conversation')
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='sent_messages', verbose_name=_('expéditeur')
    )
    message_type = models.CharField(
        max_length=10, choices=MessageType.choices, default=MessageType.TEXT
    )
    content = models.TextField(_('contenu'), blank=True)
    image = models.ImageField(_('image'), upload_to='messages/images/', null=True, blank=True)
    offer_amount = models.DecimalField(
        _('montant offre'), max_digits=15, decimal_places=2, null=True, blank=True
    )
    is_read = models.BooleanField(_('lu'), default=False)
    read_at = models.DateTimeField(_('lu le'), null=True, blank=True)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        verbose_name = _('message')
        ordering = ['created_at']

    def __str__(self):
        return f'{self.sender.get_short_name()}: {self.content[:50]}'
