"""
AES MARKET — Migration initiale : Utilisateurs
Générée manuellement pour l'étape 2
"""
import uuid
import django.db.models.deletion
import django.utils.timezone
import phonenumber_field.modelfields
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('auth', '0012_alter_user_first_name_max_length'),
    ]

    operations = [
        migrations.CreateModel(
            name='User',
            fields=[
                ('password', models.CharField(max_length=128, verbose_name='password')),
                ('last_login', models.DateTimeField(blank=True, null=True, verbose_name='last login')),
                ('is_superuser', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True)),
                ('email', models.EmailField(db_index=True, max_length=254, unique=True, verbose_name='email')),
                ('first_name', models.CharField(blank=True, max_length=60, verbose_name='prénom')),
                ('last_name', models.CharField(blank=True, max_length=60, verbose_name='nom')),
                ('username', models.CharField(blank=True, max_length=50, null=True, unique=True, verbose_name="nom d'utilisateur")),
                ('phone', phonenumber_field.modelfields.PhoneNumberField(blank=True, null=True, region=None, unique=True, verbose_name='téléphone')),
                ('avatar', models.ImageField(blank=True, null=True, upload_to='avatars/', verbose_name='avatar')),
                ('bio', models.TextField(blank=True, max_length=500, verbose_name='biographie')),
                ('account_type', models.CharField(choices=[('personal', 'Particulier'), ('professional', 'Professionnel')], default='personal', max_length=20, verbose_name='type de compte')),
                ('status', models.CharField(choices=[('active', 'Actif'), ('suspended', 'Suspendu'), ('banned', 'Banni')], default='active', max_length=20, verbose_name='statut')),
                ('country', models.CharField(default='CI', max_length=2, verbose_name='pays')),
                ('city', models.CharField(blank=True, max_length=100, verbose_name='ville')),
                ('address', models.CharField(blank=True, max_length=255, verbose_name='adresse')),
                ('email_verified', models.BooleanField(default=False, verbose_name='email vérifié')),
                ('phone_verified', models.BooleanField(default=False, verbose_name='téléphone vérifié')),
                ('identity_verified', models.BooleanField(default=False, verbose_name='identité vérifiée')),
                ('is_premium', models.BooleanField(default=False, verbose_name='premium')),
                ('premium_expires_at', models.DateTimeField(blank=True, null=True, verbose_name='expiration premium')),
                ('is_active', models.BooleanField(default=True, verbose_name='actif')),
                ('is_staff', models.BooleanField(default=False, verbose_name='staff')),
                ('total_listings', models.PositiveIntegerField(default=0, verbose_name='total annonces')),
                ('total_sales', models.PositiveIntegerField(default=0, verbose_name='total ventes')),
                ('rating', models.DecimalField(decimal_places=2, default=0.0, max_digits=3, verbose_name='note')),
                ('rating_count', models.PositiveIntegerField(default=0, verbose_name="nombre d'avis")),
                ('last_seen', models.DateTimeField(blank=True, null=True, verbose_name='dernière activité')),
                ('groups', models.ManyToManyField(blank=True, related_name='user_set', related_query_name='user', to='auth.group')),
                ('user_permissions', models.ManyToManyField(blank=True, related_name='user_set', related_query_name='user', to='auth.permission')),
            ],
            options={
                'verbose_name': 'utilisateur',
                'verbose_name_plural': 'utilisateurs',
                'ordering': ['-created_at'],
                'indexes': [
                    models.Index(fields=['email'], name='users_user_email_idx'),
                    models.Index(fields=['phone'], name='users_user_phone_idx'),
                    models.Index(fields=['country', 'city'], name='users_user_location_idx'),
                    models.Index(fields=['status', 'is_active'], name='users_user_status_idx'),
                ],
            },
        ),
        migrations.CreateModel(
            name='UserProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('company_name', models.CharField(blank=True, max_length=200, verbose_name='nom entreprise')),
                ('company_description', models.TextField(blank=True, verbose_name='description')),
                ('website', models.URLField(blank=True, verbose_name='site web')),
                ('facebook', models.URLField(blank=True, verbose_name='Facebook')),
                ('whatsapp', phonenumber_field.modelfields.PhoneNumberField(blank=True, null=True, region=None, verbose_name='WhatsApp')),
                ('show_phone', models.BooleanField(default=True, verbose_name='afficher téléphone')),
                ('show_email', models.BooleanField(default=False, verbose_name='afficher email')),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='profile', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'profil utilisateur',
            },
        ),
        migrations.CreateModel(
            name='UserVerification',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('verification_type', models.CharField(choices=[('email', 'Email'), ('phone', 'Téléphone'), ('password_reset', 'Réinitialisation mot de passe')], max_length=20)),
                ('code', models.CharField(max_length=6)),
                ('token', models.UUIDField(default=uuid.uuid4, unique=True)),
                ('is_used', models.BooleanField(default=False)),
                ('expires_at', models.DateTimeField()),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='verifications', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'vérification',
                'ordering': ['-created_at'],
            },
        ),
    ]
