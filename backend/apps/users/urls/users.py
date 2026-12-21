"""AES MARKET — URLs Utilisateurs (Étape 2 : ajout routes admin)"""
from django.urls import path
from apps.users.views.users import MeView, PublicProfileView, user_listings, delete_account
from apps.users.views.admin_views import update_user_status, update_user_role, list_users

urlpatterns = [
    # Mon profil
    path('me/',        MeView.as_view(),  name='user-me'),
    path('me/delete/', delete_account,   name='user-delete'),

    # Profil public
    path('<uuid:id>/',          PublicProfileView.as_view(), name='user-public-profile'),
    path('<uuid:id>/listings/', user_listings,               name='user-listings'),

    # Administration des utilisateurs (staff uniquement)
    path('admin/list/',                    list_users,          name='admin-user-list'),
    path('admin/<uuid:user_id>/status/',   update_user_status,  name='admin-user-status'),
    path('admin/<uuid:user_id>/role/',     update_user_role,    name='admin-user-role'),
]
