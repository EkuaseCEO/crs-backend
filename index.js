import express from 'express'
import cors from 'cors'
import cron from 'node-cron'
import cloudinary from 'cloudinary';
import { fetchLatestCRS } from './scraper.js'
import { supabase } from './supabase.js'
import 'dotenv/config'
import axios from 'axios';

const app = express()
app.use(cors())

// cloudinary.v2.config({
//   cloud_name: 'YOUR_CLOUD_NAME',
//   api_key: 'YOUR_API_KEY',
//   api_secret: 'YOUR_API_SECRET',
// });

cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET, 
});

app.get('/images', async(req, res) =>{  
  res.json('Hello')
})

// app.get('/canadaposting-images', async (req, res) => {
//   try {
//     const result = await cloudinary.v2.api.resources({
//       type: 'upload',
//       prefix: 'Home/canadaposting/', // your folder name
//       max_results: 100,
//     });

//     const imageUrls = result.resources.map((img) => img.secure_url);

//     res.json(imageUrls);
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: 'Failed to fetch images' });
//   }
// });

// Helper: fetch all images (handles pagination)
// Fetch ALL images with tag (pagination-safe)
async function fetchTaggedImages(tag) {
  let images = [];
  let nextCursor = null;

    do {
    const result = await cloudinary.v2.api.resources({
      type: 'upload',
      max_results: 100,
      next_cursor: nextCursor,
    });

    images.push(
      ...result.resources.map(asset => asset.secure_url)
    );

    nextCursor = result.next_cursor;
  } while (nextCursor);

  return images;
}

// API endpoint
app.get('/slideshow-images', async (req, res) => {
  try {
    const images = await fetchTaggedImages('upload');

    if (!images.length) {
      return res.status(404).json({ error: 'No images found' });
    }

    res.json(images);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch images' });
  }
});





// const result = await cloudinary.v2.api.resources({ type: 'samples', max_results: 100 });
// console.log(result.resources.map(img => img.public_id));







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
