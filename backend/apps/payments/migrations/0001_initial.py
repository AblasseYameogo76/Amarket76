"""AES MARKET — Migration initiale : Paiements"""
import uuid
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
            name='PricingPlan',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('name', models.CharField(max_length=100)),
                ('plan_type', models.CharField(
                    choices=[('boost','Boost annonce'),('premium','Premium mensuel'),
                             ('top','En tête de liste'),('urgent','Badge Urgent')],
                    max_length=20, unique=True)),
                ('price_xof', models.DecimalField(decimal_places=2, max_digits=10)),
                ('price_usd', models.DecimalField(decimal_places=2, default=0, max_digits=8)),
                ('duration_days', models.PositiveSmallIntegerField(default=7)),
                ('description', models.TextField(blank=True)),
                ('is_active', models.BooleanField(default=True)),
                ('features', models.JSONField(blank=True, default=list)),
            ],
            options={'verbose_name': 'plan tarifaire'},
        ),
        migrations.CreateModel(
            name='Payment',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('payment_type', models.CharField(
                    choices=[('boost','Mise en avant annonce'),('premium','Abonnement Premium'),
                             ('top_listing','Annonce en tête de liste'),('urgent','Badge Urgent')],
                    max_length=20)),
                ('provider', models.CharField(
                    choices=[('orange_money','Orange Money'),('moov_money','Moov Money'),
                             ('stripe','Carte bancaire / Stripe'),('free','Gratuit')],
                    max_length=20)),
                ('status', models.CharField(
                    choices=[('pending','En attente'),('initiated','Initié'),('success','Succès'),
                             ('failed','Échoué'),('cancelled','Annulé'),('refunded','Remboursé'),
                             ('expired','Expiré')],
                    db_index=True, default='pending', max_length=15)),
                ('amount', models.DecimalField(decimal_places=2, max_digits=12)),
                ('currency', models.CharField(default='XOF', max_length=3)),
                ('provider_ref', models.CharField(blank=True, db_index=True, max_length=200)),
                ('provider_data', models.JSONField(blank=True, default=dict)),
                ('phone_number', models.CharField(blank=True, max_length=20)),
                ('description', models.CharField(blank=True, max_length=255)),
                ('duration_days', models.PositiveSmallIntegerField(default=7)),
                ('service_expires_at', models.DateTimeField(blank=True, null=True)),
                ('callback_data', models.JSONField(blank=True, default=dict)),
                ('listing', models.ForeignKey(
                    blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL,
                    related_name='payments', to='listings.listing')),
                ('user', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='payments', to=settings.AUTH_USER_MODEL)),
            ],
            options={'verbose_name': 'paiement', 'ordering': ['-created_at']},
        ),
    ]
