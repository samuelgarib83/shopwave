const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authMiddleware } = require('../middleware/authMiddleware');

// GET /api/reviews/:productId
router.get('/:productId', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.username
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ?
    ORDER BY r.created_at DESC
  `).all(req.params.productId);
  res.json(reviews);
});

// POST /api/reviews/:productId
router.post('/:productId', authMiddleware, (req, res) => {
  const { rating, comment } = req.body;
  const productId = parseInt(req.params.productId);

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Bewertung muss zwischen 1 und 5 liegen.' });
  }

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Produkt nicht gefunden.' });

  // Check if user already reviewed this product
  const existing = db.prepare('SELECT id FROM reviews WHERE product_id = ? AND user_id = ?').get(productId, req.user.id);
  if (existing) return res.status(409).json({ error: 'Du hast dieses Produkt bereits bewertet.' });

  db.prepare('INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)').run(productId, req.user.id, parseInt(rating), comment || null);

  // Update product average rating
  const { avg, count } = db.prepare('SELECT AVG(rating) AS avg, COUNT(*) AS count FROM reviews WHERE product_id = ?').get(productId);
  db.prepare('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?').run(Math.round(avg * 10) / 10, count, productId);

  res.status(201).json({ message: 'Bewertung gespeichert.' });
});

// DELETE /api/reviews/:id
router.delete('/:id', authMiddleware, (req, res) => {
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
  if (!review) return res.status(404).json({ error: 'Bewertung nicht gefunden.' });
  if (review.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Keine Berechtigung.' });
  }

  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);

  const { avg, count } = db.prepare('SELECT AVG(rating) AS avg, COUNT(*) AS count FROM reviews WHERE product_id = ?').get(review.product_id);
  db.prepare('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?').run(avg || 0, count, review.product_id);

  res.json({ message: 'Bewertung gelöscht.' });
});

module.exports = router;
