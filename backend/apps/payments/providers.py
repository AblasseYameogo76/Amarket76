"""
AES MARKET — Providers de paiement (Étape 7)
Orange Money, Moov Money, Stripe.
En développement : simulation des réponses.
En production : appels API réels.
"""
import logging
import uuid
import hmac
import hashlib
from django.conf import settings

logger = logging.getLogger('apps.payments')


# ─── Classe de base ───────────────────────────────────────────────────────────

class PaymentProvider:
    """Interface commune à tous les providers."""

    name = 'base'

    def initiate(self, payment) -> dict:
        raise NotImplementedError

    def verify(self, provider_ref: str) -> dict:
        raise NotImplementedError

    def refund(self, payment) -> dict:
        raise NotImplementedError

    def _dev_response(self, payment, success=True) -> dict:
        """Simule une réponse en développement."""
        if success:
            return {
                'success':      True,
                'provider_ref': f'DEV-{uuid.uuid4().hex[:12].upper()}',
                'status':       'success',
                'message':      f'[DEV] Paiement simulé via {self.name}',
            }
        return {
            'success': False,
            'error':   f'[DEV] Échec simulé via {self.name}',
        }


# ─── Orange Money ─────────────────────────────────────────────────────────────

class OrangeMoneyProvider(PaymentProvider):
    """
    Intégration Orange Money Afrique de l'Ouest.
    API : https://developer.orange.com/apis/om-webpay
    """
    name = 'orange_money'
    BASE_URL = 'https://api.orange.com/orange-money-webpay/dev/v1'

    def initiate(self, payment) -> dict:
        """Lance une demande de paiement Orange Money."""
        if settings.DEBUG:
            logger.info(f'[ORANGE DEV] Initier paiement {payment.amount} {payment.currency} → {payment.phone_number}')
            return self._dev_response(payment)

        # Production : appel API Orange
        try:
            import requests
            token = self._get_access_token()
            payload = {
                'merchant_key':  settings.ORANGE_MONEY_MERCHANT_KEY,
                'currency':      payment.currency,
                'order_id':      str(payment.id),
                'amount':        int(payment.amount),
                'return_url':    f'{settings.FRONTEND_URL}/paiement/succes',
                'cancel_url':    f'{settings.FRONTEND_URL}/paiement/annule',
                'notif_url':     f'{settings.BACKEND_URL}/api/v1/payments/webhook/orange/',
                'lang':          'fr',
                'reference':     payment.description,
            }
            resp = requests.post(
                f'{self.BASE_URL}/webpayment',
                json=payload,
                headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
                timeout=30,
            )
            data = resp.json()
            if resp.status_code == 200 and data.get('status') == '60100':
                return {
                    'success':       True,
                    'provider_ref':  data.get('pay_token'),
                    'payment_url':   data.get('payment_url'),
                    'notif_token':   data.get('notif_token'),
                }
            return {'success': False, 'error': data.get('message', 'Erreur Orange Money')}
        except Exception as e:
            logger.error(f'Orange Money initiate error: {e}')
            return {'success': False, 'error': str(e)}

    def verify(self, provider_ref: str) -> dict:
        """Vérifie l'état d'un paiement Orange Money."""
        if settings.DEBUG:
            return {'success': True, 'status': 'success'}
        try:
            import requests
            token = self._get_access_token()
            resp = requests.get(
                f'{self.BASE_URL}/webpayment/{provider_ref}',
                headers={'Authorization': f'Bearer {token}'},
                timeout=15,
            )
            data = resp.json()
            return {
                'success': resp.status_code == 200,
                'status':  'success' if data.get('status') == '60190' else 'pending',
                'data':    data,
            }
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def _get_access_token(self) -> str:
        """Obtient un token Bearer Orange."""
        import requests, base64
        credentials = base64.b64encode(
            f"{settings.ORANGE_MONEY_API_KEY}:{settings.ORANGE_MONEY_API_SECRET}".encode()
        ).decode()
        resp = requests.post(
            'https://api.orange.com/oauth/v3/token',
            data={'grant_type': 'client_credentials'},
            headers={'Authorization': f'Basic {credentials}'},
            timeout=15,
        )
        return resp.json().get('access_token', '')


# ─── Moov Money ───────────────────────────────────────────────────────────────

class MoovMoneyProvider(PaymentProvider):
    """
    Intégration Moov Money (Flooz).
    Compatible Bénin, Togo, Burkina, Côte d'Ivoire.
    """
    name = 'moov_money'

    def initiate(self, payment) -> dict:
        if settings.DEBUG:
            logger.info(f'[MOOV DEV] Initier paiement {payment.amount} → {payment.phone_number}')
            return self._dev_response(payment)

        try:
            import requests
            payload = {
                'amount':       str(int(payment.amount)),
                'subscriberMsisdn': payment.phone_number,
                'channelUserMsisdn': settings.MOOV_MONEY_MERCHANT_NUMBER,
                'description':  payment.description,
                'orderId':      str(payment.id),
                'token':        settings.MOOV_MONEY_API_KEY,
            }
            resp = requests.post(
                'https://developer.moov-africa.com/flooz/pay',
                json=payload,
                timeout=30,
            )
            data = resp.json()
            if data.get('responsecode') == '0':
                return {
                    'success':      True,
                    'provider_ref': data.get('transactionid'),
                    'status':       'initiated',
                }
            return {'success': False, 'error': data.get('responsemsg', 'Erreur Moov Money')}
        except Exception as e:
            logger.error(f'Moov Money error: {e}')
            return {'success': False, 'error': str(e)}

    def verify(self, provider_ref: str) -> dict:
        if settings.DEBUG:
            return {'success': True, 'status': 'success'}
        # Implémenter l'API de vérification Moov
        return {'success': True, 'status': 'success'}


# ─── Stripe ───────────────────────────────────────────────────────────────────

class StripeProvider(PaymentProvider):
    """
    Intégration Stripe (cartes Visa/Mastercard internationales).
    """
    name = 'stripe'

    def initiate(self, payment) -> dict:
        if settings.DEBUG:
            logger.info(f'[STRIPE DEV] Créer PaymentIntent {payment.amount} {payment.currency}')
            return {
                'success':         True,
                'provider_ref':    f'pi_dev_{uuid.uuid4().hex[:20]}',
                'client_secret':   f'pi_dev_secret_{uuid.uuid4().hex[:30]}',
                'publishable_key': settings.STRIPE_PUBLISHABLE_KEY if hasattr(settings, 'STRIPE_PUBLISHABLE_KEY') else 'pk_test_dev',
            }

        try:
            import stripe
            stripe.api_key = settings.STRIPE_SECRET_KEY
            intent = stripe.PaymentIntent.create(
                amount=int(payment.amount * 100),  # Stripe utilise les centimes
                currency=payment.currency.lower(),
                metadata={
                    'payment_id':   str(payment.id),
                    'user_id':      str(payment.user_id),
                    'payment_type': payment.payment_type,
                },
                description=payment.description,
            )
            return {
                'success':       True,
                'provider_ref':  intent.id,
                'client_secret': intent.client_secret,
            }
        except Exception as e:
            logger.error(f'Stripe error: {e}')
            return {'success': False, 'error': str(e)}

    def verify(self, provider_ref: str) -> dict:
        if settings.DEBUG:
            return {'success': True, 'status': 'success'}
        try:
            import stripe
            stripe.api_key = settings.STRIPE_SECRET_KEY
            intent = stripe.PaymentIntent.retrieve(provider_ref)
            return {
                'success': True,
                'status':  'success' if intent.status == 'succeeded' else 'pending',
                'data':    {'status': intent.status},
            }
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def verify_webhook(self, payload: bytes, sig_header: str) -> dict:
        """Vérifie la signature d'un webhook Stripe."""
        try:
            import stripe
            event = stripe.Webhook.construct_event(
                payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
            )
            return {'success': True, 'event': event}
        except Exception as e:
            return {'success': False, 'error': str(e)}


# ─── Factory ──────────────────────────────────────────────────────────────────

def get_provider(provider_name: str) -> PaymentProvider:
    """Retourne l'instance du provider de paiement demandé."""
    providers = {
        'orange_money': OrangeMoneyProvider,
        'moov_money':   MoovMoneyProvider,
        'stripe':       StripeProvider,
    }
    cls = providers.get(provider_name)
    if not cls:
        raise ValueError(f'Provider de paiement inconnu : {provider_name}')
    return cls()
