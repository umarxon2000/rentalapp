#!/usr/bin/env node
/*
 * renthub — LITSENZIYA TOKEN GENERATOR (faqat sotuvchi uchun).
 * Bu fayl ilovaga KIRMAYDI. Maxfiy kalit tools/private-key.txt da.
 *
 * Ishlatish:
 *   node tools/litsenziya-yarat.js --biz "Qarshi Prokat" --bizId kp-001 \
 *        --device d3f9a1b2ab12 --oy 1 --tarif basic \
 *        --owner "Ali Valiyev" --phone "+998901234567" --grace 5
 *
 *   --device  : mijozning Profil ekranidagi "Qurilma ID"
 *   --oy      : necha oyga (kalendar oy qo'shiladi)
 *   --grace   : muddat tugagach necha kun "yumshoq" davr (default 5)
 *
 * Chiqqan uzun matnni (token) mijozga Telegram orqali yuboring.
 */
const fs = require('fs');
const path = require('path');
const nacl = require('tweetnacl');

const KEY_FILE = path.join(__dirname, 'private-key.txt');

function b64urlFromBytes(u) {
  return Buffer.from(u).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      out[key] = val;
    }
  }
  return out;
}

function addMonths(date, months) {
  const d = new Date(date.getTime());
  const targetMonth = d.getMonth() + months;
  d.setMonth(targetMonth);
  return d;
}

function main() {
  const a = parseArgs(process.argv);
  if (!a.device || !a.oy) {
    console.error('Xato: --device va --oy majburiy.\n');
    console.error('Namuna: node tools/litsenziya-yarat.js --biz "Nomi" --bizId id-1 --device XXXX --oy 1');
    process.exit(1);
  }
  if (!fs.existsSync(KEY_FILE)) {
    console.error(`Maxfiy kalit topilmadi: ${KEY_FILE}`);
    process.exit(1);
  }

  const secret = Uint8Array.from(Buffer.from(fs.readFileSync(KEY_FILE, 'utf8').trim(), 'base64'));
  if (secret.length !== 64) {
    console.error('private-key.txt buzuq (64 bayt kutilgan).');
    process.exit(1);
  }

  const today = new Date();
  const iat = today.toISOString().slice(0, 10);
  const exp = addMonths(today, parseInt(a.oy, 10)).toISOString().slice(0, 10);

  const payload = {
    biz: a.biz ? String(a.biz) : undefined,
    bizId: a.bizId ? String(a.bizId) : undefined,
    plan: a.tarif ? String(a.tarif) : 'basic',
    iat,
    exp,
    device: String(a.device),
    owner: a.owner ? String(a.owner) : undefined,
    phone: a.phone ? String(a.phone) : undefined,
    grace: a.grace ? parseInt(a.grace, 10) : 5,
  };
  Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

  const payloadB64 = b64urlFromBytes(Buffer.from(JSON.stringify(payload), 'utf8'));
  const sig = nacl.sign.detached(Uint8Array.from(Buffer.from(payloadB64, 'utf8')), secret);
  const token = `${payloadB64}.${b64urlFromBytes(sig)}`;

  console.log('\n--- PAYLOAD ---');
  console.log(JSON.stringify(payload, null, 2));
  console.log('\n--- TOKEN (mijozga yuboring) ---\n');
  console.log(token);
  console.log('');
}

main();
