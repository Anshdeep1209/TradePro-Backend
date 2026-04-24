const express = require('express');
const { getForexRates, getAllPairs } = require('../services/forexService');

const router = express.Router();

router.get('/rates', async (req, res) => {
  try {
    const { base = 'USD' } = req.query;
    const data = await getForexRates(base);
    res.json({ success: true, data, timestamp: Date.now() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/all', async (req, res) => {
  try {
    const data = await getAllPairs();
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;