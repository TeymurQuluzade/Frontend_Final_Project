const express = require('express');
const { protect, prisma } = require('../middleware/auth');
const { sanitizeText, normalizeWishlist } = require('../utils/security');
const { validateAndNormalizePhone } = require('../utils/phone');

const router = express.Router();

const asArray = (value) => (Array.isArray(value) ? value : []);

const getStoredLists = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { savedAddresses: true, savedCards: true }
  });

  return user || { savedAddresses: [], savedCards: [] };
};

const saveAddresses = async (userId, addresses) =>
  prisma.user.update({
    where: { id: userId },
    data: { savedAddresses: addresses },
    select: { savedAddresses: true }
  });

const saveCards = async (userId, cards) =>
  prisma.user.update({
    where: { id: userId },
    data: { savedCards: cards },
    select: { savedCards: true }
  });

const applyDefault = (list, targetId, makeDefault) =>
  list.map((entry) => {
    if (entry.id === targetId) {
      return { ...entry, isDefault: makeDefault };
    }

    return makeDefault ? { ...entry, isDefault: false } : entry;
  });

// Clears the default flag from a target while keeping a sensible default.
const clearDefault = (list, targetId) => {
  const target = list.find((entry) => entry.id === targetId);
  let next = list.map((entry) =>
    entry.id === targetId ? { ...entry, isDefault: false } : entry
  );

  if (target && target.isDefault) {
    const fallback = next.find((entry) => entry.id !== targetId);

    if (fallback) {
      return next.map((entry) => ({
        ...entry,
        isDefault: entry.id === fallback.id
      }));
    }

    return next.map((entry) => ({
      ...entry,
      isDefault: entry.id === targetId
    }));
  }

  if (!next.some((entry) => entry.isDefault) && next.length > 0) {
    next = next.map((entry, index) => ({ ...entry, isDefault: index === 0 }));
  }

  return next;
};

// ---------------------------------------------------------------------------
// Saved addresses
// ---------------------------------------------------------------------------

// POST /api/profile/addresses
router.post('/addresses', protect, async (req, res, next) => {
  const {
    label,
    fullName,
    phone,
    street,
    city,
    postalCode,
    country,
    isDefault
  } = req.body || {};

  const clean = {
    label: sanitizeText(label, 60),
    fullName: sanitizeText(fullName, 120),
    phone: sanitizeText(phone, 40),
    street: sanitizeText(street, 200),
    city: sanitizeText(city, 100),
    postalCode: sanitizeText(postalCode, 20),
    country: sanitizeText(country, 100)
  };

  const missing = Object.entries(clean).filter(([, value]) => !value);

  if (missing.length > 0) {
    return res.status(400).json({
      message: `Missing or invalid fields: ${missing
        .map(([field]) => field)
        .join(', ')}`
    });
  }

  const phoneResult = validateAndNormalizePhone(clean.phone);

  if (!phoneResult.valid) {
    return res.status(400).json({ message: phoneResult.error });
  }

  clean.phone = phoneResult.formatted;

  try {
    const stored = await getStoredLists(req.user.id);
    const addresses = asArray(stored.savedAddresses);

    const makeDefault = Boolean(isDefault) || addresses.length === 0;
    const address = {
      id: Date.now().toString(),
      ...clean,
      isDefault: makeDefault
    };

    const nextAddresses = makeDefault
      ? addresses.map((entry) => ({ ...entry, isDefault: false }))
      : addresses;

    const updated = await saveAddresses(req.user.id, [
      ...nextAddresses,
      address
    ]);

    return res.status(201).json(asArray(updated.savedAddresses));
  } catch (error) {
    return next(error);
  }
});

// PUT /api/profile/addresses/:id
router.put('/addresses/:id', protect, async (req, res, next) => {
  const { id } = req.params;
  const { label, fullName, phone, street, city, postalCode, country, isDefault } =
    req.body || {};

  try {
    const stored = await getStoredLists(req.user.id);
    const addresses = asArray(stored.savedAddresses);
    const existing = addresses.find((entry) => entry.id === id);

    if (!existing) {
      return res.status(404).json({ message: 'Address not found' });
    }

    const patch = {};

    if (label !== undefined) {
      const value = sanitizeText(label, 60);

      if (!value) {
        return res.status(400).json({ message: 'Label cannot be empty' });
      }
      patch.label = value;
    }

    if (fullName !== undefined) {
      const value = sanitizeText(fullName, 120);

      if (!value) {
        return res.status(400).json({ message: 'Full name cannot be empty' });
      }
      patch.fullName = value;
    }

    if (phone !== undefined) {
      const value = sanitizeText(phone, 40);

      if (!value) {
        return res.status(400).json({ message: 'Phone cannot be empty' });
      }

      const phoneResult = validateAndNormalizePhone(value);

      if (!phoneResult.valid) {
        return res.status(400).json({ message: phoneResult.error });
      }

      patch.phone = phoneResult.formatted;
    }

    if (street !== undefined) {
      const value = sanitizeText(street, 200);

      if (!value) {
        return res.status(400).json({ message: 'Street cannot be empty' });
      }
      patch.street = value;
    }

    if (city !== undefined) {
      const value = sanitizeText(city, 100);

      if (!value) {
        return res.status(400).json({ message: 'City cannot be empty' });
      }
      patch.city = value;
    }

    if (postalCode !== undefined) {
      const value = sanitizeText(postalCode, 20);

      if (!value) {
        return res.status(400).json({ message: 'Postal code cannot be empty' });
      }
      patch.postalCode = value;
    }

    if (country !== undefined) {
      const value = sanitizeText(country, 100);

      if (!value) {
        return res.status(400).json({ message: 'Country cannot be empty' });
      }
      patch.country = value;
    }

    const wantsDefault = isDefault === undefined ? undefined : Boolean(isDefault);

    let nextAddresses = addresses.map((entry) =>
      entry.id === id ? { ...entry, ...patch } : entry
    );

    if (wantsDefault === true) {
      nextAddresses = applyDefault(nextAddresses, id, true);
    } else if (wantsDefault === false) {
      nextAddresses = clearDefault(nextAddresses, id);
    }

    const updated = await saveAddresses(req.user.id, nextAddresses);

    return res.json(asArray(updated.savedAddresses));
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/profile/addresses/:id
router.delete('/addresses/:id', protect, async (req, res, next) => {
  const { id } = req.params;

  try {
    const stored = await getStoredLists(req.user.id);
    const addresses = asArray(stored.savedAddresses);
    const target = addresses.find((entry) => entry.id === id);

    if (!target) {
      return res.status(404).json({ message: 'Address not found' });
    }

    let nextAddresses = addresses.filter((entry) => entry.id !== id);

    if (target.isDefault && nextAddresses.length > 0) {
      nextAddresses = nextAddresses.map((entry, index) => ({
        ...entry,
        isDefault: index === 0
      }));
    }

    const updated = await saveAddresses(req.user.id, nextAddresses);

    return res.json(asArray(updated.savedAddresses));
  } catch (error) {
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Customer wishlist
// ---------------------------------------------------------------------------

// POST /api/profile/wishlist/toggle
router.post('/wishlist/toggle', protect, async (req, res, next) => {
  if (req.user.role === 'shop') {
    return res
      .status(403)
      .json({ message: 'Shop accounts cannot use customer wishlists.' });
  }

  const productId = Number(req.body && req.body.productId);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res
      .status(400)
      .json({ message: 'A valid product id is required' });
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true }
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const stored = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { wishlist: true }
    });

    if (!stored) {
      return res.status(404).json({ message: 'User not found' });
    }

    const wishlist = normalizeWishlist(stored.wishlist);
    const updatedWishlist = wishlist.includes(productId)
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { wishlist: updatedWishlist },
      select: { wishlist: true }
    });

    return res.json({ wishlist: normalizeWishlist(updated.wishlist) });
  } catch (error) {
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Saved payment cards (customers only)
// ---------------------------------------------------------------------------

const detectBrand = (digits) => {
  if (/^4/.test(digits)) {
    return 'Visa';
  }

  if (/^3[47]/.test(digits)) {
    return 'Amex';
  }

  const prefix2 = Number(digits.slice(0, 2));
  if ((prefix2 >= 51 && prefix2 <= 55) || (prefix2 >= 22 && prefix2 <= 27)) {
    return 'Mastercard';
  }

  return 'Card';
};

const customerOnly = (req, res, next) => {
  if (req.user && req.user.role === 'shop') {
    return res
      .status(403)
      .json({ message: 'Saved payment cards are available to customers only' });
  }

  return next();
};

// POST /api/profile/cards
router.post('/cards', protect, customerOnly, async (req, res, next) => {
  const { cardholderName, cardNumber, expiry, nickname, isDefault } =
    req.body || {};

  const cleanCardholderName = sanitizeText(cardholderName, 120);
  const cleanExpiry = sanitizeText(expiry, 10);
  const cleanNickname = sanitizeText(nickname, 60);

  if (!cleanCardholderName) {
    return res.status(400).json({ message: 'Cardholder name is required' });
  }

  const digits = typeof cardNumber === 'string' ? cardNumber.replace(/\D/g, '') : '';

  if (digits.length < 12 || digits.length > 19) {
    return res.status(400).json({ message: 'A valid card number is required' });
  }

  if (!cleanExpiry) {
    return res.status(400).json({ message: 'Card expiry is required' });
  }

  try {
    const stored = await getStoredLists(req.user.id);
    const cards = asArray(stored.savedCards);

    const last4 = digits.slice(-4);
    const brand = detectBrand(digits);
    const makeDefault = Boolean(isDefault) || cards.length === 0;

    const card = {
      id: Date.now().toString(),
      nickname: cleanNickname,
      brand,
      last4,
      maskedNumber: `•••• •••• •••• ${last4}`,
      cardholderName: cleanCardholderName,
      expiry: cleanExpiry,
      isDefault: makeDefault
    };

    const nextCards = makeDefault
      ? cards.map((entry) => ({ ...entry, isDefault: false }))
      : cards;

    const updated = await saveCards(req.user.id, [...nextCards, card]);

    return res.status(201).json(asArray(updated.savedCards));
  } catch (error) {
    return next(error);
  }
});

// PUT /api/profile/cards/:id
router.put('/cards/:id', protect, customerOnly, async (req, res, next) => {
  const { id } = req.params;
  const { cardholderName, expiry, nickname, isDefault } = req.body || {};

  try {
    const stored = await getStoredLists(req.user.id);
    const cards = asArray(stored.savedCards);
    const existing = cards.find((entry) => entry.id === id);

    if (!existing) {
      return res.status(404).json({ message: 'Card not found' });
    }

    const patch = {};

    if (cardholderName !== undefined) {
      const value = sanitizeText(cardholderName, 120);

      if (!value) {
        return res
          .status(400)
          .json({ message: 'Cardholder name cannot be empty' });
      }
      patch.cardholderName = value;
    }

    if (expiry !== undefined) {
      const value = sanitizeText(expiry, 10);

      if (!value) {
        return res.status(400).json({ message: 'Card expiry cannot be empty' });
      }
      patch.expiry = value;
    }

    if (nickname !== undefined) {
      patch.nickname = sanitizeText(nickname, 60);
    }

    const wantsDefault = isDefault === undefined ? undefined : Boolean(isDefault);

    let nextCards = cards.map((entry) =>
      entry.id === id ? { ...entry, ...patch } : entry
    );

    if (wantsDefault === true) {
      nextCards = applyDefault(nextCards, id, true);
    } else if (wantsDefault === false) {
      nextCards = clearDefault(nextCards, id);
    }

    const updated = await saveCards(req.user.id, nextCards);

    return res.json(asArray(updated.savedCards));
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/profile/cards/:id
router.delete('/cards/:id', protect, customerOnly, async (req, res, next) => {
  const { id } = req.params;

  try {
    const stored = await getStoredLists(req.user.id);
    const cards = asArray(stored.savedCards);
    const target = cards.find((entry) => entry.id === id);

    if (!target) {
      return res.status(404).json({ message: 'Card not found' });
    }

    let nextCards = cards.filter((entry) => entry.id !== id);

    if (target.isDefault && nextCards.length > 0) {
      nextCards = nextCards.map((entry, index) => ({
        ...entry,
        isDefault: index === 0
      }));
    }

    const updated = await saveCards(req.user.id, nextCards);

    return res.json(asArray(updated.savedCards));
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
