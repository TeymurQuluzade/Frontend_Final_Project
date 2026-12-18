const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { protect, prisma } = require('../middleware/auth');
const { AUTH_COOKIE_NAME } = require('../utils/authCookie');
const {
  sanitizeText,
  isStrongPassword,
  sanitizeUser
} = require('../utils/security');
const { validateAndNormalizePhone } = require('../utils/phone');

const router = express.Router();

const isProd = process.env.NODE_ENV === 'production';

// Cross-origin cookies (Vercel frontend <-> Render backend) require
// SameSite=None together with Secure in production; locally we fall back
// to Lax on plain HTTP so the cookie is still sent by the browser.
const cookieOptions = {
  httpOnly: true,
  sameSite: isProd ? 'none' : 'lax',
  secure: isProd,
  path: '/'
};

const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  avatar: true,
  bio: true,
  wishlist: true,
  savedAddresses: true,
  savedCards: true,
  createdAt: true
};

const createToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

router.post('/register', async (req, res, next) => {
  const { name, email, password, role } = req.body || {};
  const cleanName = sanitizeText(name, 120);
  const cleanEmail = sanitizeText(email, 254).toLowerCase();

  if (!cleanName || !cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
    return res.status(400).json({ message: 'A valid name and email are required' });
  }

  if (!isStrongPassword(password)) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and include a letter and a number'
    });
  }

  const requestedRole = role === undefined || role === null ? 'user' : role;

  if (requestedRole !== 'user' && requestedRole !== 'shop') {
    return res
      .status(400)
      .json({ message: "Role must be either 'user' or 'shop'" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        role: requestedRole
      },
      select: publicUser
    });
    const safeUser = sanitizeUser(user);

    res.cookie(AUTH_COOKIE_NAME, createToken(safeUser), {
      ...cookieOptions,
      maxAge: AUTH_COOKIE_MAX_AGE_MS
    });

    return res.status(201).json({ user: safeUser });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  const { email, password } = req.body || {};
  const cleanEmail = sanitizeText(email, 254).toLowerCase();

  if (!cleanEmail || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const userWithPassword = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      select: { ...publicUser, password: true }
    });

    if (
      !userWithPassword ||
      !(await bcrypt.compare(password, userWithPassword.password))
    ) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const { password: omittedPassword, ...user } = userWithPassword;
    const safeUser = sanitizeUser(user);
    res.cookie(AUTH_COOKIE_NAME, createToken(safeUser), {
      ...cookieOptions,
      maxAge: AUTH_COOKIE_MAX_AGE_MS
    });

    return res.json({ user: safeUser });
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
  return res.json({ message: 'Logged out' });
});

router.get('/me', protect, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: publicUser
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json(sanitizeUser(user));
  } catch (error) {
    return next(error);
  }
});

// PUT /api/auth/profile - update the current user's profile (role is never changed)
router.put('/profile', protect, async (req, res, next) => {
  const { name, email, phone, avatar, bio } = req.body || {};
  const data = {};

  if (name !== undefined) {
    const cleanName = sanitizeText(name, 120);

    if (!cleanName) {
      return res.status(400).json({ message: 'Name cannot be empty' });
    }

    data.name = cleanName;
  }

  if (email !== undefined) {
    const cleanEmail = sanitizeText(email, 254).toLowerCase();

    if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    data.email = cleanEmail;
  }

  if (phone !== undefined) {
    if (phone === null || String(phone).trim() === '') {
      data.phone = null;
    } else {
      const phoneResult = validateAndNormalizePhone(phone);

      if (!phoneResult.valid) {
        return res.status(400).json({ message: phoneResult.error });
      }

      data.phone = phoneResult.formatted;
    }
  }

  if (avatar !== undefined) {
    data.avatar =
      avatar === null ? null : sanitizeText(String(avatar), 2048) || null;
  }

  if (bio !== undefined) {
    data.bio = bio === null ? null : sanitizeText(String(bio), 1000) || null;
  }

  try {
    if (data.email) {
      const existing = await prisma.user.findFirst({
        where: {
          email: { equals: data.email, mode: 'insensitive' },
          id: { not: req.user.id }
        },
        select: { id: true }
      });

      if (existing) {
        return res
          .status(409)
          .json({ message: 'An account with this email already exists' });
      }
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: publicUser
    });

    return res.json(sanitizeUser(user));
  } catch (error) {
    if (error.code === 'P2002') {
      return res
        .status(409)
        .json({ message: 'An account with this email already exists' });
    }

    return next(error);
  }
});

// PUT /api/auth/password - change the current user's password
router.put('/password', protect, async (req, res, next) => {
  const { currentPassword, newPassword } = req.body || {};

  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ message: 'Current password is required' });
  }

  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and include a letter and a number'
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, password: true }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const matches = await bcrypt.compare(currentPassword, user.password);

    if (!matches) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/auth/account - permanently delete the current user's account
router.delete('/account', protect, async (req, res, next) => {
  const { password } = req.body || {};

  if (req.user.role === 'admin') {
    return res.status(403).json({ message: 'Admin accounts cannot be deleted' });
  }

  if (typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Password is required to delete your account' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, password: true }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const matches = await bcrypt.compare(password, user.password);

    if (!matches) {
      return res.status(400).json({ message: 'Password is incorrect' });
    }

    await prisma.$transaction([
      prisma.order.deleteMany({ where: { userId: user.id } }),
      prisma.user.delete({ where: { id: user.id } })
    ]);

    res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);

    return res.json({ message: 'Account deleted' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
