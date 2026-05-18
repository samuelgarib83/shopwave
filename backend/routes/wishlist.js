const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authMiddleware } = require('../middleware/authMiddleware');

// GET /api/wishlist
router.get('/', authMiddleware, (req, res) => {
  const items = db.prepare(`
    SELECT w.id, w.added_at, p.id AS product_id, p.title, p.price, p.image_url, p.rating_avg
    FROM wishlist w
    JOIN products p ON w.product_id = p.id
    WHERE w.user_id = ?
    ORDER BY w.added_at DESC
  `).all(req.user.id);
  res.json(items);
});

// POST /api/wishlist/:productId
router.post('/:productId', authMiddleware, (req, res) => {
  const productId = parseInt(req.params.productId);
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Produkt nicht gefunden.' });

  const existing = db.prepare('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?').get(req.user.id, productId);
  if (existing) return res.status(409).json({ error: 'Bereits auf der Wunschliste.' });

  db.prepare('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)').run(req.user.id, productId);
  res.status(201).json({ message: 'Zur Wunschliste hinzugefügt.' });
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', authMiddleware, (req, res) => {
  const result = db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(req.user.id, parseInt(req.params.productId));
  if (result.changes === 0) return res.status(404).json({ error: 'Nicht auf der Wunschliste.' });
  res.json({ message: 'Von Wunschliste entfernt.' });
});

module.exports = router;
