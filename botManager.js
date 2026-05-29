import { Telegraf } from 'telegraf'
import supabase from './supabase.js'

// Map qui garde tous les bots actifs en mémoire
// { botId: instanceTelegraf }
const activeBots = new Map()

// ─────────────────────────────────────────────
// Démarre un bot à partir de ses données en BDD
// ─────────────────────────────────────────────
export async function startBot(botData) {
  const { id, token } = botData

  // Si déjà en cours, on arrête l'ancien d'abord
  if (activeBots.has(id)) {
    await stopBot(id)
  }

  try {
    const bot = new Telegraf(token)

    // ── /start ──────────────────────────────
    bot.start(async (ctx) => {
      const msg = await getBotMessage(id, '/start')
      await ctx.reply(msg, { parse_mode: 'HTML' })

      // Enregistre l'utilisateur en BDD
      await supabase.from('bot_users').upsert({
        bot_id: id,
        telegram_id: ctx.from.id,
        username: ctx.from.username || null,
        first_name: ctx.from.first_name || null,
        last_seen: new Date().toISOString()
      }, { onConflict: 'bot_id,telegram_id' })
    })

    // ── /boutique ────────────────────────────
    bot.command('boutique', async (ctx) => {
      const { data: products } = await supabase
        .from('products')
        .select('*')
        .eq('bot_id', id)
        .gt('stock', 0)

      if (!products || products.length === 0) {
        await ctx.reply('Aucun produit disponible pour le moment.')
        return
      }

      let text = '🛍️ <b>Notre catalogue :</b>\n\n'
      products.forEach((p, i) => {
        text += `${p.emoji || '📦'} <b>${p.name}</b>\n`
        text += `💰 Prix : ${p.price}€\n`
        text += `📦 Stock : ${p.stock} dispo\n`
        if (p.description) text += `📝 ${p.description}\n`
        text += '\n'
      })

      await ctx.reply(text, { parse_mode: 'HTML' })
    })

    // ── /commande ────────────────────────────
    bot.command('commande', async (ctx) => {
      const msg = await getBotMessage(id, '/commande')
      await ctx.reply(msg, { parse_mode: 'HTML' })
    })

    // ── Messages libres ──────────────────────
    bot.on('text', async (ctx) => {
      const text = ctx.message.text.toLowerCase()

      // Cherche si un mot-clé correspond à un message configuré
      const { data: messages } = await supabase
        .from('bot_messages')
        .select('*')
        .eq('bot_id', id)

      if (messages) {
        for (const m of messages) {
          if (text.includes(m.trigger.toLowerCase().replace('/', ''))) {
            await ctx.reply(m.text, { parse_mode: 'HTML' })
            return
          }
        }
      }

      // Réponse par défaut
      const defaultMsg = await getBotMessage(id, 'default')
      await ctx.reply(defaultMsg, { parse_mode: 'HTML' })
    })

    // Lance le bot en mode polling (long polling Telegram)
    bot.launch()
    activeBots.set(id, bot)

    console.log(`✅ Bot démarré : ${botData.name} (${botData.handle})`)

    // Met à jour le statut en BDD
    await supabase
      .from('bots')
      .update({ online: true, started_at: new Date().toISOString() })
      .eq('id', id)

  } catch (err) {
    console.error(`❌ Erreur démarrage bot ${id}:`, err.message)
    await supabase
      .from('bots')
      .update({ online: false })
      .eq('id', id)
  }
}

// ─────────────────────────────────────────────
// Arrête un bot proprement
// ─────────────────────────────────────────────
export async function stopBot(botId) {
  const bot = activeBots.get(botId)
  if (bot) {
    bot.stop()
    activeBots.delete(botId)
    await supabase
      .from('bots')
      .update({ online: false })
      .eq('id', botId)
    console.log(`🛑 Bot arrêté : ${botId}`)
  }
}

// ─────────────────────────────────────────────
// Récupère un message configuré depuis la BDD
// ─────────────────────────────────────────────
async function getBotMessage(botId, trigger) {
  const { data } = await supabase
    .from('bot_messages')
    .select('text')
    .eq('bot_id', botId)
    .eq('trigger', trigger)
    .single()

  if (data) return data.text

  // Messages par défaut si rien en BDD
  const defaults = {
    '/start': '👋 Bienvenue ! Tape /boutique pour voir nos produits.',
    '/commande': '📦 Pour commander, contacte-nous directement.',
    'default': '❓ Je ne comprends pas. Tape /boutique pour voir nos produits.'
  }
  return defaults[trigger] || defaults['default']
}

// ─────────────────────────────────────────────
// Démarre tous les bots au lancement du serveur
// ─────────────────────────────────────────────
export async function startAllBots() {
  const { data: bots, error } = await supabase
    .from('bots')
    .select('*')

  if (error) {
    console.error('Erreur récupération bots:', error.message)
    return
  }

  if (!bots || bots.length === 0) {
    console.log('ℹ️  Aucun bot en BDD pour le moment.')
    return
  }

  console.log(`🚀 Démarrage de ${bots.length} bot(s)...`)
  for (const bot of bots) {
    await startBot(bot)
  }
}

export { activeBots }
