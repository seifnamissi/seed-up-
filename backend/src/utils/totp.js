const crypto = require('crypto');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateBase32Secret(length = 32) {
  const random = crypto.randomBytes(length);
  let output = '';
  for (let i = 0; i < random.length; i++) {
    output += BASE32_ALPHABET[random[i] % 32];
  }
  return output;
}

function base32ToBuffer(base32) {
  let bits = '';
  const normalized = (base32 || '').toUpperCase().replace(/=+$/g, '').replace(/\s+/g, '');

  for (const char of normalized) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) continue;
    bits += index.toString(2).padStart(5, '0');
  }

  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }

  return Buffer.from(bytes);
}

function generateTotp(secret, timestamp = Date.now(), stepSeconds = 30, digits = 6) {
  const key = base32ToBuffer(secret);
  const counter = Math.floor(timestamp / 1000 / stepSeconds);

  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuffer.writeUInt32BE(counter % 0x100000000, 4);

  const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** digits;
  return otp.toString().padStart(digits, '0');
}

function verifyTotp(code, secret, window = 1) {
  if (!secret || !code) return false;
  const normalizedCode = String(code).trim();
  const now = Date.now();

  for (let errorWindow = -window; errorWindow <= window; errorWindow++) {
    const candidate = generateTotp(secret, now + errorWindow * 30000);
    if (candidate === normalizedCode) return true;
  }

  return false;
}

function buildOtpAuthUrl({ appName, email, secret }) {
  const issuer = encodeURIComponent(appName);
  const label = encodeURIComponent(`${appName}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

module.exports = {
  generateBase32Secret,
  verifyTotp,
  buildOtpAuthUrl,
};
