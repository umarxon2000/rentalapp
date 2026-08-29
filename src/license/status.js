import { verifyToken } from './verify';
import { TRIAL_DAYS, DEFAULT_GRACE_DAYS } from './config';

const DAY = 86400000;
export const todayStr = () => new Date().toISOString().slice(0, 10);
export const addDays = (iso, n) =>
  new Date(new Date(iso).getTime() + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (fromISO, toISO) =>
  Math.round((new Date(toISO).getTime() - new Date(fromISO).getTime()) / DAY);

export const STATUS_LABEL = {
  trial: 'Sinov muddati',
  active: 'Faol obuna',
  grace: 'To‘lov kutilmoqda',
  expired: 'Muddati tugagan',
};

// lic: { token, deviceId, trialStart, lastSeen }
export function computeLicense(lic = {}) {
  const today = todayStr();
  // Soatni orqaga surishga qarshi: hech qachon ko'rilgan eng katta sanadan orqaga ketmaymiz
  const effToday = lic.lastSeen && lic.lastSeen > today ? lic.lastSeen : today;
  const trialStart = lic.trialStart || today;
  const trialEnd = addDays(trialStart, TRIAL_DAYS);

  const out = {
    status: 'trial',
    plan: null,
    biz: null,
    bizId: null,
    owner: null,
    phone: null,
    validUntil: trialEnd,
    daysLeft: daysBetween(effToday, trialEnd),
    graceLeft: 0,
    tokenReason: null,
    hasToken: !!lic.token,
    effToday,
  };

  if (lic.token) {
    const v = verifyToken(lic.token);
    if (!v.ok) {
      out.tokenReason = v.reason;
    } else {
      const p = v.payload;
      if (p.device && lic.deviceId && String(p.device) !== String(lic.deviceId)) {
        out.tokenReason = 'Token boshqa qurilma uchun berilgan';
      } else {
        out.plan = p.plan || 'basic';
        out.biz = p.biz || null;
        out.bizId = p.bizId || null;
        out.owner = p.owner || null;
        out.phone = p.phone || null;
        out.validUntil = p.exp;

        const grace = Number(p.grace) || DEFAULT_GRACE_DAYS;
        const graceEnd = addDays(p.exp, grace);

        if (effToday <= p.exp) {
          out.status = 'active';
          out.daysLeft = daysBetween(effToday, p.exp);
        } else if (effToday <= graceEnd) {
          out.status = 'grace';
          out.daysLeft = 0;
          out.graceLeft = daysBetween(effToday, graceEnd);
        } else {
          out.status = 'expired';
          out.daysLeft = 0;
        }
        return out;
      }
    }
  }

  // Token yo'q yoki yaroqsiz -> sinov holati
  if (effToday <= trialEnd) {
    out.status = 'trial';
    out.daysLeft = daysBetween(effToday, trialEnd);
  } else {
    out.status = 'expired';
    out.daysLeft = 0;
  }
  return out;
}

export const isReadOnly = (statusObj) => statusObj.status === 'expired';
