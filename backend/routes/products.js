const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

// GET /api/products  (public - with search/filter)
router.get('/', (req, res) => {
  const { search, category, minPrice, maxPrice, sort, page = 1, limit = 12 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (search) {
    where.push('(p.title LIKE ? OR p.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    where.push('c.name = ?');
    params.push(category);
  }
  if (minPrice) {
    where.push('p.price >= ?');
    params.push(parseFloat(minPrice));
  }
  if (maxPrice) {
    where.push('p.price <= ?');
    params.push(parseFloat(maxPrice));
  }

  const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

  let orderClause = 'ORDER BY p.created_at DESC';
  if (sort === 'price_asc')    orderClause = 'ORDER BY p.price ASC';
  if (sort === 'price_desc')   orderClause = 'ORDER BY p.price DESC';
  if (sort === 'rating')       orderClause = 'ORDER BY p.rating_avg DESC';
  if (sort === 'popular')      orderClause = 'ORDER BY p.rating_count DESC';

  const query = `
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${whereClause}
    ${orderClause}
    LIMIT ? OFFSET ?
  `;

  const countQuery = `
    SELECT COUNT(*) as total FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${whereClause}
  `;

  const products = db.prepare(query).all(...params, parseInt(limit), offset);
  const { total } = db.prepare(countQuery).get(...params);

  res.json({ products, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
});

// GET /api/products/:id  (public)
router.get('/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name AS category_name, u.username AS seller_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.seller_id = u.id
    WHERE p.id = ?
  `).get(req.params.id);

  if (!product) return res.status(404).json({ error: 'Produkt nicht gefunden.' });
  res.json(product);
});

// POST /api/products  (admin only)
router.post('/', authMiddleware, adminMiddleware, (req, res) => {
  const { title, description, price, stock_quantity, category_id, image_url } = req.body;
  if (!title || !price) {
    return res.status(400).json({ error: 'Titel und Preis sind erforderlich.' });
  }

  const result = db.prepare(`
    INSERT INTO products (title, description, price, stock_quantity, category_id, seller_id, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(title, description, parseFloat(price), parseInt(stock_quantity) || 0, category_id || null, req.user.id, image_url || null);

  res.status(201).json({ message: 'Produkt erstellt.', id: result.lastInsertRowid });
});

// PUT /api/products/:id  (admin only)
router.put('/:id', authMiddleware, adminMiddleware, (req, res) => {
  const { title, description, price, stock_quantity, category_id, image_url } = req.body;
  const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Produkt nicht gefunden.' });

  db.prepare(`
    UPDATE products SET title=?, description=?, price=?, stock_quantity=?, category_id=?, image_url=?
    WHERE id=?
  `).run(title, description, parseFloat(price), parseInt(stock_quantity), category_id, image_url, req.params.id);

  res.json({ message: 'Produkt aktualisiert.' });
});

// DELETE /api/products/:id  (admin only)
router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Produkt nicht gefunden.' });
  res.json({ message: 'Produkt gelöscht.' });
});

module.exports = router;
