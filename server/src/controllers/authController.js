import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { createAccessToken } from '../config/jwt.js';

const SALT_ROUNDS = 12;

const serializeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  campus: user.campus,
  createdAt: user.createdAt,
});

const sendDuplicateEmail = (res) =>
  res.status(409).json({
    success: false,
    message: 'An account with this email already exists.',
  });

export const register = async (req, res, next) => {
  try {
    const passwordHash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
    const user = new User({
      name: req.body.name,
      email: req.body.email,
      passwordHash,
      campus: req.body.campus,
    });

    const token = createAccessToken(user._id.toString());
    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendDuplicateEmail(res);
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'The account details are invalid.',
      });
    }

    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
    const passwordMatches =
      user && (await bcrypt.compare(req.body.password, user.passwordHash));

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token: createAccessToken(user._id.toString()),
      user: serializeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account is no longer available.',
      });
    }

    return res.status(200).json({
      success: true,
      user: serializeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};
