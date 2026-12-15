import "server-only";

export const ADMIN_CONFIG = Object.freeze({
  cookieName: "luiza_admin_session",

  sessionDurationMs: 7 * 24 * 60 * 60 * 1000,

  maxLoginAttempts: 5,

  loginWindowMs: 15 * 60 * 1000,

  lockDurationMs: 15 * 60 * 1000,

  passwordMinLength: 12,

  passwordMaxBytes: 72,

  bcryptRounds: 12,

  tokenBytes: 32,
});
