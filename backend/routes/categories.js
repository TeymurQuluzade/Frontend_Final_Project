const express = require('express');
const { protect, adminOnly, prisma } = require('../middleware/auth');

const router = express.Router();

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/categories - public
router.get('/', async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { id: 'asc' }
    });

    return res.json(categories);
  } catch (error) {
    return next(error);
  }
});

// POST /api/categories - protected, admin only
router.post('/', protect, adminOnly, async (req, res, next) => {
  const { name } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ message: 'Category name is required' });
  }

  const trimmed = name.trim();

  try {
    const existing = await prisma.category.findFirst({
      where: { name: { equals: trimmed, mode: 'insensitive' } }
    });

    if (existing) {
      return res.status(409).json({ message: 'Category already exists' });
    }

    const category = await prisma.category.create({
      data: { name: trimmed }
    });

    return res.status(201).json(category);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/categories/:id - protected, admin only
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid category id' });
  }

  try {
    const existing = await prisma.category.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Category not found' });
    }

    await prisma.category.delete({ where: { id } });

    return res.json({ message: 'Category deleted successfully', id });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
