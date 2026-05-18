const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authMiddleware } = require('../middleware/authMiddleware');

// GET /api/cart
router.get('/', authMiddleware, (req, res) => {
  const items = db.prepare(`
    SELECT ci.id, ci.quantity, ci.added_at,
           p.id AS product_id, p.title, p.price, p.image_url, p.stock_quantity
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
    ORDER BY ci.added_at DESC
  `).all(req.user.id);

  const total = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
  res.json({ items, total: Math.round(total * 100) / 100 });
});

// POST /api/cart  (add item)
router.post('/', authMiddleware, (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id erforderlich.' });

  const product = db.prepare('SELECT id, stock_quantity FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Produkt nicht gefunden.' });
  if (product.stock_quantity < quantity) return res.status(400).json({ error: 'Nicht genug auf Lager.' });

  // Upsert: if already in cart, add quantity
  const existing = db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, product_id);
  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(existing.quantity + parseInt(quantity), existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(req.user.id, product_id, parseInt(quantity));
  }

  res.json({ message: 'Zum Warenkorb hinzugefügt.' });
});

// PUT /api/cart/:id  (update quantity)
router.put('/:id', authMiddleware, (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) return res.status(400).json({ error: 'Ungültige Menge.' });

  const item = db.prepare('SELECT id FROM cart_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!item) return res.status(404).json({ error: 'Warenkorb-Eintrag nicht gefunden.' });

  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(parseInt(quantity), req.params.id);
  res.json({ message: 'Menge aktualisiert.' });
});

// DELETE /api/cart/:id
router.delete('/:id', authMiddleware, (req, res) => {
  const result = db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Eintrag nicht gefunden.' });
  res.json({ message: 'Aus Warenkorb entfernt.' });
});

// DELETE /api/cart  (clear all)
router.delete('/', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'Warenkorb geleert.' });
});

module.exports = router;
