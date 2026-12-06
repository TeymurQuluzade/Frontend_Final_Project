const sanitizeText = (value, maxLen = 1000) => {
  if (typeof value !== 'string') {
    return '';
  }

  return value
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, Math.max(0, maxLen));
};

const isStrongPassword = (password) =>
  typeof password === 'string' &&
  password.length >= 8 &&
  /[A-Za-z]/.test(password) &&
  /\d/.test(password);

const normalizeWishlist = (value) => {
  let list = value;

  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }

  if (!Array.isArray(list)) {
    return [];
  }

  return [...new Set(list.map(Number).filter((id) => Number.isInteger(id) && id > 0))];
};

const sanitizeUser = (user) => {
  if (!user || typeof user !== 'object') {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatar: user.avatar,
    bio: user.bio,
    wishlist: normalizeWishlist(user.wishlist),
    savedAddresses: user.savedAddresses,
    savedCards: user.savedCards,
    createdAt: user.createdAt
  };
};

module.exports = {
  sanitizeText,
  isStrongPassword,
  normalizeWishlist,
  sanitizeUser
};
