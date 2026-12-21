"""
AES MARKET — Migration initiale : Annonces
"""
import uuid
import django.contrib.gis.db.models.fields
import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('categories', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Listing',
            fields=[
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True)),
                ('is_deleted', models.BooleanField(db_index=True, default=False)),
                ('deleted_at', models.DateTimeField(blank=True, null=True)),
                ('title', models.CharField(db_index=True, max_length=150, verbose_name='titre')),
                ('slug', models.SlugField(max_length=200, unique=True, verbose_name='slug')),
                ('description', models.TextField(verbose_name='description')),
                ('price', models.DecimalField(blank=True, decimal_places=2, max_digits=15, null=True, verbose_name='prix')),
                ('currency', models.CharField(default='XOF', max_length=3, verbose_name='devise')),
                ('price_negotiable', models.BooleanField(default=False, verbose_name='prix négociable')),
                ('price_on_request', models.BooleanField(default=False, verbose_name='prix sur demande')),
                ('transaction_type', models.CharField(
                    choices=[('sell','Vente'),('rent','Location'),('give','Don'),('exchange','Échange'),('service','Service')],
                    default='sell', max_length=20, verbose_name='type transaction')),
                ('condition', models.CharField(
                    choices=[('new','Neuf'),('like_new','Comme neuf'),('good','Bon état'),('fair','État moyen'),('poor','Mauvais état')],
                    default='good', max_length=20, verbose_name='état')),
                ('country', models.CharField(default='CI', max_length=2, verbose_name='pays')),
                ('city', models.CharField(db_index=True, max_length=100, verbose_name='ville')),
                ('address', models.CharField(blank=True, max_length=255, verbose_name='adresse')),
                ('location', django.contrib.gis.db.models.fields.PointField(blank=True, null=True, srid=4326, verbose_name='coordonnées GPS')),
                ('zip_code', models.CharField(blank=True, max_length=10, verbose_name='code postal')),
                ('status', models.CharField(
                    choices=[('draft','Brouillon'),('pending','En attente de validation'),('active','Active'),
                             ('paused','Mise en pause'),('sold','Vendu / Loué'),('expired','Expirée'),('rejected','Rejetée')],
                    db_index=True, default='pending', max_length=20, verbose_name='statut')),
                ('rejection_reason', models.TextField(blank=True, verbose_name='raison du rejet')),
                ('is_featured', models.BooleanField(db_index=True, default=False, verbose_name='mise en avant')),
                ('is_urgent', models.BooleanField(default=False, verbose_name='urgent')),
                ('is_top', models.BooleanField(default=False, verbose_name='en tête de liste')),
                ('featured_until', models.DateTimeField(blank=True, null=True)),
                ('boost_level', models.PositiveSmallIntegerField(default=0, verbose_name='niveau de boost')),
                ('expires_at', models.DateTimeField(blank=True, null=True, verbose_name='expire le')),
                ('contact_phone', models.CharField(blank=True, max_length=20, verbose_name='téléphone contact')),
                ('contact_whatsapp', models.CharField(blank=True, max_length=20, verbose_name='WhatsApp contact')),
                ('show_phone', models.BooleanField(default=True, verbose_name='afficher téléphone')),
                ('views_count', models.PositiveIntegerField(db_index=True, default=0, verbose_name='vues')),
                ('favorites_count', models.PositiveIntegerField(default=0, verbose_name='favoris')),
                ('messages_count', models.PositiveIntegerField(default=0, verbose_name='messages')),
                ('reference_number', models.CharField(max_length=20, unique=True, verbose_name='numéro de référence')),
                ('category', models.ForeignKey(
                    on_delete=django.db.models.deletion.PROTECT,
                    related_name='listings', to='categories.category', verbose_name='catégorie')),
                ('user', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='listings', to=settings.AUTH_USER_MODEL, verbose_name='vendeur')),
            ],
            options={
                'verbose_name': 'annonce',
                'verbose_name_plural': 'annonces',
                'ordering': ['-is_featured', '-is_top', '-created_at'],
            },
        ),
        migrations.CreateModel(
            name='ListingImage',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('image', models.ImageField(upload_to='listings/images/', verbose_name='image')),
                ('cloudinary_url', models.URLField(blank=True, verbose_name='URL Cloudinary')),
                ('is_cover', models.BooleanField(default=False, verbose_name='image principale')),
                ('order', models.PositiveSmallIntegerField(default=0, verbose_name='ordre')),
                ('alt_text', models.CharField(blank=True, max_length=200, verbose_name='texte alternatif')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('listing', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='images', to='listings.listing')),
            ],
            options={'verbose_name': 'image annonce', 'ordering': ['-is_cover', 'order']},
        ),
        migrations.CreateModel(
            name='ListingVideo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('video', models.FileField(upload_to='listings/videos/', verbose_name='vidéo')),
                ('cloudinary_url', models.URLField(blank=True)),
                ('thumbnail', models.ImageField(blank=True, null=True, upload_to='listings/thumbnails/')),
                ('duration', models.PositiveIntegerField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('listing', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='videos', to='listings.listing')),
            ],
            options={'verbose_name': 'vidéo annonce'},
        ),
        migrations.CreateModel(
            name='ListingAttribute',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('name', models.CharField(max_length=100, verbose_name='attribut')),
                ('value', models.CharField(max_length=255, verbose_name='valeur')),
                ('unit', models.CharField(blank=True, max_length=20, verbose_name='unité')),
                ('listing', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='attributes', to='listings.listing')),
            ],
            options={'verbose_name': 'attribut annonce', 'unique_together': {('listing', 'name')}},
        ),
        migrations.CreateModel(
            name='ListingFavorite',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('listing', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='favorited_by', to='listings.listing')),
                ('user', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='favorites', to=settings.AUTH_USER_MODEL)),
            ],
            options={'verbose_name': 'favori', 'unique_together': {('user', 'listing')}},
        ),
        migrations.CreateModel(
            name='ListingReport',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True)),
                ('reason', models.CharField(
                    choices=[('spam','Spam'),('fraud','Arnaque / Fraude'),('prohibited','Article interdit'),
                             ('inappropriate','Contenu inapproprié'),('duplicate','Annonce dupliquée'),
                             ('wrong_category','Mauvaise catégorie'),('other','Autre')],
                    max_length=20, verbose_name='raison')),
                ('description', models.TextField(blank=True, verbose_name='description')),
                ('is_resolved', models.BooleanField(default=False, verbose_name='résolu')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('listing', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='reports', to='listings.listing')),
                ('reporter', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='reports_made', to=settings.AUTH_USER_MODEL)),
            ],
            options={'verbose_name': 'signalement', 'unique_together': {('reporter', 'listing')}},
        ),
        migrations.AddIndex(
            model_name='listing',
            index=models.Index(fields=['status', 'is_deleted'], name='listings_status_deleted_idx'),
        ),
        migrations.AddIndex(
            model_name='listing',
            index=models.Index(fields=['category', 'status'], name='listings_cat_status_idx'),
        ),
        migrations.AddIndex(
            model_name='listing',
            index=models.Index(fields=['user', 'status'], name='listings_user_status_idx'),
        ),
        migrations.AddIndex(
            model_name='listing',
            index=models.Index(fields=['city', 'status'], name='listings_city_status_idx'),
        ),
        migrations.AddIndex(
            model_name='listing',
            index=models.Index(fields=['is_featured', 'status'], name='listings_featured_idx'),
        ),
    ]
