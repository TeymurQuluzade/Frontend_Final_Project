const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');
const { AUTH_COOKIE_NAME } = require('../utils/authCookie');

const prisma = new PrismaClient();

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const [scheme, headerToken] = authorization ? authorization.split(' ') : [];

  // Prefer the httpOnly auth cookie; keep the Bearer header as a fallback
  // for non-browser clients and backwards compatibility.
  const token =
    (scheme === 'Bearer' && headerToken) ||
    (req.cookies ? req.cookies[AUTH_COOKIE_NAME] : undefined);

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, token required' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, invalid token' });
  }

  if (!payload || typeof payload !== 'object' || !Number.isInteger(payload.id)) {
    return res.status(401).json({ message: 'Not authorized, invalid token' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  return res.status(403).json({ message: 'Forbidden: admin access required' });
};

const shopOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === 'shop' || req.user.role === 'admin')) {
    return next();
  }

  return res.status(403).json({ message: 'Forbidden: shop or admin access required' });
};

module.exports = { protect, adminOnly, shopOrAdmin, prisma };
