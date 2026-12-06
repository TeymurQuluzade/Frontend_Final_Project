const express = require('express');
const jwt = require('jsonwebtoken');
const { protect, adminOnly, prisma } = require('../middleware/auth');
const { AUTH_COOKIE_NAME } = require('../utils/authCookie');
const { sanitizeText } = require('../utils/security');

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const getOptionalUserId = (req) => {
  const authorization = req.headers.authorization;
  const [scheme, headerToken] = authorization ? authorization.split(' ') : [];
  const cookieToken = req.cookies ? req.cookies[AUTH_COOKIE_NAME] : undefined;
  const token = cookieToken || (scheme === 'Bearer' ? headerToken : undefined);

  if (!token) {
    return null;
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return payload && Number.isInteger(payload.id) ? payload.id : null;
  } catch (error) {
    return null;
  }
};

// POST /api/contact - public
router.post('/', async (req, res, next) => {
  const { name, email, subject, message } = req.body || {};
  const cleanName = sanitizeText(name, 120);
  const cleanEmail = sanitizeText(email, 254).toLowerCase();
  const cleanSubject = sanitizeText(subject, 200);
  const cleanMessage = sanitizeText(message, 5000);

  if (
    !cleanName ||
    !cleanEmail ||
    !EMAIL_PATTERN.test(cleanEmail) ||
    !cleanSubject ||
    !cleanMessage
  ) {
    return res.status(400).json({
      message: 'A valid name, email, subject, and message are required'
    });
  }

  try {
    const contactMessage = await prisma.contactMessage.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
        userId: getOptionalUserId(req)
      }
    });

    return res.status(201).json(contactMessage);
  } catch (error) {
    return next(error);
  }
});

// GET /api/contact/my - protected
router.get('/my', protect, async (req, res, next) => {
  try {
    const messages = await prisma.contactMessage.findMany({
      where: {
        OR: [
          { userId: req.user.id },
          { email: { equals: req.user.email, mode: 'insensitive' } }
        ]
      },
      include: {
        replies: { orderBy: { createdAt: 'asc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json(messages);
  } catch (error) {
    return next(error);
  }
});

// GET /api/contact - protected, admin only
router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const messages = await prisma.contactMessage.findMany({
      include: {
        replies: { orderBy: { createdAt: 'asc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json(messages);
  } catch (error) {
    return next(error);
  }
});

// POST /api/contact/:id/messages - protected (admin or thread owner)
router.post('/:id/messages', protect, async (req, res, next) => {
  const id = parseId(req.params.id);
  const { text } = req.body || {};

  if (!id) {
    return res.status(400).json({ message: 'Invalid message id' });
  }

  const cleanText = sanitizeText(text, 3000);

  if (!cleanText) {
    return res.status(400).json({ message: 'Message text is required' });
  }

  try {
    const existing = await prisma.contactMessage.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner =
      existing.userId === req.user.id ||
      existing.email.toLowerCase() === req.user.email.toLowerCase();

    if (!isAdmin && !isOwner) {
      return res
        .status(403)
        .json({ message: 'Forbidden: you cannot reply to this conversation' });
    }

    await prisma.chatReply.create({
      data: {
        messageId: id,
        senderRole: req.user.role,
        senderName: req.user.name,
        text: cleanText
      }
    });

    await prisma.contactMessage.update({
      where: { id },
      data: isAdmin
        ? {
            isRead: true,
            replySeenByUser: false,
            adminReply: cleanText,
            repliedAt: new Date()
          }
        : { isRead: false }
    });

    const thread = await prisma.contactMessage.findUnique({
      where: { id },
      include: {
        replies: { orderBy: { createdAt: 'asc' } }
      }
    });

    return res.status(201).json(thread);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/contact/my/seen - protected
router.put('/my/seen', protect, async (req, res, next) => {
  try {
    const result = await prisma.contactMessage.updateMany({
      where: {
        OR: [
          { userId: req.user.id },
          { email: { equals: req.user.email, mode: 'insensitive' } }
        ],
        adminReply: { not: null }
      },
      data: { replySeenByUser: true }
    });

    return res.json({
      message: 'Replies marked as seen',
      count: result.count
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /api/contact/:id/reply - protected, admin only
router.put('/:id/reply', protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);
  const { reply } = req.body || {};

  if (!id) {
    return res.status(400).json({ message: 'Invalid message id' });
  }

  const cleanReply = sanitizeText(reply, 5000);

  if (!cleanReply) {
    return res.status(400).json({ message: 'Reply is required' });
  }

  try {
    const existing = await prisma.contactMessage.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Message not found' });
    }

    const updatedMessage = await prisma.contactMessage.update({
      where: { id },
      data: {
        adminReply: cleanReply,
        repliedAt: new Date(),
        isRead: true,
        replySeenByUser: false
      }
    });

    return res.json(updatedMessage);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/contact/:id/read - protected, admin only
router.put('/:id/read', protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid message id' });
  }

  try {
    const existing = await prisma.contactMessage.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Message not found' });
    }

    const updatedMessage = await prisma.contactMessage.update({
      where: { id },
      data: { isRead: true }
    });

    return res.json(updatedMessage);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/contact/:id - protected, admin only
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({ message: 'Invalid message id' });
  }

  try {
    const existing = await prisma.contactMessage.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await prisma.contactMessage.delete({ where: { id } });

    return res.json({ message: 'Message deleted successfully', id });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
