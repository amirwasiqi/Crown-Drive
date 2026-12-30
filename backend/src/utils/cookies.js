import { config } from '../config/env.js';

export const REFRESH_COOKIE = 'autolux_rt';

const common = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: config.isProd && !config.serveFrontend ? 'none' : 'lax',
  path: '/api/auth',
};

export function setRefreshCookie(res, token, maxAgeMs) {
  res.cookie(REFRESH_COOKIE, token, { ...common, maxAge: maxAgeMs });
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, common);
}
