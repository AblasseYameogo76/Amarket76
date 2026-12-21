"""
AES MARKET — Vues API : Vérification téléphone
"""
from rest_framework import status, serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from apps.users.phone_verification import send_phone_otp, verify_phone_otp


class SendPhoneOTPSerializer(serializers.Serializer):
    phone = serializers.CharField(
        max_length=20,
        help_text="Numéro au format international : +22507XXXXXXXX"
    )


class VerifyPhoneOTPSerializer(serializers.Serializer):
    token = serializers.UUIDField()
    code = serializers.CharField(max_length=6, min_length=6)


@extend_schema(
    summary="Envoyer un code OTP par SMS",
    tags=["auth"],
    request=SendPhoneOTPSerializer,
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_phone_otp_view(request):
    """
    Envoie un OTP à 6 chiffres au numéro de téléphone de l'utilisateur.
    Le numéro peut être fourni dans la requête pour le mettre à jour.
    """
    serializer = SendPhoneOTPSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    phone = serializer.validated_data.get('phone')

    # Mettre à jour le numéro si différent
    if phone and str(request.user.phone) != phone:
        from phonenumber_field.phonenumber import PhoneNumber
        try:
            parsed = PhoneNumber.from_string(phone)
            if not parsed.is_valid():
                return Response(
                    {'error': 'Numéro de téléphone invalide.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            request.user.phone = phone
            request.user.phone_verified = False
            request.user.save(update_fields=['phone', 'phone_verified'])
        except Exception:
            return Response(
                {'error': 'Format de numéro invalide. Utilisez : +22507XXXXXXXX'},
                status=status.HTTP_400_BAD_REQUEST
            )

    result = send_phone_otp(request.user)

    if not result['success']:
        return Response({'error': result['error']}, status=status.HTTP_400_BAD_REQUEST)

    return Response({
        'success': True,
        'message': f'Code envoyé au {request.user.phone}',
        'token': result['token'],
    })


@extend_schema(
    summary="Vérifier le code OTP téléphone",
    tags=["auth"],
    request=VerifyPhoneOTPSerializer,
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def verify_phone_otp_view(request):
    """
    Vérifie le code OTP reçu par SMS et valide le numéro de téléphone.
    """
    serializer = VerifyPhoneOTPSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    result = verify_phone_otp(
        user=request.user,
        token=str(serializer.validated_data['token']),
        code=serializer.validated_data['code'],
    )

    if not result['success']:
        return Response({'error': result['error']}, status=status.HTTP_400_BAD_REQUEST)

    return Response({
        'success': True,
        'message': 'Téléphone vérifié avec succès ✅',
        'phone_verified': True,
    })
