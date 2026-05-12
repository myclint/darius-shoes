// seed_shoe_inventory.js
// Inserts sample data into the warehouse and shoe_inventory tables.
// Run: node seed_shoe_inventory.js

require('dotenv').config();
const { Pool } = require('pg');

// Pool manages a set of reusable connections.
// For a one-off seed script a single Client would also work,
// but Pool is the pattern you'll use in your Express server too.
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'Dtoarius',
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// ─── Seed data ────────────────────────────────────────────────────────────────

const warehouse = {
  name:    'Lagos Main',
  code:    'LGS-01',
  city:    'Lagos',
  country: 'Nigeria',
};

// Each object maps 1-to-1 with the shoe_inventory columns.
// warehouse_id is filled in after we upsert the warehouse above.
const shoes = [
  {
    sku:               'NK-AM90-WHT-10',
    brand:             'Nike',
    model_name:        'Air Max 90',
    colorway:          'White/Black/Volt',
    category:          'lifestyle',
    gender:            'mens',
    size_us:           10.0,
    size_eu:           44.0,
    cost_price:        45000.00,
    retail_price:      89000.00,
    currency:          'NGN',
    quantity_on_hand:  12,
    reorder_threshold: 3,
    bin_location:      'A1-S1',
  },
  {
    sku:               'NK-AM90-WHT-10.5',
    brand:             'Nike',
    model_name:        'Air Max 90',
    colorway:          'White/Black/Volt',
    category:          'lifestyle',
    gender:            'mens',
    size_us:           10.5,
    size_eu:           44.5,
    cost_price:        45000.00,
    retail_price:      89000.00,
    currency:          'NGN',
    quantity_on_hand:  8,
    reorder_threshold: 3,
    bin_location:      'A1-S2',
  },
  {
    sku:               'AD-UB22-BLK-9',
    brand:             'Adidas',
    model_name:        'Ultraboost 22',
    colorway:          'Core Black/Cloud White',
    category:          'running',
    gender:            'mens',
    size_us:           9.0,
    size_eu:           42.5,
    cost_price:        52000.00,
    retail_price:      105000.00,
    currency:          'NGN',
    quantity_on_hand:  6,
    reorder_threshold: 2,
    bin_location:      'B2-S1',
  },
  {
    sku:               'NB-990V6-GRY-8',
    brand:             'New Balance',
    model_name:        '990v6',
    colorway:          'Grey/Silver',
    category:          'lifestyle',
    gender:            'unisex',
    size_us:           8.0,
    size_eu:           41.5,
    cost_price:        62000.00,
    retail_price:      120000.00,
    currency:          'NGN',
    quantity_on_hand:  4,
    reorder_threshold: 2,
    bin_location:      'C3-S1',
  },
  {
    sku:               'NK-PG6-BLU-9.5',
    brand:             'Nike',
    model_name:        'PG 6',
    colorway:          'University Blue',
    category:          'basketball',
    gender:            'mens',
    size_us:           9.5,
    size_eu:           43.0,
    cost_price:        38000.00,
    retail_price:      75000.00,
    currency:          'NGN',
    quantity_on_hand:  10,
    reorder_threshold: 4,
    bin_location:      'A3-S2',
  },
  {
    sku:               'AD-GAZL-WHT-6',
    brand:             'Adidas',
    model_name:        'Gazelle',
    colorway:          'Cloud White/Gold',
    category:          'lifestyle',
    gender:            'womens',
    size_us:           6.0,
    size_eu:           38.5,
    cost_price:        28000.00,
    retail_price:      58000.00,
    currency:          'NGN',
    quantity_on_hand:  15,
    reorder_threshold: 5,
    bin_location:      'D1-S1',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Wraps pool.query with a clear label so you can see what ran in the terminal.
async function query(label, text, values) {
  console.log(`\n▶ ${label}`);
  const result = await pool.query(text, values);
  return result;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function seed() {
  const client = await pool.connect();

  try {
    // Wrap everything in a transaction.
    // If any INSERT fails, the whole batch rolls back — no partial data left behind.
    await client.query('BEGIN');

    // 1. Upsert the warehouse.
    //    ON CONFLICT DO NOTHING means re-running this script is safe —
    //    it won't error or create a duplicate warehouse.
    const warehouseResult = await client.query(
      `INSERT INTO warehouse (name, code, city, country)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (code) DO NOTHING
       RETURNING id`,
      [warehouse.name, warehouse.code, warehouse.city, warehouse.country]
    );

    // If the warehouse already existed, ON CONFLICT DO NOTHING returns 0 rows.
    // In that case we fetch the existing id.
    let warehouseId;
    if (warehouseResult.rows.length > 0) {
      warehouseId = warehouseResult.rows[0].id;
      console.log(`\n▶ Warehouse inserted — id: ${warehouseId}`);
    } else {
      const existing = await client.query(
        `SELECT id FROM warehouse WHERE code = $1`,
        [warehouse.code]
      );
      warehouseId = existing.rows[0].id;
      console.log(`\n▶ Warehouse already exists — id: ${warehouseId}`);
    }

    // 2. Insert each shoe.
    //    $1, $2 ... are positional placeholders — pg replaces them with
    //    the values array. This is how you prevent SQL injection.
    let insertedCount = 0;
    let skippedCount  = 0;

    for (const shoe of shoes) {
      const result = await client.query(
        `INSERT INTO shoe_inventory (
           warehouse_id, sku, brand, model_name, colorway,
           category, gender, size_us, size_eu,
           cost_price, retail_price, currency,
           quantity_on_hand, reorder_threshold, bin_location
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (sku) DO NOTHING
         RETURNING id, sku`,
        [
          warehouseId,
          shoe.sku,
          shoe.brand,
          shoe.model_name,
          shoe.colorway,
          shoe.category,
          shoe.gender,
          shoe.size_us,
          shoe.size_eu,
          shoe.cost_price,
          shoe.retail_price,
          shoe.currency,
          shoe.quantity_on_hand,
          shoe.reorder_threshold,
          shoe.bin_location,
        ]
      );

      if (result.rows.length > 0) {
        console.log(`  ✓ Inserted: ${shoe.sku}`);
        insertedCount++;
      } else {
        console.log(`  – Skipped (already exists): ${shoe.sku}`);
        skippedCount++;
      }
    }

    // 3. Commit the transaction.
    await client.query('COMMIT');

    console.log('\n─────────────────────────────────');
    console.log(`Seed complete.`);
    console.log(`  Inserted : ${insertedCount} rows`);
    console.log(`  Skipped  : ${skippedCount} rows`);
    console.log('─────────────────────────────────\n');

  } catch (err) {
    // Something went wrong — undo every INSERT from this run.
    await client.query('ROLLBACK');
    console.error('\n✗ Seed failed. All changes rolled back.');
    console.error(err.message);
    process.exit(1);

  } finally {
    // Always release the client back to the pool, even on error.
    client.release();
    await pool.end();
  }
}

seed();