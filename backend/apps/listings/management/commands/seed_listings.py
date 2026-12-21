"""
AES MARKET — Commande : Créer des annonces de démonstration
Usage : python manage.py seed_listings
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

User = get_user_model()

DEMO_LISTINGS = [
    {
        'category_slug': 'vehicles',
        'title': 'Toyota Yaris 2019 essence climatisée',
        'description': (
            'Vends Toyota Yaris 2019 en excellent état. Kilométrage : 45 000 km. '
            'Entretien régulier chez Toyota, carnet à jour. Climatisation, vitres électriques, '
            'régulateur de vitesse. Voiture de ville idéale. Prix ferme.'
        ),
        'price': 4500000,
        'currency': 'XOF',
        'city': 'Abidjan',
        'country': 'CI',
        'condition': 'good',
        'transaction_type': 'sell',
        'contact_phone': '+22507000001',
    },
    {
        'category_slug': 'electronics',
        'title': 'iPhone 14 Pro Max 256Go — Comme neuf',
        'description': (
            'iPhone 14 Pro Max 256Go couleur Noir Spatial. Acheté il y a 8 mois, '
            'toujours sous garantie Apple. Écran parfait, batterie 95%. '
            'Vendu avec boîte d\'origine, câble USB-C et chargeur.'
        ),
        'price': 380000,
        'currency': 'XOF',
        'city': 'Dakar',
        'country': 'SN',
        'condition': 'like_new',
        'transaction_type': 'sell',
        'contact_phone': '+221770000002',
    },
    {
        'category_slug': 'real_estate',
        'title': 'Appartement F3 meublé à louer — Cocody',
        'description': (
            'Bel appartement F3 entièrement meublé à Cocody, Riviera 3. '
            '2 chambres, salon, cuisine équipée, 2 salles de bain. '
            'Climatisé, sécurisé, parking. Idéal pour expatriés ou cadres. '
            'Disponible immédiatement.'
        ),
        'price': 450000,
        'currency': 'XOF',
        'city': 'Abidjan',
        'country': 'CI',
        'condition': 'good',
        'transaction_type': 'rent',
        'contact_phone': '+22507000003',
    },
    {
        'category_slug': 'furniture',
        'title': 'Canapé d\'angle cuir 6 places — Très bon état',
        'description': (
            'Vends canapé d\'angle en cuir véritable, 6 places, couleur marron. '
            'Très bon état général, légères traces d\'usure sur un accoudoir. '
            'Cause déménagement. À enlever sur place.'
        ),
        'price': 180000,
        'currency': 'XOF',
        'city': 'Cotonou',
        'country': 'BJ',
        'condition': 'good',
        'transaction_type': 'sell',
        'contact_phone': '+22997000004',
        'price_negotiable': True,
    },
    {
        'category_slug': 'jobs',
        'title': 'Recherche Développeur Web React/Django',
        'description': (
            'Startup fintech en croissance recherche un développeur web expérimenté. '
            'Maîtrise React.js et Django REST Framework requise. '
            'CDI, télétravail possible, salaire compétitif selon profil. '
            'Envoyez CV + portfolio à recrutement@startup.ci'
        ),
        'price': None,
        'price_on_request': True,
        'currency': 'XOF',
        'city': 'Abidjan',
        'country': 'CI',
        'condition': 'new',
        'transaction_type': 'service',
        'contact_phone': '+22507000005',
    },
    {
        'category_slug': 'fashion',
        'title': 'Robe de soirée dentelle — Taille M — Neuve',
        'description': (
            'Magnifique robe de soirée en dentelle noire, taille M (38). '
            'Jamais portée, étiquette encore attachée. Achetée 85 000 FCFA. '
            'Idéale pour mariage, gala ou soirée de gala.'
        ),
        'price': 45000,
        'currency': 'XOF',
        'city': 'Lomé',
        'country': 'TG',
        'condition': 'new',
        'transaction_type': 'sell',
        'contact_phone': '+22890000006',
    },
    {
        'category_slug': 'agriculture',
        'title': 'Vente de poussins de chair — Lot de 500',
        'description': (
            'Vends lot de 500 poussins de chair (Cobb 500), âge 1 jour. '
            'Vaccinés Marek et Newcastle. Issus d\'un couvoir certifié. '
            'Prix dégressif selon quantité. Livraison possible dans un rayon de 50 km.'
        ),
        'price': 750000,
        'currency': 'XOF',
        'city': 'Ouagadougou',
        'country': 'BF',
        'condition': 'new',
        'transaction_type': 'sell',
        'contact_phone': '+22670000007',
    },
    {
        'category_slug': 'services',
        'title': 'Cours particuliers Mathématiques et Physique — Lycée & Université',
        'description': (
            'Professeur diplômé (Master Mathématiques) donne cours particuliers. '
            'Lycée, Terminale, Licence. Préparation aux examens : BEPC, BAC, BTS. '
            'À domicile ou en ligne. Tarif : 5 000 FCFA/heure.'
        ),
        'price': 5000,
        'currency': 'XOF',
        'city': 'Abidjan',
        'country': 'CI',
        'condition': 'new',
        'transaction_type': 'service',
        'contact_phone': '+22507000008',
    },
]


class Command(BaseCommand):
    help = 'Crée des annonces de démonstration pour AES Market'

    def add_arguments(self, parser):
        parser.add_argument(
            '--user-email',
            type=str,
            default=None,
            help='Email du compte qui publiera les annonces (défaut : premier superuser)',
        )

    def handle(self, *args, **options):
        from apps.categories.models import Category
        from apps.listings.models import Listing
        import shortuuid
        from django.utils.text import slugify

        # Trouver l'utilisateur
        email = options.get('user_email')
        if email:
            try:
                user = User.objects.get(email=email)
            except User.DoesNotExist:
                self.stderr.write(f'Utilisateur introuvable : {email}')
                return
        else:
            user = User.objects.filter(is_superuser=True).first()
            if not user:
                user = User.objects.first()
            if not user:
                self.stderr.write(
                    'Aucun utilisateur trouvé. Créez d\'abord un compte : make superuser'
                )
                return

        self.stdout.write(f'\n📦 Création des annonces pour : {user.email}\n')

        created = 0
        skipped = 0

        for data in DEMO_LISTINGS:
            cat_slug = data.pop('category_slug')

            try:
                category = Category.objects.get(slug=cat_slug)
            except Category.DoesNotExist:
                # Essayer la catégorie parente
                try:
                    category = Category.objects.filter(
                        slug__startswith=cat_slug.split('_')[0]
                    ).first()
                    if not category:
                        self.stdout.write(f'  ⚠️  Catégorie "{cat_slug}" introuvable — ignorée')
                        skipped += 1
                        continue
                except Exception:
                    skipped += 1
                    continue

            title = data['title']
            if Listing.objects.filter(title=title, user=user).exists():
                self.stdout.write(f'  ⏭️  Existe déjà : {title[:50]}')
                skipped += 1
                continue

            slug = f"{slugify(title)[:80]}-{shortuuid.ShortUUID().random(length=6).lower()}"
            ref = f'AES-DEMO{created + 1:03d}'

            Listing.objects.create(
                user=user,
                category=category,
                slug=slug,
                reference_number=ref,
                status=Listing.Status.ACTIVE,
                **data,
            )

            self.stdout.write(f'  ✅ Créée : {title[:60]}')
            created += 1

        self.stdout.write(self.style.SUCCESS(
            f'\n🎉 Terminé ! {created} annonces créées, {skipped} ignorées.\n'
            f'   Consultez : http://localhost:3000\n'
        ))
