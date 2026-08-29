// ⚙️ TO'LOV MA'LUMOTLARI — o'zingiznikini yozing (Profil ekranida ko'rinadi).
//
// DIQQAT: bu fayl ochiq repozitoriyada. Haqiqiy karta/telefon yozgach:
//   git update-index --skip-worktree src/license/config.js
// buyrug'ini bir marta bajaring — git shu faylning lokal o'zgarishlarini kuzatmaydi.
export const BILLING = {
  priceMonthly: 50000, // oylik obuna narxi (so'm)
  cardNumber: '0000 0000 0000 0000',
  cardHolder: 'ISM FAMILIYA',
  telegram: 'username', // @ belgisisiz
  supportPhone: '+998 00 000 00 00',
};

// Sinov muddati (kun)
export const TRIAL_DAYS = 30;

// Token ichida grace ko'rsatilmagan bo'lsa ishlatiladigan standart grace (kun)
export const DEFAULT_GRACE_DAYS = 5;
