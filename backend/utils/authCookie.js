const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'shopease_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const isProd = process.env.NODE_ENV === 'production';

const cookieOptions = {
  httpOnly: true,
  // SameSite=None (required for cross-origin Vercel <-> Render cookies) is
  // only valid together with Secure, so use Lax outside production (e.g.
  // plain-HTTP localhost development).
  sameSite: isProd ? 'none' : 'lax',
  secure: isProd,
  path: '/'
};

const getCookieOptions = () => ({ ...cookieOptions });

const setAuthCookie = (req, res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: SEVEN_DAYS_MS
  });
};

const clearAuthCookie = (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
};

module.exports = {
  AUTH_COOKIE_NAME,
  isProd,
  cookieOptions,
  getCookieOptions,
  setAuthCookie,
  clearAuthCookie
};
