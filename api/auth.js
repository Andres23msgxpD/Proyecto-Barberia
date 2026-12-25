/* ==========================================================================
   KRAO Barbería — Autenticación Admin Serverless (Vercel: /api/auth.js)
   Requiere variable de entorno ADMIN_PASSWORD (y opcional ADMIN_SECRET)
   ========================================================================== */
'use strict';

const crypto = require('crypto');

const COOKIE_NAME = 'krao_admin_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 horas

function getSigningSecret() {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || '';
}

function isProductionRequest(req) {
  return (
    process.env.NODE_ENV === 'production' ||
    req.headers['x-forwarded-proto'] === 'https'
  );
}

function signToken(secret) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      exp: Date.now() + SESSION_TTL_SECONDS * 1000
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');

  return payload + '.' + sig;
}

function verifyToken(token, secret) {
  if (!token || !secret || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const payload = parts[0];
  const providedSig = parts[1];
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');

  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length) return false;
  if (!crypto.timingSafeEqual(bufA, bufB)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || data.sub !== 'admin' || typeof data.exp !== 'number') return false;
    return Date.now() < data.exp;
  } catch (e) {
    return false;
  }
}

function safeCompareStrings(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a || '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach(function (pair) {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(val);
  });
  return cookies;
}

function buildCookieHeader(value, maxAge, req) {
  const attrs = [
    COOKIE_NAME + '=' + encodeURIComponent(value),
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=' + maxAge
  ];
  if (isProductionRequest(req)) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

function readJsonBody(req) {
  return new Promise(function (resolve) {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    if (typeof req.body === 'string') {
      try {
        resolve(JSON.parse(req.body));
      } catch (e) {
        resolve({});
      }
      return;
    }
    let raw = '';
    req.on('data', function (chunk) {
      raw += chunk;
    });
    req.on('end', function () {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', function () {
      resolve({});
    });
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const url = new URL(req.url || '/api/auth', 'http://localhost');
  const action = url.searchParams.get('action') || (req.query && req.query.action) || '';

  if (req.method === 'POST' && action === 'logout') {
    res.setHeader('Set-Cookie', buildCookieHeader('', 0, req));
    res.status(200).json({ ok: true, authenticated: false });
    return;
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    res.status(500).json({
      error: 'ADMIN_PASSWORD no está configurada en las variables de entorno del servidor.'
    });
    return;
  }

  const secret = getSigningSecret();

  if (req.method === 'GET') {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[COOKIE_NAME];
    if (verifyToken(token, secret)) {
      res.status(200).json({ authenticated: true });
    } else {
      res.status(401).json({ authenticated: false });
    }
    return;
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const provided = typeof body.password === 'string' ? body.password : '';

    if (!provided || !safeCompareStrings(provided, adminPassword)) {
      res.status(401).json({ error: 'Contraseña incorrecta.' });
      return;
    }

    const token = signToken(secret);
    res.setHeader('Set-Cookie', buildCookieHeader(token, SESSION_TTL_SECONDS, req));
    res.status(200).json({ authenticated: true });
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  res.status(405).json({ error: 'Método no permitido.' });
};
