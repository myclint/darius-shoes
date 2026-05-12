const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = 3000;

// Configure your PostgreSQL connection parameters
const pool = new Pool({
  user: 'dataanalyst',         // Default PostgreSQL user
  host: 'localhost',        // Your database host
  database: 'Darius', // Your database name
  password: 'new_password', // Your database password
  port: 5432,               // Default PostgreSQL port
});

// Middleware to parse JSON bodies
app.use(express.json());

// Sample route to fetch data from the database
app.get('/data', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()'); // Simple query to test connection
    res.json({
      message: 'Connected successfully!',
      serverTime: result.rows[0].now
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database connection error' });
  }
});

app.get('/', async (req, res) => {
  try {
    res.json({
      message: 'Connected successfully!',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database connection error' });
  }
});


app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});