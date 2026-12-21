"""AES MARKET — Administration : Géolocalisation"""
from django.contrib import admin
from .models import Country, City


class CityInline(admin.TabularInline):
    model = City
    extra = 0
    fields = ['name', 'slug', 'is_major', 'latitude', 'longitude', 'population']
    readonly_fields = ['slug']


@admin.register(Country)
class CountryAdmin(admin.ModelAdmin):
    inlines = [CityInline]
    list_display = ['flag', 'code', 'name', 'currency', 'phone_prefix', 'is_active']
    list_filter = ['is_active', 'currency']
    list_editable = ['is_active']
    search_fields = ['name', 'code']


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ['name', 'country', 'is_major', 'latitude', 'longitude', 'population']
    list_filter = ['country', 'is_major']
    search_fields = ['name']
    list_select_related = ['country']
