# SteamCity — Le Dernier Refuge

![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?logo=stripe&logoColor=white)

Application web full-stack de commerce et de gestion communautaire dans un univers steampunk / post-apocalyptique, développée en équipe dans le cadre du projet de fin de 2e année.

---

## Accès en ligne

L'application est déployée et accessible directement sans installation :

- **Application (Frontend)** : https://steamcitystatic.onrender.com
- **API Healthcheck (Backend)** : https://steamcityback.onrender.com/health
- **Maquette Figma** : [Télécharger la maquette](https://www.swisstransfer.com/dl/01a2600b-0fed-7220-aaaf-f9e5370943c8)

> **Note hébergement (Render Free Tier)** : le backend se met en veille après une période d'inactivité. Le premier chargement peut prendre **30 à 50 secondes** le temps du réveil (_cold start_) — un simple rafraîchissement suffit une fois l'API réveillée.

---

## Spécifications fonctionnelles

### Espace Public & Citoyens (`USER`)

- **Boutique & tarification dynamique** : catalogue paginé et triable dont les prix fluctuent automatiquement selon les consultations, les achats, la rareté du stock et les périodes d'inactivité (bornés entre 50 % et 200 % du prix de base).
- **Panier & commandes** : panier local persistant (`IndexedDB` via Dexie), contrôle temps réel du stock, application de codes promotionnels (pourcentage ou montant fixe), paiement sécurisé via **Stripe Checkout**, suivi des commandes et téléchargement de **factures PDF** générées côté serveur (PDFKit) et envoyées par e-mail.
- **Vie de la colonie** : jauge de toxicité atmosphérique en temps réel, journal public, agenda des évènements du bunker (vues mois/semaine), votes communautaires (`/votes`), système de likes et formulaire de contact.
- **Compte utilisateur** : inscription avec validation d'adresse e-mail, authentification à deux facteurs (**2FA par code OTP**), réinitialisation de mot de passe, modification du profil et suppression de compte.

### Espace Éditeur (`EDITOR`)

- Gestion du catalogue produits : création, édition, suppression et upload d'images (JPG/PNG/WebP).
- Accès au **chat interne en temps réel** (WebSocket / Socket.IO) avec historique persistant et indicateur de frappe.
- Consultation des produits sans impact sur la fluctuation des prix.

### Espace Administrateur (`ADMIN`)

- **Gestion des utilisateurs** : changement de rôle (`USER` / `EDITOR` / `ADMIN`) et bannissement / débannissement instantané (avec protection contre l'auto-bannissement).
- **Gestion commerciale** : suivi global des commandes, création, désactivation manuelle et suppression de codes promotionnels.
- **Pilotage de la colonie** : contrôle manuel du niveau de toxicité, création de sondages, gestion des évènements et notes de quart dans l'agenda, modération des demandes de contact et consultation des journaux d'erreurs.

---

## Stack technique & Architecture

Le projet est organisé en **monorepo (`npm workspaces`)** regroupant `frontend/` et `backend/`.

| Couche              | Technologies                                                                                                                             |
| :------------------ | :--------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**        | React 19, TypeScript, Vite 8, React Router 7, Dexie (`IndexedDB`), Socket.IO Client, Jest & Testing Library                              |
| **Backend**         | Node.js 24, Express 5, TypeScript, Prisma 7 (`@prisma/adapter-pg`), Zod 4, Socket.IO, BullMQ, Stripe, PDFKit, Multer, Vitest & Supertest |
| **Données & Cache** | PostgreSQL 17 (Supabase en prod / Docker en local), Redis 7 (file d'attente BullMQ + révocation JWT)                                     |
| **E-mails**         | API HTTPS **Brevo** (production) + fallback SMTP via Nodemailer (développement local)                                                    |
| **DevOps & CI**     | Docker & Docker Compose, GitHub Actions (lint, type-check, tests unitaires/intégration, build), déploiement Render                       |

### Organisation du backend

Le backend suit une architecture en couches homogène par domaine métier (`auth`, `admin`, `products`, `order`, `stripe`, `invoices`, `calendar`, `polls`, `toxicity`, `user`, `user-request`, `logs`, `like`) :

```text
Requête HTTP
  └── Middlewares globaux (Helmet, CORS, Rate Limiting, Auth JWT + Redis)
        └── Routes (*.routes.ts)
              └── Controllers (*.controller.ts) — parsing HTTP & validation Zod (*.schema.ts)
                    └── Services (*.service.ts) — logique métier & transactions Prisma
                          └── Gestion d'erreurs centralisée (AppError + errorMiddleware)
```

---

## Sécurité & Contraintes techniques

### Mesures de sécurité implémentées

- **Mots de passe & OTP** : hashage **Argon2** ; tokens de vérification, reset et codes 2FA stockés uniquement sous forme de hash SHA-256 à usage unique (`usedAt` en transaction), limités à 5 tentatives et comparés en temps constant (`crypto.timingSafeEqual`).
- **Révocation de sessions JWT sans surcharge BDD** : double contrôle via **Redis (`MGET`)** dans `authMiddleware` — révocation ciblée par hash de token au logout et révocation globale par timestamp (`iat <= revokedAt`) lors d'un bannissement, changement de rôle ou changement de mot de passe, avec expiration automatique (`TTL = 24 h`).
- **Protection de l'API** : en-têtes sécurisés **Helmet** (`crossOriginResourcePolicy: cross-origin`), CORS restreint à `FRONTEND_URL`, limite de payload JSON (`100 kb`), rate-limiting différencié par endpoint (`apiLimiter`, `loginLimiter` avec `skipSuccessfulRequests`, `publicFormLimiter`, `verifyCodeLimiter`, `resendCodeLimiter`).
- **Intégrité des données (PostgreSQL / Prisma)** : identifiants **UUID** (anti-énumération), montants en `Decimal(10, 2)` (aucun `Float` sur les prix), dates en `Timestamptz(6)`, contraintes d'unicité BDD (`Like`, `PollVote`, `ShiftNote`), soft-delete (`deletedAt`) sur les comptes et **snapshots figés** (`unitPrice`, `productName`, `discountCode`) dans les commandes pour garantir l'exactitude des factures malgré la fluctuation des prix.

### Contraintes & choix de production (Render)

- **Blocage des ports SMTP sur Render (Free Tier)** : les ports sortants `25`/`465`/`587` étant bloqués, l'envoi d'e-mails passe en production par l'**API HTTPS Brevo (port 443)** via une file asynchrone **BullMQ** (avec retries automatiques), tout en conservant le mode SMTP pour le développement local.
- **Séparation Frontend statique / Backend API** : le frontend est compilé (`dist/`) et communique directement avec le backend via `VITE_API_URL`, ce qui permet à `trust proxy = 1` de conserver l'adresse IP réelle de chaque visiteur pour le rate-limiting.
- **Persistance des médias** : les images uploadées sont servies par Express via `/assets/products`. Sur le plan gratuit Render, le disque du conteneur étant éphémère, les uploads sont réinitialisés au redéploiement _(évolution prévue : migration vers un stockage objet type Supabase Storage ou S3)_.

---

## Installation & Lancement en local

### Prérequis

- **Docker** & **Docker Compose** _(méthode recommandée)_
- Ou pour un lancement hors Docker : **Node.js 24** (`.nvmrc`), **npm 11.21.3**, **PostgreSQL 17** et **Redis 7**.

### 1. Cloner le dépôt et configurer l'environnement

```bash
git clone https://github.com/jeremyg89100/projet-fin-annee.git
cd projet-fin-annee
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Renseigner au minimum `JWT_SECRET` (32 caractères minimum) dans `backend/.env`.

### 2. Lancer toute la stack avec Docker Compose

```bash
docker compose up --build
```

Services lancés automatiquement (migrations Prisma + seed inclus) :

- **Frontend** : http://127.0.0.1:5173
- **Backend API** : http://127.0.0.1:3000
- **PostgreSQL** : `localhost:5432`
- **Redis** : `localhost:6379`

> **Après un changement de dépendances (`package.json`)**, relancer avec :
>
> ```bash
> docker compose up --build --renew-anon-volumes
> ```
>
> afin de rafraîchir les volumes anonymes `node_modules`.

---

## Variables d'environnement

### Backend (`backend/.env`)

| Variable                                           | Obligatoire | Description                                                        |
| :------------------------------------------------- | :---------: | :----------------------------------------------------------------- |
| `DATABASE_URL`                                     |     Oui     | Chaîne de connexion PostgreSQL (local ou pooler Supabase)          |
| `JWT_SECRET`                                       |     Oui     | Clé secrète JWT (**32 caractères minimum**)                        |
| `FRONTEND_URL`                                     |     Oui     | URL publique du frontend (CORS, Socket.IO, liens e-mails & Stripe) |
| `PORT`                                             |     Non     | Port HTTP du backend (défaut : `3000`)                             |
| `REDIS_URL` / `REDIS_HOST` & `REDIS_PORT`          |     Oui     | Connexion Redis (BullMQ + blacklist JWT)                           |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`      |  Optionnel  | Clés Stripe Checkout & Webhook (`sk_...` / `whsec_...`)            |
| `BREVO_API_KEY` / `MAIL_FROM`                      |    Prod     | Envoi d'e-mails via API HTTPS Brevo (port 443)                     |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` |     Dev     | Fallback SMTP local via Nodemailer                                 |

### Frontend (`frontend/.env`)

| Variable       |   Obligatoire   | Description                                                                                                                      |
| :------------- | :-------------: | :------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | Prod uniquement | Origine du backend en build prod (ex : `https://steamcityback.onrender.com`). Laisser vide en local pour utiliser le proxy Vite. |

---

## Scripts utiles

```bash
# Qualité & Tests
npm run lint:frontend        # ESLint côté frontend
npm run test:frontend        # Tests Jest / React Testing Library
npm run test:backend         # Tests unitaires & d'intégration Vitest (backend)
npm run build:frontend       # Vérification TypeScript + build de production Vite

# Base de données (Prisma)
npm run db:generate          # Générer le client Prisma 7
npm run db:migrate           # Appliquer / créer une migration en dev
npm run db:seed              # Peupler la base avec les données initiales
npm run db:studio            # Ouvrir Prisma Studio
```

---

## Équipe

Projet réalisé en équipe : **Enzo Rouet**, **Laurent Pierre**, **Alexis Mathieu**, **Théo Rigagneau**, **Maxime Petit**, **Lilian Pulverin**, **Thomas**, **Jérémy G**.
