/* shopping storefront. Catalogue, account, cart and order data stay in localStorage. */
// Front-end demo only: this client does not verify Google ID tokens. Production sites must verify them on a backend.
const GOOGLE_CLIENT_ID = 'YOUR_CLIENT_ID_HERE';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const store = {
  get(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem('shop_' + key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem('shop_' + key, JSON.stringify(value));
  }
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const inr = value => '₹' + Number(value || 0).toLocaleString('en-IN');

// Category accents and fallback icons are shared by cards, filters and listings.
const CATS = {
  Mobiles: { emoji: '📱', bg: '#dff1f5' },
  Laptops: { emoji: '💻', bg: '#e6e9f7' },
  Men: { emoji: '👔', bg: '#e4eff8' },
  Women: { emoji: '👗', bg: '#fde5dc' },
  Kids: { emoji: '🧸', bg: '#f5e1ef' },
  Electronics: { emoji: '🎧', bg: '#e6e9f7' },
  Home: { emoji: '🛋️', bg: '#fdf0cf' },
  'Home & Kitchen': { emoji: '🍳', bg: '#fff0d9' },
  Books: { emoji: '📚', bg: '#e3f3dd' },
  Sports: { emoji: '🏏', bg: '#e3f3dd' },
  'Beauty & Personal Care': { emoji: '🧴', bg: '#f8e6ef' }
};
const CATEGORY_TABS = ['All', 'Mobiles', 'Laptops', 'Electronics', 'Men', 'Women', 'Kids', 'Home', 'Books', 'Sports', 'Beauty', "Today's Deals"];
const FASHION_CATEGORIES = ['Men', 'Women', 'Kids'];

// Refresh bundled products when the catalogue version changes, but retain seller listings and purchased stock.
let products = store.get('products', null);
if (!Array.isArray(products) || store.get('seedVersion', 0) !== SEED_VERSION) {
  const previous = Array.isArray(products) ? products : [];
  const seedIds = new Set(PRODUCTS.map(product => product.id));
  const previousById = new Map(previous.map(product => [product.id, product]));
  const sellerListings = previous.filter(product => !seedIds.has(product.id) && product.sellerEmail);
  products = PRODUCTS.map(seed => {
    const old = previousById.get(seed.id);
    if (!old) return seed;
    return {
      ...seed,
      stock: old.stock ?? seed.stock,
      condition: old.condition ?? seed.condition,
      created: old.created ?? seed.created
    };
  }).concat(sellerListings);
  store.set('products', products);
  store.set('seedVersion', SEED_VERSION);
}

let cart = store.get('cart', []);
let savedForLater = store.get('savedForLater', []);
let wishlist = store.get('wishlist', []);
let orders = store.get('orders', []);
let users = store.get('users', []);
let user = store.get('user', null);
let reviewsByProduct = store.get('reviews', {});
let recentlyViewed = store.get('recentlyViewed', []);
let lastOrder = store.get('lastOrder', null);
let themePreference = 'system';
let cartDrawerOpener = null;
let compareSelection = new Set();
let spinRotation = 0;
let spinFinishTimer = 0;
let purchasePopupTimer = 0;
let purchasePopupHideTimer = 0;
let purchasePopupCount = 0;
let spinRunning = false;
const spinPrizes = [
  { label: '5% off', code: 'SPIN5' },
  { label: '10% off', code: 'SPIN10' },
  { label: 'Free delivery', code: 'SPINFREE' },
  { label: '₹50 off', code: 'SPIN50' },
  { label: 'Better luck next time', code: '' },
  { label: '15% off', code: 'SPIN15' }
];
let orderTrackingTimer = 0;
const ORDER_TRACKING_MINUTE_MS = 60 * 1000;
const ORDER_ESTIMATED_DELIVERY_DAYS = 5;
const ORDER_TRACKING_STAGES = [
  { label: 'Order placed', elapsedMinutes: 0, icon: '🛍️' },
  { label: 'Packed', elapsedMinutes: 1, icon: '📦' },
  { label: 'Shipped', elapsedMinutes: 2, icon: '🚚' },
  { label: 'Out for delivery', elapsedMinutes: 3, icon: '🛵' },
  { label: 'Delivered', elapsedMinutes: 5, icon: '✓' }
];
let appliedCoupon = store.get('appliedCoupon', '');
if (typeof appliedCoupon !== 'string') appliedCoupon = '';
let couponMessage = '';
let couponMessageType = '';

const filters = {
  category: 'All', subcategory: '', query: '', priceMin: '', priceMax: '',
  rating4: false, discount: 0, brand: '', gender: '', size: '', condition: '', sort: 'featured'
};
let authMode = 'login';
let accountLogoutConfirm = false;
let currentProductId = '';
let selectedSize = '';
let productQuantity = 1;
let checkoutStep = 1;
let carouselIndex = 0;
let homeTimer = 0;
let shopTimer = 0;
let filterTimer = 0;
let carouselTimer = 0;
let carouselPosition = 1;
let carouselRemaining = 4000;
let carouselDeadline = 0;
let carouselHovered = false;
let carouselFocused = false;
let carouselReducedMotion = false;
let carouselMotionQuery = null;
let dealTimer = 0;
let accountHoverCloseTimer = 0;
let googleSignInInitialized = false;
let googleSignInRetryTimer = 0;
let googleSignInRetryCount = 0;

// Shared product helpers keep cards, search and recommendations consistent.
function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('show'), 2400);
}
// Dark mode follows the system until the shopper chooses a saved override.
function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  const toggle = $('#themeToggle');
  toggle.setAttribute('aria-pressed', String(isDark));
  toggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);
}
function initDarkMode() {
  const savedTheme = store.get('theme', 'system');
  themePreference = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : 'system';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  applyTheme(themePreference === 'system' ? (systemTheme.matches ? 'dark' : 'light') : themePreference);
  $('#themeToggle').addEventListener('click', () => {
    themePreference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('theme', themePreference);
    applyTheme(themePreference);
  });
  const followSystemTheme = event => {
    if (themePreference === 'system') applyTheme(event.matches ? 'dark' : 'light');
  };
  if (systemTheme.addEventListener) systemTheme.addEventListener('change', followSystemTheme);
  else systemTheme.addListener(followSystemTheme);
}
function find(id) {
  return products.find(product => product.id === id);
}
function discountPercent(product) {
  return product.mrp > product.price ? Math.round((product.mrp - product.price) / product.mrp * 100) : 0;
}
function productImage(product, loading = 'lazy') {
  if (!product.image) return getIllustration(product);
  return `<img src="${esc(product.image)}" alt="${esc(product.title)}" loading="${loading}" decoding="async" data-product-id="${esc(product.id)}">`;
}
function categoryMatches(product, category) {
  if (category === 'All') return true;
  if (category === 'Home') return product.category === 'Home' || product.category === 'Home & Kitchen';
  if (category === 'Beauty') return product.category === 'Beauty & Personal Care';
  if (category === "Today's Deals") return discountPercent(product) >= 20;
  return product.category === category;
}
function availableProducts() {
  return products.filter(product => Number(product.stock) > 0);
}
function productCard(product, compact = false) {
  const isWishlisted = wishlist.includes(product.id);
  const isCompared = compareSelection.has(String(product.id));
  const badge = product.trending ? 'Trending' : 'Best seller';
  const categoryBackground = (CATS[product.category] || { bg: '#f4f6f8' }).bg;
  return `<article class="product-card ${compact ? 'compact-card' : ''}">
    <button class="wishlist-heart ${isWishlisted ? 'active' : ''}" type="button" data-wishlist="${esc(product.id)}" aria-label="${isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}">${isWishlisted ? '♥' : '♡'}</button>
    <label class="compare-control"><input type="checkbox" data-compare="${esc(product.id)}" aria-label="Compare ${esc(product.title)}" ${isCompared ? 'checked' : ''}><span aria-hidden="true">⇄</span></label>
    <div class="card-image" style="--card-category-background:${categoryBackground}">
      <a class="card-photo-link" href="#product/${encodeURIComponent(product.id)}" aria-label="View ${esc(product.title)}">
        <span class="card-badge ${product.trending ? '' : 'deal'}">${badge}</span>
        ${productImage(product)}
      </a>
      <a class="quick-view" href="#product/${encodeURIComponent(product.id)}">Quick view</a>
    </div>
    <a class="card-open" href="#product/${encodeURIComponent(product.id)}">
      <div class="card-content">
        <p class="card-brand">${esc(product.brand || product.seller || 'Shopping pick')}</p>
        <h3 class="card-title">${esc(product.title)}</h3>
        ${product.rating ? `<div class="card-rating">★ ${Number(product.rating).toFixed(1)} <span>(${Number(product.reviews || 0).toLocaleString('en-IN')})</span></div>` : ''}
        <div class="card-price"><strong>${inr(product.price)}</strong>${product.mrp > product.price ? `<del>${inr(product.mrp)}</del><em>${discountPercent(product)}% off</em>` : ''}</div>
        <div class="card-tags">${(product.tags || []).slice(0, 2).map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
      </div>
    </a>
    <button class="card-add" type="button" data-card-add="${esc(product.id)}">${product.sizes && product.sizes.length ? 'Choose size' : 'Add to cart'}</button>
  </article>`;
}

// Product comparison is a temporary selection, capped at three items.
function compareTableMarkup(items) {
  const lowestPrice = Math.min(...items.map(product => Number(product.price)));
  const highestRating = Math.max(...items.map(product => Number(product.rating || 0)));
  const row = (label, valueFor, isBest = () => false) => `<tr><th scope="row">${label}</th>${items.map(product =>
   `<td class="${isBest(product) ? 'compare-best' : ''}">${valueFor(product)}</td>`
  ).join('')}</tr>`;
  return `<table class="compare-table">
   <thead><tr><th scope="col">Product</th>${items.map(product => `<th scope="col"><div class="compare-product-heading">${productImage(product)}<strong>${esc(product.title)}</strong></div></th>`).join('')}</tr></thead>
   <tbody>
     ${row('Brand', product => esc(product.brand || product.seller || '—'))}
     ${row('Price', product => inr(product.price), product => Number(product.price) === lowestPrice)}
     ${row('MRP', product => inr(product.mrp || product.price))}
     ${row('Discount', product => `${discountPercent(product)}%`)}
     ${row('Rating', product => `★ ${Number(product.rating || 0).toFixed(1)}`, product => Number(product.rating || 0) === highestRating)}
     ${row('Key details', product => esc((product.tags || []).join(' · ') || product.subcategory || product.category || '—'))}
     ${row('Remove', product => `<button class="button button-outline" type="button" data-compare-remove="${esc(product.id)}">Remove</button>`)}
   </tbody>
  </table>`;
}
function updateCompareUI() {
  const productsToCompare = [...compareSelection].map(find).filter(Boolean);
  compareSelection = new Set(productsToCompare.map(product => String(product.id)));
  $('#compareBar').hidden = productsToCompare.length === 0;
  $('#compareSelection').innerHTML = productsToCompare.map(product =>
   `<span class="compare-chip"><span title="${esc(product.title)}">${esc(product.title)}</span><button type="button" data-compare-remove="${esc(product.id)}" aria-label="Remove ${esc(product.title)} from comparison">×</button></span>`
  ).join('');
  $('#compareOpenButton').disabled = productsToCompare.length < 2;
  $$('[data-compare]').forEach(input => { input.checked = compareSelection.has(String(input.dataset.compare)); });
  if ($('#compareDialog').open) {
   if (productsToCompare.length < 2) {
     $('#compareDialog').close();
     $('#compareOpenButton').focus();
   } else {
     $('#compareTable').innerHTML = compareTableMarkup(productsToCompare);
   }
  }
}
function removeCompareProduct(id) {
  compareSelection.delete(String(id));
  updateCompareUI();
}
function openCompareDialog() {
  if (compareSelection.size < 2) return toast('Select at least two products to compare.');
  $('#compareTable').innerHTML = compareTableMarkup([...compareSelection].map(find).filter(Boolean));
  $('#compareDialog').showModal();
}
function initProductComparison() {
  document.addEventListener('change', event => {
   const input = event.target.closest('[data-compare]');
   if (!input) return;
   const id = String(input.dataset.compare);
   if (input.checked && !compareSelection.has(id) && compareSelection.size >= 3) {
     input.checked = false;
     toast('You can compare up to three products.');
     return;
   }
   if (input.checked) compareSelection.add(id);
   else compareSelection.delete(id);
   updateCompareUI();
  });
  $('#compareOpenButton').addEventListener('click', openCompareDialog);
  $('#compareClearButton').addEventListener('click', () => {
   compareSelection.clear();
   updateCompareUI();
  });
  updateCompareUI();
}

// One spin per local calendar day per signed-in account; prize codes are validated in cart pricing.
function spinDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
function todaySpinRecord() {
  if (!user) return null;
  const records = store.get('spinRecords', []);
  return Array.isArray(records) ? records.find(record => record && record.email === user.email && record.date === spinDateKey()) || null : null;
}
function refreshSpinDialog() {
  const message = $('#spinMessage');
  const loginButton = $('#spinLoginButton');
  const spinButton = $('#spinButton');
  const result = $('#spinResult');
  const wheel = $('#spinWheel');
  loginButton.hidden = Boolean(user);
  spinButton.hidden = !user;
  result.hidden = true;
  if (!user) {
   message.textContent = 'Log in to spin once and reveal today’s offer.';
   return;
  }
  if (spinRunning) {
   message.textContent = 'The wheel is spinning…';
   spinButton.disabled = true;
   return;
  }
  const record = todaySpinRecord();
  if (!record) {
   message.textContent = 'You get one spin each day. Good luck!';
   spinButton.disabled = spinRunning;
   return;
  }
  spinRotation = Number(record.rotation) || 0;
  wheel.style.transition = 'none';
  wheel.style.transform = `rotate(${spinRotation}deg)`;
  requestAnimationFrame(() => { wheel.style.transition = ''; });
  spinButton.disabled = true;
  message.textContent = 'Your spin for today has been used.';
  if (spinRunning) return;
  result.hidden = false;
  result.innerHTML = record.code
   ? `<p>You won ${esc(record.label)}!</p><span class="spin-result-code">Code: <strong id="spinCouponCode">${esc(record.code)}</strong><button class="button button-outline" type="button" data-copy-spin>Copy</button></span>`
   : '<p>Better luck next time! Come back tomorrow for another spin.</p>';
}
function finishSpinAnimation() {
  if (!spinRunning) return;
  clearTimeout(spinFinishTimer);
  spinFinishTimer = 0;
  spinRunning = false;
  refreshSpinDialog();
}
function startSpin() {
  if (!user || spinRunning) return;
  if (todaySpinRecord()) {
   refreshSpinDialog();
   return;
  }
  const prizeIndex = Math.floor(Math.random() * spinPrizes.length);
  const prize = spinPrizes[prizeIndex];
  const targetOffset = ((330 - prizeIndex * 60) % 360 + 360) % 360;
  spinRotation += 360 * 6 + targetOffset;
  const date = spinDateKey();
  const savedRecords = store.get('spinRecords', []);
  const records = (Array.isArray(savedRecords) ? savedRecords : []).filter(record => record && record.email !== user.email);
  const record = { email: user.email, date, label: prize.label, code: prize.code, rotation: spinRotation };
  records.push(record);
  store.set('spinRecords', records);
  spinRunning = true;
  $('#spinButton').disabled = true;
  $('#spinMessage').textContent = 'The wheel is spinning…';
  $('#spinResult').hidden = true;
  $('#spinWheel').style.transform = `rotate(${spinRotation}deg)`;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  spinFinishTimer = window.setTimeout(finishSpinAnimation, reducedMotion ? 50 : 4200);
}
async function copySpinCoupon() {
  const code = $('#spinCouponCode')?.textContent || '';
  if (!code) return;
  try {
   await navigator.clipboard.writeText(code);
   toast('Coupon code copied.');
  } catch (error) {
   let copied = false;
   if (typeof document.execCommand === 'function') {
     const selection = document.createRange();
     selection.selectNodeContents($('#spinCouponCode'));
     const currentSelection = window.getSelection();
     currentSelection.removeAllRanges();
     currentSelection.addRange(selection);
     try {
       copied = document.execCommand('copy');
     } catch {
       copied = false;
     } finally {
       currentSelection.removeAllRanges();
     }
   }
   toast(copied ? 'Coupon code copied.' : `Copy ${code} from the wheel result.`);
  }
}
function openSpinDialog() {
  refreshSpinDialog();
  $('#spinDialog').showModal();
}
function initSpinWheel() {
  $('#spinGiftButton').addEventListener('click', openSpinDialog);
  $('#spinLoginButton').addEventListener('click', () => {
   $('#spinDialog').close();
   openAuth('login');
  });
  $('#spinButton').addEventListener('click', startSpin);
  $('#spinResult').addEventListener('click', event => {
   if (event.target.closest('[data-copy-spin]')) copySpinCoupon();
  });
  $('#spinWheel').addEventListener('transitionend', event => {
   if (event.propertyName === 'transform') finishSpinAnimation();
  });
}

// Demo data only: these generated names, cities and purchases are fictional, not real orders.
function showLivePurchasePopup() {
  if (purchasePopupCount >= 5) return;
  if (window.matchMedia('(max-width: 620px)').matches) {
   scheduleLivePurchasePopup();
   return;
  }
  const available = products.filter(product => product && product.title);
  if (!available.length) return;
  const names = ['Priya', 'Karthik', 'Divya', 'Arun', 'Meena'];
  const cities = ['Trichy', 'Chennai', 'Madurai', 'Coimbatore', 'Salem'];
  const product = available[Math.floor(Math.random() * available.length)];
  const name = names[Math.floor(Math.random() * names.length)];
  const city = cities[Math.floor(Math.random() * cities.length)];
  const minutes = 2 + Math.floor(Math.random() * 16);
  const purchaseToast = $('#purchaseToast');
  purchaseToast.innerHTML = `<span class="purchase-toast-image">${productImage(product)}</span>
   <span class="purchase-toast-copy"><strong>${esc(name)} from ${esc(city)}</strong> bought ${esc(product.title)}<small>${minutes} minutes ago</small></span>
   <button class="purchase-toast-close" type="button" aria-label="Dismiss purchase notice">×</button>`;
  purchaseToast.hidden = false;
  purchasePopupCount += 1;
  clearTimeout(purchasePopupHideTimer);
  purchasePopupHideTimer = window.setTimeout(() => { purchaseToast.hidden = true; }, 6500);
  purchaseToast.querySelector('.purchase-toast-close').addEventListener('click', () => {
   clearTimeout(purchasePopupHideTimer);
   purchaseToast.hidden = true;
  });
  scheduleLivePurchasePopup();
}
function scheduleLivePurchasePopup() {
  clearTimeout(purchasePopupTimer);
  if (purchasePopupCount >= 5) return;
  purchasePopupTimer = window.setTimeout(showLivePurchasePopup, 15000 + Math.random() * 10000);
}
function initLivePurchasePopups() {
  scheduleLivePurchasePopup();
}

function renderEmpty(message, action = 'Browse products', href = '#shop') {
  return `<div class="empty-state"><div class="empty-icon">🛍️</div><h2>${esc(message)}</h2><p class="muted">There is plenty more to discover.</p><a class="button button-primary" href="${href}">${esc(action)}</a></div>`;
}
document.addEventListener('error', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.dataset.productId) {
    const product = find(image.dataset.productId) || { id: image.dataset.productId, title: image.alt };
    const fallback = document.createRange().createContextualFragment(getIllustration(product));
    image.replaceWith(fallback);
  }
}, true);
document.addEventListener('load', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.dataset.productId && image.naturalWidth < 50) {
    const product = find(image.dataset.productId) || { id: image.dataset.productId, title: image.alt };
    const fallback = document.createRange().createContextualFragment(getIllustration(product));
    image.replaceWith(fallback);
  }
}, true);

// Header categories, live suggestions and simple category-aware search.
function renderCategoryNav() {
  $('#categoryNav').innerHTML = CATEGORY_TABS.map(category =>
    `<button class="category-tab" type="button" data-category="${esc(category)}">${category === 'All' ? '⌂ ' : ''}${esc(category)}</button>`
  ).join('');
  updateCategoryNav();
}
function updateCategoryNav() {
  $$('.category-tab').forEach(button => button.classList.toggle('active', button.dataset.category === filters.category));
}
function navigateCategory(category) {
  filters.category = category || 'All';
  filters.subcategory = '';
  filters.query = '';
  $('#q').value = '';
  $('#searchCategory').value = ['Home & Kitchen', 'Beauty & Personal Care'].includes(category) ? 'All' : (category || 'All');
  $('#searchSuggestions').hidden = true;
  updateCategoryNav();
  if (location.hash === '#shop') renderShop(true);
  else location.hash = '#shop';
}
function renderSuggestions() {
  const query = $('#q').value.trim().toLowerCase();
  const suggestions = $('#searchSuggestions');
  if (query.length < 2) { suggestions.hidden = true; suggestions.innerHTML = ''; return; }
  const matches = products.filter(product =>
    [product.title, product.brand, product.category, product.subcategory, ...(product.tags || [])]
      .join(' ').toLowerCase().includes(query)
  ).slice(0, 6);
  suggestions.innerHTML = matches.map(product =>
    `<button class="suggestion" type="button" role="option" data-suggest-id="${esc(product.id)}">
      <span>${(CATS[product.category] || {}).emoji || '📦'}</span>
      <span>${esc(product.title)}<small>${esc(product.brand || product.category)} · ${inr(product.price)}</small></span>
    </button>`
  ).join('') || '<p class="muted" style="padding:12px 14px;margin:0">No matching products yet.</p>';
  suggestions.hidden = false;
}
function submitSearch(event) {
  event.preventDefault();
  filters.query = $('#q').value.trim();
  filters.category = $('#searchCategory').value || 'All';
  filters.subcategory = '';
  $('#searchSuggestions').hidden = true;
  updateCategoryNav();
  if (location.hash === '#shop') renderShop(true);
  else location.hash = '#shop';
}

// Speech recognition is optional; unsupported browsers keep the regular search intact.
function initVoiceSearch() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const microphone = $('#voiceSearch');
  const language = $('#voiceLanguage');
  const status = $('#voiceStatus');
  if (typeof SpeechRecognition !== 'function') {
    microphone.hidden = true;
    language.hidden = true;
    return;
  }
  const recognition = new SpeechRecognition();
  let listening = false;
  const setListening = active => {
    listening = active;
    microphone.classList.toggle('listening', active);
    microphone.setAttribute('aria-pressed', String(active));
    microphone.setAttribute('aria-label', active ? 'Stop voice search' : 'Search by voice');
    status.hidden = !active;
    $('#searchSuggestions').hidden = active || $('#searchSuggestions').hidden;
  };
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => setListening(true);
  recognition.onend = () => setListening(false);
  recognition.onerror = event => {
    setListening(false);
    if (event.error !== 'aborted' && event.error !== 'no-speech') {
      toast('Voice search could not access the microphone. Check browser permissions and try again.');
    }
  };
  recognition.onresult = event => {
    const transcript = event.results && event.results[0] && event.results[0][0]
      ? event.results[0][0].transcript.trim()
      : '';
    if (!transcript) return;
    $('#q').value = transcript;
    submitSearch({ preventDefault() {} });
  };
  language.hidden = false;
  microphone.hidden = false;
  language.addEventListener('change', () => {
    if (listening) recognition.stop();
  });
  microphone.addEventListener('click', () => {
    if (listening) {
      recognition.stop();
      return;
    }
    recognition.lang = language.value;
    try {
      recognition.start();
    } catch (error) {
      setListening(false);
      toast(error.name === 'NotAllowedError'
        ? 'Allow microphone access in your browser to use voice search.'
        : 'Voice search could not start. Try again in a moment.');
    }
  });
}

// Home page carousel and shoppable product sections.
function updateHeroCarousel() {
  const slides = $$('#heroTrack .hero-slide[data-carousel-original]');
  slides.forEach((slide, index) => {
    const active = index === carouselIndex;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
    slide.querySelectorAll('a, button').forEach(control => {
      if (active) control.removeAttribute('tabindex');
      else control.setAttribute('tabindex', '-1');
    });
  });
  $$('.carousel-dot').forEach((dot, index) => {
    dot.classList.toggle('active', index === carouselIndex);
    dot.setAttribute('aria-current', index === carouselIndex ? 'true' : 'false');
  });
  $('#heroCarousel').setAttribute('aria-live', carouselReducedMotion ? 'polite' : 'off');
}
function goToSlide(index, direction = 0, restartTimer = true) {
  const slides = $$('#heroTrack .hero-slide[data-carousel-original]');
  if (!slides.length) return;
  stopAutoPlay();
  const previousIndex = carouselIndex;
  carouselIndex = (index + slides.length) % slides.length;
  if (carouselReducedMotion) {
    carouselPosition = carouselIndex + 1;
  } else if (direction > 0 && previousIndex === slides.length - 1 && carouselIndex === 0) {
    carouselPosition = slides.length + 1;
  } else if (direction < 0 && previousIndex === 0 && carouselIndex === slides.length - 1) {
    carouselPosition = 0;
  } else {
    carouselPosition = carouselIndex + 1;
  }
  $('#heroTrack').style.transform = `translateX(-${carouselPosition * 100}%)`;
  updateHeroCarousel();
  carouselRemaining = 4000;
  const progress = $('#carouselProgress');
  progress.style.transition = 'none';
  progress.style.width = '0';
  if (restartTimer) startAutoPlay();
}
function nextSlide(restartTimer = true) {
  goToSlide(carouselIndex + 1, 1, restartTimer);
}
function prevSlide(restartTimer = true) {
  goToSlide(carouselIndex - 1, -1, restartTimer);
}
function startAutoPlay() {
  const activeView = (location.hash || '#home').slice(1).split('/')[0];
  if (carouselTimer || carouselReducedMotion || document.hidden || carouselHovered || carouselFocused ||
      activeView !== 'home' || $$('#heroTrack .hero-slide[data-carousel-original]').length < 2) return;
  if (carouselRemaining <= 0) carouselRemaining = 4000;
  carouselDeadline = Date.now() + carouselRemaining;
  const progress = $('#carouselProgress');
  progress.style.transition = 'none';
  progress.style.width = `${100 - carouselRemaining / 40}%`;
  void progress.offsetWidth;
  progress.style.transition = `width ${carouselRemaining}ms linear`;
  progress.style.width = '100%';
  carouselTimer = setTimeout(() => {
    carouselTimer = 0;
    carouselRemaining = 4000;
    nextSlide(false);
    startAutoPlay();
  }, carouselRemaining);
}
function stopAutoPlay() {
  if (!carouselTimer) return;
  clearTimeout(carouselTimer);
  carouselTimer = 0;
  carouselRemaining = Math.max(0, carouselDeadline - Date.now());
  const progress = $('#carouselProgress');
  progress.style.transition = 'none';
  progress.style.width = `${100 - carouselRemaining / 40}%`;
}
function initHeroCarousel() {
  const carousel = $('#heroCarousel');
  const track = $('#heroTrack');
  const slides = $$('#heroTrack .hero-slide');
  if (!carousel || !track || !slides.length) return;
  slides.forEach(slide => slide.setAttribute('data-carousel-original', ''));
  const firstClone = slides[0].cloneNode(true);
  const lastClone = slides[slides.length - 1].cloneNode(true);
  [firstClone, lastClone].forEach(clone => {
    clone.setAttribute('aria-hidden', 'true');
    clone.classList.remove('is-active');
    clone.querySelectorAll('a, button').forEach(control => control.setAttribute('tabindex', '-1'));
  });
  firstClone.removeAttribute('data-carousel-original');
  lastClone.removeAttribute('data-carousel-original');
  track.appendChild(firstClone);
  track.insertBefore(lastClone, track.firstChild);
  $('#carouselDots').innerHTML = slides.map((_, index) =>
    `<button type="button" class="carousel-dot" data-slide-to="${index}" aria-label="Show offer ${index + 1}"></button>`
  ).join('');
  carouselMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  carouselReducedMotion = carouselMotionQuery.matches;
  carousel.classList.toggle('reduced-motion', carouselReducedMotion);
  carouselIndex = 0;
  carouselPosition = 1;
  track.style.transition = carouselReducedMotion ? 'none' : '';
  track.style.transform = 'translateX(-100%)';
  updateHeroCarousel();

  track.addEventListener('transitionend', event => {
    if (event.target !== track || event.propertyName !== 'transform') return;
    const count = slides.length;
    if (carouselPosition !== 0 && carouselPosition !== count + 1) return;
    carouselPosition = carouselPosition === 0 ? count : 1;
    track.style.transition = 'none';
    track.style.transform = `translateX(-${carouselPosition * 100}%)`;
    void track.offsetWidth;
    track.style.transition = carouselReducedMotion ? 'none' : '';
  });
  carousel.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    carouselHovered = true;
    stopAutoPlay();
  });
  carousel.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    carouselHovered = false;
    startAutoPlay();
  });
  carousel.addEventListener('focusin', event => {
    carouselFocused = event.target.matches(':focus-visible');
    if (carouselFocused) stopAutoPlay();
    else startAutoPlay();
  });
  carousel.addEventListener('focusout', event => {
    if (event.relatedTarget && carousel.contains(event.relatedTarget)) {
      carouselFocused = event.relatedTarget.matches(':focus-visible');
      if (carouselFocused) stopAutoPlay();
      else startAutoPlay();
      return;
    }
    carouselFocused = false;
    startAutoPlay();
  });
  carousel.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); prevSlide(); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); nextSlide(); }
  });
  let touchStart = null;
  carousel.addEventListener('touchstart', event => {
    touchStart = event.changedTouches[0].clientX;
  }, { passive: true });
  carousel.addEventListener('touchend', event => {
    if (touchStart === null) return;
    const distance = event.changedTouches[0].clientX - touchStart;
    touchStart = null;
    if (Math.abs(distance) > 45) {
      if (distance < 0) nextSlide();
      else prevSlide();
    }
  }, { passive: true });
  carousel.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAutoPlay();
    else startAutoPlay();
  });
  const updateMotionPreference = event => {
    carouselReducedMotion = event.matches;
    carousel.classList.toggle('reduced-motion', carouselReducedMotion);
    track.style.transition = carouselReducedMotion ? 'none' : '';
    updateHeroCarousel();
    if (carouselReducedMotion) stopAutoPlay();
    else startAutoPlay();
  };
  if (carouselMotionQuery.addEventListener) carouselMotionQuery.addEventListener('change', updateMotionPreference);
  else carouselMotionQuery.addListener(updateMotionPreference);
}
function skeletonRow() {
  return `<div class="skeleton-row">${Array.from({ length: 5 }, () => '<div class="skeleton"></div>').join('')}</div>`;
}
function renderHome() {
  clearTimeout(homeTimer);
  $('#homeRows').innerHTML = ['Trending now', 'Deals of the day', 'Best sellers', 'Under ₹499', 'Under ₹999', 'New arrivals', 'Recently viewed']
    .map(title => `<section class="home-row"><div class="section-heading"><h2>${title}</h2></div>${skeletonRow()}</section>`).join('');
  homeTimer = setTimeout(renderHomeRows, 180);
}
function renderRail(title, items, extra = '') {
  const empty = title === 'Recently viewed' ? 'Products you view will appear here.' : 'Fresh finds are on their way.';
  return `<section class="home-row">
    <div class="section-heading"><div><p class="eyebrow">${extra || 'Handpicked for you'}</p><h2>${esc(title)}</h2></div>${title === 'Deals of the day' ? '<span id="dealCountdown" class="deal-countdown"></span>' : ''}</div>
    ${items.length ? `<div class="product-rail">${items.map(product => productCard(product, true)).join('')}</div>` : `<p class="rail-empty">${empty}</p>`}
  </section>`;
}
function renderHomeRows() {
  const items = availableProducts();
  const byDiscount = [...items].sort((a, b) => discountPercent(b) - discountPercent(a));
  const bySales = [...items].sort((a, b) => Number(b.reviews || 0) - Number(a.reviews || 0));
  const byNewest = [...items].sort((a, b) => b.created - a.created);
  const viewed = recentlyViewed.map(find).filter(Boolean).slice(0, 10);
  $('#homeRows').innerHTML = [
    renderRail('Trending now', items.filter(product => product.trending).slice(0, 12), 'What shoppers are loving'),
    renderRail('Deals of the day', byDiscount.slice(0, 12), 'Limited-time prices'),
    renderRail('Best sellers', bySales.slice(0, 12), 'Popular picks'),
    renderRail('Under ₹499', items.filter(product => product.price < 500).sort((a, b) => a.price - b.price).slice(0, 12), 'Little prices, big finds'),
    renderRail('Under ₹999', items.filter(product => product.price < 1000).sort((a, b) => a.price - b.price).slice(0, 12), 'Everyday value'),
    renderRail('New arrivals', byNewest.slice(0, 12), 'Just added to Shopping'),
    renderRail('Recently viewed', viewed, 'Pick up where you left off')
  ].join('');
  updateDealCountdown();
}
function updateDealCountdown() {
  const timer = $('#dealCountdown');
  if (!timer) return;
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const remaining = Math.max(0, end - now);
  const hours = String(Math.floor(remaining / 3600000)).padStart(2, '0');
  const minutes = String(Math.floor((remaining % 3600000) / 60000)).padStart(2, '0');
  const seconds = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0');
  timer.textContent = `Ends in ${hours}:${minutes}:${seconds}`;
}

// Listing filters and sorting are applied to a copy, never to the saved catalogue.
function categoryProducts(category, source = products) {
  return source.filter(product => categoryMatches(product, category));
}
function currentFilteredProducts() {
  let list = products.filter(product => Number(product.stock) > 0);
  list = list.filter(product => categoryMatches(product, filters.category));
  if (filters.subcategory) list = list.filter(product => product.subcategory === filters.subcategory);
  if (filters.query) {
    const query = filters.query.toLowerCase();
    list = list.filter(product => [product.title, product.desc, product.category, product.brand, product.subcategory, ...(product.tags || [])].join(' ').toLowerCase().includes(query));
  }
  if (filters.priceMin !== '') list = list.filter(product => product.price >= Number(filters.priceMin));
  if (filters.priceMax !== '') list = list.filter(product => product.price <= Number(filters.priceMax));
  if (filters.rating4) list = list.filter(product => Number(product.rating || 0) >= 4);
  if (filters.discount) list = list.filter(product => discountPercent(product) >= Number(filters.discount));
  if (filters.brand) list = list.filter(product => product.brand === filters.brand);
  if (filters.gender) list = list.filter(product => product.gender === filters.gender);
  if (filters.size) list = list.filter(product => (product.sizes || []).includes(filters.size));
  if (filters.condition) list = list.filter(product => product.condition === filters.condition);
  if (filters.sort === 'low') list.sort((a, b) => a.price - b.price);
  else if (filters.sort === 'high') list.sort((a, b) => b.price - a.price);
  else if (filters.sort === 'rating') list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  else if (filters.sort === 'discount') list.sort((a, b) => discountPercent(b) - discountPercent(a));
  else if (filters.sort === 'new') list.sort((a, b) => b.created - a.created);
  else list.sort((a, b) => Number(b.trending) - Number(a.trending) || Number(b.rating || 0) - Number(a.rating || 0));
  return list;
}
function renderSubcategoryNav() {
  const nav = $('#subcategoryNav');
  if (!FASHION_CATEGORIES.includes(filters.category)) { nav.hidden = true; nav.innerHTML = ''; return; }
  const subcategories = [...new Set(categoryProducts(filters.category).map(product => product.subcategory).filter(Boolean))];
  nav.hidden = false;
  nav.innerHTML = ['', ...subcategories].map(subcategory =>
    `<button class="subcategory-chip ${filters.subcategory === subcategory ? 'active' : ''}" type="button" data-subcategory="${esc(subcategory)}">${subcategory || 'All'}</button>`
  ).join('');
}
function renderActiveFilters() {
  const active = [];
  if (filters.category !== 'All') active.push(['category', filters.category]);
  if (filters.subcategory) active.push(['subcategory', filters.subcategory]);
  if (filters.query) active.push(['query', `Search: ${filters.query}`]);
  if (filters.priceMin !== '') active.push(['priceMin', `Min ${inr(filters.priceMin)}`]);
  if (filters.priceMax !== '') active.push(['priceMax', `Max ${inr(filters.priceMax)}`]);
  if (filters.rating4) active.push(['rating4', '4★ and above']);
  if (filters.discount) active.push(['discount', `${filters.discount}% off or more`]);
  if (filters.brand) active.push(['brand', filters.brand]);
  if (filters.gender) active.push(['gender', filters.gender]);
  if (filters.size) active.push(['size', `Size ${filters.size}`]);
  if (filters.condition) active.push(['condition', filters.condition]);
  const container = $('#activeFilters');
  container.hidden = !active.length;
  container.innerHTML = active.map(([key, label]) =>
    `<span class="active-chip">${esc(label)}<button type="button" data-remove-filter="${key}" aria-label="Remove ${esc(label)}">×</button></span>`
  ).join('') + (active.length ? '<button class="clear-all" type="button" data-clear-filters>Clear all</button>' : '');
}
function fillFilterOptions() {
  const brands = [...new Set(products.map(product => product.brand).filter(Boolean))].sort();
  const sizes = [...new Set(products.flatMap(product => product.sizes || []))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  $('#brandFilter').innerHTML = '<option value="">All brands</option>' + brands.map(brand => `<option value="${esc(brand)}">${esc(brand)}</option>`).join('');
  $('#sizeFilter').innerHTML = '<option value="">All sizes</option>' + sizes.map(size => `<option value="${esc(size)}">${esc(size)}</option>`).join('');
  $('#brandFilter').value = filters.brand;
  $('#sizeFilter').value = filters.size;
}
function renderShop(showSkeleton = false) {
  renderDepartmentPage(filters.category);
  if (showSkeleton) {
    clearTimeout(shopTimer);
    $('#grid').innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton"></div>').join('');
    shopTimer = setTimeout(() => renderShop(false), 140);
    return;
  }
  clearTimeout(shopTimer);
  const title = filters.category === 'All' ? 'All products' : filters.category === 'Beauty' ? 'Beauty & Personal Care' : filters.category;
  $('#listingTitle').textContent = filters.subcategory ? `${title} · ${filters.subcategory}` : title;
  const list = currentFilteredProducts();
  $('#resultCount').textContent = `${list.length.toLocaleString('en-IN')} products`;
  $('#grid').innerHTML = list.length ? list.map(product => productCard(product)).join('') :
    `<div class="empty-state"><div class="empty-icon">🛍️</div><h2>No products match these filters.</h2><p class="muted">Try adjusting your search or filters.</p><button class="button button-primary" type="button" data-clear-filters>Clear filters</button></div>`;
  renderSubcategoryNav();
  renderActiveFilters();
  fillFilterOptions();
  updateCategoryNav();
  $('#searchCategory').value = filters.category === 'Beauty & Personal Care' ? 'Beauty' : filters.category;
  $('#q').value = filters.query;
  $('#fSort').value = filters.sort;
  $('#fCond').value = filters.condition;
  $('#ratingFilter').checked = filters.rating4;
  $('#discountFilter').value = String(filters.discount || 0);
  $('#genderFilter').value = filters.gender;
  $('#priceMin').value = filters.priceMin;
  $('#priceMax').value = filters.priceMax;
}
function resetFilters() {
  Object.assign(filters, { category: 'All', subcategory: '', query: '', priceMin: '', priceMax: '', rating4: false, discount: 0, brand: '', gender: '', size: '', condition: '', sort: 'featured' });
  renderShop(true);
}
function removeFilter(key) {
  if (key === 'category') { filters.category = 'All'; filters.subcategory = ''; }
  else if (key === 'query') { filters.query = ''; }
  else if (key === 'rating4') { filters.rating4 = false; }
  else if (key === 'priceMin' || key === 'priceMax') { filters[key] = ''; }
  else if (key === 'discount') { filters.discount = 0; }
  else filters[key] = '';
  renderShop(true);
}
function scheduleFilterRender() {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(() => renderShop(true), 170);
}
function closeFilters() {
  $('#filterSidebar').classList.remove('open');
  $('#filterShade').hidden = true;
}

// Product detail page, recommendations and customer reviews.
function recordRecentlyViewed(id) {
  if (recentlyViewed[0] === id) return;
  recentlyViewed = [id, ...recentlyViewed.filter(item => item !== id)].slice(0, 12);
  store.set('recentlyViewed', recentlyViewed);
}
function ratingBars(rating, count) {
  const five = Math.min(.82, Math.max(.42, (rating - 3.2) / 1.8));
  const four = (1 - five) * .56;
  const shares = [five, four, (1 - five - four) * .52, (1 - five - four) * .29, (1 - five - four) * .19];
  return [5, 4, 3, 2, 1].map((score, index) =>
    `<div class="rating-bar-row"><span>${score} ★</span><div class="rating-bar"><span style="width:${Math.round(shares[index] * 100)}%"></span></div><span>${Math.round(shares[index] * count)}</span></div>`
  ).join('');
}
function renderProductPage() {
  const product = find(currentProductId);
  if (!product) { toast('That product is no longer available.'); location.hash = '#shop'; return; }
  recordRecentlyViewed(product.id);
  productQuantity = Math.max(1, Math.min(productQuantity, Number(product.stock) || 1));
  const userReviews = Array.isArray(reviewsByProduct[product.id]) ? reviewsByProduct[product.id] : [];
  const related = products.filter(item => item.category === product.category && item.id !== product.id && item.stock > 0).slice(0, 4);
  const sizes = product.sizes || [];
  const sizeMarkup = sizes.length ? `<div><p class="filter-label">Choose size <span id="sizeError" class="err"></span></p><div class="size-picker">${sizes.map(size => `<button class="size-button ${selectedSize === size ? 'selected' : ''}" type="button" data-size="${esc(size)}">${esc(size)}</button>`).join('')}</div></div>` : '';
  const reviewForm = user
    ? `<form id="reviewForm" class="review-form"><h3>Write a review</h3><label>Rating<select name="rating" required><option value="">Choose a rating</option><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Not great</option><option value="1">1 — Poor</option></select></label><label>Your review<textarea name="text" rows="3" maxlength="500" required placeholder="What should other shoppers know?"></textarea></label><button class="button button-primary" type="submit">Submit review</button></form>`
    : '<button type="button" class="button button-outline" id="reviewLogin">Log in to write a review</button>';
  const imageThumb = product.image
    ? `<button type="button" class="product-thumbnail active" aria-label="Show product photo">${productImage(product)}</button>`
    : `<button type="button" class="product-thumbnail active" aria-label="Product image placeholder">${productImage(product)}</button>`;
  $('#productPage').innerHTML = `
    <p class="breadcrumb"><a href="#home">Home</a> / <a href="#shop" data-category="${esc(product.category)}">${esc(product.category)}</a> / ${esc(product.title)}</p>
    <div class="product-detail-layout">
      <div class="product-gallery">
        <div class="product-main-image" style="background:${(CATS[product.category] || {}).bg || '#f4f6f8'}">${productImage(product, 'eager')}</div>
        <div class="product-thumbnails">${imageThumb}</div>
      </div>
      <div class="product-info">
        <p class="product-brand-detail">${esc(product.brand || product.seller || ' pick')} · ${esc(product.subcategory || product.category)}</p>
        <h1>${esc(product.title)}</h1>
        <div class="card-rating">★ ${Number(product.rating || 0).toFixed(1)} <span>${Number(product.reviews || 0).toLocaleString('en-IN')} ratings</span></div>
        <div class="card-price"><strong>${inr(product.price)}</strong>${product.mrp > product.price ? `<del>${inr(product.mrp)}</del><em>${discountPercent(product)}% off</em>` : ''}</div>
        <p class="muted">${product.condition || 'New'} · ${Number(product.stock)} available</p>
        ${sizeMarkup}
        <div class="detail-quantity"><strong>Quantity</strong><div class="quantity-control"><button type="button" data-detail-qty="-1" aria-label="Decrease quantity">−</button><span id="detailQuantity">${productQuantity}</span><button type="button" data-detail-qty="1" aria-label="Increase quantity">+</button></div></div>
        <div class="detail-actions"><button type="button" class="button button-primary" data-detail-add="${esc(product.id)}">Add to cart</button><button type="button" class="button button-outline" data-buy-now="${esc(product.id)}">Buy now</button></div>
        <div class="delivery-box"><strong>Check delivery</strong><label><input id="pincodeInput" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit pincode"><button type="button" id="checkPincode">Check</button></label><p id="deliveryResult" class="delivery-result"></p></div>
        <div class="policy-note">↻ Easy returns within 7 days · Secure checkout · Delivery estimate shown after pincode check.</div>
        <div class="highlight-box"><h3>Highlights</h3><div class="detail-badges">${(product.tags || []).map(tag => `<span>${esc(tag)}</span>`).join('') || '<span>Everyday value</span>'}</div></div>
        <div><h3>Description</h3><p class="product-description">${esc(product.desc || 'A useful everyday pick from Shopping.')}</p></div>
      </div>
    </div>
    <section class="reviews-section">
      <h2>Customer reviews</h2>
      <div class="reviews-layout"><div class="review-score"><strong>${Number(product.rating || 0).toFixed(1)} <span style="color:#bd8013">★</span></strong><span class="muted">${Number(product.reviews || 0).toLocaleString('en-IN')} ratings</span></div><div class="rating-bars">${ratingBars(Number(product.rating || 4), Number(product.reviews || 0))}</div></div>
      ${reviewForm}
      <div id="customerReviews">${userReviews.length ? userReviews.slice().reverse().map(review => `<article class="review-item"><strong>${esc(review.name)} · ${Number(review.rating)} ★</strong><p>${esc(review.text)}</p><small class="muted">${esc(new Date(review.date).toLocaleDateString('en-IN'))}</small></article>`).join('') : '<p class="muted" style="margin-top:18px">Be the first to share your experience.</p>'}</div>
    </section>
    <section class="home-row"><div class="section-heading"><div><p class="eyebrow">Good together</p><h2>Customers also bought</h2></div></div><div id="customersAlsoBought" class="product-rail">${related.length ? related.map(item => productCard(item, true)).join('') : '<p class="rail-empty">More related picks coming soon.</p>'}</div></section>`;
  $('#reviewLogin')?.addEventListener('click', () => openAuth('login'));
  $('#reviewForm')?.addEventListener('submit', submitReview);
}
function submitReview(event) {
  event.preventDefault();
  if (!user || !currentProductId) return openAuth('login');
  const form = event.currentTarget;
  const data = new FormData(form);
  const rating = Number(data.get('rating'));
  const text = String(data.get('text') || '').trim();
  if (!rating || !text) return;
  const list = Array.isArray(reviewsByProduct[currentProductId]) ? reviewsByProduct[currentProductId] : [];
  list.push({ name: user.name, rating, text, date: new Date().toISOString() });
  reviewsByProduct[currentProductId] = list;
  store.set('reviews', reviewsByProduct);
  toast('Thanks for sharing your review.');
  renderProductPage();
}
function checkPincode() {
  const input = $('#pincodeInput');
  const result = $('#deliveryResult');
  if (!/^\d{6}$/.test(input.value.trim())) {
    result.textContent = 'Enter a valid 6-digit pincode.';
    result.style.color = 'var(--danger)';
    return;
  }
  const arrival = new Date();
  arrival.setDate(arrival.getDate() + 4);
  result.style.color = 'var(--green)';
  result.textContent = `Delivery available · estimated by ${arrival.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}

// Wishlist state is a list of product IDs and remains available across visits.
function toggleWishlist(id) {
  wishlist = wishlist.includes(id) ? wishlist.filter(item => item !== id) : [id, ...wishlist];
  store.set('wishlist', wishlist);
  renderCartCount();
  if (location.hash === '#wishlist') renderWishlist();
  else if (location.hash.startsWith('#product/')) renderProductPage();
  else if (location.hash === '#shop') renderShop(false);
  else if (location.hash === '#home') renderHomeRows();
  toast(wishlist.includes(id) ? 'Added to wishlist' : 'Removed from wishlist');
}
function renderWishlist() {
  const items = wishlist.map(find).filter(Boolean);
  $('#wishlistGrid').innerHTML = items.length ? items.map(product => productCard(product)).join('') : renderEmpty('Your wishlist is waiting for something lovely.', 'Explore the store', '#shop');
}

// Cart totals, save-for-later and quantity controls all use the same pricing calculation.
function couponStatus(code, subtotal) {
  const rates = {
    KADAI10: { rate: .1, maximum: 200 },
    STUDENT15: { rate: .15, maximum: 300 },
    SPIN5: { rate: .05 },
    SPIN10: { rate: .1 },
    SPIN15: { rate: .15 }
  };
  if (!['KADAI10', 'STUDENT15', 'WELCOME50', 'SPIN5', 'SPIN10', 'SPIN15', 'SPIN50', 'SPINFREE'].includes(code)) {
    return { discount: 0, error: 'That coupon code is not valid. Check it and try again.' };
  }
  if (subtotal <= 0) return { discount: 0, error: 'Add an item to your cart before applying a coupon.' };
  if (code === 'STUDENT15' && subtotal <= 999) {
    return { discount: 0, error: 'STUDENT15 applies to orders above ₹999.' };
  }
  if (code === 'WELCOME50') {
    if (!user) return { discount: 0, error: 'Log in to use WELCOME50 on your first order.' };
    if (orders.some(order => order.email === user.email)) {
      return { discount: 0, error: 'WELCOME50 is only available on your first order.' };
    }
    return { discount: 50, error: '' };
  }
  if (code === 'SPINFREE') return { discount: 0, freeDelivery: true, error: '' };
  if (code === 'SPIN50') return { discount: 50, error: '' };
  const rule = rates[code];
  return { discount: Math.min(Math.round(subtotal * rule.rate), rule.maximum || subtotal), error: '' };
}
function deliveryProgressMarkup(pricing) {
  const unlocked = pricing.subtotal >= 499 || pricing.couponFreeDelivery;
  const progress = unlocked ? 100 : Math.min(100, Math.round(pricing.subtotal / 499 * 100));
  const message = pricing.couponFreeDelivery && pricing.subtotal < 499
    ? 'Your coupon unlocked free delivery'
    : unlocked
      ? 'You unlocked free delivery'
    : `Add ${inr(499 - pricing.subtotal)} more for FREE delivery`;
  return `<div class="delivery-progress">
    <p>${message}</p>
    <div class="delivery-progress-track" role="progressbar" aria-label="Free delivery progress" aria-valuemin="0" aria-valuemax="499" aria-valuenow="${unlocked ? 499 : Math.min(499, Math.floor(pricing.subtotal))}"><span style="width:${progress}%"></span></div>
  </div>`;
}
function couponPanelMarkup(pricing, fieldId) {
  const error = pricing.couponError;
  const message = error || couponMessage;
  const isError = Boolean(error || couponMessageType === 'error');
  return `<section class="coupon-box" aria-label="Coupon codes">
    <h3>Apply a coupon</h3>
    ${appliedCoupon ? `<div class="coupon-applied"><span>Applied: <strong>${esc(appliedCoupon)}</strong></span><button type="button" class="text-button" data-remove-coupon>Remove</button></div>` : ''}
    <form class="coupon-form" data-coupon-form>
      <label class="sr-only" for="${fieldId}">Coupon code</label>
      <input id="${fieldId}" name="coupon" type="text" autocomplete="off" placeholder="Enter coupon code">
      <button class="button button-outline" type="submit">Apply</button>
    </form>
    <p class="coupon-message ${isError ? 'is-error' : ''}" role="status" ${message ? '' : 'hidden'}>${esc(message)}</p>
    <p class="coupon-hint">Shop: KADAI10, STUDENT15, WELCOME50 · Spin: SPIN5, SPIN10, SPINFREE, SPIN50, SPIN15</p>
  </section>`;
}
function cartPricing(items = cart) {
  let subtotal = 0;
  let mrpTotal = 0;
  items.forEach(item => {
    const product = find(item.id);
    if (!product) return;
    subtotal += Number(product.price) * item.qty;
    mrpTotal += Number(product.mrp || product.price) * item.qty;
  });
  const discount = Math.max(0, mrpTotal - subtotal);
  const coupon = appliedCoupon ? couponStatus(appliedCoupon, subtotal) : { discount: 0, error: '' };
  const delivery = subtotal === 0 || subtotal >= 499 || coupon.freeDelivery ? 0 : 49;
  const total = Math.max(0, subtotal + delivery - coupon.discount);
  return {
    subtotal, mrpTotal, discount, delivery, couponCode: appliedCoupon,
    couponDiscount: coupon.discount, couponFreeDelivery: Boolean(coupon.freeDelivery), couponError: coupon.error, total
  };
}
function cartItemMarkup(item, index, saved = false) {
  const product = find(item.id);
  if (!product) return '';
  return `<article class="cart-line">
    <div class="cart-line-image">${productImage(product)}</div>
    <div class="cart-line-info"><h3><a href="#product/${encodeURIComponent(product.id)}">${esc(product.title)}</a></h3><p>${esc(product.brand || product.seller || '')} · ${esc(product.condition || 'New')}${item.size ? ` · Size ${esc(item.size)}` : ''}</p><p>${inr(product.price)} each</p>
      <div class="cart-line-controls">${saved ? `<button type="button" data-restore="${index}">Move to cart</button><button type="button" data-saved-remove="${index}">Remove</button>` : `<div class="quantity-control"><button type="button" data-cart-qty="-1" data-index="${index}" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button type="button" data-cart-qty="1" data-index="${index}" aria-label="Increase quantity">+</button></div><button type="button" data-save-later="${index}">Save for later</button><button type="button" data-cart-remove="${index}">Remove</button>`}</div>
    </div>
    <strong class="cart-line-price">${inr(product.price * item.qty)}</strong>
  </article>`;
}
function summaryMarkup(pricing, itemCount, checkout = false, surface = 'cart') {
  return `<h2>Price details</h2>
    ${deliveryProgressMarkup(pricing)}
    <div class="summary-line"><span>MRP total (${itemCount} items)</span><span>${inr(pricing.mrpTotal)}</span></div>
    <div class="summary-line"><span>Product discount</span><span class="savings-note">− ${inr(pricing.discount)}</span></div>
    ${pricing.couponCode ? `<div class="summary-line"><span>Coupon (${esc(pricing.couponCode)})</span><span class="savings-note">${pricing.couponFreeDelivery ? 'Free delivery' : `− ${inr(pricing.couponDiscount)}`}</span></div>` : ''}
    <div class="summary-line"><span>Items total</span><span>${inr(pricing.subtotal)}</span></div>
    <div class="summary-line"><span>Delivery</span><span>${pricing.delivery ? inr(pricing.delivery) : '<span class="free-label">FREE</span>'}</span></div>
    <div class="summary-line total-line"><span>Total payable</span><strong>${inr(pricing.total)}</strong></div>
    <p class="savings-note">You save ${inr(pricing.discount + pricing.couponDiscount)}${pricing.subtotal >= 499 || pricing.couponFreeDelivery ? ' and get free delivery' : ''}.</p>
    ${couponPanelMarkup(pricing, checkout ? 'checkoutCouponCode' : `${surface}CouponCode`)}
    ${checkout || surface !== 'cart' ? '' : `<a class="button button-primary full" href="#checkout" ${itemCount ? '' : 'aria-disabled="true"'}>Proceed to checkout</a>`}
    `;
}
function refreshPricingSummary() {
  if ($('#cartDrawer').open) {
    renderCartDrawer();
  } else if (location.hash === '#checkout') {
    $('#checkoutSummary').innerHTML = summaryMarkup(cartPricing(), cart.reduce((sum, item) => sum + item.qty, 0), true);
  } else if (location.hash === '#cart') {
    renderCartPage();
  }
}
function applyCoupon(form) {
  const code = String(new FormData(form).get('coupon') || '').trim().toUpperCase();
  const validation = couponStatus(code, cartPricing().subtotal);
  if (validation.error) {
    couponMessage = validation.error;
    couponMessageType = 'error';
    refreshPricingSummary();
    return;
  }
  appliedCoupon = code;
  store.set('appliedCoupon', appliedCoupon);
  couponMessage = `${code} applied.`;
  couponMessageType = 'success';
  refreshPricingSummary();
}
function removeCoupon() {
  appliedCoupon = '';
  store.set('appliedCoupon', appliedCoupon);
  couponMessage = 'Coupon removed.';
  couponMessageType = 'success';
  refreshPricingSummary();
}
// Coupon form events are delegated because the summaries are rendered dynamically.
function initCoupons() {
  document.addEventListener('submit', event => {
    if (!event.target.matches('[data-coupon-form]')) return;
    event.preventDefault();
    applyCoupon(event.target);
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-remove-coupon]')) removeCoupon();
  });
}
function renderCartCount() {
  const count = cart.reduce((total, item) => total + Number(item.qty || 0), 0);
  $('#cartCount').textContent = count;
  $('#mobileCartCount').textContent = count;
  $('#wishlistCount').textContent = wishlist.length;
  $('#wishlistCount').hidden = wishlist.length === 0;
}
function renderCartPage() {
  cart = cart.filter(item => find(item.id));
  savedForLater = savedForLater.filter(item => find(item.id));
  renderCartCount();
  const pricing = cartPricing();
  const itemsCount = cart.reduce((total, item) => total + item.qty, 0);
  $('#deliveryNotice').textContent = pricing.subtotal >= 499 ? '✓ You unlocked free delivery.' : `Add ${inr(499 - pricing.subtotal)} more for FREE delivery.`;
  $('#cartLines').innerHTML = cart.length ? cart.map((item, index) => cartItemMarkup(item, index, false)).join('') : renderEmpty('Your cart is empty.', 'Start shopping', '#shop');
  $('#savedLaterSection').hidden = !savedForLater.length;
  $('#savedLaterList').innerHTML = savedForLater.map((item, index) => cartItemMarkup(item, index, true)).join('');
  $('#cartSummary').innerHTML = summaryMarkup(pricing, itemsCount);
}
function renderCartDrawer() {
  cart = cart.filter(item => find(item.id));
  renderCartCount();
  const pricing = cartPricing();
  const itemsCount = cart.reduce((total, item) => total + item.qty, 0);
  $('#cartDrawerLines').innerHTML = cart.length
    ? cart.map((item, index) => cartItemMarkup(item, index)).join('')
    : renderEmpty('Your cart is empty.', 'Start shopping', '#shop');
  $('#cartDrawerSummary').innerHTML = summaryMarkup(pricing, itemsCount, false, 'drawer');
  $('#cartDrawerActions').innerHTML = `<a class="button button-outline" href="#cart" data-close-cart-drawer>View full cart</a>
    ${cart.length
      ? '<a class="button button-primary" href="#checkout" data-close-cart-drawer>Proceed to checkout</a>'
      : '<a class="button button-primary" href="#shop" data-close-cart-drawer>Continue shopping</a>'}`;
}
function openCartDrawer(opener) {
  cartDrawerOpener = opener;
  renderCartDrawer();
  $('#cartDrawer').showModal();
}
function closeCartDrawer() {
  const drawer = $('#cartDrawer');
  if (drawer.open) drawer.close();
}
// Cart links open a preview while preserving a direct path to the full cart.
function initCartDrawer() {
  const drawer = $('#cartDrawer');
  [$('#cartLink'), $('#mobileCartLink')].forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openCartDrawer(event.currentTarget);
  }));
  drawer.addEventListener('click', event => {
    if (event.target === drawer || event.target.closest('[data-close-cart-drawer]')) closeCartDrawer();
  });
  drawer.addEventListener('close', () => {
    if (cartDrawerOpener && cartDrawerOpener.isConnected) cartDrawerOpener.focus();
    cartDrawerOpener = null;
  });
}
function saveCart() {
  store.set('cart', cart);
  renderCartCount();
  if ($('#cartDrawer').open) renderCartDrawer();
  if (location.hash === '#cart') renderCartPage();
}
function addToCart(id, quantity = 1, size = '') {
  const product = find(id);
  if (!product) return false;
  if (user && product.sellerEmail === user.email) { toast("You can't buy your own listing."); return false; }
  if (product.sizes && product.sizes.length && !size) { toast('Choose a size before adding this item.'); return false; }
  const existing = cart.find(item => item.id === id && (item.size || '') === size);
  const nextQuantity = (existing ? existing.qty : 0) + quantity;
  if (nextQuantity > Number(product.stock)) { toast(`Only ${product.stock} in stock.`); return false; }
  if (existing) existing.qty = nextQuantity;
  else cart.push({ id, qty: quantity, ...(size ? { size } : {}) });
  saveCart();
  toast('Added to your cart.');
  return true;
}
function moveToSaved(index) {
  const [item] = cart.splice(index, 1);
  if (!item) return;
  savedForLater = [item, ...savedForLater.filter(saved => saved.id !== item.id || saved.size !== item.size)];
  store.set('cart', cart);
  store.set('savedForLater', savedForLater);
  renderCartPage();
  renderCartDrawer();
  toast('Saved for later.');
}

// Three-step address, payment and review flow.
function setCheckoutStep(step) {
  checkoutStep = Math.max(1, Math.min(3, step));
  $$('[data-checkout-step]').forEach(section => { section.hidden = Number(section.dataset.checkoutStep) !== checkoutStep; });
  $$('[data-step-indicator]').forEach(indicator => {
    const number = Number(indicator.dataset.stepIndicator);
    indicator.classList.toggle('active', number === checkoutStep);
    indicator.classList.toggle('done', number < checkoutStep);
  });
  if (checkoutStep === 3) renderCheckoutReview();
}
function renderCheckoutReview() {
  const data = new FormData($('#checkoutForm'));
  $('#checkoutReview').innerHTML = `<div class="checkout-review-line"><span>Deliver to</span><strong>${esc(data.get('name'))} · ${esc(data.get('pincode'))}</strong></div>
    <p class="muted">${esc(data.get('address'))} · ${esc(data.get('phone'))}</p>
    <div class="checkout-review-line"><span>Payment</span><strong>${esc(data.get('pay'))}</strong></div>
    <div class="checkout-review-line"><span>Items</span><strong>${cart.reduce((sum, item) => sum + item.qty, 0)}</strong></div>
    <p class="muted">Your address and order details are stored only in this browser demo.</p>`;
}
function renderCheckout() {
  const checkoutForm = $('#checkoutForm');
  if (user && !checkoutForm.elements.name.value) checkoutForm.elements.name.value = user.name;
  $('#checkoutSummary').innerHTML = summaryMarkup(cartPricing(), cart.reduce((sum, item) => sum + item.qty, 0), true);
  setCheckoutStep(1);
}
function placeOrder() {
  if (!cart.length) { location.hash = '#cart'; return; }
  if (!user) { location.hash = '#cart'; openAuth('login'); toast('Log in to place your order.'); return; }
  const form = $('#checkoutForm');
  const data = new FormData(form);
  const pricing = cartPricing();
  const order = {
    id: Date.now().toString().slice(-8),
    email: user.email,
    date: new Date().toISOString(),
    total: pricing.total,
    coupon: pricing.couponCode && !pricing.couponError
      ? { code: pricing.couponCode, discount: pricing.couponDiscount, freeDelivery: pricing.couponFreeDelivery }
      : null,
    items: cart.map(item => {
      const product = find(item.id);
      return { id: product.id, title: product.title, price: product.price, qty: item.qty, ...(item.size ? { size: item.size } : {}) };
    }),
    name: data.get('name'),
    phone: data.get('phone'),
    address: data.get('address'),
    pincode: data.get('pincode'),
    pay: data.get('pay')
  };
  orders.push(order);
  lastOrder = order;
  store.set('orders', orders);
  store.set('lastOrder', order);
  cart.forEach(item => {
    const product = find(item.id);
    product.stock = Math.max(0, Number(product.stock) - item.qty);
  });
  store.set('products', products);
  cart = [];
  store.set('cart', cart);
  appliedCoupon = '';
  store.set('appliedCoupon', appliedCoupon);
  couponMessage = '';
  couponMessageType = '';
  renderCartCount();
  location.hash = '#confirmation';
  toast(`Order placed! #${order.id}`);
}
function renderConfirmation() {
  if (!lastOrder) { $('#confirmationContent').innerHTML = renderEmpty('No recent order to show.', 'Continue shopping', '#shop'); return; }
  $('#confirmationContent').innerHTML = `<div class="confirmation-icon">✓</div><p class="eyebrow">Order confirmed</p><h1>Thanks, ${esc(lastOrder.name)}!</h1><p>Your order is being prepared.</p><p><strong>Order #${esc(lastOrder.id)}</strong> · ${esc(lastOrder.pay)}</p>
    <div class="order-items">${lastOrder.items.map(item => {
      const product = find(item.id) || { id: item.id || item.title, title: item.title };
      return `<div class="checkout-review-line"><span class="order-item-summary"><span class="order-item-image">${productImage(product)}</span><span>${esc(item.title)}${item.size ? ` · Size ${esc(item.size)}` : ''} × ${item.qty}</span></span><strong>${inr(item.price * item.qty)}</strong></div>`;
    }).join('')}</div>
    ${lastOrder.coupon ? `<p class="savings-note">Coupon ${esc(lastOrder.coupon.code)} ${lastOrder.coupon.freeDelivery ? 'unlocked free delivery.' : `saved ${inr(lastOrder.coupon.discount)}.`}</p>` : ''}
    <p class="savings-note">Order total: ${inr(lastOrder.total)}</p><a class="button button-primary" href="#orders">View your orders</a> <a class="button button-outline" href="#shop">Continue shopping</a>`;
}

// Existing local login, selling, and order history flows.
function showGoogleSignInNote(message) {
  const host = $('#googleSignInButton');
  const note = $('#googleSignInNote');
  host.hidden = true;
  note.textContent = message;
  note.hidden = false;
}
function setupGoogleSignIn() {
  const host = $('#googleSignInButton');
  const note = $('#googleSignInNote');
  if (GOOGLE_CLIENT_ID === 'YOUR_CLIENT_ID_HERE' || window.location.protocol === 'file:') {
    showGoogleSignInNote('Google sign-in works on http://localhost or a hosted site. Run with Live Server.');
    return;
  }
  if (!window.google || !window.google.accounts || !window.google.accounts.id) {
    if (googleSignInRetryCount >= 20) {
      showGoogleSignInNote('Google sign-in is unavailable. Check your connection and try again.');
      return;
    }
    host.hidden = true;
    note.textContent = 'Loading Google sign-in…';
    note.hidden = false;
    if (!googleSignInRetryTimer) {
      googleSignInRetryCount += 1;
      googleSignInRetryTimer = window.setTimeout(() => {
        googleSignInRetryTimer = 0;
        setupGoogleSignIn();
      }, 250);
    }
    return;
  }
  googleSignInRetryCount = 0;
  if (!googleSignInInitialized) {
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleGoogleCredential
    });
    googleSignInInitialized = true;
  }
  host.replaceChildren();
  host.hidden = false;
  note.hidden = true;
  const availableWidth = Math.floor(host.getBoundingClientRect().width);
  window.google.accounts.id.renderButton(host, {
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    width: Math.min(300, availableWidth || 300)
  });
}
function handleGoogleCredential(response) {
  const authError = $('#authErr');
  let payload;
  try {
    const tokenParts = String(response && response.credential || '').split('.');
    if (tokenParts.length !== 3 || !tokenParts[1]) throw new Error('Invalid Google credential.');
    const base64 = tokenParts[1].replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(paddedBase64), character => character.charCodeAt(0));
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    authError.textContent = 'Google sign-in could not be completed. Please try again.';
    return;
  }
  if (payload.email_verified !== true) {
    authError.textContent = 'Google could not verify this email address.';
    return;
  }
  const email = String(payload.email || '').trim().toLowerCase();
  if (!email) {
    authError.textContent = 'Google did not provide an email address.';
    return;
  }
  const name = String(payload.name || email.split('@')[0]).trim();
  const picture = typeof payload.picture === 'string' && /^https:\/\//i.test(payload.picture)
    ? payload.picture
    : '';
  let account = users.find(item => String(item.email || '').toLowerCase() === email);
  if (!account) {
    account = { name, email, picture, provider: 'google' };
    users.push(account);
  } else {
    account.name = name;
    account.picture = picture;
    if (!Object.prototype.hasOwnProperty.call(account, 'pass')) account.provider = 'google';
  }
  store.set('users', users);
  user = {
    name: account.name,
    email: account.email,
    ...(account.picture ? { picture: account.picture } : {}),
    ...(account.provider ? { provider: account.provider } : {})
  };
  store.set('user', user);
  if ($('#authDlg').open) $('#authDlg').close();
  renderAuth();
  route();
  toast('Signed in with Google');
}
function openAuth(mode = 'login') {
  closeAccountDropdown();
  authMode = mode;
  $('#authTitle').textContent = mode === 'login' ? 'Log in' : 'Create account';
  $('#nameRow').hidden = mode === 'login';
  $('#authForm').elements.pass.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  $('#authSwitch').textContent = mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in';
  $('#authErr').textContent = '';
  $('#authDlg').showModal();
  setupGoogleSignIn();
}
function renderAuth() {
  const label = user ? `Hi, ${user.name.split(' ')[0]}` : 'Login';
  $('#authLabel').textContent = label;
  $('#authBtn').setAttribute('aria-label', label);
  const avatar = $('#authAvatar');
  const icon = $('#authIcon');
  const picture = user && typeof user.picture === 'string' && /^https:\/\//i.test(user.picture)
    ? user.picture
    : '';
  avatar.hidden = !picture;
  icon.hidden = Boolean(picture);
  avatar.onerror = () => {
    avatar.hidden = true;
    icon.hidden = false;
  };
  if (picture && avatar.src !== picture) avatar.src = picture;
  $('#mobileAccountBtn').innerHTML = `<span>♙</span>${user ? 'Account' : 'Login'}`;
  renderAccountDropdown();
}
function renderAccountDropdown() {
  const dropdown = $('#accountDropdown');
  if (!user) {
    dropdown.innerHTML = `<button type="button" class="account-menu-item" role="menuitem" data-account-action="login">Login</button>
      <button type="button" class="account-menu-item" role="menuitem" data-account-action="register">Create account</button>`;
    return;
  }
  const userSummary = `<div class="account-menu-user"><strong>${esc(user.name)}</strong><span>${esc(user.email)}</span></div>`;
  const logoutActions = accountLogoutConfirm
    ? `<div class="account-logout-confirm"><span>Are you sure?</span><button id="accountConfirmYes" type="button" data-account-action="confirm-logout">Yes</button><button type="button" data-account-action="cancel-logout">No</button></div>`
    : '<button id="accountLogoutBtn" type="button" class="account-menu-item" role="menuitem" data-account-action="logout">Logout</button>';
  dropdown.innerHTML = `${userSummary}
    <a class="account-menu-item" role="menuitem" href="#orders" data-account-link>My orders</a>
    <a class="account-menu-item" role="menuitem" href="#wishlist" data-account-link>My wishlist</a>
    ${logoutActions}`;
}
function closeAccountDropdown(restoreFocus = false) {
  const wasOpen = !$('#accountDropdown').hidden;
  setAccountDropdownOpen(false);
  if (restoreFocus && wasOpen) $('#authBtn').focus();
}
function setAccountDropdownOpen(open) {
  const button = $('#authBtn');
  const dropdown = $('#accountDropdown');
  if (!open) accountLogoutConfirm = false;
  if (open) renderAccountDropdown();
  dropdown.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
}
function toggleAccountDropdown() {
  setAccountDropdownOpen($('#accountDropdown').hidden);
}
function logoutUser() {
  if (window.google && window.google.accounts && window.google.accounts.id) {
    window.google.accounts.id.disableAutoSelect();
  }
  user = null;
  store.set('user', null);
  setAccountDropdownOpen(false);
  renderAuth();
  toast('Logged out');
  if (location.hash === '#home' || !location.hash) route();
  else location.hash = '#home';
}
function readImage(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 480 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = image.width * scale;
        canvas.height = image.height * scale;
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', .75));
      };
      image.onerror = () => resolve(null);
      image.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
function renderListings() {
  const mine = products.filter(product => user && product.sellerEmail === user.email);
  $('#myListings').innerHTML = mine.length ? mine.map(product => `<div class="listing-row">
    <div class="cart-line-image">${productImage(product)}</div><div><strong>${esc(product.title)}</strong><p class="muted">${inr(product.price)} · ${product.stock} left</p></div>
    <button class="button button-outline" data-del="${esc(product.id)}">Remove</button></div>`).join('') : renderEmpty('You have no listings yet.', 'Start shopping', '#shop');
}
// Order tracking progresses on an accelerated demo clock controlled by ORDER_TRACKING_MINUTE_MS.
function orderTimelineMarkup(order) {
  const parsedDate = new Date(order.date).getTime();
  const orderedAt = Number.isFinite(parsedDate) ? parsedDate : Date.now();
  const elapsed = Math.max(0, Date.now() - orderedAt);
  const currentStage = ORDER_TRACKING_STAGES.slice().reverse().find(stage => elapsed >= stage.elapsedMinutes * ORDER_TRACKING_MINUTE_MS) || ORDER_TRACKING_STAGES[0];
  const estimatedDelivery = new Date(orderedAt + ORDER_ESTIMATED_DELIVERY_DAYS * 24 * 60 * 60 * 1000);
  const estimateText = estimatedDelivery.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  return `<p class="order-tracking-summary">Current status: <strong>${currentStage.label}</strong> · Estimated delivery: ${estimateText}</p>
    <ol class="order-timeline">${ORDER_TRACKING_STAGES.map(stage => {
      const eventDate = new Date(orderedAt + stage.elapsedMinutes * ORDER_TRACKING_MINUTE_MS);
      const complete = elapsed >= stage.elapsedMinutes * ORDER_TRACKING_MINUTE_MS;
      const current = stage === currentStage;
      const dateText = eventDate.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      return `<li class="order-timeline-step ${complete ? 'is-complete' : ''} ${current ? 'is-current' : ''}">
        <span class="order-timeline-icon" aria-hidden="true">${stage.icon}</span>
        <span class="order-timeline-copy"><strong>${stage.label}</strong><time datetime="${eventDate.toISOString()}">${complete ? 'Completed' : 'Expected'} · ${dateText}</time></span>
      </li>`;
    }).join('')}</ol>`;
}
function refreshExpandedOrderTimelines() {
  $$('.order-card').forEach(card => {
    const button = $('[data-track-order]', card);
    if (!button || button.getAttribute('aria-expanded') !== 'true') return;
    const order = orders.find(item => String(item.id) === button.dataset.trackOrder);
    if (order) $('.order-tracking', card).innerHTML = orderTimelineMarkup(order);
  });
}
function startOrderTrackingUpdates() {
  if (!orderTrackingTimer) orderTrackingTimer = window.setInterval(refreshExpandedOrderTimelines, 10000);
}
function stopOrderTrackingUpdates() {
  clearInterval(orderTrackingTimer);
  orderTrackingTimer = 0;
}
function renderOrders() {
  const mine = orders.filter(order => user && order.email === user.email).slice().reverse();
  $('#orderList').innerHTML = mine.length ? mine.map(order => `<article class="order-card">
    <header><span>Order #${esc(order.id)}</span><span>${inr(order.total)}</span></header>
    <p class="muted">${new Date(order.date).toLocaleString('en-IN')} · ${esc(order.pay)}</p>
    ${order.coupon ? `<p class="savings-note">Coupon ${esc(order.coupon.code)} ${order.coupon.freeDelivery ? 'unlocked free delivery.' : `saved ${inr(order.coupon.discount)}.`}</p>` : ''}
    <ul class="order-items">${order.items.map(item => {
      const product = find(item.id) || { id: item.id || item.title, title: item.title };
      return `<li class="order-item"><span class="order-item-image">${productImage(product)}</span><span>${esc(item.title)}${item.size ? ` · Size ${esc(item.size)}` : ''} × ${item.qty} — ${inr(item.price * item.qty)}</span></li>`;
    }).join('')}</ul>
    <p class="muted">Deliver to: ${esc(order.name)}, ${esc(order.address)} · ${esc(order.pincode || '')} · ${esc(order.phone)}</p>
    <button class="button button-outline order-track-button" type="button" data-track-order="${esc(order.id)}" aria-expanded="false" aria-controls="tracking-${esc(order.id)}">Track order</button>
    <div id="tracking-${esc(order.id)}" class="order-tracking" hidden>${orderTimelineMarkup(order)}</div>
  </article>`).join('') : renderEmpty('No orders yet.', 'Find something you love', '#shop');
}

// Route changes swap complete page views instead of opening small product popups.
function route() {
  if ($('#cartDrawer').open) closeCartDrawer();
  const [view = 'home', parameter = ''] = (location.hash || '#home').slice(1).split('/');
  if (['sell', 'orders'].includes(view) && !user) {
    location.hash = '#home';
    openAuth('login');
    toast('Please log in first.');
    return;
  }
  if (view === 'checkout' && !user) {
    location.hash = '#cart';
    openAuth('login');
    toast('Log in to check out.');
    return;
  }
  if (view === 'checkout' && !cart.length) { location.hash = '#cart'; toast('Your cart is empty.'); return; }
  const knownViews = ['home', 'shop', 'product', 'cart', 'checkout', 'confirmation', 'wishlist', 'sell', 'orders'];
  const activeView = knownViews.includes(view) ? view : 'home';
  $$('.page-view').forEach(section => { section.hidden = section.id !== `view-${activeView}`; });
  if (activeView !== 'shop') renderDepartmentPage('');
  if (activeView !== 'orders') stopOrderTrackingUpdates();
  if (activeView === 'home') startAutoPlay();
  else {
    carouselHovered = false;
    carouselFocused = false;
    stopAutoPlay();
  }
  updateBottomNav(activeView);
  if (activeView === 'home') renderHome();
  else if (activeView === 'shop') renderShop(true);
  else if (activeView === 'product') { currentProductId = decodeURIComponent(parameter); selectedSize = ''; productQuantity = 1; renderProductPage(); }
  else if (activeView === 'cart') renderCartPage();
  else if (activeView === 'checkout') renderCheckout();
  else if (activeView === 'confirmation') renderConfirmation();
  else if (activeView === 'wishlist') renderWishlist();
  else if (activeView === 'sell') renderListings();
  else if (activeView === 'orders') { renderOrders(); startOrderTrackingUpdates(); }
  if (activeView !== 'shop') updateCategoryNav();
  window.scrollTo(0, 0);
}
function updateBottomNav(view) {
  $$('[data-bottom]').forEach(link => link.classList.toggle('active', link.dataset.bottom === view));
}

// Shared events cover dynamically rendered cards and controls.
document.addEventListener('click', event => {
  const target = event.target;
  const compareRemove = target.closest('[data-compare-remove]');
  if (compareRemove) { removeCompareProduct(compareRemove.dataset.compareRemove); return; }
  const trackOrder = target.closest('[data-track-order]');
  if (trackOrder) {
    const timeline = $('.order-timeline', trackOrder.closest('.order-card'));
    const expanded = trackOrder.getAttribute('aria-expanded') === 'true';
    trackOrder.setAttribute('aria-expanded', String(!expanded));
    trackOrder.textContent = expanded ? 'Track order' : 'Hide tracking';
    timeline.hidden = expanded;
    if (!expanded) {
      const order = orders.find(item => String(item.id) === trackOrder.dataset.trackOrder);
      if (order) timeline.innerHTML = orderTimelineMarkup(order);
    }
    return;
  }
  const category = target.closest('[data-category]');
  if (category) { event.preventDefault(); navigateCategory(category.dataset.category); return; }
  const suggestion = target.closest('[data-suggest-id]');
  if (suggestion) { $('#searchSuggestions').hidden = true; location.hash = `#product/${encodeURIComponent(suggestion.dataset.suggestId)}`; return; }
  const wishlistButton = target.closest('[data-wishlist]');
  if (wishlistButton) { event.preventDefault(); event.stopPropagation(); toggleWishlist(wishlistButton.dataset.wishlist); return; }
  const cardAdd = target.closest('[data-card-add]');
  if (cardAdd) {
    event.preventDefault();
    const product = find(cardAdd.dataset.cardAdd);
    if (product && product.sizes && product.sizes.length) { location.hash = `#product/${encodeURIComponent(product.id)}`; return; }
    addToCart(cardAdd.dataset.cardAdd);
    return;
  }
  const subcategory = target.closest('[data-subcategory]');
  if (subcategory) { filters.subcategory = subcategory.dataset.subcategory; renderShop(true); return; }
  const departmentPrice = target.closest('[data-page-price-max]');
  if (departmentPrice) {
    filters.priceMin = '';
    filters.priceMax = departmentPrice.dataset.pagePriceMax;
    renderShop(true);
    return;
  }
  const carousel = target.closest('[data-carousel]');
  if (carousel) { if (carousel.dataset.carousel === 'next') nextSlide(); else prevSlide(); return; }
  const slide = target.closest('[data-slide-to]');
  if (slide) { goToSlide(Number(slide.dataset.slideTo)); return; }
  const size = target.closest('[data-size]');
  if (size) {
    selectedSize = size.dataset.size;
    $$('.size-button').forEach(button => button.classList.toggle('selected', button.dataset.size === selectedSize));
    $('#sizeError').textContent = '';
    return;
  }
  const detailQuantity = target.closest('[data-detail-qty]');
  if (detailQuantity) {
    const product = find(currentProductId);
    productQuantity = Math.max(1, Math.min(Number(product.stock), productQuantity + Number(detailQuantity.dataset.detailQty)));
    $('#detailQuantity').textContent = productQuantity;
    return;
  }
  const detailAdd = target.closest('[data-detail-add]');
  if (detailAdd) { if (addToCart(detailAdd.dataset.detailAdd, productQuantity, selectedSize)) location.hash = '#cart'; return; }
  const buyNow = target.closest('[data-buy-now]');
  if (buyNow) { if (addToCart(buyNow.dataset.buyNow, productQuantity, selectedSize)) location.hash = user ? '#checkout' : '#cart'; return; }
  const removeFilterButton = target.closest('[data-remove-filter]');
  if (removeFilterButton) { removeFilter(removeFilterButton.dataset.removeFilter); return; }
  if (target.closest('[data-clear-filters]') || target.closest('#clearFilters')) { resetFilters(); return; }
  const quantityButton = target.closest('[data-cart-qty]');
  if (quantityButton) {
    const index = Number(quantityButton.dataset.index);
    const item = cart[index];
    if (!item) return;
    if (quantityButton.dataset.cartQty === '-1') item.qty -= 1;
    else if (item.qty < Number(find(item.id).stock)) item.qty += 1;
    else { toast('No more stock available.'); return; }
    if (item.qty <= 0) cart.splice(index, 1);
    store.set('cart', cart);
    renderCartPage();
    renderCartDrawer();
    return;
  }
  const removeCart = target.closest('[data-cart-remove]');
  if (removeCart) { cart.splice(Number(removeCart.dataset.cartRemove), 1); store.set('cart', cart); renderCartPage(); renderCartDrawer(); return; }
  const saveLater = target.closest('[data-save-later]');
  if (saveLater) { moveToSaved(Number(saveLater.dataset.saveLater)); return; }
  const restore = target.closest('[data-restore]');
  if (restore) {
    const [item] = savedForLater.splice(Number(restore.dataset.restore), 1);
    const product = item && find(item.id);
    if (item && product && item.qty <= Number(product.stock)) {
      cart.push(item);
      toast('Moved back to your cart.');
    } else if (item && product) {
      savedForLater.unshift(item);
      toast(`Only ${product.stock} in stock. Your saved item was kept.`);
    }
    store.set('cart', cart); store.set('savedForLater', savedForLater); renderCartPage(); renderCartDrawer(); return;
  }
  const removeSaved = target.closest('[data-saved-remove]');
  if (removeSaved) { savedForLater.splice(Number(removeSaved.dataset.savedRemove), 1); store.set('savedForLater', savedForLater); renderCartPage(); renderCartDrawer(); return; }
  const nextStep = target.closest('[data-checkout-next]');
  if (nextStep) {
    const currentSection = $(`[data-checkout-step="${checkoutStep}"]`);
    const invalid = currentSection.querySelector(':invalid');
    if (invalid) { invalid.reportValidity(); return; }
    setCheckoutStep(checkoutStep + 1);
    return;
  }
  if (target.closest('[data-checkout-back]')) { setCheckoutStep(checkoutStep - 1); return; }
  if (target.closest('#placeOrderBtn')) { placeOrder(); return; }
  if (target.closest('#checkPincode')) { checkPincode(); return; }
  if (target.closest('#filterToggle')) {
    $('#filterSidebar').classList.add('open');
    $('#filterShade').hidden = false;
    return;
  }
  if (target.closest('#filterShade') || target.closest('#applyFilters')) {
    closeFilters();
    renderShop(true);
    return;
  }
  const accountAction = target.closest('[data-account-action]');
  if (accountAction) {
    const action = accountAction.dataset.accountAction;
    if (action === 'login' || action === 'register') {
      closeAccountDropdown();
      openAuth(action);
    } else if (action === 'logout') {
      accountLogoutConfirm = true;
      renderAccountDropdown();
      $('#accountConfirmYes').focus();
    } else if (action === 'confirm-logout') {
      logoutUser();
    } else if (action === 'cancel-logout') {
      accountLogoutConfirm = false;
      renderAccountDropdown();
      $('#accountLogoutBtn').focus();
    }
    return;
  }
  if (target.closest('[data-account-link]')) { closeAccountDropdown(); return; }
  if (target.closest('#wishlistBtn')) { location.hash = '#wishlist'; return; }
  if (target.closest('#authBtn')) {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setAccountDropdownOpen(true);
    else toggleAccountDropdown();
    return;
  }
  if (target.closest('#mobileAccountBtn')) { if (user) location.hash = '#orders'; else openAuth('login'); return; }
  if (target.closest('[data-bottom-categories]')) { $('#categoryNav').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (target.closest('#backToTopFloating')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const removeListing = target.closest('[data-del]');
  if (removeListing && confirm('Remove this listing?')) {
    products = products.filter(product => product.id !== removeListing.dataset.del);
    store.set('products', products);
    renderListings(); renderShop(false); renderCartCount();
    return;
  }
  if (target.closest('[data-close]')) target.closest('dialog').close();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    $('#searchSuggestions').hidden = true;
    closeFilters();
    closeAccountDropdown(true);
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('scroll', () => {
  $('#backToTopFloating').classList.toggle('show', window.scrollY > 300);
}, { passive: true });

// Search, filters, authentication, seller listings and checkout forms.
$('#searchForm').addEventListener('submit', submitSearch);
$('#q').addEventListener('input', renderSuggestions);
$('#q').addEventListener('focus', renderSuggestions);
document.addEventListener('click', event => {
  if (!event.target.closest('.search')) $('#searchSuggestions').hidden = true;
  const accountMenuWrap = $('#accountMenuWrap');
  const clickPath = typeof event.composedPath === 'function' ? event.composedPath() : [];
  if (!clickPath.includes(accountMenuWrap) && !event.target.closest('#accountMenuWrap')) closeAccountDropdown();
});
const accountMenuWrap = $('#accountMenuWrap');
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  accountMenuWrap.addEventListener('mouseenter', () => {
    clearTimeout(accountHoverCloseTimer);
    setAccountDropdownOpen(true);
  });
  accountMenuWrap.addEventListener('mouseleave', () => {
    accountHoverCloseTimer = setTimeout(() => {
      if (!accountLogoutConfirm && !accountMenuWrap.matches(':hover') && !accountMenuWrap.contains(document.activeElement)) {
        closeAccountDropdown();
      }
    }, 120);
  });
}
$('#fSort').addEventListener('change', event => { filters.sort = event.target.value; renderShop(true); });
$('#applyFilters').addEventListener('click', () => {
  filters.priceMin = $('#priceMin').value.trim();
  filters.priceMax = $('#priceMax').value.trim();
  filters.rating4 = $('#ratingFilter').checked;
  filters.discount = Number($('#discountFilter').value);
  filters.brand = $('#brandFilter').value;
  filters.gender = $('#genderFilter').value;
  filters.size = $('#sizeFilter').value;
  filters.condition = $('#fCond').value;
  closeFilters();
  renderShop(true);
});
['priceMin', 'priceMax'].forEach(id => $(`#${id}`).addEventListener('input', event => { filters[id] = event.target.value; scheduleFilterRender(); }));
['ratingFilter', 'discountFilter', 'brandFilter', 'genderFilter', 'sizeFilter', 'fCond'].forEach(id => $(`#${id}`).addEventListener('change', event => {
  if (id === 'ratingFilter') filters.rating4 = event.target.checked;
  else if (id === 'discountFilter') filters.discount = Number(event.target.value);
  else if (id === 'brandFilter') filters.brand = event.target.value;
  else if (id === 'genderFilter') filters.gender = event.target.value;
  else if (id === 'sizeFilter') filters.size = event.target.value;
  else filters.condition = event.target.value;
  scheduleFilterRender();
}));

$('#authSwitch').addEventListener('click', event => { event.preventDefault(); openAuth(authMode === 'login' ? 'register' : 'login'); });
$('#authForm').addEventListener('submit', event => {
  const data = new FormData(event.currentTarget);
  const email = String(data.get('email')).trim().toLowerCase();
  const password = data.get('pass');
  if (authMode === 'register') {
    if (users.some(account => account.email === email)) { event.preventDefault(); $('#authErr').textContent = 'That email already has an account. Log in instead.'; return; }
    const name = String(data.get('name') || '').trim() || email.split('@')[0];
    users.push({ name, email, pass: password });
    store.set('users', users);
    user = { name, email };
  } else {
    const accountByEmail = users.find(item => item.email === email);
    if (accountByEmail && accountByEmail.provider === 'google') {
      event.preventDefault();
      $('#authErr').textContent = 'This account uses Google sign-in. Please use Continue with Google.';
      return;
    }
    const account = users.find(item => item.email === email && item.pass === password);
    if (!account) { event.preventDefault(); $('#authErr').textContent = 'Email or password is wrong. Check and try again.'; return; }
    user = { name: account.name, email: account.email };
  }
  store.set('user', user);
  renderAuth();
  toast(`Welcome, ${user.name.split(' ')[0]}.`);
});

$('#sellForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!user) return openAuth('login');
  const data = new FormData(event.currentTarget);
  const file = data.get('image');
  const image = file && file.size ? await readImage(file) : null;
  const listing = {
    id: 'u' + Date.now(),
    title: String(data.get('title')).trim(),
    category: data.get('category'),
    condition: data.get('condition'),
    price: Number(data.get('price')),
    stock: Number(data.get('stock')),
    desc: String(data.get('desc')).trim(),
    seller: user.name,
    sellerEmail: user.email,
    created: Date.now()
  };
  if (image) listing.image = image;
  else if (file && file.size) toast('Photo could not be read; publishing without it.');
  products.push(listing);
  try { store.set('products', products); }
  catch {
    products.pop();
    delete listing.image;
    products.push(listing);
    store.set('products', products);
    toast('Photo was too large and was skipped.');
  }
  event.currentTarget.reset();
  renderListings();
  renderShop(false);
  toast('Listing published.');
});
$('#checkoutForm').addEventListener('submit', event => event.preventDefault());

// Populate category choices for selling; the category navigation stays independent.
initDarkMode();
initVoiceSearch();
initCoupons();
initCartDrawer();
initProductComparison();
initSpinWheel();
initLivePurchasePopups();
$('#sellCat').innerHTML = Object.keys(CATS).map(category => `<option>${esc(category)}</option>`).join('');
renderCategoryNav();
initHeroCarousel();
updateDealCountdown();
dealTimer = setInterval(updateDealCountdown, 1000);
renderAuth();
renderCartCount();
setupGoogleSignIn();
route();
