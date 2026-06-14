require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 10, // connection pool size
  idleTimeoutMillis: 30000
});

// Initialize database schema
const initializeSchema = async () => {
  try {
    console.log('Initializing database schema...');

    // Create stock_history table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS stock_history (
          symbol VARCHAR(30) NOT NULL,
          trade_date DATE NOT NULL,
          open_price NUMERIC(15,2),
          high_price NUMERIC(15,2),
          low_price NUMERIC(15,2),
          close_price NUMERIC(15,2),
          volume BIGINT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

          CONSTRAINT pk_stock_history
          PRIMARY KEY(symbol, trade_date)
      )
    `);
    console.log('✓ stock_history table ready');

    // Create stock_imports table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS stock_imports (
          id BIGSERIAL PRIMARY KEY,
          symbol VARCHAR(30),
          imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          raw_json JSONB
      )
    `);
    console.log('✓ stock_imports table ready');

    // Create indexes
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_stock_history_symbol ON stock_history(symbol)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_stock_imports_symbol ON stock_imports(symbol)
    `);
    console.log('✓ Indexes created');

  } catch (err) {
    console.error('Schema initialization failed:', err.message);
    throw err;
  }
};

// simple test function (optional but useful)
const testConnection = async () => {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log('✓ DB connected at:', res.rows[0].now);
    console.log('✓ Database:', process.env.DB_NAME);
  } catch (err) {
    console.error('DB connection failed:', err.message);
  }
};

module.exports = {
  pool,
  testConnection,
  initializeSchema
};