"""
AES MARKET — Modèles Géolocalisation
Référentiel des pays, régions, villes couvertes par AES Market.
"""
from django.db import models
from django.utils.translation import gettext_lazy as _


class Country(models.Model):
    code = models.CharField(max_length=2, primary_key=True)
    name = models.CharField(max_length=100)
    name_en = models.CharField(max_length=100, blank=True)
    flag = models.CharField(max_length=10, blank=True)
    currency = models.CharField(max_length=3, default='XOF')
    phone_prefix = models.CharField(max_length=10, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('pays')
        verbose_name_plural = _('pays')
        ordering = ['name']

    def __str__(self):
        return f'{self.flag} {self.name}'


class City(models.Model):
    country = models.ForeignKey(Country, on_delete=models.CASCADE, related_name='cities')
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120)
    is_major = models.BooleanField(default=False)
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    population = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        verbose_name = _('ville')
        unique_together = [('country', 'slug')]
        ordering = ['-is_major', 'name']

    def __str__(self):
        return f'{self.name}, {self.country.name}'
