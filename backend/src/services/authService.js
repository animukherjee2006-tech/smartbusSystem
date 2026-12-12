const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const signToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

const registerPassenger = async ({ name, email, password, phone }) => {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Strictly enforce passenger role on public registration
  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: 'passenger',
  });

  const token = signToken(user);
  return { user: user.toSafeObject(), token };
};

const loginUser = async ({ email, password, expectedRole }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact administrator.');
  }

  if (expectedRole && user.role !== expectedRole) {
    throw new ApiError(
      403,
      `This portal is for ${expectedRole} accounts. Please use the ${user.role} login.`
    );
  }

  const token = signToken(user);
  return { user: user.toSafeObject(), token };
};

module.exports = {
  signToken,
  registerPassenger,
  loginUser,
};
