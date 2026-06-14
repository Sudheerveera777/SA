const yahooFinance = require('yahoo-finance2').default;

const cache = new Map();

async function getStockHistory(symbol) {
  const cached = cache.get(symbol);

  // cache valid for 10 minutes
  if (cached && Date.now() - cached.time < 10 * 60 * 1000) {
    return cached.data;
  }

  const data = await yahooFinance.historical(symbol, {
    period1: '2024-01-01',
    period2: '2024-12-31',
    interval: '1d'
  });

  cache.set(symbol, {
    data,
    time: Date.now()
  });

  return data;
}

module.exports = { getStockHistory };