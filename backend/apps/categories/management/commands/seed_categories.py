"""
AES MARKET — Commande : Initialiser les catégories par défaut
Usage : python manage.py seed_categories
"""
from django.core.management.base import BaseCommand
from django.utils.text import slugify
from apps.categories.models import Category


CATEGORIES_DATA = [
    {
        'name': 'Véhicules', 'slug': 'vehicles', 'icon': '🚗', 'order': 1,
        'children': [
            {'name': 'Voitures', 'slug': 'cars', 'icon': '🚗'},
            {'name': 'Motos & Scooters', 'slug': 'motorcycles', 'icon': '🏍️'},
            {'name': 'Camions & Utilitaires', 'slug': 'trucks', 'icon': '🚚'},
            {'name': 'Vélos', 'slug': 'bicycles', 'icon': '🚲'},
            {'name': 'Pièces & Accessoires', 'slug': 'car-parts', 'icon': '🔧'},
            {'name': 'Bateaux', 'slug': 'boats', 'icon': '⛵'},
        ],
    },
    {
        'name': 'Immobilier', 'slug': 'real_estate', 'icon': '🏠', 'order': 2,
        'children': [
            {'name': 'Maisons à vendre', 'slug': 'houses-for-sale', 'icon': '🏡'},
            {'name': 'Appartements à vendre', 'slug': 'apartments-for-sale', 'icon': '🏢'},
            {'name': 'Terrains', 'slug': 'lands', 'icon': '🗺️'},
            {'name': 'Locations maisons', 'slug': 'houses-for-rent', 'icon': '🔑'},
            {'name': 'Locations appartements', 'slug': 'apartments-for-rent', 'icon': '🏠'},
            {'name': 'Bureaux & Commerces', 'slug': 'commercial', 'icon': '🏪'},
        ],
    },
    {
        'name': 'Emplois & Recrutements', 'slug': 'jobs', 'icon': '💼', 'order': 3,
        'children': [
            {'name': 'Offres d\'emploi', 'slug': 'job-offers', 'icon': '📋'},
            {'name': 'Demandes d\'emploi', 'slug': 'job-seekers', 'icon': '👤'},
            {'name': 'Stages & Alternances', 'slug': 'internships', 'icon': '🎓'},
            {'name': 'Freelance', 'slug': 'freelance', 'icon': '💻'},
        ],
    },
    {
        'name': 'Services', 'slug': 'services', 'icon': '🛠️', 'order': 4,
        'children': [
            {'name': 'Cours & Formations', 'slug': 'education', 'icon': '📚'},
            {'name': 'BTP & Artisanat', 'slug': 'construction', 'icon': '🏗️'},
            {'name': 'Santé & Beauté', 'slug': 'health-beauty', 'icon': '💊'},
            {'name': 'Transport & Déménagement', 'slug': 'transport', 'icon': '🚛'},
            {'name': 'Informatique & Tech', 'slug': 'it-services', 'icon': '💻'},
            {'name': 'Événements & Traiteur', 'slug': 'events', 'icon': '🎉'},
        ],
    },
    {
        'name': 'Téléphones & Électronique', 'slug': 'electronics', 'icon': '📱', 'order': 5,
        'children': [
            {'name': 'Téléphones & Smartphones', 'slug': 'phones', 'icon': '📱'},
            {'name': 'Ordinateurs & Laptops', 'slug': 'computers', 'icon': '💻'},
            {'name': 'Tablettes', 'slug': 'tablets', 'icon': '📟'},
            {'name': 'TV & Audio', 'slug': 'tv-audio', 'icon': '📺'},
            {'name': 'Appareils photo', 'slug': 'cameras', 'icon': '📷'},
            {'name': 'Accessoires électroniques', 'slug': 'electronics-accessories', 'icon': '🎧'},
        ],
    },
    {
        'name': 'Mode & Accessoires', 'slug': 'fashion', 'icon': '👕', 'order': 6,
        'children': [
            {'name': 'Vêtements Femme', 'slug': 'women-clothing', 'icon': '👗'},
            {'name': 'Vêtements Homme', 'slug': 'men-clothing', 'icon': '👔'},
            {'name': 'Chaussures', 'slug': 'shoes', 'icon': '👟'},
            {'name': 'Sacs & Maroquinerie', 'slug': 'bags', 'icon': '👜'},
            {'name': 'Bijoux & Montres', 'slug': 'jewelry', 'icon': '💍'},
            {'name': 'Vêtements Enfant', 'slug': 'children-clothing', 'icon': '👶'},
        ],
    },
    {
        'name': 'Maison & Mobilier', 'slug': 'furniture', 'icon': '🪑', 'order': 7,
        'children': [
            {'name': 'Meubles', 'slug': 'furniture-items', 'icon': '🪑'},
            {'name': 'Électroménager', 'slug': 'appliances', 'icon': '🍳'},
            {'name': 'Décoration', 'slug': 'decoration', 'icon': '🖼️'},
            {'name': 'Jardinage', 'slug': 'gardening', 'icon': '🌱'},
            {'name': 'Cuisine & Art de la table', 'slug': 'kitchen', 'icon': '🍽️'},
        ],
    },
    {
        'name': 'Agriculture & Élevage', 'slug': 'agriculture', 'icon': '🐄', 'order': 8,
        'children': [
            {'name': 'Animaux d\'élevage', 'slug': 'livestock', 'icon': '🐄'},
            {'name': 'Semences & Plants', 'slug': 'seeds', 'icon': '🌾'},
            {'name': 'Équipements agricoles', 'slug': 'farm-equipment', 'icon': '🚜'},
            {'name': 'Produits agricoles', 'slug': 'farm-products', 'icon': '🥬'},
        ],
    },
    {
        'name': 'Sports & Loisirs', 'slug': 'sport', 'icon': '⚽', 'order': 9,
        'children': [
            {'name': 'Équipements sportifs', 'slug': 'sports-equipment', 'icon': '⚽'},
            {'name': 'Jeux & Jouets', 'slug': 'toys', 'icon': '🎮'},
            {'name': 'Livres & Musique', 'slug': 'books-music', 'icon': '📖'},
            {'name': 'Instruments de musique', 'slug': 'musical-instruments', 'icon': '🎸'},
        ],
    },
    {'name': 'Enfants & Bébés', 'slug': 'children', 'icon': '🧸', 'order': 10, 'children': []},
    {'name': 'Animaux de compagnie', 'slug': 'animals', 'icon': '🐾', 'order': 11, 'children': []},
    {'name': 'Autres', 'slug': 'other', 'icon': '📦', 'order': 12, 'children': []},
]


class Command(BaseCommand):
    help = 'Initialise les catégories par défaut d\'AES Market'

    def handle(self, *args, **options):
        created_total = 0
        skipped_total = 0

        for cat_data in CATEGORIES_DATA:
            children = cat_data.pop('children', [])
            parent, created = Category.objects.get_or_create(
                slug=cat_data['slug'],
                defaults={**cat_data, 'parent': None},
            )
            if created:
                created_total += 1
                self.stdout.write(f'  ✅ Créée : {parent.name}')
            else:
                skipped_total += 1
                self.stdout.write(f'  ⏭️  Existe : {parent.name}')

            for child_data in children:
                child, child_created = Category.objects.get_or_create(
                    slug=child_data['slug'],
                    defaults={**child_data, 'parent': parent},
                )
                if child_created:
                    created_total += 1

        # Reconstruire l'arbre MPTT
        Category.objects.rebuild()

        self.stdout.write(self.style.SUCCESS(
            f'\n🎉 Terminé ! {created_total} créées, {skipped_total} déjà existantes.'
        ))
