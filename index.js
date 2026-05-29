import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import api from './api.js'
import { startAllBots } from './botManager.js'

const app = express()

app.use(cors())
app.use(express.json())

// Routes API
app.use('/api', api)

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'SXV Plug — Serveur actif ✅' })
})

const PORT = process.env.PORT || 3000

app.listen(PORT, async () => {
  console.log(`\n🚀 SXV Plug serveur lancé sur le port ${PORT}`)
  console.log(`📡 API disponible sur http://localhost:${PORT}/api\n`)

  // Démarre tous les bots enregistrés en BDD
  await startAllBots()
})

// Arrêt propre
process.once('SIGINT', () => process.exit(0))
process.once('SIGTERM', () => process.exit(0))
