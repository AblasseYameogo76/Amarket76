"""
AES MARKET — Rate Limiting & Throttling (Étape 10)
"""
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


class LoginRateThrottle(AnonRateThrottle):
    scope = 'login'
    rate  = '10/hour'


class RegisterRateThrottle(AnonRateThrottle):
    scope = 'register'
    rate  = '5/hour'


class CreateListingThrottle(UserRateThrottle):
    scope = 'create_listing'
    rate  = '20/hour'


class SearchThrottle(AnonRateThrottle):
    scope = 'search'
    rate  = '200/hour'


class MessageThrottle(UserRateThrottle):
    scope = 'message'
    rate  = '60/hour'


class PasswordResetThrottle(AnonRateThrottle):
    scope = 'password_reset'
    rate  = '5/hour'


class UploadImageThrottle(UserRateThrottle):
    scope = 'upload'
    rate  = '50/hour'


class PaymentThrottle(UserRateThrottle):
    scope = 'payment'
    rate  = '10/hour'
