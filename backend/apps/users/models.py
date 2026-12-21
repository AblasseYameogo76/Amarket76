"""
AES MARKET — Modèle Utilisateur personnalisé
"""
import uuid
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from phonenumber_field.modelfields import PhoneNumberField
from apps.core.models import TimestampedModel


class UserManager(BaseUserManager):
    """Manager personnalisé utilisant l'email comme identifiant."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError(_('L\'email est obligatoire.'))
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('email_verified', True)
        if not extra_fields.get('is_staff'):
            raise ValueError(_('Le superuser doit avoir is_staff=True.'))
        if not extra_fields.get('is_superuser'):
            raise ValueError(_('Le superuser doit avoir is_superuser=True.'))
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, TimestampedModel):
    """
    Modèle utilisateur principal d'AES Market.
    Authentification par email + mot de passe.
    """

    class AccountType(models.TextChoices):
        PERSONAL = 'personal', _('Particulier')
        PROFESSIONAL = 'professional', _('Professionnel')

    class Status(models.TextChoices):
        ACTIVE = 'active', _('Actif')
        SUSPENDED = 'suspended', _('Suspendu')
        BANNED = 'banned', _('Banni')

    # Identifiant unique
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Informations de base
    email = models.EmailField(_('email'), unique=True, db_index=True)
    first_name = models.CharField(_('prénom'), max_length=60, blank=True)
    last_name = models.CharField(_('nom'), max_length=60, blank=True)
    username = models.CharField(_('nom d\'utilisateur'), max_length=50, unique=True, blank=True, null=True)
    phone = PhoneNumberField(_('téléphone'), blank=True, null=True, unique=True)
    avatar = models.ImageField(_('avatar'), upload_to='avatars/', blank=True, null=True)
    bio = models.TextField(_('biographie'), max_length=500, blank=True)

    # Type de compte
    account_type = models.CharField(
        _('type de compte'), max_length=20,
        choices=AccountType.choices, default=AccountType.PERSONAL
    )
    status = models.CharField(
        _('statut'), max_length=20,
        choices=Status.choices, default=Status.ACTIVE
    )

    # Localisation
    country = models.CharField(_('pays'), max_length=2, default='CI')
    city = models.CharField(_('ville'), max_length=100, blank=True)
    address = models.CharField(_('adresse'), max_length=255, blank=True)

    # Vérifications
    email_verified = models.BooleanField(_('email vérifié'), default=False)
    phone_verified = models.BooleanField(_('téléphone vérifié'), default=False)
    identity_verified = models.BooleanField(_('identité vérifiée'), default=False)

    # Premium
    is_premium = models.BooleanField(_('premium'), default=False)
    premium_expires_at = models.DateTimeField(_('expiration premium'), null=True, blank=True)

    # Permissions Django
    is_active = models.BooleanField(_('actif'), default=True)
    is_staff = models.BooleanField(_('staff'), default=False)

    # Stats
    total_listings = models.PositiveIntegerField(_('total annonces'), default=0)
    total_sales = models.PositiveIntegerField(_('total ventes'), default=0)
    rating = models.DecimalField(_('note'), max_digits=3, decimal_places=2, default=0.00)
    rating_count = models.PositiveIntegerField(_('nombre d\'avis'), default=0)

    # Connexion
    last_seen = models.DateTimeField(_('dernière activité'), null=True, blank=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    class Meta:
        verbose_name = _('utilisateur')
        verbose_name_plural = _('utilisateurs')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['phone']),
            models.Index(fields=['country', 'city']),
            models.Index(fields=['status', 'is_active']),
        ]

    def __str__(self):
        return f'{self.get_full_name()} <{self.email}>'

    def get_full_name(self):
        return f'{self.first_name} {self.last_name}'.strip() or self.email

    def get_short_name(self):
        return self.first_name or self.email.split('@')[0]

    @property
    def is_premium_active(self):
        if not self.is_premium:
            return False
        if self.premium_expires_at and self.premium_expires_at < timezone.now():
            return False
        return True

    def update_last_seen(self):
        self.last_seen = timezone.now()
        self.save(update_fields=['last_seen'])


class UserVerification(TimestampedModel):
    """Codes de vérification email/SMS."""

    class VerificationType(models.TextChoices):
        EMAIL = 'email', _('Email')
        PHONE = 'phone', _('Téléphone')
        PASSWORD_RESET = 'password_reset', _('Réinitialisation mot de passe')

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='verifications')
    verification_type = models.CharField(max_length=20, choices=VerificationType.choices)
    code = models.CharField(max_length=6)
    token = models.UUIDField(default=uuid.uuid4, unique=True)
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()

    class Meta:
        verbose_name = _('vérification')
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user.email} - {self.verification_type}'

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at

    @property
    def is_valid(self):
        return not self.is_used and not self.is_expired


class UserProfile(TimestampedModel):
    """Profil étendu (informations business pour les professionnels)."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    company_name = models.CharField(_('nom entreprise'), max_length=200, blank=True)
    company_description = models.TextField(_('description'), blank=True)
    website = models.URLField(_('site web'), blank=True)
    facebook = models.URLField(_('Facebook'), blank=True)
    whatsapp = PhoneNumberField(_('WhatsApp'), blank=True, null=True)
    show_phone = models.BooleanField(_('afficher téléphone'), default=True)
    show_email = models.BooleanField(_('afficher email'), default=False)

    class Meta:
        verbose_name = _('profil utilisateur')

    def __str__(self):
        return f'Profil de {self.user.get_full_name()}'
