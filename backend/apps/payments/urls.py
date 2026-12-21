"""AES MARKET — URLs Paiements (Étape 7)"""
from django.urls import path
from .views import (
    pricing_plans, initiate_payment, verify_payment,
    payment_history, webhook_orange, webhook_stripe, webhook_moov,
)

urlpatterns = [
    # Plans tarifaires
    path('plans/',           pricing_plans,    name='payment-plans'),
    # Initier / Vérifier
    path('initiate/',        initiate_payment, name='payment-initiate'),
    path('verify/',          verify_payment,   name='payment-verify'),
    # Historique
    path('history/',         payment_history,  name='payment-history'),
    # Webhooks (appelés par les providers)
    path('webhook/orange/',  webhook_orange,   name='webhook-orange'),
    path('webhook/stripe/',  webhook_stripe,   name='webhook-stripe'),
    path('webhook/moov/',    webhook_moov,     name='webhook-moov'),
]
