"""AES MARKET — Migration initiale : Messagerie"""
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True
    dependencies = [
        ('listings', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Conversation',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('is_archived_by_buyer', models.BooleanField(default=False)),
                ('is_archived_by_seller', models.BooleanField(default=False)),
                ('last_message_at', models.DateTimeField(db_index=True, null=True, blank=True)),
                ('unread_count_buyer', models.PositiveSmallIntegerField(default=0)),
                ('unread_count_seller', models.PositiveSmallIntegerField(default=0)),
                ('listing', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='conversations', to='listings.listing')),
                ('buyer', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='conversations_as_buyer',
                    to=settings.AUTH_USER_MODEL)),
                ('seller', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='conversations_as_seller',
                    to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'conversation',
                'ordering': ['-last_message_at'],
                'unique_together': {('listing', 'buyer', 'seller')},
            },
        ),
        migrations.CreateModel(
            name='Message',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('message_type', models.CharField(
                    choices=[('text','Texte'),('image','Image'),
                             ('offer','Offre de prix'),('system','Système')],
                    default='text', max_length=10)),
                ('content', models.TextField(blank=True)),
                ('image', models.ImageField(null=True, blank=True, upload_to='messages/images/')),
                ('offer_amount', models.DecimalField(
                    decimal_places=2, max_digits=15, null=True, blank=True)),
                ('is_read', models.BooleanField(db_index=True, default=False)),
                ('read_at', models.DateTimeField(null=True, blank=True)),
                ('is_deleted', models.BooleanField(default=False)),
                ('conversation', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='messages', to='messaging.conversation')),
                ('sender', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='sent_messages', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'message',
                'ordering': ['created_at'],
            },
        ),
    ]
