const jwt = require('jsonwebtoken');

const DEV_ACCESS_SECRET = 'dev-access-secret-change-me';
const DEV_RESET_SECRET = 'dev-reset-secret-change-me';

function accessSecret() {
  return process.env.PRIVATEKEY || DEV_ACCESS_SECRET;
}

function resetSecret() {
  return process.env.RESET_PASSWORD_KEY || DEV_RESET_SECRET;
}

function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    accessSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '10h' }
  );
}

function signResetToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    resetSecret(),
    { expiresIn: process.env.RESET_TOKEN_EXPIRES_IN || '1h' }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, accessSecret());
}

function verifyResetToken(token) {
  return jwt.verify(token, resetSecret());
}

module.exports = {
  signAccessToken,
  signResetToken,
  verifyAccessToken,
  verifyResetToken
};

