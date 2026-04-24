const express = require('express');
const db      = require('../services/db');
const auth    = require('../middleware/auth');
const crypto  = require('crypto');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM portfolio WHERE user_id = ? ORDER BY updated_at DESC',
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/orders', auth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/trade', auth, async (req, res) => {
  try {
    const { symbol, market, side, quantity, price } = req.body;
    if (!symbol || !market || !side || !quantity || !price)
      return res.status(400).json({ error: 'Missing fields' });

    const total   = quantity * price;
    const userRes = await db.query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
    const balance = parseFloat(userRes.rows[0].balance);

    if (side === 'buy' && balance < total)
      return res.status(400).json({ error: 'Insufficient balance' });

    const newBalance = side === 'buy' ? balance - total : balance + total;
    await db.query('UPDATE users SET balance = ? WHERE id = ?', [newBalance, req.user.id]);

    await db.query(
      'INSERT INTO orders (id, user_id, symbol, market, type, side, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), req.user.id, symbol, market, 'market', side, quantity, price, total]
    );

    if (side === 'buy') {
      const existing = await db.query(
        'SELECT * FROM portfolio WHERE user_id = ? AND symbol = ?',
        [req.user.id, symbol]
      );
      if (existing.rows.length > 0) {
        const current = existing.rows[0];
        const newQty  = parseFloat(current.quantity) + parseFloat(quantity);
        const newAvg  = (current.avg_buy_price * current.quantity + price * quantity) / newQty;
        await db.query(
          "UPDATE portfolio SET quantity = ?, avg_buy_price = ?, updated_at = datetime('now') WHERE user_id = ? AND symbol = ?",
          [newQty, newAvg, req.user.id, symbol]
        );
      } else {
        await db.query(
          'INSERT INTO portfolio (id, user_id, symbol, market, quantity, avg_buy_price) VALUES (?, ?, ?, ?, ?, ?)',
          [crypto.randomUUID(), req.user.id, symbol, market, quantity, price]
        );
      }
    } else {
      await db.query(
        "UPDATE portfolio SET quantity = quantity - ?, updated_at = datetime('now') WHERE user_id = ? AND symbol = ?",
        [quantity, req.user.id, symbol]
      );
      await db.query(
        'DELETE FROM portfolio WHERE user_id = ? AND symbol = ? AND quantity <= 0',
        [req.user.id, symbol]
      );
    }

    res.json({ success: true, newBalance, message: `${side.toUpperCase()} order executed successfully` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
