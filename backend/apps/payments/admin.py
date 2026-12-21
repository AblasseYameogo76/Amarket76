"""AES MARKET — Administration : Paiements"""
from django.contrib import admin
from django.utils.html import format_html
from .models import Payment, PricingPlan


@admin.register(PricingPlan)
class PricingPlanAdmin(admin.ModelAdmin):
    list_display = ['name', 'plan_type', 'price_xof', 'price_usd', 'duration_days', 'is_active']
    list_editable = ['price_xof', 'price_usd', 'is_active']
    list_filter = ['plan_type', 'is_active']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'user_email', 'payment_type', 'provider',
        'amount_display', 'status_badge', 'created_at',
    ]
    list_filter = ['status', 'provider', 'payment_type', 'created_at']
    search_fields = ['user__email', 'provider_ref', 'phone_number']
    readonly_fields = ['id', 'created_at', 'updated_at', 'provider_data', 'callback_data']
    date_hierarchy = 'created_at'

    def user_email(self, obj):
        return obj.user.email
    user_email.short_description = 'Utilisateur'

    def amount_display(self, obj):
        return f'{obj.amount:,.0f} {obj.currency}'
    amount_display.short_description = 'Montant'

    def status_badge(self, obj):
        colors = {
            'success':   'green',
            'pending':   'orange',
            'initiated': 'blue',
            'failed':    'red',
            'cancelled': 'gray',
            'refunded':  'purple',
        }
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="color:{}; font-weight:600">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Statut'
