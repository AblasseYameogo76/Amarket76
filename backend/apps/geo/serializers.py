"""AES MARKET — Serializers Géolocalisation"""
from rest_framework import serializers
from .models import Country, City


class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ['id', 'name', 'slug', 'latitude', 'longitude', 'is_major', 'population']


class CountrySerializer(serializers.ModelSerializer):
    cities = CitySerializer(many=True, read_only=True)

    class Meta:
        model = Country
        fields = ['code', 'name', 'flag', 'currency', 'phone_prefix', 'cities']
