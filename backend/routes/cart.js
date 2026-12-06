const express = require('express');
const { protect, prisma } = require('../middleware/auth');

const router = express.Router();

// GET /api/cart - protected, returns the current user's saved cart
router.get('/', protect, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { cart: true }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({ items: Array.isArray(user.cart) ? user.cart : [] });
  } catch (error) {
    return next(error);
  }
});

// PUT /api/cart - protected, replaces the current user's saved cart
router.put('/', protect, async (req, res, next) => {
  const { items } = req.body || {};

  if (!Array.isArray(items)) {
    return res.status(400).json({ message: 'Items must be an array' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { cart: items },
      select: { cart: true }
    });

    return res.json({ items: Array.isArray(user.cart) ? user.cart : [] });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
