import axios from 'axios'
import * as cheerio from 'cheerio'
import { supabase } from './supabase.js'

// Gands.com Express Entry Draws page
const URL = 'https://www.gands.com/express-entry-draws/'

// Helper to clean numbers
function parseNumber(str) {
  if (!str) return null
  const cleaned = str.replace(/[^\d]/g, '') // Remove commas, spaces, non-digits
  return cleaned ? parseInt(cleaned) : null
}

// Fetch the latest CRS draw and insert into Supabase
export async function fetchLatestCRS() {
  try {
    const res = await axios.get(URL)
    const $ = cheerio.load(res.data)

    // First row after header (latest draw)
    const firstRow = $('table tr').eq(1).find('td')
    if (firstRow.length !== 5) {
      console.log('No valid draw row found')
      return
    }

    const draw_number = parseNumber($(firstRow[0]).text().trim())
    const draw_date_raw = $(firstRow[1]).text().trim()
    const program = $(firstRow[2]).text().trim()
    const invitations = parseNumber($(firstRow[3]).text())
    const crs_cutoff = parseNumber($(firstRow[4]).text())

    if (!draw_number || !invitations || !crs_cutoff) {
      console.log('Skipping invalid data')
      return
    }
    console.log(draw_number, draw_date_raw, crs_cutoff, invitations, program)

    // Convert date to ISO format
    const draw_date = new Date(draw_date_raw).toISOString()

    // Check if draw already exists
    const { data: existing } = await supabase
      .from('crs_draws')
      .select('id')
      .eq('draw_number', draw_number)
      .single()

    if (existing) {
      console.log(`Draw #${draw_number} already exists. Skipping insert.`)
      return
    }

    // Insert into Supabase with source column
   const { data, error } = await supabase.from('crs_draws').insert({
  draw_number,
  draw_date,
  program,
  invitations,
  crs_cutoff,
  source: 'IRCC and gands.com'
})

if (error) { 
  console.error('Supabase insert error:', error)
} else {
  console.log(`Inserted CRS draw #${draw_number} successfully!`, data)
}


 
  } catch (err) {  
    console.error('Error fetching latest CRS draw:', err)
  } 
}
