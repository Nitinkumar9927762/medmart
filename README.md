# 💊 MedMart — Production-Grade Healthcare E-Commerce Platform

A full-stack, scalable e-commerce platform for medicines and healthcare products, built for B2B + B2C + Admin use cases.

## 🏗️ Architecture

```
medmart/
├── backend/                    # Node.js + Express API
│   ├── config/                 # DB, Cloudinary, Razorpay configs
│   ├── controllers/            # Business logic (auth, product, order, payment, admin)
│   ├── middleware/             # Auth (JWT), error handler
│   ├── models/                 # Mongoose schemas (User, Product, Order, Cart, etc.)
│   ├── routes/                 # Express route files
│   ├── utils/                  # Email, JWT, API features
│   └── server.js               # App entry point
│
└── frontend/                   # Next.js 14 App Router
    └── src/
        ├── app/                # Pages (Next.js App Router)
        │   ├── page.jsx        # Homepage
        │   ├── products/       # Product listing + detail
        │   ├── cart/           # Shopping cart
        │   ├── checkout/       # Checkout + Razorpay
        │   ├── orders/         # Order history + tracking
        │   ├── (auth)/         # Login + Register
        │   ├── admin/          # Admin panel (dashboard, orders, products, users)
        │   ├── dashboard/      # User dashboard
        │   ├── wishlist/       # Wishlist
        │   └── b2b/            # B2B portal
        ├── components/
        │   ├── ui/             # Button, Input, Badge, Skeleton, StarRating, etc.
        │   ├── layout/         # Navbar, Footer
        │   ├── products/       # ProductCard, ReviewSection
        │   ├── cart/           # Cart components
        │   ├── admin/          # Admin components
        │   └── common/         # Providers
        ├── store/              # Redux Toolkit (auth, cart, wishlist, ui slices)
        ├── hooks/              # useDebounce, useProducts, useRazorpay, useWishlist
        ├── services/           # API service layer (axios wrappers)
        └── lib/                # Axios instance with interceptors
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18
- MongoDB Atlas account (free tier works)
- Cloudinary account (free tier)
- Razorpay account (test mode)
- Gmail account (for SMTP)

### 1. Clone the Repository
```bash
git clone https://github.com/your-org/medmart.git
cd medmart
```

### 2. Backend Setup
```bash
cd backend
npm install

# Copy and fill environment variables
cp .env.example .env
nano .env
```

**Fill in these required values:**
```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/medmart
JWT_SECRET=your_32_char_minimum_secret_key_here
CLOUDINARY_CLOUD_NAME=xxx
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=xxx
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=your@gmail.com
SMTP_PASSWORD=your_app_password  # Gmail App Password, NOT your main password
```

```bash
npm run dev  # Starts on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install

cp .env.local.example .env.local
```

**Fill in:**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_RAZORPAY_KEY=rzp_test_xxx  # Same as backend key ID
```

```bash
npm run dev  # Starts on http://localhost:3000
```

### 4. Seed Initial Data (Optional)
```bash
cd backend
node scripts/seed.js  # Creates admin user + sample products/categories
```

Default admin credentials after seeding:
- Email: `admin@medmart.in`
- Password: `Admin@12345`

---

## 🗄️ MongoDB Atlas Setup

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) → Create free M0 cluster
2. Create a database user with `readWrite` permissions
3. Whitelist IP: `0.0.0.0/0` (or your server's IP for production)
4. Get connection string from **Connect → Drivers → Node.js**
5. Paste into `MONGODB_URI` in `.env`

---

## ☁️ Cloudinary Setup

1. Sign up at [cloudinary.com](https://cloudinary.com)
2. Dashboard → Copy: Cloud Name, API Key, API Secret
3. Paste into `CLOUDINARY_*` vars in `.env`

---

## 💳 Razorpay Integration Setup

### Test Mode (Development)
1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com)
2. Go to **Settings → API Keys** → Generate Test Key
3. Copy **Key ID** → `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY`
4. Copy **Key Secret** → `RAZORPAY_KEY_SECRET`

### Webhook (for production)
1. Razorpay Dashboard → **Webhooks** → Add Webhook
2. URL: `https://your-api.onrender.com/api/v1/payment/webhook`
3. Events: `payment.captured`, `payment.failed`
4. Secret: any strong secret (save it for signature verification)

### Payment Flow
```
User → Checkout → createOrder (backend) → createRazorpayOrder (backend) 
→ Razorpay Checkout JS (frontend) → handler: verifyPayment (backend) 
→ HMAC signature verified → Order marked paid → Email sent
```

---

## 📧 Gmail SMTP Setup

1. Go to Google Account → Security → 2-Step Verification → App Passwords
2. Generate an app password for "Mail"
3. Use this as `SMTP_PASSWORD` (NOT your Google account password)

---

## 🌐 Deployment

### Frontend → Vercel (Recommended)
```bash
cd frontend
npm i -g vercel
vercel login
vercel --prod
```

Set environment variables in Vercel Dashboard → Project → Settings → Environment Variables:
```
NEXT_PUBLIC_API_URL=https://your-api.onrender.com/api/v1
NEXT_PUBLIC_RAZORPAY_KEY=rzp_live_xxx  # Live key for production
```

### Backend → Render
1. Push code to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repository
4. Settings:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Node version: 18
5. Add all environment variables from `.env`
6. Set `NODE_ENV=production`
7. Enable **Auto Deploy** on push

### Database → MongoDB Atlas
- Already set up above
- For production: use M10+ cluster for better performance
- Enable **Atlas Search** for full-text product search

---

## 🔑 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login |
| GET  | `/api/v1/auth/me` | Get current user |
| POST | `/api/v1/auth/send-otp` | Send OTP to email |
| POST | `/api/v1/auth/verify-otp` | Verify OTP |
| POST | `/api/v1/auth/forgot-password` | Send password reset email |
| PUT  | `/api/v1/auth/reset-password` | Reset with token |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/v1/products` | Get products (filters, search, sort, page) |
| GET  | `/api/v1/products/featured` | Homepage featured products |
| GET  | `/api/v1/products/:slug` | Single product |
| POST | `/api/v1/products` | Create (Admin) |
| PUT  | `/api/v1/products/:id` | Update (Admin) |
| DELETE | `/api/v1/products/:id` | Delete (Admin) |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/orders` | Create order from cart |
| GET  | `/api/v1/orders/my-orders` | User's orders |
| GET  | `/api/v1/orders/:id` | Single order |
| GET  | `/api/v1/orders/track/:trackingId` | Public tracking |
| PUT  | `/api/v1/orders/:id/cancel` | Cancel order |
| PUT  | `/api/v1/orders/:id/status` | Update status (Admin) |

### Payment
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/payment/create-order` | Create Razorpay order |
| POST | `/api/v1/payment/verify` | Verify payment signature |
| POST | `/api/v1/payment/webhook` | Razorpay webhook |

---

## 🎭 User Roles

| Role | Access |
|------|--------|
| `customer` | Shop, cart, orders, wishlist, reviews |
| `b2b` | All customer + bulk pricing dashboard (requires admin approval) |
| `admin` | All + product/order/user management, analytics |
| `super_admin` | All admin + system settings, admin management |

---

## 🔒 Security Features

- **JWT** with HttpOnly cookies + Authorization header support
- **Bcrypt** password hashing (12 rounds)
- **Rate limiting**: 100 req/15min general, 20 req/15min for auth
- **Helmet.js** security headers
- **MongoDB sanitization** against NoSQL injection
- **XSS-clean** middleware
- **Razorpay HMAC** signature verification
- **Input validation** on all endpoints
- **Role-based access control** on all protected routes

---

## 📦 Key Dependencies

### Backend
| Package | Purpose |
|---------|---------|
| `express` | Web framework |
| `mongoose` | MongoDB ODM |
| `jsonwebtoken` | JWT auth |
| `bcryptjs` | Password hashing |
| `razorpay` | Payment gateway |
| `cloudinary` | Image hosting |
| `nodemailer` | Email sending |
| `helmet` | Security headers |
| `express-rate-limit` | Rate limiting |
| `joi` | Validation |

### Frontend
| Package | Purpose |
|---------|---------|
| `next` | React framework with SSR |
| `@reduxjs/toolkit` | State management |
| `framer-motion` | Animations |
| `tailwindcss` | Styling |
| `recharts` | Admin charts |
| `react-hot-toast` | Notifications |
| `axios` | HTTP client |
| `lucide-react` | Icons |

---

## 🌟 Feature Checklist

- [x] Multi-role auth (Customer / B2B / Admin) with JWT
- [x] OTP verification via email
- [x] Password reset flow
- [x] Product CRUD with Cloudinary image upload
- [x] Advanced search with debounce + full-text index
- [x] Filter by category, price, rating, brand, prescription
- [x] Shopping cart (persistent in DB)
- [x] Coupon/discount system
- [x] Razorpay payment integration with signature verification
- [x] Order creation with stock validation
- [x] Order tracking with timeline events
- [x] Wishlist system
- [x] Product reviews + ratings (auto-update product avg)
- [x] Admin dashboard with charts (recharts)
- [x] Admin order management (status updates)
- [x] B2B bulk pricing tiers
- [x] Email notifications (order confirm, OTP, password reset)
- [x] Dark/light theme
- [x] Fully responsive design
- [x] Skeleton loaders
- [x] Rate limiting + security middleware
- [x] SEO-friendly (Next.js SSR + metadata API)

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

Built with ❤️ for India's healthcare ecosystem.
