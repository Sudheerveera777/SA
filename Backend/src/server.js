require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool, testConnection, initializeSchema } = require('./db');
const { getStockHistory } = require('./services/stock.service');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Stock import endpoint
app.post('/api/stocks/import', async (req, res) => {
  try {
    const symbol = req.body.symbol;
    const rawJson = req.body.rawJson;

    if (!symbol || !rawJson) {
      return res.status(400).json({
        success: false,
        message: 'Symbol and JSON data are required'
      });
    }

    const parsed =
      typeof rawJson === 'string'
        ? JSON.parse(rawJson)
        : rawJson;

    await saveRawImport(symbol, parsed);

    const result = parsed.chart.result[0];
    const timestamps = result.timestamp;
    const quote = result.indicators.quote[0];

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = 0; i < timestamps.length; i++) {
      // Skip records with null close price (incomplete trading day)
      if (quote.close[i] === null) {
        skipped++;
        continue;
      }

      const tradeDate = new Date(timestamps[i] * 1000);

      const dbResult = await pool.query(
        `
        INSERT INTO stock_history
        (
            symbol,
            trade_date,
            open_price,
            high_price,
            low_price,
            close_price,
            volume,
            updated_at
        )
        VALUES
        (
            $1,$2,$3,$4,$5,$6,$7,NOW()
        )

        ON CONFLICT(symbol, trade_date)

        DO UPDATE SET
            open_price = EXCLUDED.open_price,
            high_price = EXCLUDED.high_price,
            low_price = EXCLUDED.low_price,
            close_price = EXCLUDED.close_price,
            volume = EXCLUDED.volume,
            updated_at = NOW()

        RETURNING xmax = 0 AS inserted
        `,
        [
          symbol,
          tradeDate,
          quote.open[i] || null,
          quote.high[i] || null,
          quote.low[i] || null,
          quote.close[i] || null,
          quote.volume[i] || null
        ]
      );

      if (dbResult.rows[0].inserted)
        inserted++;
      else
        updated++;
    }

    res.json({
      success: true,
      symbol: symbol,
      totalRecords: timestamps.length,
      processedRecords: timestamps.length - skipped,
      inserted,
      updated,
      skipped
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
});

async function saveRawImport(symbol, rawJson) {
  await pool.query(
    `
    INSERT INTO stock_imports
    (
      symbol,
      raw_json
    )
    VALUES
    (
      $1,
      $2
    )
    `,
    [
      symbol,
      JSON.stringify(rawJson)
    ]
  );
}

// test route
app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM users');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Example: /api/stocks/RELIANCE.NS
app.get('/api/stocks/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol;
    const data = await getStockHistory(symbol);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get available stock symbols
app.get('/api/stocks-list', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT DISTINCT symbol FROM stock_history ORDER BY symbol'
    );
    res.json(result.rows.map(row => row.symbol));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get stock history data for charting
app.get('/api/stocks/chart/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol;
    
    const result = await pool.query(
      `
      SELECT 
        symbol,
        trade_date,
        open_price,
        high_price,
        low_price,
        close_price,
        volume
      FROM stock_history
      WHERE symbol = $1
      ORDER BY trade_date ASC
      `,
      [symbol]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No data found for this symbol' });
    }

    res.json({
      symbol: symbol,
      data: result.rows,
      count: result.rows.length
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT, async () => {
  console.log(`Server running on port ${process.env.PORT}`);
  await testConnection();
  await initializeSchema();
});