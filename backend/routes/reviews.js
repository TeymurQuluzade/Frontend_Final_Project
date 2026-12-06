const express = require('express');
const { protect, shopOrAdmin, prisma } = require('../middleware/auth');
const { sanitizeText } = require('../utils/security');

const router = express.Router();

const reviewUserSelect = {
  id: true,
  name: true
};

const parseId = (value) => {
  const id = Number(value);

  return Number.isInteger(id) && id > 0 ? id : null;
};

const parseHelpfulUserIds = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => Number(entry))
    .filter((entry) => Number.isInteger(entry));
};

const getPurchasedUserIds = async (productId) => {
  const orders = await prisma.order.findMany({
    where: { status: { not: 'cancelled' } },
    select: { userId: true, items: true }
  });
  const purchasedUserIds = new Set();

  for (const order of orders) {
    if (!Array.isArray(order.items)) {
      continue;
    }

    const includesProduct = order.items.some((item) => {
      const itemProductId = Number(item && (item.productId ?? item.id));
      return itemProductId === productId;
    });

    if (includesProduct) {
      purchasedUserIds.add(order.userId);
    }
  }

  return purchasedUserIds;
};

const attachReviewMeta = (review, purchasedUserIds) => {
  const helpfulUserIds = parseHelpfulUserIds(review.helpfulUserIds);

  return {
    ...review,
    verifiedPurchase: purchasedUserIds.has(review.userId),
    helpfulUserIds,
    helpfulCount: helpfulUserIds.length
  };
};

// GET /api/reviews/product/:productId - public
router.get('/product/:productId', async (req, res, next) => {
  const productId = parseId(req.params.productId);

  if (!productId) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  try {
    const [reviews, purchasedUserIds] = await Promise.all([
      prisma.review.findMany({
        where: { productId },
        include: {
          user: { select: reviewUserSelect }
        },
        orderBy: { createdAt: 'desc' }
      }),
      getPurchasedUserIds(productId)
    ]);

    return res.json(
      reviews.map((review) => attachReviewMeta(review, purchasedUserIds))
    );
  } catch (error) {
    return next(error);
  }
});

// POST /api/reviews/product/:productId - protected
router.post('/product/:productId', protect, async (req, res, next) => {
  const productId = parseId(req.params.productId);
  const { rating, comment } = req.body || {};

  if (!productId) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  const numericRating = Number(rating);

  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    return res.status(400).json({
      message: 'Rating must be an integer between 1 and 5'
    });
  }

  const cleanComment = sanitizeText(comment || '', 1500);

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true }
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existing = await prisma.review.findFirst({
      where: {
        productId,
        userId: req.user.id
      }
    });

    const reviewData = {
      rating: numericRating,
      comment: cleanComment
    };

    const review = existing
      ? await prisma.review.update({
          where: { id: existing.id },
          data: reviewData,
          include: {
            user: { select: reviewUserSelect }
          }
        })
      : await prisma.review.create({
          data: {
            ...reviewData,
            productId,
            userId: req.user.id
          },
          include: {
            user: { select: reviewUserSelect }
          }
        });

    const purchasedUserIds = await getPurchasedUserIds(productId);

    return res
      .status(201)
      .json(attachReviewMeta(review, purchasedUserIds));
  } catch (error) {
    return next(error);
  }
});

// POST /api/reviews/:id/helpful - protected
router.post('/:id/helpful', protect, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid review id' });
  }

  try {
    const review = await prisma.review.findUnique({
      where: { id },
      select: { id: true, helpfulUserIds: true }
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const helpfulUserIds = parseHelpfulUserIds(review.helpfulUserIds);
    const hasVoted = helpfulUserIds.includes(req.user.id);
    const nextHelpfulUserIds = hasVoted
      ? helpfulUserIds.filter((userId) => userId !== req.user.id)
      : [...helpfulUserIds, req.user.id];

    const updated = await prisma.review.update({
      where: { id },
      data: { helpfulUserIds: nextHelpfulUserIds },
      select: { id: true, helpfulUserIds: true }
    });
    const nextIds = parseHelpfulUserIds(updated.helpfulUserIds);

    return res.json({
      id: updated.id,
      helpfulCount: nextIds.length,
      helpfulUserIds: nextIds
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/reviews/shop/my - protected, shop or admin
router.get('/shop/my', protect, shopOrAdmin, async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where:
        req.user.role === 'admin'
          ? undefined
          : { product: { ownerId: req.user.id } },
      include: {
        user: { select: reviewUserSelect },
        product: { select: { id: true, title: true, image: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json(reviews);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/reviews/:id/reply - protected, shop owner or admin
router.put('/:id/reply', protect, shopOrAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  const { reply } = req.body || {};

  if (!id) {
    return res.status(400).json({ message: 'Invalid review id' });
  }

  const cleanReply = sanitizeText(reply, 1500);

  if (!cleanReply) {
    return res.status(400).json({ message: 'Reply is required' });
  }

  try {
    const review = await prisma.review.findUnique({
      where: { id },
      include: {
        product: { select: { ownerId: true } }
      }
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (
      req.user.role !== 'admin' &&
      review.product.ownerId !== req.user.id
    ) {
      return res.status(403).json({
        message: 'Forbidden: you can only reply to reviews on your own products'
      });
    }

    const updated = await prisma.review.update({
      where: { id },
      data: {
        ownerReply: cleanReply,
        repliedAt: new Date()
      },
      include: {
        user: { select: reviewUserSelect }
      }
    });

    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/reviews/:id - protected
router.delete('/:id', protect, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid review id' });
  }

  try {
    const review = await prisma.review.findUnique({ where: { id } });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (review.userId !== req.user.id && req.user.role !== 'admin') {
      return res
        .status(403)
        .json({ message: 'Forbidden: you can only delete your own reviews' });
    }

    await prisma.review.delete({ where: { id } });

    return res.json({ message: 'Review deleted successfully', id });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
