import nacl from 'tweetnacl';
import { b64urlToBytes, bytesToUtf8, utf8ToBytes } from './b64';
import { LICENSE_PUBLIC_KEY } from './publicKey';

// Token ko'rinishi:  <payload base64url> . <imzo base64url>
// payload: { biz, bizId, plan, iat, exp, device, owner, phone, grace }
export function verifyToken(token) {
  try {
    if (!token || typeof token !== 'string') {
      return { ok: false, reason: 'Token kiritilmagan' };
    }
    const parts = token.trim().split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { ok: false, reason: 'Token formati noto‘g‘ri' };
    }
    const [payloadPart, sigPart] = parts;
    const pub = b64urlToBytes(LICENSE_PUBLIC_KEY);
    const sig = b64urlToBytes(sigPart);
    if (pub.length !== 32) return { ok: false, reason: 'Ochiq kalit buzuq' };
    if (sig.length !== 64) return { ok: false, reason: 'Imzo uzunligi noto‘g‘ri' };

    const msg = utf8ToBytes(payloadPart);
    if (!nacl.sign.detached.verify(msg, sig, pub)) {
      return { ok: false, reason: 'Imzo yaroqsiz (token soxta yoki o‘zgartirilgan)' };
    }

    const payload = JSON.parse(bytesToUtf8(b64urlToBytes(payloadPart)));
    if (!payload || !payload.exp) {
      return { ok: false, reason: 'Token ichida muddat yo‘q' };
    }
    return { ok: true, payload };
  } catch (e) {
    return { ok: false, reason: 'Tokenni o‘qib bo‘lmadi' };
  }
}
