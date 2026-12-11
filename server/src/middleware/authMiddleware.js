import jwt from 'jsonwebtoken';

export const requireAuth = (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match || !process.env.JWT_SECRET) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);

    if (typeof payload !== 'object' || typeof payload.id !== 'string') {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token.',
      });
    }

    req.user = { id: payload.id };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
};
