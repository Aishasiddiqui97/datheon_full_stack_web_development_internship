# ShopSphere — Modern Shopping Experience

ShopSphere is a responsive, zero-dependency e-commerce storefront built with semantic HTML5, modern CSS3, and Vanilla ES6+ JavaScript. It integrates live product data from **FakeStoreAPI**, delivers real-time search, category filtering, and sorting, and powers an interactive slide-out shopping cart with persistent `localStorage` state and simulated checkout.

---

## Features

- **Live Storefront Catalog**: Fetches real products and categories from FakeStoreAPI with runtime response validation, skeleton loading states, image fallbacks, and error recovery with retry.
- **Category Mapping & Filtering**: Filter seamlessly across **All Products**, **Electronics**, **Jewelry**, and **Clothing** (combining `men's clothing` and `women's clothing` while preserving each item's original API category label).
- **Real-Time Search & Sorting**: Synchronized search across product titles, descriptions, and categories paired with sorting (`Default Sorting`, `Price: Low to High`, `Price: High to Low`, and `Highest Rated`).
- **Earned Product Badges**: Displays `Top Rated` (rating ≥ 4.5), `Popular` (300+ reviews), and `New Arrival` (< 150 reviews) purely from live API metrics—without fabricated discounts.
- **Product Details Modal**: Fetches individual product data (`GET /products/{id}`), supports quantity selection, wishlist toggling, `Escape` / backdrop dismissal, and background interaction blocking (`inert`).
- **Interactive Slide-Out Cart Drawer**: Manage quantities (minimum 1), remove items with toast notifications, view free-shipping progress (`$100+`), and inspect an empty cart illustration with quick return to catalog.
- **Accurate Price Calculation Engine**: Computes unrounded subtotal, 5% tax, conditional shipping (`$10` under `$100`, free at `$100+`), and final total—rounding only for currency display.
- **Persistent `localStorage` State**: Saves cart (`shopsphere_cart`), wishlist (`shopsphere_wishlist`), and recently viewed products (`shopsphere_recently_viewed`) safely across refreshes with corruption guards.
- **Simulated Checkout & Confirmation**: Validates shipping form fields, displays a live order summary, generates a simulated Order ID, clears the cart, and clearly states that no real payment is processed.
- **Wishlist, Recently Viewed & Accessibility**: Includes a dedicated wishlist drawer, recently viewed strip, toast notifications (`aria-live`), back-to-top button, keyboard navigation, and `prefers-reduced-motion` support.

---

## Technology Stack

- **HTML5**: Semantic landmarks (`<header>`, `<main>`, `<section>`, `<aside>`, `<footer>`) and accessible ARIA dialog/form controls.
- **CSS3**: Custom properties, CSS Grid, Flexbox, responsive mobile-first breakpoints, transitions, and skeleton shimmer animations.
- **JavaScript (ES6+)**: Modular IIFE architecture, `async/await`, Fetch API, `Promise.all`, `Array.filter()`, `Array.find()`, `Array.map()`, `Array.reduce()`, `Intl.NumberFormat`, and Web Storage API (`localStorage`).
- **External Data Provider**: [FakeStoreAPI](https://fakestoreapi.com) (no backend or paid dependencies required).

---

## FakeStoreAPI Integration

ShopSphere connects directly to the public FakeStoreAPI endpoints:

- `GET https://fakestoreapi.com/products` — Loads the full product catalog on startup.
- `GET https://fakestoreapi.com/products/categories` — Retrieves available API categories.
- `GET https://fakestoreapi.com/products/{id}` — Fetches up-to-date details when opening the Product Details Modal.

Every product payload is validated via `validateProduct()` before rendering so malformed records, missing images, or network interruptions never crash the UI.

---

## Cart Management & Price Calculation Logic

Cart state is managed in memory via `let cart = []` and synchronized through dedicated functions:

- `addToCart(productId, quantity)` — Prevents duplicate entries by incrementing existing quantities.
- `updateQuantity(productId, quantity)` — Enforces integer quantities `>= 1`.
- `removeFromCart(productId)` & `clearCart()` — Updates state, UI, and storage immediately.
- `renderCart()` & `updateCartBadge()` — Keeps drawer totals and navbar badge synchronized without page reloads.

### Configurable Pricing Constants (`js/script.js`)

```js
const TAX_RATE = 0.05; // 5%
const FREE_SHIPPING_THRESHOLD = 100; // Free shipping at $100+
const STANDARD_SHIPPING_COST = 10; // $10 flat rate below $100
```

- **Subtotal**: `sum(product.price * item.quantity)`
- **Tax**: `subtotal * TAX_RATE`
- **Shipping**: `$0` when `subtotal === 0` or `subtotal >= 100`; otherwise `$10`
- **Final Total**: `subtotal + tax + shipping`

All math uses unrounded floating-point values for intermediate steps and formats with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })` only for display.

---

## `localStorage` Implementation

- **`shopsphere_cart`**: Persisted after every add, quantity update, removal, or checkout clear via `saveCartToLocalStorage()` and restored on startup via `loadCartFromLocalStorage()`. Corrupted JSON or invalid entries are safely discarded, and valid items are reconciled against fresh FakeStoreAPI data once loaded.
- **`shopsphere_wishlist`**: Stores unique saved product IDs.
- **`shopsphere_recently_viewed`**: Tracks up to 4 recently inspected product IDs.

---

## Project Folder Structure

```text
shopsphere/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   └── script.js
│
├── assets/
│   ├── images/
│   │   ├── cat-clothing.svg
│   │   ├── cat-electronics.svg
│   │   ├── cat-jewelry.svg
│   │   ├── hero-showcase.svg
│   │   └── product-fallback.svg
│   └── icons/
│       └── logo.svg
│
├── .gitignore
└── README.md
```

---

## Local Installation & Running the Application

Because ShopSphere is a pure static frontend project, no build step or package installation is needed.

1. **Clone or download the repository**:
   ```bash
   git clone https://github.com/<your-username>/shopsphere.git
   cd shopsphere
   ```
2. **Start a local static server** (recommended so browser `fetch` and relative paths behave identically to production):
   - Using Python 3:
     ```bash
     python -m http.server 8080
     ```
   - Or using Node.js (`npx`):
     ```bash
     npx serve . -l 8080
     ```
3. **Open in your browser**:
   Visit `http://localhost:8080`

---

## Screenshots

> Add screenshots of your running storefront after local or deployed verification (for example in `assets/images/screenshots/`):
>
> - **Desktop Storefront & Hero Showcase** (`screenshots/desktop-home.png`)
> - **Filtered Catalog & Product Details Modal** (`screenshots/product-modal.png`)
> - **Slide-Out Shopping Cart & Simulated Checkout** (`screenshots/cart-checkout.png`)
> - **Mobile Responsive View** (`screenshots/mobile-view.png`)

---

## Deployment Instructions & GitHub Preparation

### 1. Prepare a Public GitHub Repository

```bash
cd shopsphere
git init
git add .
git commit -m "Initial commit: ShopSphere storefront and interactive cart"
git branch -M main
git remote add origin https://github.com/<your-username>/shopsphere.git
git push -u origin main
```

### 2. Deploy as a Static Site (No Backend Required)

- **Vercel**:
  1. Import the GitHub repository in the Vercel dashboard (or run `npx vercel` inside `shopsphere/`).
  2. Set **Framework Preset** to `Other` and leave the build command empty; set **Output Directory** to `.` (or root of `shopsphere/`).
  3. Deploy to receive your live HTTPS URL.
- **Netlify**:
  1. Connect your GitHub repository in Netlify (or drag-and-drop the `shopsphere/` folder into Netlify Drop).
  2. Leave the **Build command** empty and set **Publish directory** to `.` (where `index.html` resides).
- **GitHub Pages**:
  1. Push your `shopsphere/` contents to the repository root on the `main` branch.
  2. In GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)`**.
  3. Save and open the published `https://<your-username>.github.io/shopsphere/` URL.
