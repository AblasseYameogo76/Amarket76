"""AES MARKET — Serializers Paiements (Étape 7)"""
from rest_framework import serializers
from .models import Payment, PricingPlan


class PricingPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = PricingPlan
        fields = [
            'id', 'name', 'plan_type', 'price_xof', 'price_usd',
            'duration_days', 'description', 'features',
        ]


class PaymentSerializer(serializers.ModelSerializer):
    provider_label     = serializers.CharField(source='get_provider_display',     read_only=True)
    payment_type_label = serializers.CharField(source='get_payment_type_display', read_only=True)
    status_label       = serializers.CharField(source='get_status_display',       read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'payment_type', 'payment_type_label',
            'provider', 'provider_label',
            'status', 'status_label',
            'amount', 'currency',
            'description', 'duration_days',
            'service_expires_at', 'created_at',
        ]
        read_only_fields = fields


class InitiatePaymentSerializer(serializers.Serializer):
    plan_type    = serializers.ChoiceField(choices=PricingPlan.PlanType.choices)
    provider     = serializers.ChoiceField(choices=Payment.Provider.choices)
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True)
    listing_id   = serializers.UUIDField(required=False, allow_null=True)

    def validate(self, attrs):
        provider = attrs.get('provider')
        phone    = attrs.get('phone_number', '')
        if provider in ('orange_money', 'moov_money') and not phone:
            raise serializers.ValidationError({
                'phone_number': f'Numéro de téléphone requis pour {provider}.'
            })
        return attrs


class VerifyPaymentSerializer(serializers.Serializer):
    payment_id = serializers.UUIDField()
