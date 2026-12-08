/* ==========================================================================
   ShopSphere — Modern Shopping Experience
   Vanilla ES6+ Application Logic (FakeStoreAPI, Cart, Persistence, Checkout)
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration & Constants
     ------------------------------------------------------------------------ */
  const API_BASE_URL = 'https://fakestoreapi.com';
  const CART_STORAGE_KEY = 'shopsphere_cart';
  const WISHLIST_STORAGE_KEY = 'shopsphere_wishlist';
  const RECENT_STORAGE_KEY = 'shopsphere_recently_viewed';
  const FALLBACK_IMAGE = 'assets/images/product-fallback.svg';

  // Configurable pricing rules (never round intermediate values)
  const TAX_RATE = 0.05; // 5%
  const FREE_SHIPPING_THRESHOLD = 100; // Free shipping for orders >= $100
  const STANDARD_SHIPPING_COST = 10; // $10 for orders < $100
  const MAX_RECENT_ITEMS = 4;

  const CATEGORY_DISPLAY_MAP = {
    all: 'All Products',
    electronics: 'Electronics',
    jewelery: 'Jewelry',
    clothing: 'Clothing',
    "men's clothing": "Men's Clothing",
    "women's clothing": "Women's Clothing",
  };

  /* ------------------------------------------------------------------------
     2. Application State
     ------------------------------------------------------------------------ */
  let allProducts = [];
  let apiCategories = [];
  let cart = [];
  let wishlist = [];
  let recentlyViewedIds = [];
  let activeCategory = 'all';
  let searchQuery = '';
  let sortOption = 'default';
  let isFetchingProducts = false;
  let activeModalId = null;
  let lastFocusedElement = null;

  /* ------------------------------------------------------------------------
     3. DOM References
     ------------------------------------------------------------------------ */
  const dom = {
    // Navigation & search
    headerSearchInput: document.getElementById('header-search-input'),
    mobileSearchInput: document.getElementById('mobile-search-input'),
    catalogSearchInput: document.getElementById('catalog-search-input'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileNavPanel: document.getElementById('mobile-nav-panel'),
    navCatalogLinks: document.querySelectorAll('[data-nav-catalog]'),

    // Hero & Categories
    heroShopNowBtn: document.getElementById('hero-shop-now'),
    heroShowcaseFallback: document.getElementById('hero-showcase-fallback'),
    heroFeaturedGrid: document.getElementById('hero-featured-grid'),
    categoryExploreBtns: document.querySelectorAll('.category-explore-btn'),
    footerFilterBtns: document.querySelectorAll('.footer-filter-link'),

    // Catalog
    catalogSection: document.getElementById('catalog'),
    productGrid: document.getElementById('product-grid'),
    catalogStatus: document.getElementById('catalog-status'),
    catalogEmpty: document.getElementById('catalog-empty'),
    productCount: document.getElementById('product-count'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    sortSelect: document.getElementById('sort-select'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),

    // Recently viewed
    recentlyViewedSection: document.getElementById('recently-viewed-section'),
    recentlyViewedGrid: document.getElementById('recently-viewed-grid'),
    clearRecentBtn: document.getElementById('clear-recent-btn'),

    // Product details modal
    productModal: document.getElementById('product-modal'),
    productModalBody: document.getElementById('product-modal-body'),
    closeProductModalBtn: document.getElementById('close-product-modal'),

    // Cart drawer
    cartToggleBtn: document.getElementById('cart-toggle-btn'),
    cartBadge: document.getElementById('cart-badge'),
    cartDrawer: document.getElementById('cart-drawer'),
    closeCartDrawerBtn: document.getElementById('close-cart-drawer'),
    cartDrawerCount: document.getElementById('cart-drawer-count'),
    shippingProgressBanner: document.getElementById('shipping-progress-banner'),
    shippingProgressText: document.getElementById('shipping-progress-text'),
    shippingProgressFill: document.getElementById('shipping-progress-fill'),
    cartItemsContainer: document.getElementById('cart-items-container'),
    cartEmptyState: document.getElementById('cart-empty-state'),
    cartFooter: document.getElementById('cart-footer'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    cartTax: document.getElementById('cart-tax'),
    cartShipping: document.getElementById('cart-shipping'),
    cartTotal: document.getElementById('cart-total'),
    continueShoppingBtn: document.getElementById('continue-shopping-btn'),
    checkoutBtn: document.getElementById('checkout-btn'),
    clearCartBtn: document.getElementById('clear-cart-btn'),

    // Wishlist drawer
    wishlistToggleBtn: document.getElementById('wishlist-toggle-btn'),
    wishlistBadge: document.getElementById('wishlist-badge'),
    wishlistDrawer: document.getElementById('wishlist-drawer'),
    closeWishlistDrawerBtn: document.getElementById('close-wishlist-drawer'),
    wishlistDrawerCount: document.getElementById('wishlist-drawer-count'),
    wishlistItemsContainer: document.getElementById('wishlist-items-container'),
    wishlistEmptyState: document.getElementById('wishlist-empty-state'),
    wishlistContinueBtn: document.getElementById('wishlist-continue-btn'),

    // Checkout modal
    checkoutModal: document.getElementById('checkout-modal'),
    closeCheckoutModalBtn: document.getElementById('close-checkout-modal'),
    checkoutFormView: document.getElementById('checkout-form-view'),
    checkoutSuccessView: document.getElementById('checkout-success-view'),
    checkoutForm: document.getElementById('checkout-form'),
    checkoutItemsList: document.getElementById('checkout-items-list'),
    checkoutSubtotal: document.getElementById('checkout-subtotal'),
    checkoutTax: document.getElementById('checkout-tax'),
    checkoutShipping: document.getElementById('checkout-shipping'),
    checkoutTotal: document.getElementById('checkout-total'),
    confOrderId: document.getElementById('conf-order-id'),
    confCustomerName: document.getElementById('conf-customer-name'),
    confCustomerEmail: document.getElementById('conf-customer-email'),
    confCustomerAddress: document.getElementById('conf-customer-address'),
    confOrderTotal: document.getElementById('conf-order-total'),
    orderConfirmationSubtitle: document.getElementById('order-confirmation-subtitle'),
    postOrderContinueBtn: document.getElementById('post-order-continue-btn'),

    // Contact, Toast & Misc
    contactForm: document.getElementById('contact-form'),
    toastContainer: document.getElementById('toast-container'),
    backToTopBtn: document.getElementById('back-to-top-btn'),
    footerYear: document.getElementById('footer-year'),
  };

  /* ------------------------------------------------------------------------
     4. Utility Helpers
     ------------------------------------------------------------------------ */
  const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formatCurrency = (amount) => {
    const numeric = Number.isFinite(amount) ? amount : 0;
    return currencyFormatter.format(numeric);
  };

  const escapeHtml = (value) => {
    const str = String(value ?? '');
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return str.replace(/[&<>"']/g, (char) => map[char]);
  };

  const formatCategoryLabel = (category) => {
    if (!category) return 'Uncategorized';
    const key = String(category).toLowerCase();
    if (CATEGORY_DISPLAY_MAP[key]) return CATEGORY_DISPLAY_MAP[key];
    return key.replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  const renderStars = (rate) => {
    const rounded = Math.max(0, Math.min(5, Math.round(rate || 0)));
    return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
  };

  const getProductBadges = (product) => {
    const badges = [];
    const rate = product.rating?.rate ?? 0;
    const count = product.rating?.count ?? 0;

    if (rate >= 4.5) {
      badges.push({ label: 'Top Rated', className: 'badge-top-rated' });
    }
    if (count >= 300) {
      badges.push({ label: 'Popular', className: 'badge-popular' });
    } else if (count > 0 && count < 150) {
      badges.push({ label: 'New Arrival', className: 'badge-new' });
    }
    return badges;
  };

  const scrollToCatalog = () => {
    if (dom.catalogSection) {
      dom.catalogSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  /* ------------------------------------------------------------------------
     5. Toast Notifications
     ------------------------------------------------------------------------ */
  const showToast = (message, variant = 'info') => {
    if (!dom.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;

    dom.toastContainer.appendChild(toast);

    // Keep toast stack clean
    while (dom.toastContainer.children.length > 4) {
      dom.toastContainer.firstElementChild.remove();
    }

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 3000);
  };

  /* ------------------------------------------------------------------------
     6. API Validation & Data Fetching
     ------------------------------------------------------------------------ */
  const validateProduct = (item) => {
    if (!item || typeof item !== 'object') return null;

    const id = Number(item.id);
    const price = Number(item.price);
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const description = typeof item.description === 'string' ? item.description.trim() : '';
    const category = typeof item.category === 'string' ? item.category.trim() : '';
    const image = typeof item.image === 'string' && item.image.trim() ? item.image.trim() : FALLBACK_IMAGE;

    if (!Number.isInteger(id) || id <= 0 || !title || !Number.isFinite(price) || price < 0 || !category) {
      return null;
    }

    const rawRate = Number(item.rating?.rate);
    const rawCount = Number(item.rating?.count);

    return {
      id,
      title,
      price,
      description: description || 'No product description available.',
      category,
      image,
      rating: {
        rate: Number.isFinite(rawRate) ? Math.max(0, Math.min(5, rawRate)) : 0,
        count: Number.isInteger(rawCount) && rawCount >= 0 ? rawCount : 0,
      },
    };
  };

  const showCatalogLoading = () => {
    const skeletonCards = Array.from({ length: 8 }, () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton-box skeleton-img"></div>
        <div class="skeleton-box skeleton-line short"></div>
        <div class="skeleton-box skeleton-line"></div>
        <div class="skeleton-box skeleton-line medium"></div>
      </div>
    `).join('');

    dom.productGrid.innerHTML = '';
    dom.catalogEmpty.hidden = true;
    dom.productCount.textContent = 'Loading products from storefront...';
    dom.catalogStatus.innerHTML = `
      <div class="loading-banner">
        <strong>Fetching live catalog...</strong>
        <span>Connecting to FakeStoreAPI for real-time products and ratings.</span>
      </div>
      <div class="skeleton-grid">${skeletonCards}</div>
    `;
  };

  const showCatalogError = (errorMessage) => {
    dom.productGrid.innerHTML = '';
    dom.catalogEmpty.hidden = true;
    dom.productCount.textContent = 'Unable to load catalog';
    dom.catalogStatus.innerHTML = `
      <div class="error-banner" role="alert">
        <h3>We could not load products right now</h3>
        <p>${escapeHtml(errorMessage)}</p>
        <button type="button" id="retry-fetch-btn" class="btn btn-primary">Retry Loading</button>
      </div>
    `;

    const retryBtn = document.getElementById('retry-fetch-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => fetchProducts());
    }
  };

  const updateCategoryCounts = () => {
    const counts = {
      electronics: allProducts.filter((p) => matchesCategory(p, 'electronics')).length,
      jewelery: allProducts.filter((p) => matchesCategory(p, 'jewelery')).length,
      clothing: allProducts.filter((p) => matchesCategory(p, 'clothing')).length,
    };

    Object.entries(counts).forEach(([cat, count]) => {
      const badgeEl = document.querySelector(`[data-category-count="${cat}"]`);
      if (badgeEl) {
        badgeEl.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
      }

      const cardEl = document.querySelector(`[data-category-card="${cat}"] .category-visual`);
      if (cardEl && !cardEl.querySelector('.category-preview-strip')) {
        const samples = allProducts.filter((p) => matchesCategory(p, cat)).slice(0, 2);
        if (samples.length > 0) {
          const strip = document.createElement('div');
          strip.className = 'category-preview-strip';
          strip.innerHTML = samples
            .map(
              (item) => `
                <div class="category-preview-pill">
                  <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
                </div>
              `
            )
            .join('');
          strip.querySelectorAll('img').forEach(attachImageFallback);
          cardEl.appendChild(strip);
        }
      }
    });
  };

  const renderHeroShowcase = () => {
    if (!dom.heroFeaturedGrid || allProducts.length === 0) return;

    const topPicks = [...allProducts]
      .sort((a, b) => b.rating.rate - a.rating.rate)
      .slice(0, 4);

    dom.heroFeaturedGrid.innerHTML = topPicks
      .map((product) => `
        <button type="button" class="hero-mini-card" data-hero-product-id="${product.id}" aria-label="View ${escapeHtml(product.title)}">
          <div class="hero-mini-thumb">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy" />
          </div>
          <span class="hero-mini-title">${escapeHtml(product.title)}</span>
          <span class="hero-mini-price">${formatCurrency(product.price)}</span>
        </button>
      `)
      .join('');

    dom.heroFeaturedGrid.querySelectorAll('img').forEach(attachImageFallback);
    if (dom.heroShowcaseFallback) dom.heroShowcaseFallback.hidden = true;
    dom.heroFeaturedGrid.hidden = false;
  };

  const fetchProducts = async () => {
    if (isFetchingProducts) return;
    isFetchingProducts = true;
    showCatalogLoading();

    try {
      const [productsResponse, categoriesResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/products`),
        fetch(`${API_BASE_URL}/products/categories`).catch(() => null),
      ]);

      if (!productsResponse.ok) {
        throw new Error(`Store API responded with status ${productsResponse.status}.`);
      }

      const rawProducts = await productsResponse.json();
      if (!Array.isArray(rawProducts)) {
        throw new Error('Unexpected API response format received.');
      }

      const validatedProducts = rawProducts.map(validateProduct).filter(Boolean);
      if (validatedProducts.length === 0) {
        throw new Error('No valid products were returned by the catalog API.');
      }

      if (categoriesResponse && categoriesResponse.ok) {
        const rawCats = await categoriesResponse.json().catch(() => []);
        if (Array.isArray(rawCats)) {
          apiCategories = rawCats.filter((cat) => typeof cat === 'string');
        }
      }

      allProducts = validatedProducts;
      dom.catalogStatus.innerHTML = '';

      reconcileStoredDataWithApi();
      updateCategoryCounts();
      renderHeroShowcase();
      renderProducts();
      renderRecentlyViewed();
      renderCart();
      renderWishlist();
    } catch (error) {
      const message =
        error?.name === 'TypeError'
          ? 'Please check your internet connection and try again.'
          : error?.message || 'An unexpected error occurred while fetching products.';
      showCatalogError(message);
    } finally {
      isFetchingProducts = false;
    }
  };

  const fetchProductById = async (productId) => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch product #${productId} (status ${response.status}).`);
    }
    const data = await response.json();
    const validated = validateProduct(data);
    if (!validated) {
      throw new Error('Product details returned invalid data.');
    }
    return validated;
  };

  const attachImageFallback = (imgElement) => {
    if (!imgElement) return;
    imgElement.addEventListener(
      'error',
      () => {
        if (imgElement.dataset.fallbackApplied === 'true') return;
        imgElement.dataset.fallbackApplied = 'true';
        imgElement.src = FALLBACK_IMAGE;
      },
      { once: true }
    );
  };

  /* ------------------------------------------------------------------------
     7. Category Filtering, Search & Sorting
     ------------------------------------------------------------------------ */
  const matchesCategory = (product, filterCategory) => {
    if (filterCategory === 'all') return true;
    const cat = product.category.toLowerCase();
    if (filterCategory === 'clothing') {
      return cat === "men's clothing" || cat === "women's clothing";
    }
    return cat === filterCategory.toLowerCase();
  };

  const getFilteredAndSortedProducts = () => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = allProducts.filter((product) => {
      if (!matchesCategory(product, activeCategory)) return false;

      if (!normalizedQuery) return true;

      const haystack = [
        product.title,
        product.description,
        product.category,
        formatCategoryLabel(product.category),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    const sorted = [...filtered];
    if (sortOption === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortOption === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortOption === 'rating-desc') {
      sorted.sort((a, b) => b.rating.rate - a.rating.rate || b.rating.count - a.rating.count);
    }

    return sorted;
  };

  const setActiveCategory = (category, shouldScroll = false) => {
    activeCategory = category || 'all';

    dom.filterBtns.forEach((btn) => {
      const isMatch = btn.dataset.filter === activeCategory;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    renderProducts();
    if (shouldScroll) {
      scrollToCatalog();
    }
  };

  const syncSearchInputs = (value, sourceElement = null) => {
    searchQuery = value;
    [dom.headerSearchInput, dom.mobileSearchInput, dom.catalogSearchInput].forEach((input) => {
      if (input && input !== sourceElement && input.value !== value) {
        input.value = value;
      }
    });
    renderProducts();
  };

  const renderProducts = () => {
    if (allProducts.length === 0) return;

    const visibleProducts = getFilteredAndSortedProducts();
    const totalCount = allProducts.length;
    const visibleCount = visibleProducts.length;

    dom.productCount.textContent = `Showing ${visibleCount} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'}`;

    if (visibleCount === 0) {
      dom.productGrid.innerHTML = '';
      dom.catalogEmpty.hidden = false;
      return;
    }

    dom.catalogEmpty.hidden = true;

    dom.productGrid.innerHTML = visibleProducts
      .map((product) => {
        const isWishlisted = wishlist.includes(product.id);
        const badges = getProductBadges(product);
        const badgeHtml = badges
          .map((b) => `<span class="product-badge ${b.className}">${escapeHtml(b.label)}</span>`)
          .join('');

        return `
          <article class="product-card" data-product-id="${product.id}">
            <div class="product-card-media">
              ${badgeHtml ? `<div class="product-badges">${badgeHtml}</div>` : ''}
              <button
                type="button"
                class="wishlist-card-btn ${isWishlisted ? 'is-active' : ''}"
                data-action="toggle-wishlist"
                data-product-id="${product.id}"
                aria-label="${isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}: ${escapeHtml(product.title)}"
                aria-pressed="${isWishlisted}"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy" />
            </div>
            <div class="product-card-body">
              <span class="product-category-label">${escapeHtml(formatCategoryLabel(product.category))}</span>
              <h3 class="product-title" title="${escapeHtml(product.title)}">${escapeHtml(product.title)}</h3>
              <div class="product-rating-row" aria-label="Rated ${product.rating.rate} out of 5 from ${product.rating.count} reviews">
                <span class="rating-stars" aria-hidden="true">${renderStars(product.rating.rate)}</span>
                <span class="rating-score">${product.rating.rate.toFixed(1)}</span>
                <span>(${product.rating.count} reviews)</span>
              </div>
              <div class="product-price-row">
                <span class="product-price">${formatCurrency(product.price)}</span>
              </div>
              <div class="product-card-actions">
                <button
                  type="button"
                  class="btn btn-primary"
                  data-action="add-to-cart"
                  data-product-id="${product.id}"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  class="btn btn-outline"
                  data-action="view-details"
                  data-product-id="${product.id}"
                >
                  View Details
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    dom.productGrid.querySelectorAll('.product-card-media img').forEach(attachImageFallback);
  };

  /* ------------------------------------------------------------------------
     8. Overlay & Focus Management (Modals & Drawers)
     ------------------------------------------------------------------------ */
  const setBackgroundInert = (isInert) => {
    document.querySelectorAll('header, main, footer').forEach((landmark) => {
      landmark.inert = isInert;
    });
  };

  const openOverlay = (overlayEl, focusTargetSelector = '.modal-close-btn') => {
    if (!overlayEl) return;
    lastFocusedElement = document.activeElement;
    overlayEl.hidden = false;
    activeModalId = overlayEl.id;
    document.body.classList.add('overlay-open');
    setBackgroundInert(true);

    const focusTarget = overlayEl.querySelector(focusTargetSelector) || overlayEl;
    requestAnimationFrame(() => focusTarget.focus());
  };

  const closeOverlay = (overlayEl) => {
    if (!overlayEl || overlayEl.hidden) return;
    overlayEl.hidden = true;
    activeModalId = null;

    const anyOpen = [dom.productModal, dom.cartDrawer, dom.wishlistDrawer, dom.checkoutModal].some(
      (el) => el && !el.hidden
    );
    if (!anyOpen) {
      document.body.classList.remove('overlay-open');
      setBackgroundInert(false);
    }

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  };

  const closeAllOverlays = () => {
    [dom.productModal, dom.cartDrawer, dom.wishlistDrawer, dom.checkoutModal].forEach((el) => {
      if (el && !el.hidden) el.hidden = true;
    });
    activeModalId = null;
    document.body.classList.remove('overlay-open');
    setBackgroundInert(false);
  };

  /* ------------------------------------------------------------------------
     9. Product Details Modal & Recently Viewed
     ------------------------------------------------------------------------ */
  const loadRecentlyViewed = () => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        recentlyViewedIds = parsed.filter((id) => Number.isInteger(id) && id > 0).slice(0, MAX_RECENT_ITEMS);
      }
    } catch {
      recentlyViewedIds = [];
    }
  };

  const saveRecentlyViewed = () => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // Ignore storage quota errors gracefully
    }
  };

  const recordRecentlyViewed = (productId) => {
    recentlyViewedIds = [productId, ...recentlyViewedIds.filter((id) => id !== productId)].slice(
      0,
      MAX_RECENT_ITEMS
    );
    saveRecentlyViewed();
    renderRecentlyViewed();
  };

  const renderRecentlyViewed = () => {
    if (!dom.recentlyViewedSection || !dom.recentlyViewedGrid) return;

    const recentProducts = recentlyViewedIds
      .map((id) => allProducts.find((p) => p.id === id))
      .filter(Boolean);

    if (recentProducts.length === 0) {
      dom.recentlyViewedSection.hidden = true;
      dom.recentlyViewedGrid.innerHTML = '';
      return;
    }

    dom.recentlyViewedSection.hidden = false;
    dom.recentlyViewedGrid.innerHTML = recentProducts
      .map((product) => `
        <button type="button" class="recent-card" data-recent-product-id="${product.id}">
          <div class="recent-thumb">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy" />
          </div>
          <div class="recent-info">
            <h3>${escapeHtml(product.title)}</h3>
            <span>${formatCurrency(product.price)}</span>
          </div>
        </button>
      `)
      .join('');

    dom.recentlyViewedGrid.querySelectorAll('img').forEach(attachImageFallback);
  };

  const renderProductModalContent = (product) => {
    let modalQuantity = 1;
    const isWishlisted = wishlist.includes(product.id);
    const badges = getProductBadges(product);

    dom.productModalBody.innerHTML = `
      <div class="product-modal-grid">
        <div class="modal-image-frame">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" />
        </div>
        <div class="modal-product-details">
          <div class="product-badges" style="position:static;">
            <span class="product-category-label">${escapeHtml(formatCategoryLabel(product.category))}</span>
            ${badges.map((b) => `<span class="product-badge ${b.className}">${escapeHtml(b.label)}</span>`).join('')}
          </div>
          <h2 id="modal-product-title" class="modal-product-title">${escapeHtml(product.title)}</h2>
          <div class="product-rating-row">
            <span class="rating-stars" aria-hidden="true">${renderStars(product.rating.rate)}</span>
            <span class="rating-score">${product.rating.rate.toFixed(1)}</span>
            <span>(${product.rating.count} customer reviews)</span>
          </div>
          <div class="modal-product-price">${formatCurrency(product.price)}</div>
          <p class="modal-product-description">${escapeHtml(product.description)}</p>

          <div class="modal-quantity-row">
            <span style="font-weight:600; font-size:0.9rem;">Quantity</span>
            <div class="quantity-stepper" role="group" aria-label="Select product quantity">
              <button type="button" class="qty-btn" id="modal-qty-dec" aria-label="Decrease quantity" disabled>−</button>
              <span class="qty-value" id="modal-qty-val" aria-live="polite">1</span>
              <button type="button" class="qty-btn" id="modal-qty-inc" aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div class="modal-actions-row">
            <button type="button" id="modal-add-to-cart" class="btn btn-primary btn-lg">
              Add to Cart
            </button>
            <button type="button" id="modal-wishlist-btn" class="btn btn-outline btn-lg" aria-pressed="${isWishlisted}">
              ${isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
            </button>
          </div>
        </div>
      </div>
    `;

    attachImageFallback(dom.productModalBody.querySelector('.modal-image-frame img'));

    const qtyDecBtn = document.getElementById('modal-qty-dec');
    const qtyIncBtn = document.getElementById('modal-qty-inc');
    const qtyValEl = document.getElementById('modal-qty-val');
    const modalAddBtn = document.getElementById('modal-add-to-cart');
    const modalWishlistBtn = document.getElementById('modal-wishlist-btn');

    const syncModalQty = () => {
      qtyValEl.textContent = String(modalQuantity);
      qtyDecBtn.disabled = modalQuantity <= 1;
    };

    qtyDecBtn.addEventListener('click', () => {
      if (modalQuantity > 1) {
        modalQuantity -= 1;
        syncModalQty();
      }
    });

    qtyIncBtn.addEventListener('click', () => {
      modalQuantity += 1;
      syncModalQty();
    });

    modalAddBtn.addEventListener('click', () => {
      addToCart(product.id, modalQuantity);
      closeOverlay(dom.productModal);
    });

    modalWishlistBtn.addEventListener('click', () => {
      toggleWishlist(product.id);
      const nowSaved = wishlist.includes(product.id);
      modalWishlistBtn.setAttribute('aria-pressed', String(nowSaved));
      modalWishlistBtn.textContent = nowSaved ? 'Saved in Wishlist' : 'Add to Wishlist';
    });
  };

  const openProductDetailsModal = async (productId) => {
    const id = Number(productId);
    if (!Number.isInteger(id) || id <= 0) return;

    dom.productModalBody.innerHTML = `
      <div class="loading-banner" style="margin-bottom:0;">
        <strong>Loading product details...</strong>
        <span>Fetching up-to-date information from FakeStoreAPI.</span>
      </div>
    `;
    openOverlay(dom.productModal, '#close-product-modal');

    try {
      const product = await fetchProductById(id);
      // Update cached copy if present
      const existingIdx = allProducts.findIndex((p) => p.id === product.id);
      if (existingIdx >= 0) {
        allProducts[existingIdx] = product;
      }
      renderProductModalContent(product);
      recordRecentlyViewed(product.id);
    } catch (error) {
      const cachedProduct = allProducts.find((p) => p.id === id);
      if (cachedProduct) {
        renderProductModalContent(cachedProduct);
        recordRecentlyViewed(cachedProduct.id);
        return;
      }

      dom.productModalBody.innerHTML = `
        <div class="error-banner" role="alert" style="margin-bottom:0;">
          <h3>Unable to load product details</h3>
          <p>${escapeHtml(error?.message || 'Please check your connection and retry.')}</p>
          <button type="button" id="retry-modal-btn" class="btn btn-primary">Retry</button>
        </div>
      `;
      const retryBtn = document.getElementById('retry-modal-btn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => openProductDetailsModal(id));
      }
    }
  };

  /* ------------------------------------------------------------------------
     10. Price Calculation System
     ------------------------------------------------------------------------ */
  const calculateSubtotal = () =>
    cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  const calculateTax = (subtotal = calculateSubtotal()) => subtotal * TAX_RATE;

  const calculateShipping = (subtotal = calculateSubtotal()) => {
    if (subtotal <= 0) return 0;
    return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_COST;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const shipping = calculateShipping(subtotal);
    return subtotal + tax + shipping;
  };

  /* ------------------------------------------------------------------------
     11. LocalStorage Persistence & Cart State Management
     ------------------------------------------------------------------------ */
  const saveCartToLocalStorage = () => {
    try {
      const payload = cart.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        title: item.title,
        price: item.price,
        image: item.image,
        category: item.category,
      }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      showToast('Unable to save cart locally due to browser storage limits.', 'warning');
    }
  };

  const loadCartFromLocalStorage = () => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) {
        cart = [];
        return;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        cart = [];
        localStorage.removeItem(CART_STORAGE_KEY);
        return;
      }

      cart = parsed
        .map((entry) => {
          if (!entry || typeof entry !== 'object') return null;
          const id = Number(entry.id);
          const quantity = Number(entry.quantity);
          const price = Number(entry.price);
          const title = typeof entry.title === 'string' ? entry.title.trim() : '';

          if (
            !Number.isInteger(id) ||
            id <= 0 ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isFinite(price) ||
            price < 0 ||
            !title
          ) {
            return null;
          }

          return {
            id,
            quantity,
            title,
            price,
            image: typeof entry.image === 'string' && entry.image ? entry.image : FALLBACK_IMAGE,
            category: typeof entry.category === 'string' ? entry.category : '',
          };
        })
        .filter(Boolean);
    } catch {
      cart = [];
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  };

  const reconcileStoredDataWithApi = () => {
    if (allProducts.length === 0) return;

    let cartUpdated = false;
    cart = cart
      .map((item) => {
        const apiProduct = allProducts.find((p) => p.id === item.id);
        if (!apiProduct) return item;
        cartUpdated = true;
        return {
          ...item,
          title: apiProduct.title,
          price: apiProduct.price,
          image: apiProduct.image,
          category: apiProduct.category,
        };
      })
      .filter(Boolean);

    if (cartUpdated) {
      saveCartToLocalStorage();
    }
  };

  const updateCartBadge = () => {
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    dom.cartBadge.textContent = String(totalQty);
    dom.cartDrawerCount.textContent = `${totalQty} ${totalQty === 1 ? 'item' : 'items'}`;
  };

  const renderCart = () => {
    updateCartBadge();

    if (cart.length === 0) {
      dom.cartItemsContainer.innerHTML = '';
      dom.cartEmptyState.hidden = false;
      dom.cartFooter.hidden = true;
      dom.shippingProgressBanner.hidden = true;
      return;
    }

    dom.cartEmptyState.hidden = true;
    dom.cartFooter.hidden = false;
    dom.shippingProgressBanner.hidden = false;

    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const shipping = calculateShipping(subtotal);
    const total = calculateTotal();

    // Update free shipping progress bar
    const progressPercent = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
    dom.shippingProgressFill.style.width = `${progressPercent}%`;
    if (subtotal >= FREE_SHIPPING_THRESHOLD) {
      dom.shippingProgressText.textContent = 'You unlocked FREE standard shipping!';
    } else {
      const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
      dom.shippingProgressText.textContent = `Add ${formatCurrency(remaining)} more to unlock free shipping ($100+).`;
    }

    dom.cartItemsContainer.innerHTML = cart
      .map((item) => {
        const itemSubtotal = item.price * item.quantity;
        return `
          <div class="cart-item-card" data-cart-item-id="${item.id}">
            <div class="cart-item-thumb">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
            </div>
            <div class="cart-item-info">
              <div class="cart-item-top">
                <h3 class="cart-item-title">${escapeHtml(item.title)}</h3>
                <button
                  type="button"
                  class="remove-item-btn"
                  data-cart-action="remove"
                  data-product-id="${item.id}"
                  aria-label="Remove ${escapeHtml(item.title)} from cart"
                >
                  Remove
                </button>
              </div>
              <span class="cart-item-unit">${formatCurrency(item.price)} each</span>
              <div class="cart-item-bottom">
                <div class="quantity-stepper" role="group" aria-label="Quantity for ${escapeHtml(item.title)}">
                  <button
                    type="button"
                    class="qty-btn"
                    data-cart-action="decrease"
                    data-product-id="${item.id}"
                    aria-label="Decrease quantity"
                    ${item.quantity <= 1 ? 'disabled' : ''}
                  >−</button>
                  <span class="qty-value">${item.quantity}</span>
                  <button
                    type="button"
                    class="qty-btn"
                    data-cart-action="increase"
                    data-product-id="${item.id}"
                    aria-label="Increase quantity"
                  >+</button>
                </div>
                <strong class="cart-item-subtotal">${formatCurrency(itemSubtotal)}</strong>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    dom.cartItemsContainer.querySelectorAll('img').forEach(attachImageFallback);

    dom.cartSubtotal.textContent = formatCurrency(subtotal);
    dom.cartTax.textContent = formatCurrency(tax);
    dom.cartShipping.textContent = shipping === 0 ? 'Free' : formatCurrency(shipping);
    dom.cartTotal.textContent = formatCurrency(total);
  };

  const addToCart = (productId, quantityToAdd = 1) => {
    const id = Number(productId);
    const qty = Number(quantityToAdd);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty < 1) return;

    const product = allProducts.find((p) => p.id === id);
    if (!product) {
      showToast('Product information is still loading. Please try again.', 'warning');
      return;
    }

    const existingItem = cart.find((item) => item.id === id);
    if (existingItem) {
      existingItem.quantity += qty;
      showToast(`Updated "${product.title}" quantity to ${existingItem.quantity}.`, 'success');
    } else {
      cart.push({
        id: product.id,
        title: product.title,
        price: product.price,
        image: product.image,
        category: product.category,
        quantity: qty,
      });
      showToast(`Added "${product.title}" to your cart.`, 'success');
    }

    saveCartToLocalStorage();
    renderCart();
  };

  const removeFromCart = (productId) => {
    const id = Number(productId);
    const existingItem = cart.find((item) => item.id === id);
    if (!existingItem) return;

    cart = cart.filter((item) => item.id !== id);
    saveCartToLocalStorage();
    renderCart();
    showToast(`Removed "${existingItem.title}" from your cart.`, 'info');
  };

  const updateQuantity = (productId, quantity) => {
    const id = Number(productId);
    const nextQty = Number(quantity);

    if (!Number.isInteger(nextQty) || nextQty < 1) {
      return;
    }

    const targetItem = cart.find((item) => item.id === id);
    if (!targetItem) return;

    targetItem.quantity = nextQty;
    saveCartToLocalStorage();
    renderCart();
  };

  const clearCart = () => {
    cart = [];
    saveCartToLocalStorage();
    renderCart();
  };

  /* ------------------------------------------------------------------------
     12. Wishlist Management (localStorage)
     ------------------------------------------------------------------------ */
  const loadWishlistFromLocalStorage = () => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (!raw) {
        wishlist = [];
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        wishlist = [...new Set(parsed.filter((id) => Number.isInteger(id) && id > 0))];
      }
    } catch {
      wishlist = [];
    }
  };

  const saveWishlistToLocalStorage = () => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage limits gracefully
    }
  };

  const updateWishlistBadge = () => {
    const count = wishlist.length;
    dom.wishlistBadge.textContent = String(count);
    dom.wishlistBadge.classList.toggle('is-hidden', count === 0);
    dom.wishlistDrawerCount.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
  };

  const renderWishlist = () => {
    updateWishlistBadge();

    const savedProducts = wishlist
      .map((id) => allProducts.find((p) => p.id === id))
      .filter(Boolean);

    if (savedProducts.length === 0) {
      dom.wishlistItemsContainer.innerHTML = '';
      dom.wishlistEmptyState.hidden = false;
      return;
    }

    dom.wishlistEmptyState.hidden = true;
    dom.wishlistItemsContainer.innerHTML = savedProducts
      .map((product) => `
        <div class="cart-item-card">
          <div class="cart-item-thumb">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy" />
          </div>
          <div class="cart-item-info">
            <div class="cart-item-top">
              <h3 class="cart-item-title">${escapeHtml(product.title)}</h3>
              <button
                type="button"
                class="remove-item-btn"
                data-wishlist-action="remove"
                data-product-id="${product.id}"
                aria-label="Remove ${escapeHtml(product.title)} from wishlist"
              >
                Remove
              </button>
            </div>
            <span class="cart-item-unit">${formatCurrency(product.price)}</span>
            <div class="cart-item-bottom">
              <button
                type="button"
                class="btn btn-primary"
                style="padding:7px 14px; font-size:0.8125rem;"
                data-wishlist-action="move-to-cart"
                data-product-id="${product.id}"
              >
                Move to Cart
              </button>
              <button
                type="button"
                class="btn btn-ghost"
                style="padding:7px 10px; font-size:0.8125rem;"
                data-wishlist-action="view"
                data-product-id="${product.id}"
              >
                Details
              </button>
            </div>
          </div>
        </div>
      `)
      .join('');

    dom.wishlistItemsContainer.querySelectorAll('img').forEach(attachImageFallback);
  };

  const toggleWishlist = (productId) => {
    const id = Number(productId);
    if (!Number.isInteger(id) || id <= 0) return;

    const product = allProducts.find((p) => p.id === id);
    if (wishlist.includes(id)) {
      wishlist = wishlist.filter((itemId) => itemId !== id);
      showToast(product ? `Removed "${product.title}" from wishlist.` : 'Removed from wishlist.', 'info');
    } else {
      wishlist.push(id);
      showToast(product ? `Saved "${product.title}" to wishlist.` : 'Saved to wishlist.', 'success');
    }

    saveWishlistToLocalStorage();
    renderProducts();
    renderWishlist();
  };

  /* ------------------------------------------------------------------------
     13. Simulated Checkout System
     ------------------------------------------------------------------------ */
  const clearCheckoutValidation = () => {
    dom.checkoutForm.querySelectorAll('input').forEach((input) => input.classList.remove('is-invalid'));
    dom.checkoutForm.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
    });
  };

  const openCheckoutModal = () => {
    if (cart.length === 0) {
      showToast('Add at least one item to your cart before checking out.', 'warning');
      return;
    }

    closeOverlay(dom.cartDrawer);
    clearCheckoutValidation();
    dom.checkoutForm.reset();
    dom.checkoutFormView.hidden = false;
    dom.checkoutSuccessView.hidden = true;

    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const shipping = calculateShipping(subtotal);
    const total = calculateTotal();

    dom.checkoutItemsList.innerHTML = cart
      .map(
        (item) => `
          <li class="checkout-item-row">
            <span class="checkout-item-name">${escapeHtml(item.title)} &times; ${item.quantity}</span>
            <strong>${formatCurrency(item.price * item.quantity)}</strong>
          </li>
        `
      )
      .join('');

    dom.checkoutSubtotal.textContent = formatCurrency(subtotal);
    dom.checkoutTax.textContent = formatCurrency(tax);
    dom.checkoutShipping.textContent = shipping === 0 ? 'Free' : formatCurrency(shipping);
    dom.checkoutTotal.textContent = formatCurrency(total);

    openOverlay(dom.checkoutModal, '#checkout-name');
  };

  const setFieldError = (inputId, errorId, message) => {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (input) input.classList.toggle('is-invalid', Boolean(message));
    if (errorEl) errorEl.textContent = message;
  };

  const validateCheckoutForm = () => {
    const fullName = document.getElementById('checkout-name').value.trim();
    const email = document.getElementById('checkout-email').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    const city = document.getElementById('checkout-city').value.trim();
    const postal = document.getElementById('checkout-postal').value.trim();

    let firstInvalidId = null;

    if (fullName.length < 2) {
      setFieldError('checkout-name', 'error-checkout-name', 'Please enter your full name (at least 2 characters).');
      firstInvalidId = firstInvalidId || 'checkout-name';
    } else {
      setFieldError('checkout-name', 'error-checkout-name', '');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setFieldError('checkout-email', 'error-checkout-email', 'Please enter a valid email address.');
      firstInvalidId = firstInvalidId || 'checkout-email';
    } else {
      setFieldError('checkout-email', 'error-checkout-email', '');
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      setFieldError('checkout-phone', 'error-checkout-phone', 'Please enter a valid phone number (at least 7 digits).');
      firstInvalidId = firstInvalidId || 'checkout-phone';
    } else {
      setFieldError('checkout-phone', 'error-checkout-phone', '');
    }

    if (address.length < 5) {
      setFieldError('checkout-address', 'error-checkout-address', 'Please enter a valid street address.');
      firstInvalidId = firstInvalidId || 'checkout-address';
    } else {
      setFieldError('checkout-address', 'error-checkout-address', '');
    }

    if (city.length < 2) {
      setFieldError('checkout-city', 'error-checkout-city', 'Please enter your city.');
      firstInvalidId = firstInvalidId || 'checkout-city';
    } else {
      setFieldError('checkout-city', 'error-checkout-city', '');
    }

    if (!/^[A-Za-z0-9\s-]{3,12}$/.test(postal)) {
      setFieldError('checkout-postal', 'error-checkout-postal', 'Please enter a valid postal code.');
      firstInvalidId = firstInvalidId || 'checkout-postal';
    } else {
      setFieldError('checkout-postal', 'error-checkout-postal', '');
    }

    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return null;
    }

    return { fullName, email, phone, address, city, postal };
  };

  const generateSimulatedOrderId = () => {
    const timestampPart = Date.now().toString(36).toUpperCase().slice(-5);
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `SS-${timestampPart}-${randomPart}`;
  };

  const handleCheckoutSubmit = (event) => {
    event.preventDefault();
    const customer = validateCheckoutForm();
    if (!customer) return;

    const finalOrderTotal = calculateTotal();
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const orderId = generateSimulatedOrderId();

    dom.confOrderId.textContent = orderId;
    dom.confCustomerName.textContent = customer.fullName;
    dom.confCustomerEmail.textContent = customer.email;
    dom.confCustomerAddress.textContent = `${customer.address}, ${customer.city} ${customer.postal}`;
    dom.confOrderTotal.textContent = formatCurrency(finalOrderTotal);
    dom.orderConfirmationSubtitle.textContent = `Simulated confirmation for ${itemCount} ${itemCount === 1 ? 'item' : 'items'} has been generated.`;

    clearCart();
    dom.checkoutFormView.hidden = true;
    dom.checkoutSuccessView.hidden = false;
    showToast(`Simulated order ${orderId} confirmed!`, 'success');
  };

  /* ------------------------------------------------------------------------
     14. Event Listeners & Initialization
     ------------------------------------------------------------------------ */
  const bindEvents = () => {
    // Mobile menu toggle
    if (dom.mobileMenuBtn && dom.mobileNavPanel) {
      dom.mobileMenuBtn.addEventListener('click', () => {
        const isExpanded = dom.mobileMenuBtn.getAttribute('aria-expanded') === 'true';
        dom.mobileMenuBtn.setAttribute('aria-expanded', String(!isExpanded));
        dom.mobileNavPanel.hidden = isExpanded;
      });

      dom.mobileNavPanel.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
          dom.mobileNavPanel.hidden = true;
        });
      });
    }

    // Header nav All Products links
    dom.navCatalogLinks.forEach((link) => {
      link.addEventListener('click', () => setActiveCategory('all', false));
    });

    // Hero Shop Now
    if (dom.heroShopNowBtn) {
      dom.heroShopNowBtn.addEventListener('click', scrollToCatalog);
    }

    // Hero featured mini-cards
    if (dom.heroFeaturedGrid) {
      dom.heroFeaturedGrid.addEventListener('click', (event) => {
        const card = event.target.closest('[data-hero-product-id]');
        if (!card) return;
        openProductDetailsModal(card.dataset.heroProductId);
      });
    }

    // Category cards & footer category links
    dom.categoryExploreBtns.forEach((btn) => {
      btn.addEventListener('click', () => setActiveCategory(btn.dataset.category, true));
    });

    dom.footerFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => setActiveCategory(btn.dataset.category, true));
    });

    // Catalog filter pills
    dom.filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => setActiveCategory(btn.dataset.filter, false));
    });

    // Synchronized search inputs
    [dom.headerSearchInput, dom.mobileSearchInput, dom.catalogSearchInput].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', (event) => {
        syncSearchInputs(event.target.value, event.target);
      });
    });

    // Sort select
    if (dom.sortSelect) {
      dom.sortSelect.addEventListener('change', (event) => {
        sortOption = event.target.value;
        renderProducts();
      });
    }

    // Reset filters
    if (dom.resetFiltersBtn) {
      dom.resetFiltersBtn.addEventListener('click', () => {
        sortOption = 'default';
        if (dom.sortSelect) dom.sortSelect.value = 'default';
        syncSearchInputs('');
        setActiveCategory('all', false);
      });
    }

    // Product grid delegation
    if (dom.productGrid) {
      dom.productGrid.addEventListener('click', (event) => {
        const actionBtn = event.target.closest('[data-action]');
        if (actionBtn) {
          const { action, productId } = actionBtn.dataset;
          if (action === 'add-to-cart') {
            addToCart(productId, 1);
          } else if (action === 'view-details') {
            openProductDetailsModal(productId);
          } else if (action === 'toggle-wishlist') {
            toggleWishlist(productId);
          }
          return;
        }

        const mediaBox = event.target.closest('.product-card-media');
        const parentCard = mediaBox?.closest('.product-card');
        if (parentCard?.dataset?.productId) {
          openProductDetailsModal(parentCard.dataset.productId);
        }
      });
    }

    // Recently viewed delegation & clear
    if (dom.recentlyViewedGrid) {
      dom.recentlyViewedGrid.addEventListener('click', (event) => {
        const card = event.target.closest('[data-recent-product-id]');
        if (!card) return;
        openProductDetailsModal(card.dataset.recentProductId);
      });
    }

    if (dom.clearRecentBtn) {
      dom.clearRecentBtn.addEventListener('click', () => {
        recentlyViewedIds = [];
        saveRecentlyViewed();
        renderRecentlyViewed();
        showToast('Browsing history cleared.', 'info');
      });
    }

    // Cart drawer open/close & actions
    dom.cartToggleBtn.addEventListener('click', () => openOverlay(dom.cartDrawer, '#close-cart-drawer'));
    dom.closeCartDrawerBtn.addEventListener('click', () => closeOverlay(dom.cartDrawer));
    dom.continueShoppingBtn.addEventListener('click', () => {
      closeOverlay(dom.cartDrawer);
      scrollToCatalog();
    });

    dom.cartItemsContainer.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-cart-action]');
      if (!btn) return;

      const productId = Number(btn.dataset.productId);
      const item = cart.find((entry) => entry.id === productId);
      if (!item) return;

      const action = btn.dataset.cartAction;
      if (action === 'increase') {
        updateQuantity(productId, item.quantity + 1);
      } else if (action === 'decrease') {
        if (item.quantity > 1) {
          updateQuantity(productId, item.quantity - 1);
        }
      } else if (action === 'remove') {
        removeFromCart(productId);
      }
    });

    dom.clearCartBtn.addEventListener('click', () => {
      if (cart.length === 0) return;
      clearCart();
      showToast('Shopping cart cleared.', 'info');
    });

    dom.checkoutBtn.addEventListener('click', openCheckoutModal);

    // Wishlist drawer open/close & actions
    dom.wishlistToggleBtn.addEventListener('click', () =>
      openOverlay(dom.wishlistDrawer, '#close-wishlist-drawer')
    );
    dom.closeWishlistDrawerBtn.addEventListener('click', () => closeOverlay(dom.wishlistDrawer));
    dom.wishlistContinueBtn.addEventListener('click', () => {
      closeOverlay(dom.wishlistDrawer);
      scrollToCatalog();
    });

    dom.wishlistItemsContainer.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-wishlist-action]');
      if (!btn) return;

      const productId = Number(btn.dataset.productId);
      const action = btn.dataset.wishlistAction;

      if (action === 'remove') {
        toggleWishlist(productId);
      } else if (action === 'move-to-cart') {
        addToCart(productId, 1);
        wishlist = wishlist.filter((id) => id !== productId);
        saveWishlistToLocalStorage();
        renderProducts();
        renderWishlist();
      } else if (action === 'view') {
        closeOverlay(dom.wishlistDrawer);
        openProductDetailsModal(productId);
      }
    });

    // Modals close buttons & backdrop clicks
    dom.closeProductModalBtn.addEventListener('click', () => closeOverlay(dom.productModal));
    dom.closeCheckoutModalBtn.addEventListener('click', () => closeOverlay(dom.checkoutModal));

    document.addEventListener('click', (event) => {
      const modalCloseId = event.target.dataset?.closeModal;
      const drawerCloseId = event.target.dataset?.closeDrawer;

      if (modalCloseId) {
        closeOverlay(document.getElementById(modalCloseId));
      } else if (drawerCloseId) {
        closeOverlay(document.getElementById(drawerCloseId));
      }
    });

    // Escape key closes active modal or drawer; '/' focuses search
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && activeModalId) {
        const activeEl = document.getElementById(activeModalId);
        closeOverlay(activeEl);
        return;
      }

      if (
        event.key === '/' &&
        !activeModalId &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        event.preventDefault();
        const searchTarget =
          dom.headerSearchInput && dom.headerSearchInput.offsetParent !== null
            ? dom.headerSearchInput
            : dom.catalogSearchInput;
        searchTarget?.focus();
      }
    });

    // Checkout form submission & post-order button
    dom.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
    dom.postOrderContinueBtn.addEventListener('click', () => {
      closeOverlay(dom.checkoutModal);
      scrollToCatalog();
    });

    // Contact form submission
    if (dom.contactForm) {
      dom.contactForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = document.getElementById('contact-name').value.trim();
        const email = document.getElementById('contact-email').value.trim();
        const message = document.getElementById('contact-message').value.trim();

        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
          showToast('Please fill in your name, a valid email, and a short message.', 'warning');
          return;
        }

        dom.contactForm.reset();
        showToast('Thanks for reaching out! Our support team received your simulated inquiry.', 'success');
      });
    }

    // Back to top button
    if (dom.backToTopBtn) {
      window.addEventListener(
        'scroll',
        () => {
          dom.backToTopBtn.hidden = window.scrollY < 420;
        },
        { passive: true }
      );

      dom.backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  };

  /* ------------------------------------------------------------------------
     15. Bootstrap Application
     ------------------------------------------------------------------------ */
  const init = () => {
    if (dom.footerYear) {
      dom.footerYear.textContent = String(new Date().getFullYear());
    }

    loadCartFromLocalStorage();
    loadWishlistFromLocalStorage();
    loadRecentlyViewed();

    renderCart();
    renderWishlist();
    bindEvents();
    fetchProducts();
  };

  document.addEventListener('DOMContentLoaded', init);
})();
