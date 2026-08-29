import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useAppStore, ORDER_STATUS_LABEL, daysSince, remainingQtyOf, billableDays } from '../store/useAppStore';
import { confirmAction, notify } from '../utils/confirm';

function formatPrice(value = 0) {
  try {
    return `${Number(value).toLocaleString('uz-UZ')} so‘m`;
  } catch (e) {
    return `${value} so‘m`;
  }
}

export default function Returns() {
  const orders = useAppStore((s) => s.orders);
  const updateOrderReturnDraft = useAppStore((s) => s.updateOrderReturnDraft);
  const setReturnDraftDays = useAppStore((s) => s.setReturnDraftDays);
  const setOrderDiscount = useAppStore((s) => s.setOrderDiscount);
  const returnOrder = useAppStore((s) => s.returnOrder);

  const [openOrderId, setOpenOrderId] = useState(null);

  // Faqat mijozda turgan (active / partial) buyurtmalar
  const activeOrders = useMemo(
    () =>
      (orders || [])
        .filter((order) => order.status === 'active' || order.status === 'partial')
        .sort((a, b) => {
          const aDate = new Date(a.startDate || a.createdDate || 0).getTime();
          const bDate = new Date(b.startDate || b.createdDate || 0).getTime();
          return bDate - aDate;
        }),
    [orders]
  );

  const setQty = (orderId, itemId, nextValue, currentValue) => {
    updateOrderReturnDraft(orderId, itemId, nextValue - currentValue);
  };

  const confirmReturn = (order, selectedQty, isFull) => {
    const workedDays = Math.floor(Number(order.returnDraftDays?.workedDays) || 0);
    const restDays = Math.floor(Number(order.returnDraftDays?.restDays) || 0);
    const chargeDays = billableDays(workedDays, restDays);

    if (selectedQty <= 0) {
      notify('E‘tibor bering', 'Qaytarish uchun kamida bitta asbob sonini kiriting.');
      return;
    }
    if (workedDays < 1) {
      notify('E‘tibor bering', 'Ishlagan kunlar sonini kiriting (kamida 1).');
      return;
    }
    if (restDays > workedDays) {
      notify('E‘tibor bering', 'Dam olgan kunlar ishlagan kunlardan ko‘p bo‘lishi mumkin emas.');
      return;
    }
    if (chargeDays < 1) {
      notify('E‘tibor bering', 'Hisob kunlari (ishlagan − dam) kamida 1 bo‘lishi kerak.');
      return;
    }

    const msg = isFull
      ? 'Barcha qolgan asboblar qaytarildi deb belgilansinmi?'
      : 'Tanlangan asboblar qaytarildi deb belgilansinmi? Qolganlari mijozda qoladi.';

    confirmAction('Tasdiqlash', msg, () => {
      returnOrder(order.id);
      setOpenOrderId(null);
    });
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900 p-4">
      <View className="mb-6 mt-2">
        <Text className="text-3xl font-extrabold text-slate-900 dark:text-white mb-1">Qaytaruvlar</Text>
        <Text className="text-sm text-slate-500 dark:text-slate-400">
          Ishlagan kun bo‘yicha hisob-kitob va qoldiq nazorati
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {activeOrders.length === 0 ? (
          <View className="rounded-3xl bg-white dark:bg-slate-800 p-8 border border-slate-200 dark:border-slate-700 items-center justify-center mt-10">
            <Text className="text-5xl mb-4">🙌</Text>
            <Text className="text-lg font-bold text-slate-900 dark:text-white text-center mb-2">Hammasi joyida</Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400 text-center">
              Hozircha mijozda turgan buyurtma yo‘q.
            </Text>
          </View>
        ) : (
          activeOrders.map((order) => {
            const isOpen = openOrderId === order.id;
            const draft = order.returnDraft || {};
            const days = order.returnDraftDays || { workedDays: '', restDays: '' };
            const workedDays = Math.max(0, Math.floor(Number(days.workedDays) || 0));
            const restDays = Math.max(0, Math.floor(Number(days.restDays) || 0));
            const chargeDays = billableDays(workedDays, restDays); // ishlagan − dam
            const remaining = remainingQtyOf(order);
            const elapsed = daysSince(order.startDate || order.createdDate);

            // Joriy partiya jonli hisobi
            const batchLines = (order.items || [])
              .map((entry) => {
                const rem = Math.max(0, Number(entry.qty || 0) - Number(entry.returnedQty || 0));
                const qty = Math.max(0, Math.min(rem, Number(draft[entry.item.id] || 0)));
                return { entry, qty, amount: qty * (Number(entry.item.priceDay) || 0) * chargeDays };
              })
              .filter((l) => l.qty > 0);
            const batchTotal = batchLines.reduce((sum, l) => sum + l.amount, 0);
            const selectedQty = batchLines.reduce((sum, l) => sum + l.qty, 0);
            const isFullReturn = selectedQty > 0 && selectedQty >= remaining;
            const discount = Number(order.discount) || 0;
            const grandAfter = Math.max(0, (Number(order.accruedTotal) || 0) + batchTotal - discount);

            return (
              <View key={order.id} className="mb-4 rounded-3xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 pr-3">
                    <Text className="text-xl font-bold text-slate-900 dark:text-white">{order.customerName}</Text>
                    <Text className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">{order.customerPhone}</Text>
                  </View>
                  <View className={`rounded-full px-3 py-1.5 border ${order.status === 'partial' ? 'bg-amber-50 border-amber-100 dark:bg-amber-900/30 dark:border-amber-800' : 'bg-blue-50 border-blue-100 dark:bg-blue-900/30 dark:border-blue-800'}`}>
                    <Text className={`text-xs font-bold ${order.status === 'partial' ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'}`}>
                      {ORDER_STATUS_LABEL[order.status]}
                    </Text>
                  </View>
                </View>

                <View className="mt-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl">
                  <Text className="text-sm font-medium text-slate-900 dark:text-white mb-2" numberOfLines={2}>
                    Asboblar: {order.itemsSummary}
                  </Text>
                  <View className="h-px w-full bg-slate-200 dark:bg-slate-700 my-2" />
                  <View className="flex-row justify-between mt-1">
                    <View>
                      <Text className="text-xs text-slate-500 dark:text-slate-400">Boshlanish:</Text>
                      <Text className="text-sm font-bold text-slate-900 dark:text-white">{order.startDate}</Text>
                    </View>
                    <View className="items-center">
                      <Text className="text-xs text-slate-500 dark:text-slate-400">O‘tgan kun:</Text>
                      <Text className="text-sm font-bold text-slate-900 dark:text-white">{elapsed} kun</Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-xs text-slate-500 dark:text-slate-400">Mijozda qoldi:</Text>
                      <Text className="text-sm font-bold text-amber-600 dark:text-amber-400">{remaining} ta</Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => setOpenOrderId(isOpen ? null : order.id)}
                  className={`mt-4 py-3 rounded-xl border ${isOpen ? 'bg-slate-100 border-slate-200 dark:bg-slate-700 dark:border-slate-600' : 'bg-blue-50 border-blue-100 dark:bg-blue-900/30 dark:border-blue-800'}`}
                >
                  <Text className={`text-center font-bold ${isOpen ? 'text-slate-700 dark:text-slate-200' : 'text-blue-600 dark:text-blue-400'}`}>
                    {isOpen ? 'Yopish' : 'Qaytarishni ochish'}
                  </Text>
                </TouchableOpacity>

                {isOpen && (
                  <View className="mt-4">
                    {/* Asbob sonlari */}
                    <Text className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Qaytayotgan asboblar</Text>
                    {(order.items || []).map((entry) => {
                      const itemId = entry.item.id;
                      const available = Math.max(0, (entry.qty || 0) - (entry.returnedQty || 0));
                      const selected = Number(draft[itemId] || 0);
                      if (available === 0) return null;

                      return (
                        <View key={itemId} className="mb-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
                          <View className="flex-row justify-between items-center mb-3">
                            <Text className="text-base font-bold text-slate-900 dark:text-white flex-1 pr-2">{entry.item.name}</Text>
                            <View className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                              <Text className="text-xs font-semibold text-slate-600 dark:text-slate-300">Qoldi: {available} ta</Text>
                            </View>
                          </View>
                          <View className="flex-row justify-between items-center">
                            <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
                              {formatPrice(entry.item.priceDay)}/kun
                            </Text>
                            <View className="flex-row items-center gap-2">
                              <TouchableOpacity
                                onPress={() => setQty(order.id, itemId, Math.max(0, selected - 1), selected)}
                                className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 items-center justify-center border border-slate-200 dark:border-slate-700"
                              >
                                <Text className="text-xl text-slate-900 dark:text-white font-bold">−</Text>
                              </TouchableOpacity>
                              <TextInput
                                keyboardType="numeric"
                                placeholder="0"
                                placeholderTextColor="#a09d97"
                                value={selected === 0 ? '' : String(selected)}
                                onChangeText={(t) => {
                                  if (t === '') return setQty(order.id, itemId, 0, selected);
                                  const val = parseInt(t.replace(/[^0-9]/g, ''), 10);
                                  if (!isNaN(val)) setQty(order.id, itemId, Math.min(available, val), selected);
                                }}
                                className="text-lg font-extrabold text-slate-900 dark:text-white w-16 text-center bg-slate-50 dark:bg-slate-900/50 rounded-lg py-1.5 border border-slate-200 dark:border-slate-700"
                              />
                              <TouchableOpacity
                                onPress={() => setQty(order.id, itemId, Math.min(available, selected + 1), selected)}
                                className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 items-center justify-center border border-blue-200 dark:border-blue-800"
                              >
                                <Text className="text-xl text-blue-600 dark:text-blue-400 font-bold">+</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })}

                    {/* Kunlar va chegirma */}
                    <View className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 mb-3">
                      <View className="flex-row justify-between mb-3">
                        <View className="w-[48%]">
                          <Text className="text-xs text-slate-500 dark:text-slate-400 mb-2">Ishlagan kunlar *</Text>
                          <TextInput
                            keyboardType="numeric"
                            placeholder="0" placeholderTextColor="#a09d97"
                            value={days.workedDays === '' ? '' : String(days.workedDays)}
                            onChangeText={(t) =>
                              setReturnDraftDays(order.id, { workedDays: t.replace(/[^0-9]/g, '') })
                            }
                            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3 rounded-xl font-bold text-center"
                          />
                        </View>
                        <View className="w-[48%]">
                          <Text className="text-xs text-slate-500 dark:text-slate-400 mb-2">Dam olgan kunlar</Text>
                          <TextInput
                            keyboardType="numeric"
                            placeholder="0" placeholderTextColor="#a09d97"
                            value={days.restDays === '' ? '' : String(days.restDays)}
                            onChangeText={(t) =>
                              setReturnDraftDays(order.id, { restDays: t.replace(/[^0-9]/g, '') })
                            }
                            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3 rounded-xl font-bold text-center"
                          />
                        </View>
                      </View>
                      <View className="flex-row justify-between items-center mb-3 px-1">
                        <Text className="text-xs text-slate-500 dark:text-slate-400">Hisob kunlari (ishlagan − dam):</Text>
                        <Text className="text-sm font-extrabold text-slate-900 dark:text-white">{chargeDays} kun</Text>
                      </View>

                      <Text className="text-xs text-slate-500 dark:text-slate-400 mb-2">Chegirma (so‘m) — butun buyurtmaga</Text>
                      <TextInput
                        keyboardType="numeric"
                        placeholder="0" placeholderTextColor="#a09d97"
                        value={discount ? String(discount) : ''}
                        onChangeText={(t) => setOrderDiscount(order.id, parseInt(t.replace(/[^0-9]/g, ''), 10) || 0)}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3 rounded-xl font-bold"
                      />
                    </View>

                    {/* Jonli hisob */}
                    <View className="rounded-2xl bg-blue-50 dark:bg-slate-900 p-4 mb-3 border border-blue-100 dark:border-slate-700">
                      {batchLines.length === 0 ? (
                        <Text className="text-xs text-slate-500 dark:text-slate-400">Asbob soni va ishlagan kun kiritilgach hisob ko‘rinadi.</Text>
                      ) : (
                        batchLines.map((l) => (
                          <View key={l.entry.item.id} className="flex-row justify-between mb-1">
                            <Text className="text-xs text-slate-600 dark:text-slate-300">
                              {l.entry.item.name}: {l.qty} × {formatPrice(l.entry.item.priceDay)} × {chargeDays}
                            </Text>
                            <Text className="text-xs font-semibold text-slate-900 dark:text-white">{formatPrice(l.amount)}</Text>
                          </View>
                        ))
                      )}
                      <View className="flex-row justify-between mt-2 pt-2 border-t border-blue-200 dark:border-slate-700">
                        <Text className="text-sm text-slate-600 dark:text-slate-400">Bu qaytarishdan:</Text>
                        <Text className="text-sm font-bold text-slate-900 dark:text-white">{formatPrice(batchTotal)}</Text>
                      </View>
                      <View className="flex-row justify-between mt-1">
                        <Text className="text-sm text-slate-600 dark:text-slate-400">Jami yig‘iladi (chegirmadan keyin):</Text>
                        <Text className="text-base font-extrabold text-blue-600 dark:text-blue-400">{formatPrice(grandAfter)}</Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => confirmReturn(order, selectedQty, isFullReturn)}
                      className="mt-1 bg-emerald-500 active:bg-emerald-600 py-4 rounded-xl shadow-sm items-center"
                    >
                      <Text className="text-white font-bold text-base">
                        {isFullReturn ? 'Qaytarishni yakunlash' : 'Tanlanganlarni yakunlash'}
                      </Text>
                    </TouchableOpacity>
                    {selectedQty > 0 && !isFullReturn && (
                      <Text className="text-center text-xs text-amber-600 dark:text-amber-400 mt-2">
                        {remaining - selectedQty} ta asbob mijozda qoladi (keyin alohida hisoblanadi).
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
