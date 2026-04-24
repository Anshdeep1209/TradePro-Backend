const express = require('express');
const { getTopCryptos, getCryptoDetail, getCandleData } = require('../services/cryptoService');

const router = express.Router();

router.get('/markets', async (req, res) => {
  try {
    const { currency = 'inr', limit = 50 } = req.query;
    const data = await getTopCryptos(currency, parseInt(limit));
    res.json({ success: true, data, timestamp: Date.now() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/detail/:id', async (req, res) => {
  try {
    const data = await getCryptoDetail(req.params.id);
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/candles/:id', async (req, res) => {
  try {
    const { days = 1 } = req.query;
    const data = await getCandleData(req.params.id, parseInt(days));
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;