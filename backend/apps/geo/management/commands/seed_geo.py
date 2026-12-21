"""
AES MARKET — Commande : Initialiser pays et villes africains
Usage : python manage.py seed_geo
"""
from django.core.management.base import BaseCommand
from django.utils.text import slugify

COUNTRIES_DATA = [
    {'code': 'CI', 'name': "Côte d'Ivoire", 'name_en': "Ivory Coast",    'flag': '🇨🇮', 'currency': 'XOF', 'phone_prefix': '+225'},
    {'code': 'SN', 'name': 'Sénégal',        'name_en': 'Senegal',        'flag': '🇸🇳', 'currency': 'XOF', 'phone_prefix': '+221'},
    {'code': 'BJ', 'name': 'Bénin',          'name_en': 'Benin',          'flag': '🇧🇯', 'currency': 'XOF', 'phone_prefix': '+229'},
    {'code': 'TG', 'name': 'Togo',           'name_en': 'Togo',           'flag': '🇹🇬', 'currency': 'XOF', 'phone_prefix': '+228'},
    {'code': 'BF', 'name': 'Burkina Faso',   'name_en': 'Burkina Faso',   'flag': '🇧🇫', 'currency': 'XOF', 'phone_prefix': '+226'},
    {'code': 'ML', 'name': 'Mali',           'name_en': 'Mali',           'flag': '🇲🇱', 'currency': 'XOF', 'phone_prefix': '+223'},
    {'code': 'GN', 'name': 'Guinée',         'name_en': 'Guinea',         'flag': '🇬🇳', 'currency': 'GNF', 'phone_prefix': '+224'},
    {'code': 'CM', 'name': 'Cameroun',       'name_en': 'Cameroon',       'flag': '🇨🇲', 'currency': 'XAF', 'phone_prefix': '+237'},
    {'code': 'GH', 'name': 'Ghana',          'name_en': 'Ghana',          'flag': '🇬🇭', 'currency': 'GHS', 'phone_prefix': '+233'},
    {'code': 'NG', 'name': 'Nigeria',        'name_en': 'Nigeria',        'flag': '🇳🇬', 'currency': 'NGN', 'phone_prefix': '+234'},
]

# Villes : (nom, lat, lng, is_major, population)
CITIES_DATA = {
    'CI': [
        ('Abidjan',       5.3599, -4.0083,  True,  5000000),
        ('Bouaké',        7.6899, -5.0342,  True,   800000),
        ('Yamoussoukro',  6.8276, -5.2893,  True,   300000),
        ('San-Pédro',     4.7499, -6.6363,  True,   250000),
        ('Korhogo',       9.4581, -5.6295,  True,   200000),
        ('Man',           7.4127, -7.5561,  False,  150000),
        ('Daloa',         6.8771, -6.4502,  False,  180000),
        ('Gagnoa',        6.1319, -5.9508,  False,  120000),
    ],
    'SN': [
        ('Dakar',        14.7167, -17.4677, True,  3700000),
        ('Thiès',        14.7833, -16.9167, True,   400000),
        ('Kaolack',      14.1500, -16.0667, True,   250000),
        ('Ziguinchor',   12.5500, -16.2667, True,   200000),
        ('Saint-Louis',  16.0333, -16.5000, True,   250000),
        ('Touba',        14.8667, -15.8833, True,   900000),
        ('Mbour',        14.4000, -16.9667, False,  250000),
    ],
    'BJ': [
        ('Cotonou',       6.3654, 2.4183,  True,   800000),
        ('Porto-Novo',    6.3667, 2.6167,  True,   300000),
        ('Parakou',       9.3333, 2.6333,  True,   250000),
        ('Abomey-Calavi', 6.4500, 2.3500,  True,   600000),
        ('Natitingou',    10.3167, 1.3833, False,  100000),
    ],
    'TG': [
        ('Lomé',         6.1375, 1.2123,  True,  1000000),
        ('Sokodé',       8.9833, 1.1333,  True,   120000),
        ('Kara',         9.5500, 1.1833,  True,   100000),
        ('Atakpamé',     7.5333, 1.1333,  False,   80000),
    ],
    'BF': [
        ('Ouagadougou',  12.3639, -1.5331, True,  2800000),
        ('Bobo-Dioulasso', 11.1731, -4.2975, True, 600000),
        ('Koudougou',    12.2667, -2.3667, True,   100000),
        ('Banfora',      10.6333, -4.7667, False,   80000),
    ],
    'ML': [
        ('Bamako',       12.6392, -8.0029, True,  2800000),
        ('Sikasso',      11.3167, -5.6667, True,   200000),
        ('Ségou',        13.4500, -6.2667, True,   130000),
        ('Mopti',        14.4833, -4.2000, True,   120000),
    ],
    'GN': [
        ('Conakry',       9.5370, -13.6773, True, 2000000),
        ('Nzérékoré',     7.7500, -8.8167,  True,  200000),
        ('Kankan',        10.3833, -9.3000, True,  150000),
    ],
    'CM': [
        ('Douala',        4.0511, 9.7679,  True,  3500000),
        ('Yaoundé',       3.8480, 11.5021, True,  3500000),
        ('Garoua',        9.3000, 13.3833, True,   500000),
        ('Bafoussam',     5.4833, 10.4167, True,   400000),
        ('Bamenda',       5.9667, 10.1667, True,   400000),
    ],
    'GH': [
        ('Accra',         5.5500, -0.2167, True,  3500000),
        ('Kumasi',        6.6885, -1.6244, True,  3000000),
        ('Tamale',        9.4008, -0.8393, True,   500000),
        ('Sekondi-Takoradi', 4.9333, -1.7167, True, 400000),
    ],
    'NG': [
        ('Lagos',          6.4550, 3.3841,  True, 15000000),
        ('Abuja',          9.0765, 7.3986,  True,  3500000),
        ('Kano',          12.0000, 8.5167,  True,  4000000),
        ('Ibadan',         7.3776, 3.9470,  True,  3600000),
        ('Port Harcourt',  4.7485, 7.0205,  True,  2300000),
        ('Enugu',          6.4528, 7.5100,  True,   900000),
    ],
}


class Command(BaseCommand):
    help = 'Initialise les pays et villes africains pour AES Market'

    def handle(self, *args, **options):
        from apps.geo.models import Country, City

        self.stdout.write('\n🌍 Initialisation des pays et villes...\n')
        countries_created = 0
        cities_created = 0

        for data in COUNTRIES_DATA:
            country, created = Country.objects.update_or_create(
                code=data['code'],
                defaults=data,
            )
            if created:
                countries_created += 1
                self.stdout.write(f"  ✅ Pays : {data['flag']} {data['name']}")

            # Villes du pays
            for city_data in CITIES_DATA.get(data['code'], []):
                name, lat, lng, is_major, population = city_data
                city_slug = slugify(name)
                city, city_created = City.objects.update_or_create(
                    country=country,
                    slug=city_slug,
                    defaults={
                        'name': name,
                        'latitude': lat,
                        'longitude': lng,
                        'is_major': is_major,
                        'population': population,
                    }
                )
                if city_created:
                    cities_created += 1

        self.stdout.write(self.style.SUCCESS(
            f'\n🎉 Terminé ! {countries_created} pays, {cities_created} villes créés.\n'
        ))
