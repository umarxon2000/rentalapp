import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notify } from '../utils/confirm';

// Muddat tugagan (readOnly) holatда yozish urinilганда bir marta ogohlantirish
let _roNotifyAt = 0;
const readOnlyBlocked = () => {
  const now = Date.now();
  if (now - _roNotifyAt > 1500) {
    _roNotifyAt = now;
    notify('Faqat o‘qish rejimi', 'Obuna muddati tugagan. Profil ▸ Faollashtirish orqali yangilang.');
  }
  return true;
};

// ---------------------------------------------------------------------------
// Biznes mantiq:
//  - Hisob kunlari = ISHLAGAN kun − DAM OLGAN kun  (masalan 10 − 2 = 8).
//  - Ijara puli = kunlik narx × soni × hisob kunlari.
//  - Ishlagan/dam kunlar buyurtma yaratishda emas, QAYTARISHDA qo'lda kiritiladi.
//  - Buyurtma bosqichlari: preparing -> dispatched -> active -> partial -> returned
//  - Qisman qaytarish: har bir qaytarish partiyasi alohida hisoblanib,
//    accruedTotal ga qo'shib boriladi. Qolgan asboblar keyingi partiyada hisoblanadi.
//  - Chegirma butun buyurtmaga bir marta (kelishuv paytida) qo'llanadi.
//  - Mijozlar ro'yxati saqlanadi; ism bo'yicha oldingi mijoz topilса ma'lumotlari
//    avtomatik to'ldiriladi.
// ---------------------------------------------------------------------------

// Hisob kunlari: ishlagan kun ichidan dam olgan kun ayiriladi.
export function billableDays(workedDays, restDays) {
  const worked = Math.max(0, Math.floor(Number(workedDays) || 0));
  const rest = Math.max(0, Math.floor(Number(restDays) || 0));
  return Math.max(0, worked - rest);
}

const inventorySeed = [
  { id: 'i1', name: 'Lesa', category: 'Qurilish materiallari', stock: 200, available: 200, priceHour: 200, priceHalfDay: 1000, priceDay: 2000, status: 'mavjud' },
  { id: 'i2', name: 'Taxta 4 metr', category: 'Material', stock: 1200, available: 1200, priceHour: 100, priceHalfDay: 500, priceDay: 1000, status: 'mavjud' },
  { id: 'i3', name: 'Apalovka', category: 'Asbob', stock: 20, available: 20, priceHour: 200, priceHalfDay: 1000, priceDay: 2000, status: 'mavjud' },
  { id: 'i4', name: 'Bayok', category: 'Qurilish asboblari', stock: 16, available: 16, priceHour: 1000, priceHalfDay: 10000, priceDay: 20000, status: 'mavjud' },
  { id: 'i5', name: 'Arava 1 balonli', category: 'Transport', stock: 20, available: 20, priceHour: 1000, priceHalfDay: 5000, priceDay: 10000, status: 'mavjud' },
];

const customersSeed = [
  { id: 'c1', name: 'Oquv Jamoasi', phone: '+998 90 123 45 67', address: 'Toshkent, Chilonzor 12' },
  { id: 'c2', name: 'Qurilish Servis', phone: '+998 93 765 43 21', address: 'Toshkent, Yunusobod 4' },
  { id: 'c3', name: 'Katta Binolar MCHJ', phone: '+998 97 112 22 33', address: 'Toshkent, Sergeli 7' },
  { id: 'c4', name: 'Shahar Ta’mirlash', phone: '+998 55 432 10 90', address: 'Toshkent, Mirobod 21' },
];

const normName = (s) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');

// Buyurtma bosqichlari va oldinga siljish tartibi
export const ORDER_STATUS = {
  preparing: 'preparing',
  dispatched: 'dispatched',
  active: 'active',
  partial: 'partial',
  returned: 'returned',
};

export const ORDER_STATUS_LABEL = {
  preparing: 'Yig‘ilmoqda',
  dispatched: 'Kuryer yo‘lda',
  active: 'Mijozda',
  partial: 'Qisman qaytgan',
  returned: 'To‘liq qaytgan',
};

const NEXT_STATUS = {
  preparing: 'dispatched',
  dispatched: 'active',
};

const todayStr = () => new Date().toISOString().slice(0, 10);
const toInt = (value) => Math.max(0, Math.floor(Number(value) || 0));

// Taxminiy hisob uchun: start dan bugungacha (yoki end gacha) o'tgan kunlar (ikkala chet ham qo'shiladi).
export function daysSince(startDate, endDate) {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diff = Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1;
  return Math.max(1, diff);
}

// Buyurtmaning hali mijozda turgan asboblari soni
export function remainingQtyOf(order) {
  return (order?.items || []).reduce(
    (sum, entry) => sum + Math.max(0, toInt(entry.qty) - toInt(entry.returnedQty)),
    0
  );
}

// Mijozdagi qolgan asboblarning TAXMINIY puli (aniq summa qaytarishda ma'lum bo'ladi)
export function estimateOutstanding(order) {
  if (!order || order.status === 'returned') return 0;
  const days = daysSince(order.startDate || order.createdDate);
  return (order.items || []).reduce((sum, entry) => {
    const rem = Math.max(0, toInt(entry.qty) - toInt(entry.returnedQty));
    return sum + rem * (Number(entry.item?.priceDay) || 0) * days;
  }, 0);
}

const getEmptySelectedItems = (itemList) =>
  Object.fromEntries((itemList || []).map((item) => [item.id, 0]));

const freshDraft = (itemList) => ({
  customerDraft: { name: '', phone: '', address: '' },
  selectedItems: getEmptySelectedItems(itemList),
  startDate: todayStr(),
});

const genDeviceId = () =>
  'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const useAppStore = create(
  persist(
    (set, get) => ({
      inventory: inventorySeed,
      orders: [],
      customers: customersSeed,
      draftOrder: freshDraft(inventorySeed),
      theme: 'system',

      // ---- Litsenziya / obuna ----
      license: { deviceId: null, token: null, trialStart: null, lastSeen: null },
      businessProfile: { name: '', owner: '', phone: '' },
      readOnly: false, // muddat tugaganda true — yozish amallari bloklanadi

      // Ilova ochilganda chaqiriladi: qurilma ID, sinov boshlanishi, oxirgi ko'rilgan sana
      initLicense: () =>
        set((state) => {
          const today = todayStr();
          const lic = { ...state.license };
          if (!lic.deviceId) lic.deviceId = genDeviceId();
          if (!lic.trialStart) lic.trialStart = today;
          if (!lic.lastSeen || today > lic.lastSeen) lic.lastSeen = today;
          return { license: lic };
        }),
      setLicenseToken: (token) =>
        set((state) => ({ license: { ...state.license, token: token ? token.trim() : null } })),
      clearLicenseToken: () => set((state) => ({ license: { ...state.license, token: null } })),
      setReadOnly: (readOnly) => set({ readOnly: !!readOnly }),
      setBusinessProfile: (patch) =>
        set((state) => ({ businessProfile: { ...state.businessProfile, ...patch } })),

      // ---- Inventar ----
      setInventory: (next) => set({ inventory: next }),

      saveItem: (item) => {
        if (get().readOnly) return readOnlyBlocked() && undefined;
        set((state) => {
          const exists = state.inventory.some((i) => i.id === item.id);
          const normalized = {
            ...item,
            stock: toInt(item.stock),
            available: toInt(item.available),
            priceHour: toInt(item.priceHour),
            priceHalfDay: toInt(item.priceHalfDay),
            priceDay: toInt(item.priceDay),
          };
          const inventory = exists
            ? state.inventory.map((i) => (i.id === normalized.id ? normalized : i))
            : [normalized, ...state.inventory];

          const selectedItems = { ...state.draftOrder.selectedItems };
          if (selectedItems[normalized.id] == null) selectedItems[normalized.id] = 0;

          return { inventory, draftOrder: { ...state.draftOrder, selectedItems } };
        });
      },

      deleteItem: (itemId) => {
        if (get().readOnly) return readOnlyBlocked() && undefined;
        set((state) => {
          const inventory = state.inventory.filter((i) => i.id !== itemId);
          const selectedItems = { ...state.draftOrder.selectedItems };
          delete selectedItems[itemId];
          return { inventory, draftOrder: { ...state.draftOrder, selectedItems } };
        });
      },

      // ---- Yangi buyurtma qoralamasi ----
      setDraftField: (key, value) =>
        set((state) => ({ draftOrder: { ...state.draftOrder, [key]: value } })),
      setDraftCustomer: (customerDraft) =>
        set((state) => ({ draftOrder: { ...state.draftOrder, customerDraft } })),
      setDraftSelectedItems: (selectedItems) =>
        set((state) => ({ draftOrder: { ...state.draftOrder, selectedItems } })),
      updateDraftSelectedItemQty: (itemId, qty) =>
        set((state) => ({
          draftOrder: {
            ...state.draftOrder,
            selectedItems: { ...state.draftOrder.selectedItems, [itemId]: Math.max(0, Math.floor(Number(qty) || 0)) },
          },
        })),

      setTheme: (theme) => set({ theme }),

      // ---- Mijozlar ro'yxati ----
      // Ism yoki telefon bo'yicha mavjud mijozni topadi (autofill uchun)
      findCustomer: ({ name, phone }) => {
        const list = get().customers || [];
        const byPhone = phone
          ? list.find((c) => (c.phone || '').replace(/\s/g, '') === String(phone).replace(/\s/g, ''))
          : null;
        if (byPhone) return byPhone;
        return name ? list.find((c) => normName(c.name) === normName(name)) || null : null;
      },

      // Mijozni qo'shadi yoki mavjudini yangilaydi, id qaytaradi
      upsertCustomer: ({ name, phone, address }) => {
        const cleanName = (name || '').trim();
        const cleanPhone = (phone || '').trim();
        const cleanAddress = (address || '').trim();
        if (!cleanName && !cleanPhone) return null;

        let id = null;
        set((state) => {
          const list = state.customers || [];
          const match = list.find(
            (c) =>
              (cleanPhone && (c.phone || '').replace(/\s/g, '') === cleanPhone.replace(/\s/g, '')) ||
              (!cleanPhone && normName(c.name) === normName(cleanName))
          );
          if (match) {
            id = match.id;
            return {
              customers: list.map((c) =>
                c.id === match.id
                  ? {
                      ...c,
                      name: cleanName || c.name,
                      phone: cleanPhone || c.phone,
                      address: cleanAddress || c.address,
                    }
                  : c
              ),
            };
          }
          id = `c${Date.now()}`;
          return { customers: [{ id, name: cleanName, phone: cleanPhone, address: cleanAddress }, ...list] };
        });
        return id;
      },

      // ---- Buyurtma yaratish ----
      addOrder: () => {
        const state = get();
        if (state.readOnly) return readOnlyBlocked() && undefined;
        const { customerDraft, selectedItems, startDate } = state.draftOrder;
        const customerName = (customerDraft.name || '').trim();
        const customerPhone = (customerDraft.phone || '').trim();
        const customerAddress = (customerDraft.address || '').trim();

        if (!customerName || !customerPhone || !customerAddress) return;

        const orderEntries = state.inventory
          .map((item) => ({ item, qty: toInt(selectedItems[item.id]) }))
          .filter(({ item, qty }) => qty > 0 && qty <= toInt(item.available));

        if (orderEntries.length === 0) return;

        // Mijozni ro'yxatga qo'shamiz/yangilaymiz (telefon yoki ism bo'yicha)
        const list = state.customers || [];
        const match = list.find(
          (c) =>
            (c.phone || '').replace(/\s/g, '') === customerPhone.replace(/\s/g, '') ||
            normName(c.name) === normName(customerName)
        );
        const newCustomerId = `c${Date.now()}`;
        const customerId = match ? match.id : newCustomerId;
        const customers = match
          ? list.map((c) =>
              c.id === match.id
                ? { ...c, name: customerName, phone: customerPhone, address: customerAddress }
                : c
            )
          : [{ id: newCustomerId, name: customerName, phone: customerPhone, address: customerAddress }, ...list];

        const newOrder = {
          id: `o${Date.now()}`,
          customerId,
          customerName,
          customerPhone,
          customerAddress,
          status: ORDER_STATUS.preparing,
          createdDate: todayStr(),
          startDate: startDate || todayStr(),
          items: orderEntries.map(({ item, qty }) => ({
            item: {
              id: item.id,
              name: item.name,
              category: item.category,
              priceHour: toInt(item.priceHour),
              priceHalfDay: toInt(item.priceHalfDay),
              priceDay: toInt(item.priceDay),
            },
            qty,
            returnedQty: 0,
          })),
          itemsSummary: orderEntries.map(({ item, qty }) => `${item.name} (${qty})`).join(', '),
          totalQty: orderEntries.reduce((sum, { qty }) => sum + qty, 0),
          dailyRate: orderEntries.reduce((sum, { item, qty }) => sum + toInt(item.priceDay) * qty, 0),
          discount: 0,
          accruedTotal: 0,
          total: 0,
          returns: [],
          returnDraft: {},
          returnDraftDays: { workedDays: '', restDays: '' },
        };

        // Asboblar ombordan zaxiralanadi
        const inventory = state.inventory.map((item) => {
          const match = orderEntries.find((e) => e.item.id === item.id);
          if (!match) return item;
          return { ...item, available: toInt(item.available) - match.qty };
        });

        set({
          orders: [newOrder, ...state.orders],
          inventory,
          customers,
          draftOrder: freshDraft(inventory),
        });
      },

      // ---- Bosqichni oldinga surish (Yig'ilmoqda -> Kuryer yo'lda -> Mijozda) ----
      advanceOrderStatus: (orderId) => {
        if (get().readOnly) return readOnlyBlocked() && undefined;
        set((state) => ({
          orders: state.orders.map((order) => {
            if (order.id !== orderId) return order;
            const next = NEXT_STATUS[order.status];
            return next ? { ...order, status: next } : order;
          }),
        }));
      },

      updateOrderStartDate: (orderId, value) => {
        if (get().readOnly) return readOnlyBlocked() && undefined;
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? { ...order, startDate: value } : order
          ),
        }));
      },

      // Chegirma kelishuv/qaytarish paytida kiritiladi; total qayta hisoblanadi
      setOrderDiscount: (orderId, amount) => {
        if (get().readOnly) return readOnlyBlocked() && undefined;
        set((state) => ({
          orders: state.orders.map((order) => {
            if (order.id !== orderId) return order;
            const discount = toInt(amount);
            const settled = order.status === 'partial' || order.status === 'returned';
            const total = settled
              ? Math.max(0, toInt(order.accruedTotal) - discount)
              : order.total;
            return { ...order, discount, total };
          }),
        }));
      },

      // ---- Qaytarish qoralamasi (Returns ekrani) ----
      updateOrderReturnDraft: (orderId, itemId, delta) =>
        set((state) => ({
          orders: (state.orders || []).map((order) => {
            if (order.id !== orderId) return order;
            const target = (order.items || []).find((e) => e.item.id === itemId);
            const remaining = target
              ? Math.max(0, toInt(target.qty) - toInt(target.returnedQty))
              : 0;
            const prev = toInt((order.returnDraft || {})[itemId]);
            const nextValue = Math.max(0, Math.min(remaining, prev + Math.floor(Number(delta) || 0)));
            return { ...order, returnDraft: { ...(order.returnDraft || {}), [itemId]: nextValue } };
          }),
        })),

      setReturnDraftDays: (orderId, patch) =>
        set((state) => ({
          orders: (state.orders || []).map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  returnDraftDays: {
                    ...(order.returnDraftDays || { workedDays: '', restDays: '' }),
                    ...patch,
                  },
                }
              : order
          ),
        })),

      // ---- Qaytarishni yakunlash (bitta partiya) ----
      returnOrder: (orderId) => {
        const state = get();
        if (state.readOnly) return readOnlyBlocked() && undefined;
        const order = (state.orders || []).find((o) => o.id === orderId);
        if (!order) return;
        if (order.status !== 'active' && order.status !== 'partial') return;

        const draft = order.returnDraft || {};
        const workedDays = toInt(order.returnDraftDays?.workedDays);
        const restDays = toInt(order.returnDraftDays?.restDays);
        const chargeDays = billableDays(workedDays, restDays); // ishlagan − dam
        if (workedDays < 1 || chargeDays < 1) return; // UI bloklaydi, bu himoya

        const lines = [];
        let batchTotal = 0;

        const nextItems = (order.items || []).map((entry) => {
          const itemId = entry.item.id;
          const remaining = Math.max(0, toInt(entry.qty) - toInt(entry.returnedQty));
          const qtyToReturn = Math.max(0, Math.min(remaining, toInt(draft[itemId])));
          if (qtyToReturn > 0) {
            const priceDay = Number(entry.item.priceDay) || 0;
            const amount = qtyToReturn * priceDay * chargeDays;
            batchTotal += amount;
            lines.push({ itemId, name: entry.item.name, qty: qtyToReturn, priceDay, amount });
          }
          return { ...entry, returnedQty: toInt(entry.returnedQty) + qtyToReturn };
        });

        const totalToReturn = lines.reduce((sum, l) => sum + l.qty, 0);
        if (totalToReturn <= 0) return;

        const fullyReturned = nextItems.every((e) => toInt(e.returnedQty) >= toInt(e.qty));
        const nextAccrued = toInt(order.accruedTotal) + batchTotal;
        const discount = toInt(order.discount);
        const today = todayStr();

        const returnRecord = {
          id: `r${Date.now()}`,
          date: today,
          workedDays,
          restDays,
          chargeDays,
          lines,
          batchTotal,
        };

        // Asboblar omborga qaytadi
        const inventory = (state.inventory || []).map((inv) => {
          const restore = lines.reduce((sum, l) => (l.itemId === inv.id ? sum + l.qty : sum), 0);
          return restore ? { ...inv, available: toInt(inv.available) + restore } : inv;
        });

        const orders = (state.orders || []).map((o) => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            items: nextItems,
            returns: [...(o.returns || []), returnRecord],
            accruedTotal: nextAccrued,
            status: fullyReturned ? 'returned' : 'partial',
            total: Math.max(0, nextAccrued - discount),
            lastReturnDate: today,
            returnDraft: {},
            returnDraftDays: { workedDays: '', restDays: '' },
          };
        });

        set({ orders, inventory });
      },
    }),
    {
      name: 'equipment-rental-store',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        inventory: state.inventory,
        customers: state.customers,
        orders: state.orders,
        theme: state.theme,
        license: state.license,
        businessProfile: state.businessProfile,
      }),
      migrate: (persisted, version) => {
        if (!persisted) return persisted;
        // v1 model yangisi bilan mos emas: buyurtmalar va eski draftOrder tozalanadi,
        // inventar/mijozlar/mavzu saqlanadi.
        if (version < 2) {
          return {
            inventory: persisted.inventory,
            customers: persisted.customers,
            orders: [],
            theme: persisted.theme,
          };
        }
        return persisted;
      },
    }
  )
);

export default useAppStore;
