import express from 'express'
import cors from 'cors'
import supabase from './supabase.js'
import { startBot, stopBot, activeBots } from './botManager.js'

const router = express.Router()

// ── Middleware auth ─────────────────────────────────────────────
// Toutes les routes sont protégées par la clé secrète
router.use((req, res, next) => {
  const key = req.headers['x-api-key']
  if (key !== process.env.API_SECRET) {
    return res.status(401).json({ error: 'Non autorisé' })
  }
  next()
})

// ═══════════════════════════════════════════════════════════════
//  BOTS
// ═══════════════════════════════════════════════════════════════

// GET /api/bots — liste tous les bots
router.get('/bots', async (req, res) => {
  const { data, error } = await supabase.from('bots').select('*')
  if (error) return res.status(500).json({ error: error.message })
  
  // Ajoute le statut temps réel (est-ce que le bot tourne ?)
  const botsWithStatus = data.map(b => ({
    ...b,
    online: activeBots.has(b.id)
  }))
  res.json(botsWithStatus)
})

// POST /api/bots — connecter un nouveau bot
router.post('/bots', async (req, res) => {
  const { name, handle, token } = req.body
  if (!name || !handle || !token) {
    return res.status(400).json({ error: 'name, handle et token requis' })
  }

  // Sauvegarde en BDD
  const { data, error } = await supabase
    .from('bots')
    .insert({ name, handle, token, online: false })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })

  // Démarre le bot immédiatement
  await startBot(data)

  res.json({ success: true, bot: data })
})

// DELETE /api/bots/:id — déconnecter un bot
router.delete('/bots/:id', async (req, res) => {
  const id = parseInt(req.params.id)
  await stopBot(id)
  await supabase.from('bots').delete().eq('id', id)
  res.json({ success: true })
})

// ═══════════════════════════════════════════════════════════════
//  MESSAGES
// ═══════════════════════════════════════════════════════════════

// GET /api/bots/:id/messages
router.get('/bots/:id/messages', async (req, res) => {
  const { data, error } = await supabase
    .from('bot_messages')
    .select('*')
    .eq('bot_id', req.params.id)
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// POST /api/bots/:id/messages — ajouter ou modifier un message
// Le bot lira la BDD en temps réel donc c'est instantané
router.post('/bots/:id/messages', async (req, res) => {
  const { trigger, text } = req.body
  const bot_id = parseInt(req.params.id)

  const { data, error } = await supabase
    .from('bot_messages')
    .upsert({ bot_id, trigger, text }, { onConflict: 'bot_id,trigger' })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.json({ success: true, message: data })
})

// DELETE /api/bots/:id/messages/:msgId
router.delete('/bots/:id/messages/:msgId', async (req, res) => {
  await supabase.from('bot_messages').delete().eq('id', req.params.msgId)
  res.json({ success: true })
})

// ═══════════════════════════════════════════════════════════════
//  PRODUITS
// ═══════════════════════════════════════════════════════════════

// GET /api/bots/:id/products
router.get('/bots/:id/products', async (req, res) => {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('bot_id', req.params.id)
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// POST /api/bots/:id/products
router.post('/bots/:id/products', async (req, res) => {
  const { emoji, name, price, stock, description, category } = req.body
  const bot_id = parseInt(req.params.id)

  const { data, error } = await supabase
    .from('products')
    .insert({ bot_id, emoji, name, price, stock, description, category })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.json({ success: true, product: data })
})

// PATCH /api/bots/:id/products/:productId — modifier un produit
router.patch('/bots/:id/products/:productId', async (req, res) => {
  const { emoji, name, price, stock, description, category } = req.body

  const { data, error } = await supabase
    .from('products')
    .update({ emoji, name, price, stock, description, category })
    .eq('id', req.params.productId)
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.json({ success: true, product: data })
})

// DELETE /api/bots/:id/products/:productId
router.delete('/bots/:id/products/:productId', async (req, res) => {
  await supabase.from('products').delete().eq('id', req.params.productId)
  res.json({ success: true })
})

// ═══════════════════════════════════════════════════════════════
//  COMMANDES
// ═══════════════════════════════════════════════════════════════

// GET /api/bots/:id/orders
router.get('/bots/:id/orders', async (req, res) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('bot_id', req.params.id)
    .order('created_at', { ascending: false })
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// PATCH /api/bots/:id/orders/:orderId — changer statut commande
router.patch('/bots/:id/orders/:orderId', async (req, res) => {
  const { status } = req.body

  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', req.params.orderId)
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.json({ success: true, order: data })
})

// ═══════════════════════════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════════════════════════

// GET /api/bots/:id/stats
router.get('/bots/:id/stats', async (req, res) => {
  const bot_id = req.params.id

  const [ordersRes, usersRes] = await Promise.all([
    supabase.from('orders').select('amount, status, created_at').eq('bot_id', bot_id),
    supabase.from('bot_users').select('id', { count: 'exact' }).eq('bot_id', bot_id)
  ])

  const orders = ordersRes.data || []
  const totalRevenue = orders
    .filter(o => o.status === 'paid')
    .reduce((sum, o) => sum + (o.amount || 0), 0)

  res.json({
    revenue: totalRevenue,
    orders: orders.length,
    users: usersRes.count || 0,
    pending: orders.filter(o => o.status === 'pending').length
  })
})

export default router
