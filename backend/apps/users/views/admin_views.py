"""
AES MARKET — Vues Admin : Gestion des rôles et statuts utilisateurs
Accessible uniquement aux membres du staff.
"""
from django.contrib.auth import get_user_model
from rest_framework import status, serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from apps.users.permissions import IsAdminUser
from apps.users.serializers import UserSerializer

User = get_user_model()


class UpdateUserStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=['active', 'suspended', 'banned'])
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True)


class UpdateUserRoleSerializer(serializers.Serializer):
    is_staff = serializers.BooleanField(required=False)
    is_premium = serializers.BooleanField(required=False)
    identity_verified = serializers.BooleanField(required=False)
    premium_days = serializers.IntegerField(min_value=1, max_value=365, required=False)


@extend_schema(summary="Changer le statut d'un utilisateur", tags=["admin"])
@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def update_user_status(request, user_id):
    """
    Suspend, bannit ou réactive un compte utilisateur.
    Réservé aux administrateurs.
    """
    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'error': 'Utilisateur introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    serializer = UpdateUserStatusSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    old_status = user.status
    user.status = serializer.validated_data['status']

    # Désactiver le compte si banni
    if user.status == 'banned':
        user.is_active = False
    elif user.status == 'active':
        user.is_active = True

    user.save(update_fields=['status', 'is_active'])

    return Response({
        'success': True,
        'message': f'Statut de {user.email} : {old_status} → {user.status}',
        'user': {'id': str(user.id), 'email': user.email, 'status': user.status},
    })


@extend_schema(summary="Modifier le rôle d'un utilisateur", tags=["admin"])
@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def update_user_role(request, user_id):
    """
    Donne ou retire les droits staff, premium, vérification identité.
    Réservé aux administrateurs.
    """
    from datetime import timedelta
    from django.utils import timezone

    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'error': 'Utilisateur introuvable.'}, status=status.HTTP_404_NOT_FOUND)

    serializer = UpdateUserRoleSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    fields_updated = []

    if 'is_staff' in data:
        user.is_staff = data['is_staff']
        fields_updated.append('is_staff')

    if 'identity_verified' in data:
        user.identity_verified = data['identity_verified']
        fields_updated.append('identity_verified')

    if 'is_premium' in data:
        user.is_premium = data['is_premium']
        fields_updated.append('is_premium')
        if data['is_premium'] and 'premium_days' in data:
            user.premium_expires_at = timezone.now() + timedelta(days=data['premium_days'])
            fields_updated.append('premium_expires_at')

    if fields_updated:
        user.save(update_fields=fields_updated)

    return Response({
        'success': True,
        'message': f'Rôle mis à jour pour {user.email}',
        'fields_updated': fields_updated,
        'user': UserSerializer(user, context={'request': request}).data,
    })


@extend_schema(summary="Liste des utilisateurs (admin)", tags=["admin"])
@api_view(['GET'])
@permission_classes([IsAdminUser])
def list_users(request):
    """
    Retourne la liste paginée des utilisateurs avec filtres.
    Réservé aux administrateurs.
    """
    from apps.core.pagination import StandardResultsSetPagination

    qs = User.objects.all().order_by('-created_at')

    # Filtres
    search = request.query_params.get('search')
    status_filter = request.query_params.get('status')
    account_type = request.query_params.get('account_type')
    is_premium = request.query_params.get('is_premium')

    if search:
        from django.db.models import Q
        qs = qs.filter(
            Q(email__icontains=search) |
            Q(first_name__icontains=search) |
            Q(last_name__icontains=search)
        )
    if status_filter:
        qs = qs.filter(status=status_filter)
    if account_type:
        qs = qs.filter(account_type=account_type)
    if is_premium is not None:
        qs = qs.filter(is_premium=is_premium.lower() == 'true')

    paginator = StandardResultsSetPagination()
    page = paginator.paginate_queryset(qs, request)
    serializer = UserSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)
