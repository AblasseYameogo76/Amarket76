"""
AES MARKET — Administration : Utilisateurs
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _
from .models import User, UserProfile, UserVerification


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'Profil étendu'
    fk_name = 'user'
    extra = 0


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    inlines = [UserProfileInline]
    list_display = [
        'email', 'get_full_name', 'account_type', 'status',
        'email_verified', 'is_premium', 'is_staff', 'created_at',
    ]
    list_filter = ['account_type', 'status', 'is_premium', 'email_verified', 'is_staff']
    search_fields = ['email', 'first_name', 'last_name', 'phone']
    ordering = ['-created_at']
    readonly_fields = ['id', 'created_at', 'updated_at', 'last_seen']

    fieldsets = (
        (None, {'fields': ('id', 'email', 'password')}),
        (_('Informations personnelles'), {'fields': (
            'first_name', 'last_name', 'username', 'phone', 'avatar', 'bio'
        )}),
        (_('Localisation'), {'fields': ('country', 'city', 'address')}),
        (_('Type & Statut'), {'fields': ('account_type', 'status')}),
        (_('Vérifications'), {'fields': ('email_verified', 'phone_verified', 'identity_verified')}),
        (_('Premium'), {'fields': ('is_premium', 'premium_expires_at')}),
        (_('Permissions'), {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        (_('Statistiques'), {'fields': ('total_listings', 'total_sales', 'rating', 'rating_count')}),
        (_('Dates'), {'fields': ('last_seen', 'created_at', 'updated_at')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'password1', 'password2'),
        }),
    )


@admin.register(UserVerification)
class UserVerificationAdmin(admin.ModelAdmin):
    list_display = ['user', 'verification_type', 'code', 'is_used', 'is_expired', 'expires_at', 'created_at']
    list_filter = ['verification_type', 'is_used']
    search_fields = ['user__email']
    readonly_fields = ['token', 'created_at']

    def is_expired(self, obj):
        return obj.is_expired
    is_expired.boolean = True
    is_expired.short_description = 'Expiré'
