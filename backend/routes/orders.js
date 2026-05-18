const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

// POST /api/orders  (checkout)
router.post('/', authMiddleware, (req, res) => {
  const { shipping_address } = req.body;
  if (!shipping_address) return res.status(400).json({ error: 'Lieferadresse erforderlich.' });

  const cartItems = db.prepare(`
    SELECT ci.quantity, p.id AS product_id, p.price, p.stock_quantity, p.title
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
  `).all(req.user.id);

  if (cartItems.length === 0) return res.status(400).json({ error: 'Warenkorb ist leer.' });

  // Check stock for all items
  for (const item of cartItems) {
    if (item.stock_quantity < item.quantity) {
      return res.status(400).json({ error: `"${item.title}" nicht ausreichend auf Lager.` });
    }
  }

  const total = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  // Transactional order creation
  const createOrder = db.transaction(() => {
    const order = db.prepare(`
      INSERT INTO orders (user_id, total_price, shipping_address) VALUES (?, ?, ?)
    `).run(req.user.id, Math.round(total * 100) / 100, shipping_address);

    for (const item of cartItems) {
      db.prepare(`
        INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
        VALUES (?, ?, ?, ?)
      `).run(order.lastInsertRowid, item.product_id, item.quantity, item.price);
      db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?').run(item.quantity, item.product_id);
    }

    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    return order.lastInsertRowid;
  });

  const orderId = createOrder();
  res.status(201).json({ message: 'Bestellung erfolgreich aufgegeben!', orderId });
});

// GET /api/orders  (my orders)
router.get('/', authMiddleware, (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, COUNT(oi.id) AS item_count
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `).all(req.user.id);

  res.json(orders);
});

// GET /api/orders/:id  (order detail)
router.get('/:id', authMiddleware, (req, res) => {
  const order = db.prepare(`
    SELECT o.*, u.username, u.email
    FROM orders o JOIN users u ON o.user_id = u.id
    WHERE o.id = ? AND (o.user_id = ? OR ? = 'admin')
  `).get(req.params.id, req.user.id, req.user.role);

  if (!order) return res.status(404).json({ error: 'Bestellung nicht gefunden.' });

  const items = db.prepare(`
    SELECT oi.*, p.title, p.image_url
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `).all(req.params.id);

  res.json({ ...order, items });
});

// GET /api/orders/admin/all  (admin: all orders)
router.get('/admin/all', authMiddleware, adminMiddleware, (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, u.username, u.email, COUNT(oi.id) AS item_count
    FROM orders o
    JOIN users u ON o.user_id = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `).all();
  res.json(orders);
});

// PUT /api/orders/:id/status  (admin only)
router.put('/:id/status', authMiddleware, adminMiddleware, (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Ungültiger Status.' });

  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Bestellung nicht gefunden.' });
  res.json({ message: 'Status aktualisiert.' });
});

module.exports = router;
