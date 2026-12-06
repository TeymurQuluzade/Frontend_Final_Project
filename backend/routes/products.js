const express = require('express');
const { protect, shopOrAdmin, prisma } = require('../middleware/auth');
const { sanitizeText } = require('../utils/security');

const router = express.Router();

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const validateProductInput = (body, { partial = false } = {}) => {
  const data = {};

  if (body.title !== undefined || !partial) {
    const title = sanitizeText(body.title, 150);

    if (!title) {
      return { error: 'Title is required' };
    }
    data.title = title;
  }

  if (body.description !== undefined || !partial) {
    const description = sanitizeText(body.description, 5000);

    if (!description) {
      return { error: 'Description is required' };
    }
    data.description = description;
  }

  if (body.price !== undefined || !partial) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      return { error: 'Price must be a valid non-negative number' };
    }
    data.price = price;
  }

  if (body.category !== undefined || !partial) {
    const category = sanitizeText(body.category, 80);

    if (!category) {
      return { error: 'Category is required' };
    }
    data.category = category;
  }

  if (body.image !== undefined || !partial) {
    const image = sanitizeText(body.image, 2048);

    if (!image) {
      return { error: 'Image URL is required' };
    }
    data.image = image;
  }

  if (body.stock !== undefined) {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      return { error: 'Stock must be a valid non-negative integer' };
    }
    data.stock = stock;
  }

  return { data };
};

const parseNumber = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const resolveOrderBy = (sort) => {
  switch (sort) {
    case 'price_asc':
      return { price: 'asc' };
    case 'price_desc':
      return { price: 'desc' };
    default:
      return { id: 'desc' };
  }
};

const attachRating = (product) => {
  const reviews = product.reviews ?? [];
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Math.round(
          (reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviewCount) *
            10
        ) / 10
      : 0;

  return { ...product, averageRating, reviewCount };
};

// GET /api/products - public
router.get('/', async (req, res, next) => {
  const { category, search, minPrice, maxPrice, inStock, sort } = req.query;
  const where = {};
  const cleanCategory = sanitizeText(category, 80);
  const cleanSearch = sanitizeText(search, 120);

  if (cleanCategory && cleanCategory.toLowerCase() !== 'all') {
    where.category = { equals: cleanCategory, mode: 'insensitive' };
  }

  if (cleanSearch) {
    where.OR = [
      { title: { contains: cleanSearch, mode: 'insensitive' } },
      { description: { contains: cleanSearch, mode: 'insensitive' } }
    ];
  }

  const min = parseNumber(minPrice);
  const max = parseNumber(maxPrice);

  if (min !== null || max !== null) {
    where.price = {};

    if (min !== null) {
      where.price.gte = min;
    }

    if (max !== null) {
      where.price.lte = max;
    }
  }

  if (inStock === 'true') {
    where.stock = { gt: 0 };
  }

  const orderBy = resolveOrderBy(typeof sort === 'string' ? sort : undefined);

  try {
    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        owner: { select: { id: true, name: true } },
        reviews: { select: { rating: true } }
      }
    });

    return res.json(products.map(attachRating));
  } catch (error) {
    return next(error);
  }
});

// GET /api/products/:id - public
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        reviews: { select: { rating: true } }
      }
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json(attachRating(product));
  } catch (error) {
    return next(error);
  }
});

// POST /api/products - protected, shop or admin
router.post('/', protect, shopOrAdmin, async (req, res, next) => {
  const { data, error } = validateProductInput(req.body || {});

  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const product = await prisma.product.create({
      data: { ...data, ownerId: req.user.id },
      include: {
        owner: { select: { id: true, name: true } }
      }
    });
    return res.status(201).json(product);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/products/:id - protected, shop owner or admin
router.put('/:id', protect, shopOrAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  const { data, error } = validateProductInput(req.body || {}, { partial: true });

  if (error) {
    return res.status(400).json({ message: error });
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: 'No fields to update' });
  }

  try {
    const existing = await prisma.product.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.user.role !== 'admin' && existing.ownerId !== req.user.id) {
      return res.status(403).json({
        message: 'Forbidden: you can only edit your own products'
      });
    }

    const product = await prisma.product.update({
      where: { id },
      data,
      include: {
        owner: { select: { id: true, name: true } }
      }
    });
    return res.json(product);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/products/:id - protected, shop owner or admin
router.delete('/:id', protect, shopOrAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  try {
    const existing = await prisma.product.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.user.role !== 'admin' && existing.ownerId !== req.user.id) {
      return res.status(403).json({
        message: 'Forbidden: you can only delete your own products'
      });
    }

    await prisma.product.delete({ where: { id } });
    return res.json({ message: 'Product deleted successfully', id });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
