const express = require('express');
const { getTopStocks, getStockQuote, NIFTY50_STOCKS } = require('../services/stockService');

const router = express.Router();

router.get('/top', async (req, res) => {
  try {
    const data = await getTopStocks();
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/quote/:symbol', async (req, res) => {
  try {
    const data = await getStockQuote(req.params.symbol.toUpperCase());
    if (!data) return res.status(404).json({ error: 'Stock not found' });
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/list', (req, res) => {
  res.json({ success: true, data: NIFTY50_STOCKS });
});

module.exports = router;