"""
AES MARKET — Modèles de base abstraits
Tous les modèles héritent de ces classes.
"""
import uuid
from django.db import models
from django.utils import timezone


class TimestampedModel(models.Model):
    """Modèle abstrait avec timestamps créé/modifié."""

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ['-created_at']


class UUIDModel(models.Model):
    """Modèle abstrait avec UUID comme clé primaire."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    class Meta:
        abstract = True


class BaseModel(UUIDModel, TimestampedModel):
    """Modèle de base combinant UUID + timestamps."""

    class Meta:
        abstract = True
        ordering = ['-created_at']


class SoftDeleteModel(BaseModel):
    """Modèle avec suppression logique (soft delete)."""

    is_deleted = models.BooleanField(default=False, db_index=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        abstract = True

    def delete(self, using=None, keep_parents=False):
        """Suppression logique au lieu de physique."""
        self.is_deleted = True
        self.deleted_at = timezone.now()
        self.save(update_fields=['is_deleted', 'deleted_at'])

    def hard_delete(self):
        """Suppression physique irréversible."""
        super().delete()

    def restore(self):
        """Restauration d'un enregistrement supprimé."""
        self.is_deleted = False
        self.deleted_at = None
        self.save(update_fields=['is_deleted', 'deleted_at'])
