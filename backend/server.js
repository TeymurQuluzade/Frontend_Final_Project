require('dotenv').config();

const cookieParser = require('cookie-parser');
const cors = require('cors');
const express = require('express');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { prisma } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');
const contactRoutes = require('./routes/contact');
const reviewRoutes = require('./routes/reviews');
const cartRoutes = require('./routes/cart');
const categoryRoutes = require('./routes/categories');
const profileRoutes = require('./routes/profile');

const DEFAULT_CATEGORIES = [
  'Electronics',
  'Clothing',
  'Accessories',
  'Home & Living',
  'Sports & Fitness',
  'Books & Stationery'
];

const app = express();
app.set('trust proxy', 1);

const CLIENT_URL = (process.env.CLIENT_URL || '').trim().replace(/\/$/, '');

const configuredOrigins = (
  process.env.CLIENT_ORIGIN ||
  process.env.FRONTEND_URL ||
  ''
)
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

if (CLIENT_URL) {
  configuredOrigins.push(
    ...CLIENT_URL.split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean)
  );
}

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  CLIENT_URL,
  ...configuredOrigins
]);

const isLocalDevOrigin = (origin) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

const isAllowedOrigin = (value) => {
  if (typeof value !== 'string' || !value) {
    return false;
  }

  try {
    const { origin } = new URL(value);

    return (
      allowedOrigins.has(origin) ||
      (process.env.NODE_ENV !== 'production' && isLocalDevOrigin(origin))
    );
  } catch {
    return false;
  }
};

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests (no Origin header), plus
      // any localhost port during development (Vite may pick 5174, etc.).
      if (!origin || isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

const limiterMessage = {
  message: 'Too many requests, please try again later.'
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts, please try again later.'
  }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: limiterMessage
});

app.use('/api', apiLimiter);

// CSRF guard for cookie-authenticated state changes. Browser clients send the
// X-Requested-With header; non-browser clients must send an allowed Origin.
const stateChangingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

app.use('/api', (req, res, next) => {
  if (!stateChangingMethods.has(req.method)) {
    return next();
  }

  if (req.get('x-requested-with') === 'XMLHttpRequest') {
    return next();
  }

  const candidate = req.get('origin') || req.get('referer');

  if (candidate && isAllowedOrigin(candidate)) {
    return next();
  }

  return res.status(403).json({
    message: 'Request blocked by CSRF protection'
  });
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/profile', profileRoutes);

app.get('/', (req, res) => {
  return res.send('Backend is running!');
});

app.use((req, res) => {
  return res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  return res.status(500).json({ message: 'Internal server error' });
});

const ensureDefaultCategories = async () => {
  for (const name of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }
};

const port = process.env.PORT || 5000;

const start = async () => {
  try {
    await ensureDefaultCategories();
  } catch (error) {
    console.error('Failed to ensure default categories:', error);
  }

  app.listen(port, () => {
    console.log(`Backend is running on port ${port}`);
  });
};

start();
