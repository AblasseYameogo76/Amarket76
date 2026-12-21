"""AES MARKET — URLs Notifications (Étape 9)"""
from django.urls import path
from .views import (
    list_notifications, mark_all_read, mark_notification_read,
    delete_notification, unread_count,
    register_push_token, unregister_push_token,
    list_subscriptions, subscribe_category, unsubscribe_category,
    recommendations,
)

urlpatterns = [
    # Notifications in-app
    path('',                             list_notifications,     name='notif-list'),
    path('unread-count/',                unread_count,           name='notif-unread-count'),
    path('mark-all-read/',               mark_all_read,          name='notif-mark-all-read'),
    path('<int:notif_id>/read/',         mark_notification_read, name='notif-read'),
    path('<int:notif_id>/delete/',       delete_notification,    name='notif-delete'),
    # Push tokens
    path('push/register/',               register_push_token,    name='push-register'),
    path('push/unregister/',             unregister_push_token,  name='push-unregister'),
    # Abonnements catégories
    path('subscriptions/',               list_subscriptions,     name='sub-list'),
    path('subscriptions/subscribe/',     subscribe_category,     name='sub-subscribe'),
    path('subscriptions/<int:category_id>/unsubscribe/', unsubscribe_category, name='sub-unsubscribe'),
    # Recommandations
    path('recommendations/',             recommendations,        name='recommendations'),
]
