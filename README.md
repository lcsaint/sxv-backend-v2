# SXV Plug — Backend

Serveur Node.js qui héberge tous tes bots Telegram et expose une API pour le dashboard.

---

## 1. Supabase (base de données)

1. Va sur https://supabase.com → créer un projet gratuit
2. Dans **SQL Editor** → colle le contenu de `schema.sql` → **Run**
3. Dans **Settings > API** → copie :
   - `Project URL` → c'est ton `SUPABASE_URL`
   - `service_role` secret key → c'est ton `SUPABASE_SERVICE_KEY`

---

## 2. Config locale

```bash
# Clone / copie le projet
cd sxv-backend

# Copie le fichier d'env
cp .env.example .env

# Remplis .env avec tes vraies valeurs :
# SUPABASE_URL=https://xxxxx.supabase.co
# SUPABASE_SERVICE_KEY=eyxxxxx
# API_SECRET=sxv_secret_9841
# PORT=3000

# Installe les dépendances
npm install

# Lance en dev
npm run dev
```

---

## 3. Déploiement sur Railway (hébergement 24h/24)

1. Va sur https://railway.app → créer un compte
2. **New Project** → **Deploy from GitHub repo**
   - Push ce dossier sur un repo GitHub privé d'abord
3. Dans Railway → **Variables** → ajoute les 3 variables de `.env`
4. Railway détecte `package.json` et lance `npm start` automatiquement
5. Tu récupères une URL publique genre `https://sxv-plug.up.railway.app`

---

## 4. Connecter le dashboard au backend

Dans le fichier `sxv-plug.html`, remplace la constante :

```js
const API_URL = 'https://sxv-plug.up.railway.app/api'
const API_KEY = 'sxv_secret_9841'
```

Toutes les actions du dashboard (ajouter bot, modifier message, etc.)
feront des appels `fetch` à cette API — les bots se mettent à jour en temps réel.

---

## Structure des fichiers

```
sxv-backend/
├── index.js        ← Point d'entrée, lance le serveur Express
├── botManager.js   ← Gère tous les bots Telegraf (start/stop/reload)
├── api.js          ← Routes API appelées par le dashboard
├── supabase.js     ← Client Supabase
├── schema.sql      ← Tables à créer dans Supabase
├── .env.example    ← Template variables d'environnement
└── package.json
```

---

## Routes API disponibles

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/bots` | Liste tous les bots |
| POST | `/api/bots` | Connecter un nouveau bot |
| DELETE | `/api/bots/:id` | Déconnecter un bot |
| GET | `/api/bots/:id/messages` | Messages du bot |
| POST | `/api/bots/:id/messages` | Ajouter/modifier un message |
| DELETE | `/api/bots/:id/messages/:msgId` | Supprimer un message |
| GET | `/api/bots/:id/products` | Produits du bot |
| POST | `/api/bots/:id/products` | Ajouter un produit |
| PATCH | `/api/bots/:id/products/:id` | Modifier un produit |
| DELETE | `/api/bots/:id/products/:id` | Supprimer un produit |
| GET | `/api/bots/:id/orders` | Commandes du bot |
| PATCH | `/api/bots/:id/orders/:id` | Changer statut commande |
| GET | `/api/bots/:id/stats` | Stats revenus/users/orders |

Toutes les routes nécessitent le header : `x-api-key: sxv_secret_9841`
