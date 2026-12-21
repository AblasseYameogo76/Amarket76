"""AES MARKET — Commande : Initialiser les plans tarifaires"""
from django.core.management.base import BaseCommand

class Command(BaseCommand):
    help = 'Initialise les plans tarifaires AES Market'

    def handle(self, *args, **options):
        from apps.payments.models import PricingPlan
        created = 0
        for plan_data in PricingPlan.get_default_plans():
            _, was_created = PricingPlan.objects.update_or_create(
                plan_type=plan_data['plan_type'],
                defaults=plan_data,
            )
            if was_created:
                created += 1
                self.stdout.write(f'  ✅ {plan_data["name"]} — {plan_data["price_xof"]} XOF')
        self.stdout.write(self.style.SUCCESS(f'\n🎉 {created} plans créés.'))
