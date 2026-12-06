const express = require('express');
const { protect, adminOnly, prisma } = require('../middleware/auth');

const router = express.Router();

const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true
};

const USER_ROLES = ['user', 'shop', 'admin'];

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/users - protected, admin only
router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: publicUser,
      orderBy: { id: 'asc' }
    });

    return res.json(users);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/users/:id/role - protected, admin only
router.put('/:id/role', protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);
  const { role } = req.body || {};

  if (!id) {
    return res.status(400).json({ message: 'Invalid user id' });
  }

  if (!USER_ROLES.includes(role)) {
    return res
      .status(400)
      .json({ message: `Role must be one of: ${USER_ROLES.join(', ')}` });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: publicUser
    });

    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/users/:id - protected, admin only
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid user id' });
  }

  if (id === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'User not found' });
    }

    await prisma.$transaction([
      prisma.order.deleteMany({ where: { userId: id } }),
      prisma.user.delete({ where: { id } })
    ]);

    return res.json({ message: 'User deleted successfully', id });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
