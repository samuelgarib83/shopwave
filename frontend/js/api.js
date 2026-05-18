// ─── ShopWave API Helper ──────────────────────────────────────────────────────
const API_BASE = '/api';

function getToken() { return localStorage.getItem('sw_token'); }
function getUser()  { return JSON.parse(localStorage.getItem('sw_user') || 'null'); }
function isLoggedIn() { return !!getToken(); }
function isAdmin()    { return getUser()?.role === 'admin'; }

function setAuth(token, user) {
  localStorage.setItem('sw_token', token);
  localStorage.setItem('sw_user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('sw_token');
  localStorage.removeItem('sw_user');
}

async function apiFetch(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API_BASE + endpoint, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(data.error || `Fehler ${res.status}`);
  return data;
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
const Auth = {
  login:    (email, password)          => apiFetch('/auth/login',    { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (username, email, password) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ username, email, password }) }),
  me:       ()                         => apiFetch('/auth/me'),
  logout:   ()                         => { clearAuth(); window.location.href = '/'; }
};

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────
const Products = {
  list:   (params = {}) => apiFetch('/products?' + new URLSearchParams(params)),
  get:    (id)          => apiFetch(`/products/${id}`),
  create: (data)        => apiFetch('/products', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data)    => apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id)          => apiFetch(`/products/${id}`, { method: 'DELETE' }),
};

// ─── CART ─────────────────────────────────────────────────────────────────────
const Cart = {
  get:    ()             => apiFetch('/cart'),
  add:    (product_id, quantity = 1) => apiFetch('/cart', { method: 'POST', body: JSON.stringify({ product_id, quantity }) }),
  update: (id, quantity) => apiFetch(`/cart/${id}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  remove: (id)           => apiFetch(`/cart/${id}`, { method: 'DELETE' }),
  clear:  ()             => apiFetch('/cart', { method: 'DELETE' }),
};

// ─── ORDERS ──────────────────────────────────────────────────────────────────
const Orders = {
  place:     (shipping_address) => apiFetch('/orders', { method: 'POST', body: JSON.stringify({ shipping_address }) }),
  myOrders:  ()                 => apiFetch('/orders'),
  getOne:    (id)               => apiFetch(`/orders/${id}`),
  allOrders: ()                 => apiFetch('/orders/admin/all'),
  setStatus: (id, status)       => apiFetch(`/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
};

// ─── REVIEWS ─────────────────────────────────────────────────────────────────
const Reviews = {
  get:    (productId)           => apiFetch(`/reviews/${productId}`),
  add:    (productId, rating, comment) => apiFetch(`/reviews/${productId}`, { method: 'POST', body: JSON.stringify({ rating, comment }) }),
  delete: (id)                  => apiFetch(`/reviews/${id}`, { method: 'DELETE' }),
};

// ─── WISHLIST ─────────────────────────────────────────────────────────────────
const Wishlist = {
  get:    ()   => apiFetch('/wishlist'),
  add:    (id) => apiFetch(`/wishlist/${id}`, { method: 'POST' }),
  remove: (id) => apiFetch(`/wishlist/${id}`, { method: 'DELETE' }),
};

// ─── CATEGORIES ──────────────────────────────────────────────────────────────
const Categories = { get: () => apiFetch('/categories') };

// ─── ADMIN ───────────────────────────────────────────────────────────────────
const Admin = {
  stats:    ()          => apiFetch('/users/stats'),
  users:    ()          => apiFetch('/users'),
  deleteUser: (id)      => apiFetch(`/users/${id}`, { method: 'DELETE' }),
};

// ─── CART BADGE ──────────────────────────────────────────────────────────────
async function updateCartBadge() {
  if (!isLoggedIn()) return;
  try {
    const { items } = await Cart.get();
    const badge = document.getElementById('cart-badge');
    if (badge) {
      badge.textContent = items.length;
      badge.style.display = items.length ? 'flex' : 'none';
    }
  } catch {}
}

// ─── STAR RATING RENDERER ─────────────────────────────────────────────────────
function renderStars(rating, max = 5) {
  let html = '';
  for (let i = 1; i <= max; i++) {
    if (i <= Math.floor(rating)) html += '<span class="star filled">★</span>';
    else if (i - 0.5 <= rating) html += '<span class="star half">★</span>';
    else html += '<span class="star empty">☆</span>';
  }
  return html;
}

// ─── STATUS BADGE ─────────────────────────────────────────────────────────────
function statusBadge(status) {
  const map = {
    pending:    ['⏳ Ausstehend', 'badge-pending'],
    processing: ['⚙️ In Bearbeitung', 'badge-processing'],
    shipped:    ['🚚 Versendet', 'badge-shipped'],
    delivered:  ['✅ Geliefert', 'badge-delivered'],
    cancelled:  ['❌ Storniert', 'badge-cancelled'],
  };
  const [label, cls] = map[status] || [status, ''];
  return `<span class="status-badge ${cls}">${label}</span>`;
}

// ─── TOAST NOTIFICATIONS ──────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container') || (() => {
    const el = document.createElement('div');
    el.id = 'toast-container';
    document.body.appendChild(el);
    return el;
  })();

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
}

// ─── FORMAT PRICE ─────────────────────────────────────────────────────────────
function formatPrice(price) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(price);
}

// ─── INIT NAV ─────────────────────────────────────────────────────────────────
function initNav() {
  const user = getUser();
  const navUser = document.getElementById('nav-user');
  const navAdmin = document.getElementById('nav-admin');
  const navLogin = document.getElementById('nav-login');
  const navLogout = document.getElementById('nav-logout');

  if (user) {
    if (navUser)   { navUser.textContent = `👤 ${user.username}`; navUser.href = '/pages/orders.html'; }
    if (navLogout) { navLogout.style.display = 'inline-flex'; navLogout.addEventListener('click', Auth.logout); }
    if (navLogin)  navLogin.style.display = 'none';
    if (navAdmin && user.role === 'admin') navAdmin.style.display = 'inline-flex';
  } else {
    if (navLogout) navLogout.style.display = 'none';
    if (navAdmin)  navAdmin.style.display = 'none';
  }
  updateCartBadge();
}

document.addEventListener('DOMContentLoaded', initNav);
