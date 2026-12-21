# 🛒 AES Market

> Plateforme de petites annonces moderne pour l'Afrique  
> Similaire à Leboncoin · Jiji · Facebook Marketplace · Avito

---

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Technologies](#technologies)
3. [Structure du projet](#structure-du-projet)
4. [Installation rapide](#installation-rapide)
5. [Configuration](#configuration)
6. [Lancer le projet](#lancer-le-projet)
7. [API Documentation](#api-documentation)
8. [Feuille de route](#feuille-de-route)

---

## Vue d'ensemble

AES Market est une plateforme de petites annonces conçue spécifiquement pour l'Afrique de l'Ouest.  
Elle permet aux utilisateurs de **publier**, **rechercher** et **contacter** des vendeurs en toute simplicité.

**Catégories :**
🚗 Véhicules · 🏠 Immobilier · 💼 Emplois · 🛠️ Services  
📱 Électronique · 👕 Mode · 🪑 Maison · 🐄 Agriculture

---

## Technologies

| Couche       | Technologie                        |
|--------------|------------------------------------|
| Backend      | Django 5 + Django REST Framework   |
| Authentification | JWT (SimpleJWT)               |
| Base de données | PostgreSQL 16 + PostGIS         |
| Cache        | Redis 7                            |
| Tâches async | Celery + Celery Beat               |
| Frontend     | React 18 + TypeScript + Vite       |
| Styles       | TailwindCSS 3                      |
| État global  | Zustand + React Query              |
| PWA          | vite-plugin-pwa (installable)      |
| Médias       | Cloudinary (prod) / local (dev)    |
| Reverse proxy | Nginx                             |
| Containers   | Docker + Docker Compose            |

---

## Structure du projet

```
aes-market/
├── backend/                    # API Django
│   ├── config/                 # Settings, URLs, WSGI, ASGI, Celery
│   ├── apps/
│   │   ├── core/               # Modèles abstraits, permissions, pagination
│   │   ├── users/              # Utilisateurs, auth JWT, vérification
│   │   ├── categories/         # Catégories hiérarchiques (MPTT)
│   │   ├── listings/           # Annonces, images, favoris, signalements
│   │   ├── messaging/          # Chat privé (Étape 5)
│   │   ├── payments/           # Orange Money, Moov Money, Stripe (Étape 7)
│   │   ├── notifications/      # Push notifications (Étape 9)
│   │   └── geo/                # Pays, villes, géolocalisation (Étape 6)
│   ├── scripts/
│   │   └── init_db.sql         # Init PostgreSQL + extensions PostGIS
│   ├── requirements.txt
│   ├── manage.py
│   └── Dockerfile
│
├── frontend/                   # App React PWA
│   ├── src/
│   │   ├── api/                # Client Axios + services API
│   │   ├── components/         # Composants réutilisables
│   │   │   ├── layout/         # Navbar, Footer, Layouts
│   │   │   ├── listings/       # ListingCard
│   │   │   └── ui/             # Spinner, Skeleton, etc.
│   │   ├── pages/              # Pages React (routes)
│   │   │   ├── auth/           # Login, Register, ForgotPassword
│   │   │   └── profile/        # Profile, MyListings, Favorites
│   │   ├── hooks/              # Hooks React Query personnalisés
│   │   ├── store/              # Zustand (auth + UI)
│   │   ├── types/              # Types TypeScript globaux
│   │   └── utils/              # Fonctions utilitaires
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── package.json
│   └── Dockerfile
│
├── nginx/                      # Reverse proxy
│   ├── nginx.conf
│   └── conf.d/default.conf
│
├── docker-compose.yml          # Orchestration complète
├── .env.example                # Variables d'environnement (à copier en .env)
├── Makefile                    # Commandes simplifiées
└── README.md
```

---

## Installation rapide

### Prérequis
- **Docker** ≥ 24.0 et **Docker Compose** ≥ 2.20
- **Git**

### Étapes

```bash
# 1. Cloner le projet
git clone https://github.com/votre-repo/aes-market.git
cd aes-market

# 2. Copier et configurer les variables d'environnement
cp .env.example .env
# Éditez .env avec vos valeurs

# 3. Installation complète en une commande
make setup
```

---

## Configuration

Éditez le fichier `.env` à la racine :

```env
# Obligatoire en production
SECRET_KEY=votre-cle-secrete-50-caracteres
POSTGRES_PASSWORD=mot-de-passe-fort

# Email (pour les vérifications)
EMAIL_HOST_USER=votre@gmail.com
EMAIL_HOST_PASSWORD=votre-app-password

# Cloudinary (pour les images en production)
CLOUDINARY_CLOUD_NAME=votre-cloud
CLOUDINARY_API_KEY=votre-cle
CLOUDINARY_API_SECRET=votre-secret
```

---

## Lancer le projet

```bash
# Démarrer tous les services
make up

# Voir les logs
make logs

# Ouvrir le shell Django
make shell

# Lancer les migrations
make migrate

# Initialiser les catégories (à faire une seule fois)
make seed

# Créer un compte administrateur
make superuser

# Arrêter les services
make down
```

### URLs disponibles

| Service         | URL                                    |
|-----------------|----------------------------------------|
| Frontend React  | http://localhost:3000                  |
| Backend API     | http://localhost:8000/api/v1/          |
| Swagger UI      | http://localhost:8000/api/v1/docs/     |
| ReDoc           | http://localhost:8000/api/v1/redoc/    |
| Admin Django    | http://localhost:8000/admin/           |
| Via Nginx       | http://localhost:80                    |

---

## API Documentation

L'API REST est entièrement documentée via **Swagger / OpenAPI 3**.

Accédez à : `http://localhost:8000/api/v1/docs/`

### Principaux endpoints

```
POST   /api/v1/auth/register/          → Inscription
POST   /api/v1/auth/login/             → Connexion (retourne JWT)
POST   /api/v1/auth/token/refresh/     → Rafraîchir le token
POST   /api/v1/auth/verify-email/      → Vérifier l'email

GET    /api/v1/users/me/               → Mon profil
PATCH  /api/v1/users/me/               → Modifier mon profil
GET    /api/v1/users/<id>/             → Profil public

GET    /api/v1/categories/             → Liste des catégories
GET    /api/v1/categories/tree/        → Arbre complet

GET    /api/v1/listings/               → Liste des annonces (+ filtres)
POST   /api/v1/listings/               → Créer une annonce
GET    /api/v1/listings/<slug>/        → Détail d'une annonce
PATCH  /api/v1/listings/<slug>/        → Modifier une annonce
DELETE /api/v1/listings/<slug>/        → Supprimer une annonce
POST   /api/v1/listings/<slug>/upload_image/    → Ajouter une image
POST   /api/v1/listings/<slug>/toggle_favorite/ → Gérer les favoris
GET    /api/v1/listings/my-listings/   → Mes annonces
GET    /api/v1/listings/favorites/     → Mes favoris
```

### Authentification

Toutes les requêtes protégées nécessitent le header :
```
Authorization: Bearer <access_token>
```

---

## Feuille de route

| Étape | Description                          | Statut     |
|-------|--------------------------------------|------------|
| 1     | Architecture & Base technique        | ✅ Fait     |
| 2     | Gestion des utilisateurs             | 🔜 Suivant |
| 3     | Publication des annonces             | 📋 Prévu   |
| 4     | Recherche & filtres avancés          | 📋 Prévu   |
| 5     | Messagerie entre utilisateurs        | 📋 Prévu   |
| 6     | Géolocalisation & cartes             | 📋 Prévu   |
| 7     | Paiements (Orange Money, Stripe)     | 📋 Prévu   |
| 8     | Administration & modération          | 📋 Prévu   |
| 9     | Notifications & engagement           | 📋 Prévu   |
| 10    | Sécurité & optimisation production   | 📋 Prévu   |

---

## Commandes utiles

```bash
make help           # Afficher toutes les commandes disponibles
make build          # Reconstruire les images Docker
make db-backup      # Sauvegarder la base de données
make test           # Lancer les tests backend
make lint           # Vérifier la qualité du code
```

---

## Licence

© 2025 AES Market. Tous droits réservés.
