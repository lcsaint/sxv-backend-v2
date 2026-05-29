-- =============================================
-- SXV PLUG — Schéma Supabase
-- Colle ce SQL dans Supabase > SQL Editor > Run
-- =============================================

-- Table des bots connectés
CREATE TABLE bots (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  handle      TEXT NOT NULL,
  token       TEXT NOT NULL UNIQUE,
  emoji       TEXT DEFAULT '🤖',
  online      BOOLEAN DEFAULT FALSE,
  started_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Table des messages configurables de chaque bot
CREATE TABLE bot_messages (
  id        BIGSERIAL PRIMARY KEY,
  bot_id    BIGINT REFERENCES bots(id) ON DELETE CASCADE,
  trigger   TEXT NOT NULL,        -- ex: /start, /commande, default
  text      TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bot_id, trigger)
);

-- Table des produits de chaque bot
CREATE TABLE products (
  id          BIGSERIAL PRIMARY KEY,
  bot_id      BIGINT REFERENCES bots(id) ON DELETE CASCADE,
  emoji       TEXT DEFAULT '📦',
  name        TEXT NOT NULL,
  price       NUMERIC(10,2) NOT NULL,
  stock       INTEGER DEFAULT 0,
  description TEXT,
  category    TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Table des commandes reçues via le bot
CREATE TABLE orders (
  id          BIGSERIAL PRIMARY KEY,
  bot_id      BIGINT REFERENCES bots(id) ON DELETE CASCADE,
  telegram_id BIGINT,
  username    TEXT,
  product_id  BIGINT REFERENCES products(id),
  product_name TEXT,
  amount      NUMERIC(10,2),
  status      TEXT DEFAULT 'pending',  -- pending | paid | shipped | cancelled
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Table des utilisateurs qui ont interagi avec chaque bot
CREATE TABLE bot_users (
  id          BIGSERIAL PRIMARY KEY,
  bot_id      BIGINT REFERENCES bots(id) ON DELETE CASCADE,
  telegram_id BIGINT NOT NULL,
  username    TEXT,
  first_name  TEXT,
  last_seen   TIMESTAMPTZ DEFAULT NOW(),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bot_id, telegram_id)
);

-- Index pour les requêtes fréquentes
CREATE INDEX ON bot_messages(bot_id);
CREATE INDEX ON products(bot_id);
CREATE INDEX ON orders(bot_id);
CREATE INDEX ON bot_users(bot_id);
