const db = require('./database');
const bcrypt = require('bcryptjs');

console.log('🌱 Seeding Datenbank...');

// Clear existing data
db.exec(`
  DELETE FROM wishlist;
  DELETE FROM reviews;
  DELETE FROM cart_items;
  DELETE FROM order_items;
  DELETE FROM orders;
  DELETE FROM products;
  DELETE FROM categories;
  DELETE FROM users;
`);

// ─── CATEGORIES ──────────────────────────────────────────────────────────────
const insertCategory = db.prepare(`INSERT INTO categories (name, icon) VALUES (?, ?)`);
const electronics   = insertCategory.run('Elektronik', '💻');
const clothing      = insertCategory.run('Kleidung', '👕');
const books         = insertCategory.run('Bücher', '📚');
const sports        = insertCategory.run('Sport', '⚽');
const home          = insertCategory.run('Haushalt', '🏠');

// ─── USERS ───────────────────────────────────────────────────────────────────
const insertUser = db.prepare(`
  INSERT INTO users (username, email, password_hash, role)
  VALUES (?, ?, ?, ?)
`);
const adminPw    = bcrypt.hashSync('admin123', 10);
const customerPw = bcrypt.hashSync('kunde123', 10);

const admin = insertUser.run('admin', 'admin@shopwave.de', adminPw, 'admin');
const user1 = insertUser.run('max_mustermann', 'max@example.de', customerPw, 'customer');
const user2 = insertUser.run('anna_schmidt',  'anna@example.de', customerPw, 'customer');

// ─── PRODUCTS ────────────────────────────────────────────────────────────────
const insertProduct = db.prepare(`
  INSERT INTO products (title, description, price, stock_quantity, category_id, seller_id, image_url, rating_avg, rating_count)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

// Electronics
const p1 = insertProduct.run('iPhone 15 Pro', 'Das neueste iPhone mit titanium Gehäuse, A17 Pro Chip und ProCamera System.', 1299.99, 50, electronics.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=500', 4.8, 234);
const p2 = insertProduct.run('Samsung 4K OLED TV 55"', 'Brillante Farben, tiefes Schwarz – perfektes Heimkino-Erlebnis mit OLED-Technologie.', 899.00, 20, electronics.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=500', 4.5, 87);
const p3 = insertProduct.run('Sony WH-1000XM5 Kopfhörer', 'Branchenführende Geräuschunterdrückung, 30h Akku, kristallklarer Sound.', 349.99, 75, electronics.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1546435770-a3e736b68888?w=500', 4.9, 512);

// Clothing
const p4 = insertProduct.run('Nike Air Max 270', 'Maximaler Komfort mit der größten Max Air Einheit im Fersenbereich. Perfekt für den Alltag.', 149.95, 100, clothing.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500', 4.3, 198);
const p5 = insertProduct.run('Levi\'s 501 Jeans', 'Der Klassiker – Original Fit Jeans aus 100% Baumwolle, zeitlos und langlebig.', 89.95, 200, clothing.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500', 4.6, 445);

// Books
const p6 = insertProduct.run('Clean Code – Robert C. Martin', 'Das Standardwerk für sauberen, wartbaren Code. Pflichtlektüre für jeden Entwickler.', 34.99, 150, books.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500', 4.7, 891);
const p7 = insertProduct.run('Der Herr der Ringe (Gesamtausgabe)', 'Das unvergängliche Fantasy-Epos von J.R.R. Tolkien in einer hochwertigen Sonderausgabe.', 49.99, 80, books.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1604580864964-0462f5d5b1a8?w=500', 5.0, 1203);

// Sports
const p8 = insertProduct.run('Adidas Yoga Mat Pro', 'Rutschfeste Yogamatte aus natürlichem Kautschuk, 6mm Dicke, inklusive Tragegurt.', 59.99, 120, sports.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=500', 4.4, 167);
const p9 = insertProduct.run('Fitbit Charge 6', 'Fortschrittlicher Fitness-Tracker mit GPS, Herzraten-Überwachung und 7 Tage Akkulaufzeit.', 159.99, 60, sports.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=500', 4.2, 302);

// Home
const p10 = insertProduct.run('Philips Hue Starter Kit', 'Smart Home Beleuchtung – 3 LED-Lampen + Bridge, 16 Mio. Farben, per App steuerbar.', 79.99, 45, home.lastInsertRowid, admin.lastInsertRowid, 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500', 4.6, 723);

// ─── REVIEWS ─────────────────────────────────────────────────────────────────
const insertReview = db.prepare(`
  INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)
`);

insertReview.run(p1.lastInsertRowid, user1.lastInsertRowid, 5, 'Absolut beeindruckendes Gerät! Kamera ist unglaublich gut, das Display scharf und das Titangehäuse fühlt sich premium an.');
insertReview.run(p1.lastInsertRowid, user2.lastInsertRowid, 4, 'Sehr gutes Smartphone, nur der Preis ist sehr hoch. Sonst top!');
insertReview.run(p3.lastInsertRowid, user1.lastInsertRowid, 5, 'Beste Kopfhörer die ich je hatte. ANC ist der Wahnsinn, Akku hält ewig.');
insertReview.run(p6.lastInsertRowid, user2.lastInsertRowid, 5, 'Pflichtlektüre! Hat meine Art zu programmieren komplett verändert.');
insertReview.run(p7.lastInsertRowid, user1.lastInsertRowid, 5, 'Ein Meisterwerk. Die Sonderausgabe ist wunderschön gestaltet.');

// ─── CART ITEMS ──────────────────────────────────────────────────────────────
const insertCart = db.prepare(`INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)`);
insertCart.run(user1.lastInsertRowid, p1.lastInsertRowid, 1);
insertCart.run(user1.lastInsertRowid, p6.lastInsertRowid, 2);

// ─── WISHLIST ─────────────────────────────────────────────────────────────────
const insertWish = db.prepare(`INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)`);
insertWish.run(user1.lastInsertRowid, p3.lastInsertRowid);
insertWish.run(user1.lastInsertRowid, p10.lastInsertRowid);

// ─── SAMPLE ORDER ─────────────────────────────────────────────────────────────
const insertOrder = db.prepare(`
  INSERT INTO orders (user_id, total_price, status, shipping_address) VALUES (?, ?, ?, ?)
`);
const order1 = insertOrder.run(user1.lastInsertRowid, 534.98, 'delivered', 'Musterstraße 1, 12345 Berlin');
const insertOrderItem = db.prepare(`
  INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES (?, ?, ?, ?)
`);
insertOrderItem.run(order1.lastInsertRowid, p4.lastInsertRowid, 1, 149.95);
insertOrderItem.run(order1.lastInsertRowid, p5.lastInsertRowid, 1, 89.95);
insertOrderItem.run(order1.lastInsertRowid, p6.lastInsertRowid, 2, 34.99);

console.log('✅ Seed abgeschlossen!');
console.log('👤 Admin:    admin@shopwave.de  /  admin123');
console.log('👤 Kunde:    max@example.de     /  kunde123');
console.log('👤 Kunde 2:  anna@example.de    /  kunde123');
