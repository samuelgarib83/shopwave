const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

// GET /api/users  (admin: all users)
router.get('/', authMiddleware, adminMiddleware, (req, res) => {
  const users = db.prepare(`
    SELECT id, username, email, role, address, created_at FROM users ORDER BY created_at DESC
  `).all();
  res.json(users);
});

// GET /api/users/stats  (admin: dashboard stats)
router.get('/stats', authMiddleware, adminMiddleware, (req, res) => {
  const totalUsers     = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'customer'`).get().c;
  const totalOrders    = db.prepare(`SELECT COUNT(*) AS c FROM orders`).get().c;
  const totalRevenue   = db.prepare(`SELECT SUM(total_price) AS s FROM orders WHERE status != 'cancelled'`).get().s || 0;
  const totalProducts  = db.prepare(`SELECT COUNT(*) AS c FROM products`).get().c;
  const pendingOrders  = db.prepare(`SELECT COUNT(*) AS c FROM orders WHERE status = 'pending'`).get().c;
  const recentOrders   = db.prepare(`
    SELECT o.id, o.total_price, o.status, o.created_at, u.username
    FROM orders o JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC LIMIT 5
  `).all();
  const topProducts = db.prepare(`
    SELECT p.title, SUM(oi.quantity) AS sold
    FROM order_items oi JOIN products p ON oi.product_id = p.id
    GROUP BY p.id ORDER BY sold DESC LIMIT 5
  `).all();

  res.json({ totalUsers, totalOrders, totalRevenue, totalProducts, pendingOrders, recentOrders, topProducts });
});

// PUT /api/users/:id/role  (admin: change user role)
router.put('/:id/role', authMiddleware, adminMiddleware, (req, res) => {
  const { role } = req.body;
  if (!['customer', 'admin'].includes(role)) return res.status(400).json({ error: 'Ungültige Rolle.' });
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  res.json({ message: 'Rolle aktualisiert.' });
});

// DELETE /api/users/:id  (admin only)
router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
  if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: 'Du kannst dich nicht selbst löschen.' });
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
  res.json({ message: 'Benutzer gelöscht.' });
});

// GET /api/users/categories  (public)
router.get('/categories', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories').all();
  res.json(categories);
});

module.exports = router;
