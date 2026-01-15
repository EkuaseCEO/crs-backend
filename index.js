import express from 'express'
import cors from 'cors'
import cron from 'node-cron'
import { fetchLatestCRS } from './scraper.js'
import { supabase } from './supabase.js'
import 'dotenv/config'

const app = express()
app.use(cors())

// Basic health check
app.get('/', (req, res) => {
  res.send('CRS backend is running! Go to /api/crs/latest')
})

// Get latest CRS draw
app.get('/api/crs/latest', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('crs_draws')
      .select('*')
      .order('draw_date', { ascending: false })
      .limit(1)
      .single()

    if (error) throw error

    res.json(data)
  } catch (err) {
    console.error('Error fetching latest CRS from Supabase:', err)
    res.status(500).json({ error: 'Failed to fetch latest CRS draw' })
  }
})

// Run scraper immediately on startup
await fetchLatestCRS()

// Schedule scraper to run every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log('Running automatic CRS scraper (Gands.com)...')
  await fetchLatestCRS()
})

app.listen(3000, () => console.log('Server running on port 3000'))
