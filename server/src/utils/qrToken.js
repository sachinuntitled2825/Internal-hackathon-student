const crypto = require("crypto");

const WINDOW_MS = 10 * 1000;
const GRACE_MS = 5 * 1000;
const SECRET = process.env.QR_SECRET || "dev-qr-hmac-secret";

function windowStartFor(now = Date.now()) {
  return Math.floor(now / WINDOW_MS) * WINDOW_MS;
}

function sign(sessionId, windowStart) {
  return crypto.createHmac("sha256", SECRET).update(`${sessionId}:${windowStart}`).digest("hex");
}

function issueToken(sessionId, now = Date.now()) {
  const windowStart = windowStartFor(now);
  return {
    token: sign(sessionId, windowStart),
    expiresAt: new Date(windowStart + WINDOW_MS + GRACE_MS).toISOString(),
    windowMs: WINDOW_MS,
    generatedAt: new Date(now).toISOString(),
  };
}

function isValidToken(sessionId, token, now = Date.now()) {
  if (!token) return false;
  const current = windowStartFor(now);
  const candidates = [current, current - WINDOW_MS];
  return candidates.some((ws) => sign(sessionId, ws) === token);
}

function buildQrPayload(sessionId, token) {
  return Buffer.from(JSON.stringify({ sessionId, token })).toString("base64url");
}

function parseQrPayload(payload) {
  try {
    const raw = Buffer.from(payload, "base64url").toString("utf8");
    const parsed = JSON.parse(raw);
    if (parsed.sessionId && parsed.token) return parsed;
  } catch {
    /* not a payload */
  }
  return null;
}

module.exports = { WINDOW_MS, GRACE_MS, windowStartFor, issueToken, isValidToken, buildQrPayload, parseQrPayload };
