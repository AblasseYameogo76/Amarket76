"""
AES MARKET — Vues Paiements (Étape 7)
Initier, vérifier, webhooks, historique, plans tarifaires.
"""
import logging
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Payment, PricingPlan
from .serializers import (
    PaymentSerializer, PricingPlanSerializer,
    InitiatePaymentSerializer, VerifyPaymentSerializer,
)
from .providers import get_provider

logger = logging.getLogger('apps.payments')


# ─── Plans tarifaires ──────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def pricing_plans(request):
    """Liste tous les plans tarifaires actifs."""
    plans = PricingPlan.objects.filter(is_active=True)
    return Response(PricingPlanSerializer(plans, many=True).data)


# ─── Initier un paiement ───────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def initiate_payment(request):
    """
    Démarre un paiement.
    Corps : { plan_type, provider, phone_number?, listing_id? }
    """
    serializer = InitiatePaymentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    # Récupérer le plan
    try:
        plan = PricingPlan.objects.get(plan_type=data['plan_type'], is_active=True)
    except PricingPlan.DoesNotExist:
        return Response({'error': 'Plan tarifaire introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    # Vérifier l'annonce si fournie
    listing = None
    if data.get('listing_id'):
        from apps.listings.models import Listing
        try:
            listing = Listing.objects.get(id=data['listing_id'], user=request.user)
        except Listing.DoesNotExist:
            return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    # Créer le paiement en base
    payment = Payment.objects.create(
        user=request.user,
        listing=listing,
        payment_type=data['plan_type'] if data['plan_type'] != 'top' else 'top_listing',
        provider=data['provider'],
        amount=plan.price_xof,
        currency='XOF',
        phone_number=data.get('phone_number', ''),
        description=f'{plan.name} — AES Market',
        duration_days=plan.duration_days,
    )

    # Appel au provider
    provider = get_provider(data['provider'])
    result = provider.initiate(payment)

    if not result['success']:
        payment.status = Payment.Status.FAILED
        payment.save(update_fields=['status'])
        return Response(
            {'error': result.get('error', 'Erreur lors de l\'initiation du paiement.')},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Mettre à jour avec la référence provider
    payment.status       = Payment.Status.INITIATED
    payment.provider_ref = result.get('provider_ref', '')
    payment.provider_data = result
    payment.save(update_fields=['status', 'provider_ref', 'provider_data'])

    response_data = {
        'success':    True,
        'payment_id': str(payment.id),
        'provider':   data['provider'],
        'amount':     str(plan.price_xof),
        'currency':   'XOF',
    }

    # Données spécifiques par provider
    if data['provider'] == 'stripe':
        response_data['client_secret']   = result.get('client_secret')
        response_data['publishable_key'] = result.get('publishable_key')
    elif result.get('payment_url'):
        response_data['payment_url'] = result['payment_url']

    return Response(response_data, status=status.HTTP_201_CREATED)


# ─── Vérifier un paiement ─────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def verify_payment(request):
    """
    Vérifie l'état d'un paiement et active le service si succès.
    Corps : { payment_id }
    """
    serializer = VerifyPaymentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        payment = Payment.objects.get(
            id=serializer.validated_data['payment_id'],
            user=request.user,
        )
    except Payment.DoesNotExist:
        return Response({'error': 'Paiement introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    if payment.status == Payment.Status.SUCCESS:
        return Response({
            'success': True,
            'status':  'success',
            'message': 'Paiement déjà validé.',
            'payment': PaymentSerializer(payment).data,
        })

    # Vérifier auprès du provider
    provider = get_provider(payment.provider)
    result = provider.verify(payment.provider_ref)

    if result['success'] and result.get('status') == 'success':
        payment.activate_service()
        return Response({
            'success': True,
            'status':  'success',
            'message': 'Paiement validé ! Service activé.',
            'payment': PaymentSerializer(payment).data,
        })

    return Response({
        'success': False,
        'status':  payment.status,
        'message': 'Paiement en cours de traitement.',
        'payment': PaymentSerializer(payment).data,
    })


# ─── Historique des paiements ─────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def payment_history(request):
    """Historique des paiements de l'utilisateur connecté."""
    payments = Payment.objects.filter(user=request.user).order_by('-created_at')[:50]
    return Response(PaymentSerializer(payments, many=True).data)


# ─── Webhooks ─────────────────────────────────────────────────────────────────

@csrf_exempt
@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def webhook_orange(request):
    """Webhook Orange Money — notifié automatiquement par Orange."""
    data = request.data
    pay_token = data.get('pay_token') or data.get('notif_token', '')

    logger.info(f'Webhook Orange reçu: {data}')

    try:
        payment = Payment.objects.get(provider_ref=pay_token, provider='orange_money')
    except Payment.DoesNotExist:
        logger.warning(f'Webhook Orange: paiement introuvable pour token {pay_token}')
        return Response({'status': 'ignored'})

    if data.get('status') == '60190':  # Code succès Orange Money
        payment.callback_data = data
        payment.activate_service()
        logger.info(f'Paiement Orange activé: {payment.id}')
    else:
        payment.status = Payment.Status.FAILED
        payment.callback_data = data
        payment.save(update_fields=['status', 'callback_data'])

    return Response({'status': 'ok'})


@csrf_exempt
@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def webhook_stripe(request):
    """Webhook Stripe — vérifie la signature et traite l'événement."""
    payload    = request.body
    sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')

    from .providers import StripeProvider
    result = StripeProvider().verify_webhook(payload, sig_header)

    if not result['success']:
        return Response({'error': 'Signature invalide.'}, status=status.HTTP_400_BAD_REQUEST)

    event = result['event']
    logger.info(f'Webhook Stripe reçu: {event["type"]}')

    if event['type'] == 'payment_intent.succeeded':
        intent = event['data']['object']
        payment_id = intent.get('metadata', {}).get('payment_id')
        if payment_id:
            try:
                payment = Payment.objects.get(id=payment_id)
                payment.activate_service()
            except Payment.DoesNotExist:
                pass

    return Response({'status': 'ok'})


@csrf_exempt
@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def webhook_moov(request):
    """Webhook Moov Money."""
    data = request.data
    transaction_id = data.get('transactionid', '')

    logger.info(f'Webhook Moov reçu: {data}')

    try:
        payment = Payment.objects.get(provider_ref=transaction_id, provider='moov_money')
    except Payment.DoesNotExist:
        return Response({'status': 'ignored'})

    if data.get('responsecode') == '0':
        payment.callback_data = data
        payment.activate_service()

    return Response({'status': 'ok'})
