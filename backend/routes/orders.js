const express = require('express');
const { protect, adminOnly, shopOrAdmin, prisma } = require('../middleware/auth');
const { sanitizeText } = require('../utils/security');
const { validateAndNormalizePhone } = require('../utils/phone');

const router = express.Router();

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_METHODS = ['card', 'wallet', 'cod'];
const FREE_SHIPPING_THRESHOLD = 75;
const SHIPPING_FEE = 9.99;
const PROMO_CODE = 'SAVE15';
const PROMO_RATE = 0.15;

const STATUS_NOTES = {
  pending: 'Order placed and awaiting processing',
  processing: 'Order is being prepared for shipment',
  shipped: 'Order has been shipped and is on the way',
  delivered: 'Order delivered successfully',
  cancelled: 'Order cancelled by admin'
};

const buildTrackingNumber = () => `SHP-${Date.now().toString().slice(-6)}`;

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const getStatusHistory = (value) => (Array.isArray(value) ? value : []);

const getItemProductId = (item) => {
  const raw = item && (item.productId ?? item.id);
  const id = Number(raw);

  return Number.isInteger(id) && id > 0 ? id : null;
};

const getItemProductIds = (items) => {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => getItemProductId(item))
    .filter((id) => id !== null);
};

const aggregateOrderQuantities = (items) => {
  const quantities = new Map();

  if (!Array.isArray(items)) {
    return quantities;
  }

  for (const item of items) {
    const productId = getItemProductId(item);
    const quantity = Number(item && item.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      continue;
    }

    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }

  return quantities;
};

const parseOrderQuantities = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'Items must be a non-empty array' };
  }

  const quantities = new Map();

  for (const item of items) {
    const productId = getItemProductId(item);
    const quantity = Number(item && item.quantity);

    if (!productId) {
      return { error: 'Each order item must include a valid productId' };
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return { error: 'Each order item must include a positive integer quantity' };
    }

    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }

  return { quantities };
};

const orderHasOwnedProduct = (order, ownedProductIds) => {
  if (!ownedProductIds.length) {
    return false;
  }

  const owned = new Set(ownedProductIds);
  return getItemProductIds(order.items).some((id) => owned.has(id));
};

const parseId = (value) => {
  const id = Number(value);

  return Number.isInteger(id) && id > 0 ? id : null;
};

const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const handleOrderError = (error, res, next) => {
  if (error && error.statusCode) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  return next(error);
};

const restoreStockForItems = async (tx, items) => {
  const quantities = aggregateOrderQuantities(items);

  for (const [productId, quantity] of quantities) {
    // updateMany is safe when a product was deleted in the meantime.
    await tx.product.updateMany({
      where: { id: productId },
      data: { stock: { increment: quantity } }
    });
  }
};

// POST /api/orders - protected
router.post('/', protect, async (req, res, next) => {
  if (req.user.role === 'shop') {
    return res.status(403).json({
      message: 'Shop accounts cannot place orders. Use a customer account to purchase items.'
    });
  }

  const {
    items,
    shippingAddress,
    shippingCity,
    shippingPhone,
    paymentMethod,
    promoCode
  } = req.body || {};
  const parsed = parseOrderQuantities(items);

  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  const normalizedPaymentMethod =
    typeof paymentMethod === 'string' ? paymentMethod.toLowerCase() : 'card';

  if (!PAYMENT_METHODS.includes(normalizedPaymentMethod)) {
    return res.status(400).json({
      message: `Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`
    });
  }

  const quantities = parsed.quantities;
  const productIds = [...quantities.keys()];
  const cleanShippingAddress = sanitizeText(shippingAddress, 300);
  const cleanShippingCity = sanitizeText(shippingCity, 120);
  let cleanShippingPhone = sanitizeText(shippingPhone, 40);

  if (cleanShippingPhone) {
    const phoneResult = validateAndNormalizePhone(cleanShippingPhone);

    if (!phoneResult.valid) {
      return res.status(400).json({ message: phoneResult.error });
    }

    cleanShippingPhone = phoneResult.formatted;
  }
  const normalizedPromo =
    typeof promoCode === 'string' ? promoCode.trim().toUpperCase() : '';

  try {
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        title: true,
        price: true,
        image: true,
        stock: true
      }
    });
    const productsById = new Map(products.map((product) => [product.id, product]));

    for (const productId of productIds) {
      if (!productsById.has(productId)) {
        return res.status(400).json({
          message: 'One or more products in your cart no longer exist'
        });
      }
    }

    for (const [productId, quantity] of quantities) {
      const product = productsById.get(productId);

      if (product.stock < quantity) {
        return res.status(400).json({
          message:
            product.stock === 0
              ? `${product.title} is out of stock`
              : `Only ${product.stock} of ${product.title} left in stock`
        });
      }
    }

    const orderItems = productIds.map((productId) => {
      const product = productsById.get(productId);

      return {
        productId,
        title: product.title,
        price: product.price,
        quantity: quantities.get(productId),
        image: product.image
      };
    });

    const subtotal = roundMoney(
      orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      )
    );
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const discount =
      normalizedPromo === PROMO_CODE ? roundMoney(subtotal * PROMO_RATE) : 0;
    const totalAmount = roundMoney(
      Math.max(0, subtotal + shipping - discount)
    );

    const order = await prisma.$transaction(async (tx) => {
      for (const item of orderItems) {
        const reserved = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity }
          },
          data: { stock: { decrement: item.quantity } }
        });

        if (reserved.count !== 1) {
          throw httpError(
            400,
            `Insufficient stock for ${item.title}. Please refresh your cart.`
          );
        }
      }

      return tx.order.create({
        data: {
          userId: req.user.id,
          items: orderItems,
          totalAmount,
          trackingNumber: buildTrackingNumber(),
          shippingAddress: cleanShippingAddress || null,
          shippingCity: cleanShippingCity || null,
          shippingPhone: cleanShippingPhone || null,
          paymentMethod: normalizedPaymentMethod,
          paymentStatus:
            normalizedPaymentMethod === 'cod' ? 'pending_cod' : 'paid',
          statusHistory: [
            {
              status: 'pending',
              timestamp: new Date().toISOString(),
              note: 'Order placed and payment verified'
            }
          ]
        }
      });
    });

    return res.status(201).json(order);
  } catch (error) {
    return handleOrderError(error, res, next);
  }
});

// GET /api/orders/my - protected
router.get('/my', protect, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

// GET /api/orders - protected, admin only
router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

// GET /api/orders/shop - protected, shop or admin
router.get('/shop', protect, shopOrAdmin, async (req, res, next) => {
  try {
    const ownedProducts =
      req.user.role === 'admin'
        ? []
        : await prisma.product.findMany({
            where: { ownerId: req.user.id },
            select: { id: true }
          });

    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    if (req.user.role === 'admin') {
      return res.json(orders);
    }

    const ownedProductIds = ownedProducts.map((product) => product.id);

    return res.json(
      orders.filter((order) => orderHasOwnedProduct(order, ownedProductIds))
    );
  } catch (error) {
    return next(error);
  }
});

// PUT /api/orders/:id/cancel - protected
router.put('/:id/cancel', protect, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid order id' });
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id } });

      if (!existing) {
        throw httpError(404, 'Order not found');
      }

      if (existing.userId !== req.user.id) {
        throw httpError(403, 'Forbidden: you can only cancel your own orders');
      }

      if (existing.status !== 'pending') {
        throw httpError(400, 'Only pending orders can be cancelled');
      }

      const history = getStatusHistory(existing.statusHistory);
      const updated = await tx.order.updateMany({
        where: { id, status: existing.status },
        data: {
          status: 'cancelled',
          statusHistory: [
            ...history,
            {
              status: 'cancelled',
              timestamp: new Date().toISOString(),
              note: 'Order cancelled by customer'
            }
          ],
          ...(existing.paymentStatus === 'paid'
            ? { paymentStatus: 'refunded' }
            : {})
        }
      });

      if (updated.count !== 1) {
        throw httpError(409, 'Order status changed. Please refresh and try again.');
      }

      await restoreStockForItems(tx, existing.items);

      return tx.order.findUnique({ where: { id } });
    });

    return res.json(order);
  } catch (error) {
    return handleOrderError(error, res, next);
  }
});

// PUT /api/orders/:id/status - protected, shop owner or admin
router.put('/:id/status', protect, shopOrAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  const { status, note } = req.body || {};

  if (!id) {
    return res.status(400).json({ message: 'Invalid order id' });
  }

  if (typeof status !== 'string' || !ORDER_STATUSES.includes(status.toLowerCase())) {
    return res.status(400).json({
      message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`
    });
  }

  const normalizedStatus = status.toLowerCase();

  try {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id } });

      if (!existing) {
        throw httpError(404, 'Order not found');
      }

      if (req.user.role !== 'admin') {
        const ownedProducts = await tx.product.findMany({
          where: { ownerId: req.user.id },
          select: { id: true }
        });
        const ownedProductIds = ownedProducts.map((product) => product.id);

        if (!orderHasOwnedProduct(existing, ownedProductIds)) {
          throw httpError(
            403,
            'Forbidden: this order does not include any of your products'
          );
        }
      }

      if (existing.status === 'cancelled' && normalizedStatus !== 'cancelled') {
        throw httpError(400, 'Cancelled orders cannot be reopened');
      }

      const history = getStatusHistory(existing.statusHistory);
      const cleanNote = sanitizeText(note, 300);
      const statusNote = cleanNote || STATUS_NOTES[normalizedStatus];
      const shouldRestoreStock =
        normalizedStatus === 'cancelled' && existing.status !== 'cancelled';

      const updated = await tx.order.updateMany({
        where: { id, status: existing.status },
        data: {
          status: normalizedStatus,
          statusHistory:
            normalizedStatus === existing.status
              ? history
              : [
                  ...history,
                  {
                    status: normalizedStatus,
                    timestamp: new Date().toISOString(),
                    note: statusNote
                  }
                ],
          ...(normalizedStatus === 'delivered' &&
          existing.paymentMethod === 'cod'
            ? { paymentStatus: 'paid' }
            : {})
        }
      });

      if (updated.count !== 1) {
        throw httpError(409, 'Order status changed. Please refresh and try again.');
      }

      if (shouldRestoreStock) {
        await restoreStockForItems(tx, existing.items);
      }

      return tx.order.findUnique({ where: { id } });
    });

    return res.json(order);
  } catch (error) {
    return handleOrderError(error, res, next);
  }
});

module.exports = router;
