# ════════════════════════════════════════════
# AES MARKET — Makefile
# Commandes de développement simplifiées
# ════════════════════════════════════════════

.PHONY: help build up down restart logs shell migrate seed test lint

# Couleurs
GREEN  := \033[0;32m
YELLOW := \033[0;33m
RESET  := \033[0m

help: ## Afficher l'aide
	@echo ""
	@echo "$(GREEN)AES Market — Commandes disponibles$(RESET)"
	@echo "────────────────────────────────────────────"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(YELLOW)%-20s$(RESET) %s\n", $$1, $$2}'
	@echo ""

# ── Docker ────────────────────────────────
build: ## Construire tous les conteneurs
	docker compose build

up: ## Démarrer tous les services
	docker compose up -d
	@echo "$(GREEN)✅ Services démarrés$(RESET)"
	@echo "   Frontend : http://localhost:3000"
	@echo "   Backend  : http://localhost:8000"
	@echo "   API Docs : http://localhost:8000/api/v1/docs/"
	@echo "   Admin    : http://localhost:8000/admin/"

down: ## Arrêter tous les services
	docker compose down

restart: ## Redémarrer tous les services
	docker compose restart

logs: ## Voir les logs en temps réel
	docker compose logs -f

logs-backend: ## Logs backend uniquement
	docker compose logs -f backend

logs-frontend: ## Logs frontend uniquement
	docker compose logs -f frontend

# ── Django ────────────────────────────────
shell: ## Ouvrir le shell Django interactif
	docker compose exec backend python manage.py shell_plus

migrate: ## Appliquer toutes les migrations
	docker compose exec backend python manage.py migrate

makemigrations: ## Créer les fichiers de migration
	docker compose exec backend python manage.py makemigrations

seed: ## Initialiser les données de base (catégories, pays, villes)
	docker compose exec backend python manage.py seed_categories
	@echo "$(GREEN)✅ Catégories initialisées$(RESET)"

seed-listings: ## Créer des annonces de démonstration (Étape 3)
	docker compose exec backend python manage.py seed_listings
	@echo "$(GREEN)✅ Annonces de démo créées$(RESET)"

seed-geo: ## Initialiser pays et villes africains (Étape 6)
	docker compose exec backend python manage.py seed_geo
	@echo "$(GREEN)✅ Pays et villes initialisés$(RESET)"

seed-plans: ## Initialiser les plans tarifaires (Étape 7)
	docker compose exec backend python manage.py seed_plans
	@echo "$(GREEN)✅ Plans tarifaires créés$(RESET)"

health: ## Vérifier la santé du système (Étape 10)
	docker compose exec backend python manage.py health_check

backup: ## Sauvegarder la base de données (Étape 10)
	docker compose exec backend python manage.py backup_db
	@echo "$(GREEN)✅ Backup créé$(RESET)"

superuser: ## Créer un superutilisateur admin
	docker compose exec backend python manage.py createsuperuser

collectstatic: ## Collecter les fichiers statiques
	docker compose exec backend python manage.py collectstatic --noinput

# ── Tests ─────────────────────────────────
test: ## Lancer les tests backend
	docker compose exec backend pytest --cov=apps --cov-report=html -v

test-frontend: ## Lancer les tests frontend
	docker compose exec frontend npm test

# ── Qualité du code ───────────────────────
lint: ## Linter le code Python
	docker compose exec backend flake8 apps/
	docker compose exec backend black apps/ --check

format: ## Formater le code Python
	docker compose exec backend black apps/
	docker compose exec backend isort apps/

# ── Base de données ───────────────────────
db-shell: ## Ouvrir le shell PostgreSQL
	docker compose exec db psql -U aes_user -d aes_market

db-backup: ## Sauvegarder la base de données
	docker compose exec db pg_dump -U aes_user aes_market > backup_$(shell date +%Y%m%d_%H%M%S).sql
	@echo "$(GREEN)✅ Backup créé$(RESET)"

db-restore: ## Restaurer depuis un backup (usage: make db-restore FILE=backup.sql)
	docker compose exec -T db psql -U aes_user aes_market < $(FILE)

# ── Setup initial ─────────────────────────
setup: ## 🚀 Installation complète (première fois)
	@echo "$(GREEN)🚀 Installation d'AES Market...$(RESET)"
	cp -n .env.example .env || true
	docker compose build
	docker compose up -d db redis
	@sleep 5
	docker compose up -d
	@sleep 10
	docker compose exec backend python manage.py migrate
	docker compose exec backend python manage.py seed_categories
	@echo ""
	@echo "$(GREEN)✅ AES Market est prêt !$(RESET)"
	@echo "   → http://localhost:3000"
	@echo "   → Créez un admin : make superuser"
