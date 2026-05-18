# 🛒 ShopWave

Eine vollständige Amazon-ähnliche E-Commerce-Webseite mit Node.js-Backend und Vanilla-HTML-Frontend.

---

## 📦 Tech-Stack

| Bereich | Technologie |
|---|---|
| Backend | Node.js + Express |
| Datenbank | SQLite (via `better-sqlite3`) |
| Authentifizierung | JWT + bcryptjs |
| Datei-Upload | Multer |
| Frontend | Vanilla HTML, CSS, JavaScript |

---

## 📁 Projektstruktur

```
shopwave/
├── backend/
│   ├── server.js               # Express-Server, Routen-Einstieg
│   ├── .env                    # Umgebungsvariablen (nicht in Git!)
│   ├── package.json
│   ├── db/
│   │   ├── database.js         # SQLite-Init, alle 8 Tabellen
│   │   └── seed.js             # Testdaten (10 Produkte, 5 Kategorien, 3 User)
│   ├── middleware/
│   │   └── authMiddleware.js   # JWT-Guard + Admin-Guard
│   └── routes/
│       ├── auth.js             # Register, Login, /me
│       ├── products.js         # CRUD, Suche, Filter, Sortierung, Pagination
│       ├── cart.js             # Warenkorb (get, add, update, remove, clear)
│       ├── orders.js           # Checkout, Bestellhistorie, Admin-Statusverwaltung
│       ├── reviews.js          # Bewertungen + Rating-Durchschnitt
│       ├── wishlist.js         # Wunschliste (get, add, remove)
│       └── users.js            # Admin: Stats, Userliste, Rollenverwaltung
└── frontend/
    ├── index.html              # Startseite (Produktgrid, Filter, Kategorien)
    ├── css/
    │   └── style.css           # Komplettes Design, responsiv, Amazon-Stil
    ├── js/
    │   └── api.js              # API-Helfer, Auth, Toast, Stars, Nav-Init
    └── pages/
        ├── login.html
        ├── register.html
        ├── product.html        # Produktdetail, Bewertungen, Wunschliste
        ├── cart.html           # Warenkorb
        ├── checkout.html       # Bestellabschluss
        ├── orders.html         # Bestellhistorie
        ├── wishlist.html       # Wunschliste
        └── admin.html          # Admin-Dashboard
```

---

## 🚀 Installation

### Voraussetzungen

- [Node.js](https://nodejs.org/) v18 oder höher
- npm (wird mit Node.js mitgeliefert)

### 1. Repository klonen oder ZIP entpacken

```bash
git clone https://github.com/dein-username/shopwave.git
cd shopwave
```

### 2. In den Backend-Ordner wechseln

```bash
cd backend
```

### 3. Abhängigkeiten installieren

```bash
npm install
```

> ⚠️ **Hinweis für Linux-Systeme ohne Node-Build-Header** (z. B. manche CI/Sandbox-Umgebungen):
> Falls `npm install` bei `better-sqlite3` fehlschlägt, diesen Workaround verwenden:
> ```bash
> mkdir -p /usr/include/node ~/.node_gyp/$(node -v | cut -c2-)/include
> ln -sf /usr/include/node ~/.node_gyp/$(node -v | cut -c2-)/include/node
> npm_config_nodedir=/tmp/node-headers npm install
> ```
> Auf einem normalen Entwicklerrechner (Windows/macOS/Linux mit Standard-Node.js-Installation) ist das **nicht nötig** – `npm install` funktioniert direkt.

### 4. Umgebungsvariablen prüfen

Die Datei `backend/.env` ist bereits vorkonfiguriert:

```env
PORT=3000
JWT_SECRET=shopwave_super_secret_key_2024_change_in_production
DB_PATH=./db/shopwave.db
```

> 🔒 **Wichtig:** Den `JWT_SECRET` in Produktionsumgebungen durch einen langen, zufälligen Wert ersetzen!

### 5. Testdaten laden (optional, aber empfohlen)

```bash
npm run seed
```

Dies legt folgende Testdaten an:
- 5 Kategorien (Elektronik, Kleidung, Bücher, Sport, Haushalt)
- 10 Beispielprodukte
- 3 Benutzer (1 Admin, 2 Kunden)

### 6. Server starten

```bash
npm start
```

Oder im Entwicklungsmodus mit automatischem Neustart:

```bash
npm run dev
```

Die App ist anschließend erreichbar unter: **http://localhost:3000**

---

## 👤 Demo-Zugänge

Nach dem Ausführen von `npm run seed` stehen folgende Konten bereit:

| Rolle | E-Mail | Passwort |
|---|---|---|
| 👑 Admin | `admin@shopwave.de` | `admin123` |
| 👤 Kunde | `max@example.de` | `kunde123` |
| 👤 Kunde | `lisa@example.de` | `kunde123` |

---

## 🔌 API-Übersicht

Alle Endpunkte beginnen mit `/api/`.

| Methode | Endpunkt | Beschreibung | Auth |
|---|---|---|---|
| `POST` | `/api/auth/register` | Neuen User registrieren | – |
| `POST` | `/api/auth/login` | Login, gibt JWT zurück | – |
| `GET` | `/api/auth/me` | Eigenes Profil abrufen | ✅ |
| `GET` | `/api/products` | Produkte (Filter, Suche, Pagination) | – |
| `GET` | `/api/products/:id` | Einzelnes Produkt | – |
| `POST` | `/api/products` | Produkt erstellen | ✅ Admin |
| `PUT` | `/api/products/:id` | Produkt bearbeiten | ✅ Admin |
| `DELETE` | `/api/products/:id` | Produkt löschen | ✅ Admin |
| `GET` | `/api/cart` | Warenkorb abrufen | ✅ |
| `POST` | `/api/cart/:productId` | Produkt hinzufügen | ✅ |
| `PUT` | `/api/cart/:productId` | Menge ändern | ✅ |
| `DELETE` | `/api/cart/:productId` | Produkt entfernen | ✅ |
| `DELETE` | `/api/cart` | Warenkorb leeren | ✅ |
| `POST` | `/api/orders/checkout` | Bestellung aufgeben | ✅ |
| `GET` | `/api/orders/my` | Eigene Bestellungen | ✅ |
| `GET` | `/api/orders` | Alle Bestellungen | ✅ Admin |
| `PUT` | `/api/orders/:id/status` | Bestellstatus ändern | ✅ Admin |
| `GET` | `/api/reviews/:productId` | Bewertungen abrufen | – |
| `POST` | `/api/reviews/:productId` | Bewertung schreiben | ✅ |
| `DELETE` | `/api/reviews/:id` | Bewertung löschen | ✅ |
| `GET` | `/api/wishlist` | Wunschliste abrufen | ✅ |
| `POST` | `/api/wishlist/:productId` | Zu Wunschliste hinzufügen | ✅ |
| `DELETE` | `/api/wishlist/:productId` | Von Wunschliste entfernen | ✅ |
| `GET` | `/api/users` | Alle User | ✅ Admin |
| `PUT` | `/api/users/:id/role` | Rolle ändern | ✅ Admin |
| `DELETE` | `/api/users/:id` | User löschen | ✅ Admin |
| `GET` | `/api/users/stats` | Dashboard-Statistiken | ✅ Admin |
| `GET` | `/api/categories` | Alle Kategorien | – |

---

## 🗄️ Datenbankschema

Die SQLite-Datenbank wird beim ersten Start automatisch erstellt (`backend/db/shopwave.db`).

**8 Tabellen:** `users`, `categories`, `products`, `orders`, `order_items`, `cart_items`, `reviews`, `wishlist`

---

## 📝 npm-Skripte

| Befehl | Beschreibung |
|---|---|
| `npm start` | Server starten |
| `npm run dev` | Server mit nodemon starten (Auto-Reload) |
| `npm run seed` | Datenbank mit Testdaten befüllen |

---

## 🔒 Sicherheitshinweise für Produktion

- `JWT_SECRET` in `.env` durch einen sicheren, zufälligen Wert ersetzen
- `.env` und `*.db` niemals in Git einchecken (siehe `.gitignore`)
- HTTPS verwenden (z. B. über einen Reverse-Proxy wie nginx)
- CORS-Einstellungen in `server.js` auf die eigene Domain einschränken

---

## 📄 Lizenz

MIT
