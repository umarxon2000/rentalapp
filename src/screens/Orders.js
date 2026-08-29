import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, FlatList, Modal, ScrollView, TextInput } from 'react-native';
import {
  useAppStore,
  ORDER_STATUS_LABEL,
  remainingQtyOf,
  estimateOutstanding,
} from '../store/useAppStore';

function formatPrice(value = 0) {
  try {
    return `${Number(value).toLocaleString('uz-UZ')} so‘m`;
  } catch (e) {
    return `${value} so‘m`;
  }
}

const STATUS_BADGE = {
  preparing: { box: 'bg-slate-100 border-slate-200 dark:bg-slate-700 dark:border-slate-600', text: 'text-slate-600 dark:text-slate-300' },
  dispatched: { box: 'bg-indigo-50 border-indigo-100 dark:bg-indigo-900/30 dark:border-indigo-800', text: 'text-indigo-600 dark:text-indigo-400' },
  active: { box: 'bg-blue-50 border-blue-100 dark:bg-blue-900/30 dark:border-blue-800', text: 'text-blue-600 dark:text-blue-400' },
  partial: { box: 'bg-amber-50 border-amber-100 dark:bg-amber-900/30 dark:border-amber-800', text: 'text-amber-600 dark:text-amber-400' },
  returned: { box: 'bg-emerald-50 border-emerald-100 dark:bg-emerald-900/30 dark:border-emerald-800', text: 'text-emerald-600 dark:text-emerald-400' },
};

const ADVANCE_LABEL = {
  preparing: 'Kuryerga berildi',
  dispatched: 'Yetkazildi',
};

export default function Orders() {
  const inventory = useAppStore((s) => s.inventory);
  const orders = useAppStore((s) => s.orders);
  const customers = useAppStore((s) => s.customers);

  const draftOrder = useAppStore((s) => s.draftOrder);
  const setDraftCustomer = useAppStore((s) => s.setDraftCustomer);
  const setDraftField = useAppStore((s) => s.setDraftField);
  const updateDraftSelectedItemQty = useAppStore((s) => s.updateDraftSelectedItemQty);
  const addOrder = useAppStore((s) => s.addOrder);

  const advanceOrderStatus = useAppStore((s) => s.advanceOrderStatus);
  const updateOrderStartDate = useAppStore((s) => s.updateOrderStartDate);
  const setOrderDiscount = useAppStore((s) => s.setOrderDiscount);

  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [nameFocused, setNameFocused] = useState(false);

  // Ism yozilganда mos keladigan saqlangan mijozlar (autofill uchun)
  const customerMatches = useMemo(() => {
    const q = (draftOrder.customerDraft.name || '').trim().toLowerCase();
    if (!q) return [];
    return (customers || [])
      .filter((c) => (c.name || '').toLowerCase().includes(q))
      .slice(0, 5);
  }, [customers, draftOrder.customerDraft.name]);

  const pickCustomer = (c) => {
    setDraftCustomer({
      name: c.name || '',
      phone: c.phone || '',
      address: c.address || '',
    });
    setNameFocused(false);
  };

  // Aynan mos keluvchi mijoz (ism to'liq bir xil bo'lsa)
  const exactCustomer = useMemo(() => {
    const q = (draftOrder.customerDraft.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!q) return null;
    return (customers || []).find(
      (c) => (c.name || '').trim().toLowerCase().replace(/\s+/g, ' ') === q
    ) || null;
  }, [customers, draftOrder.customerDraft.name]);

  // Ism saqlangan mijoz bilan bir xil bo'lsa — telefon/manzil/ismni avtomatik to'ldirish.
  // Faqat mos mijoz O'ZGARGANDA ishlaydi, shuning uchun keyin qo'lda tahrirlashga xalaqit bermaydi.
  const autoFilledIdRef = useRef(null);
  useEffect(() => {
    if (exactCustomer) {
      if (autoFilledIdRef.current !== exactCustomer.id) {
        autoFilledIdRef.current = exactCustomer.id;
        setDraftCustomer({
          name: exactCustomer.name || draftOrder.customerDraft.name,
          phone: exactCustomer.phone || '',
          address: exactCustomer.address || '',
        });
      }
    } else {
      autoFilledIdRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exactCustomer ? exactCustomer.id : null]);

  // Detalda doim eng yangi holatni ko'rsatish uchun id bo'yicha olib turamiz
  const selectedOrder = useMemo(
    () => (orders || []).find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const openDetail = (order) => {
    setSelectedOrderId(order.id);
    setDetailModalVisible(true);
  };
  const closeDetail = () => {
    setSelectedOrderId(null);
    setDetailModalVisible(false);
  };

  const onCreateOrder = () => {
    addOrder();
    setCreateModalVisible(false);
  };

  const totalOrders = (orders || []).length;
  const totalRevenue = useMemo(
    () => (orders || []).reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const draftEntries = inventory
    .map((item) => ({ item, qty: Number(draftOrder.selectedItems[item.id] || 0) }))
    .filter((e) => e.qty > 0);
  const draftDailyRate = draftEntries.reduce(
    (sum, { item, qty }) => sum + (Number(item.priceDay) || 0) * qty,
    0
  );
  const canCreate = draftEntries.length > 0
    && draftOrder.customerDraft.name.trim()
    && draftOrder.customerDraft.phone.trim()
    && draftOrder.customerDraft.address.trim();

  // --- Buyurtma kartasi ---
  const renderItem = ({ item }) => {
    const badge = STATUS_BADGE[item.status] || STATUS_BADGE.preparing;
    const canReturn = item.status === 'active' || item.status === 'partial';
    const advanceLabel = ADVANCE_LABEL[item.status];
    const remaining = remainingQtyOf(item);

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => openDetail(item)}
        className="bg-white dark:bg-slate-800 rounded-3xl p-5 mb-4 shadow-sm border border-slate-100 dark:border-slate-700"
      >
        <View className="flex-row justify-between items-start mb-4">
          <View className="flex-1 pr-4">
            <Text className="text-xl font-bold text-slate-900 dark:text-white">{item.customerName}</Text>
            <Text className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
              {item.createdDate} • boshlanish {item.startDate}
            </Text>
          </View>
          <View className={`px-3 py-1.5 rounded-full border ${badge.box}`}>
            <Text className={`text-xs font-bold ${badge.text}`}>
              {ORDER_STATUS_LABEL[item.status] || item.status}
            </Text>
          </View>
        </View>

        <View className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl mb-4">
          <Text className="text-xs text-slate-500 dark:text-slate-400 mb-1">Asboblar:</Text>
          <Text className="text-sm font-medium text-slate-900 dark:text-white" numberOfLines={2}>
            {item.itemsSummary}
          </Text>
          <View className="h-px w-full bg-slate-200 dark:bg-slate-700 my-3" />
          <View className="flex-row justify-between items-center">
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              {item.status === 'returned' ? 'Yakuniy to‘lov:' : 'Yig‘ilgan to‘lov:'}
            </Text>
            <Text className="text-base font-bold text-slate-900 dark:text-white">{formatPrice(item.total)}</Text>
          </View>
          {remaining > 0 && (
            <Text className="text-xs text-amber-600 dark:text-amber-400 mt-1">
              Mijozda {remaining} ta asbob • kuniga {formatPrice(item.dailyRate)}
            </Text>
          )}
        </View>

        <View className="flex-row justify-between mt-1">
          <TouchableOpacity
            onPress={() => openDetail(item)}
            className="w-[48%] bg-slate-100 dark:bg-slate-700 py-3 rounded-xl items-center border border-slate-200 dark:border-slate-600"
          >
            <Text className="text-slate-700 dark:text-slate-200 font-bold text-sm">Batafsil</Text>
          </TouchableOpacity>

          {advanceLabel ? (
            <TouchableOpacity
              onPress={() => advanceOrderStatus(item.id)}
              className="w-[48%] bg-indigo-600 active:bg-indigo-700 py-3 rounded-xl items-center"
            >
              <Text className="text-white font-bold text-sm">{advanceLabel}</Text>
            </TouchableOpacity>
          ) : canReturn ? (
            <View className="w-[48%] bg-emerald-50 dark:bg-emerald-900/30 py-3 rounded-xl items-center border border-emerald-100 dark:border-emerald-900/50">
              <Text className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">Qaytaruvlar bo‘limida</Text>
            </View>
          ) : (
            <View className="w-[48%] py-3 rounded-xl items-center">
              <Text className="text-slate-400 dark:text-slate-500 font-bold text-sm">Yakunlangan</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900">
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="rounded-3xl bg-white dark:bg-slate-800 p-8 border border-slate-200 dark:border-slate-700 items-center mt-10">
            <Text className="text-5xl mb-3">🧾</Text>
            <Text className="text-lg font-bold text-slate-900 dark:text-white mb-1">Hozircha buyurtma yo‘q</Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400 text-center">
              Mijoz qo‘ng‘iroq qilганда "+ Yangi" orqali buyurtma yarating.
            </Text>
          </View>
        }
        ListHeaderComponent={
          <View className="mb-6 flex-row justify-between items-center">
            <View>
              <Text className="text-3xl font-extrabold text-slate-900 dark:text-white mb-1">Buyurtmalar</Text>
              <Text className="text-sm text-slate-500 dark:text-slate-400">
                Jami: {totalOrders} ta • {formatPrice(totalRevenue)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setCreateModalVisible(true)}
              className="bg-blue-600 active:bg-blue-700 p-3 rounded-2xl shadow-sm"
            >
              <Text className="text-white font-bold">+ Yangi</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* ---------- YANGI BUYURTMA ---------- */}
      <Modal visible={createModalVisible} animationType="slide" onRequestClose={() => setCreateModalVisible(false)}>
        <View className="flex-1 bg-slate-50 dark:bg-slate-900">
          <View className="flex-row items-center justify-between p-5 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            <Text className="text-xl font-bold text-slate-900 dark:text-white">Yangi buyurtma</Text>
            <TouchableOpacity onPress={() => setCreateModalVisible(false)} className="px-3 py-1 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <Text className="text-slate-600 dark:text-slate-300 font-bold">Yopish</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            {/* Mijoz */}
            <View className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm mb-6 border border-slate-100 dark:border-slate-700">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Mijoz ma'lumotlari</Text>
                <Text className="text-xs text-slate-400 dark:text-slate-500">{(customers || []).length} ta saqlangan</Text>
              </View>

              <View>
                <TextInput
                  placeholder="Mijoz ismi" placeholderTextColor="#a09d97"
                  value={draftOrder.customerDraft.name}
                  onChangeText={(t) => setDraftCustomer({ ...draftOrder.customerDraft, name: t })}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => setTimeout(() => setNameFocused(false), 150)}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3.5 rounded-2xl font-medium"
                />
                {/* Saqlangan mijozlar taklifi */}
                {nameFocused && customerMatches.length > 0 && (
                  <View className="mt-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                    {customerMatches.map((c, idx) => (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => pickCustomer(c)}
                        className={`px-4 py-3 ${idx !== customerMatches.length - 1 ? 'border-b border-slate-100 dark:border-slate-800' : ''}`}
                      >
                        <Text className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</Text>
                        <Text className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {c.phone || '—'}{c.address ? ` • ${c.address}` : ''}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {exactCustomer && (
                <Text className="text-xs text-emerald-600 dark:text-emerald-400 mt-2">
                  ✓ Saqlangan mijoz — telefon va manzil avtomatik to'ldirildi. Kerak bo'lsa tahrirlang.
                </Text>
              )}

              <TextInput
                placeholder="Telefon raqam" placeholderTextColor="#a09d97" keyboardType="phone-pad"
                value={draftOrder.customerDraft.phone}
                onChangeText={(t) => setDraftCustomer({ ...draftOrder.customerDraft, phone: t })}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3.5 rounded-2xl mt-3 mb-3 font-medium"
              />
              <TextInput
                placeholder="Manzil" placeholderTextColor="#a09d97"
                value={draftOrder.customerDraft.address}
                onChangeText={(t) => setDraftCustomer({ ...draftOrder.customerDraft, address: t })}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3.5 rounded-2xl font-medium"
              />
            </View>

            {/* Asboblar */}
            <View className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm mb-6 border border-slate-100 dark:border-slate-700">
              <Text className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Asboblarni tanlash</Text>
              {inventory.map((item) => {
                const qty = Number(draftOrder.selectedItems[item.id] || 0);
                return (
                  <View key={item.id} className="flex-row items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-700 pb-3">
                    <View className="flex-1 pr-2">
                      <Text className="text-base font-bold text-slate-900 dark:text-white">{item.name}</Text>
                      <Text className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {formatPrice(item.priceDay)}/kun • {item.available} ta mavjud
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <TouchableOpacity
                        onPress={() => updateDraftSelectedItemQty(item.id, Math.max(0, qty - 1))}
                        className="w-9 h-9 bg-slate-100 dark:bg-slate-700 items-center justify-center rounded-xl"
                      >
                        <Text className="text-lg text-slate-900 dark:text-white font-bold">-</Text>
                      </TouchableOpacity>
                      <TextInput
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor="#a09d97"
                        value={qty === 0 ? '' : String(qty)}
                        onChangeText={(t) => {
                          if (t === '') return updateDraftSelectedItemQty(item.id, 0);
                          const val = parseInt(t.replace(/[^0-9]/g, ''), 10);
                          if (!isNaN(val)) updateDraftSelectedItemQty(item.id, Math.min(item.available, val));
                        }}
                        className="text-lg font-extrabold text-slate-900 dark:text-white w-14 text-center bg-slate-50 dark:bg-slate-900 rounded-lg py-1 border border-slate-200 dark:border-slate-700"
                      />
                      <TouchableOpacity
                        onPress={() => updateDraftSelectedItemQty(item.id, Math.min(item.available, qty + 1))}
                        className="w-9 h-9 bg-blue-100 dark:bg-blue-900 items-center justify-center rounded-xl"
                      >
                        <Text className="text-lg text-blue-600 dark:text-blue-400 font-bold">+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Boshlanish sanasi */}
            <View className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm mb-6 border border-slate-100 dark:border-slate-700">
              <Text className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Ijara boshlanish sanasi</Text>
              <TextInput
                value={draftOrder.startDate}
                onChangeText={(t) => setDraftField('startDate', t)}
                placeholder="YYYY-MM-DD" placeholderTextColor="#a09d97"
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3.5 rounded-2xl font-medium"
              />
              <Text className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                Ishlagan/dam kunlar va chegirma asboblar qaytarilganda kiritiladi.
              </Text>
            </View>

            {/* Xulosa */}
            <View className="bg-blue-50 dark:bg-slate-800 p-5 rounded-3xl mb-4 border border-blue-100 dark:border-slate-700">
              <View className="flex-row justify-between mb-2">
                <Text className="text-slate-600 dark:text-slate-400">Tanlangan asboblar:</Text>
                <Text className="font-bold text-slate-900 dark:text-white">{draftEntries.length} xil</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-slate-600 dark:text-slate-400">Kunlik narx (jami):</Text>
                <Text className="font-bold text-slate-900 dark:text-white">{formatPrice(draftDailyRate)}/kun</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onCreateOrder}
              disabled={!canCreate}
              className={`py-4 rounded-2xl items-center ${!canCreate ? 'bg-slate-300 dark:bg-slate-700' : 'bg-blue-600 active:bg-blue-700'}`}
            >
              <Text className="text-white font-bold text-lg">Buyurtmani saqlash</Text>
            </TouchableOpacity>
            {!canCreate && (
              <Text className="text-center text-xs text-red-500 mt-3">
                Mijoz ismi, telefon, manzil to‘ldirilishi va kamida bitta asbob tanlanishi kerak.
              </Text>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* ---------- BATAFSIL ---------- */}
      <Modal visible={detailModalVisible} animationType="slide" transparent onRequestClose={closeDetail}>
        <View className="flex-1 justify-end bg-slate-900/50 dark:bg-black/60">
          <View className="bg-white dark:bg-slate-900 rounded-t-[32px] h-[88%] shadow-lg">
            <View className="items-center mt-4 mb-2">
              <View className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full" />
            </View>

            <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
              {selectedOrder && (
                <>
                  <View className="flex-row justify-between items-center mb-6">
                    <Text className="text-2xl font-bold text-slate-900 dark:text-white">Buyurtma tafsiloti</Text>
                    <View className={`px-3 py-1.5 rounded-full border ${(STATUS_BADGE[selectedOrder.status] || STATUS_BADGE.preparing).box}`}>
                      <Text className={`text-xs font-bold ${(STATUS_BADGE[selectedOrder.status] || STATUS_BADGE.preparing).text}`}>
                        {ORDER_STATUS_LABEL[selectedOrder.status]}
                      </Text>
                    </View>
                  </View>

                  {/* Mijoz */}
                  <View className="bg-slate-50 dark:bg-slate-800 p-5 rounded-3xl mb-4 border border-slate-100 dark:border-slate-700">
                    <Text className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Mijoz</Text>
                    <Text className="text-base text-slate-900 dark:text-white font-semibold mb-1">{selectedOrder.customerName}</Text>
                    <Text className="text-sm text-slate-500 dark:text-slate-400 mb-1">{selectedOrder.customerPhone}</Text>
                    <Text className="text-sm text-slate-500 dark:text-slate-400">{selectedOrder.customerAddress}</Text>
                  </View>

                  {/* Sana */}
                  <View className="bg-slate-50 dark:bg-slate-800 p-5 rounded-3xl mb-4 border border-slate-100 dark:border-slate-700">
                    <Text className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Ijara boshlanish sanasi</Text>
                    <TextInput
                      value={selectedOrder.startDate}
                      onChangeText={(t) => updateOrderStartDate(selectedOrder.id, t)}
                      placeholder="YYYY-MM-DD" placeholderTextColor="#a09d97"
                      editable={selectedOrder.status !== 'returned'}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3 rounded-2xl font-medium"
                    />
                    <Text className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                      Yaratilgan: {selectedOrder.createdDate}
                      {selectedOrder.lastReturnDate ? ` • oxirgi qaytarish: ${selectedOrder.lastReturnDate}` : ''}
                    </Text>
                  </View>

                  {/* Asboblar */}
                  <Text className="text-base font-bold text-slate-900 dark:text-white mt-2 mb-3">Asboblar</Text>
                  {(selectedOrder.items || []).map((it) => {
                    const rem = Math.max(0, Number(it.qty || 0) - Number(it.returnedQty || 0));
                    return (
                      <View key={it.item.id} className="flex-row justify-between items-center bg-white dark:bg-slate-900 p-4 rounded-2xl mb-2 border border-slate-200 dark:border-slate-800">
                        <View className="flex-1 pr-4">
                          <Text className="text-sm font-bold text-slate-900 dark:text-white">{it.item.name}</Text>
                          <Text className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Olingan: {it.qty} • Qaytgan: {it.returnedQty || 0} • Mijozda: {rem}
                          </Text>
                        </View>
                        <Text className="text-xs text-slate-500 dark:text-slate-400">{formatPrice(it.item.priceDay)}/kun</Text>
                      </View>
                    );
                  })}

                  {/* Qaytarish tarixi */}
                  {(selectedOrder.returns || []).length > 0 && (
                    <>
                      <Text className="text-base font-bold text-slate-900 dark:text-white mt-4 mb-3">Qaytarish tarixi</Text>
                      {selectedOrder.returns.map((r) => (
                        <View key={r.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl mb-2 border border-slate-200 dark:border-slate-800">
                          <View className="flex-row justify-between mb-1">
                            <Text className="text-sm font-bold text-slate-900 dark:text-white">{r.date}</Text>
                            <Text className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatPrice(r.batchTotal)}</Text>
                          </View>
                          <Text className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                            Ishlagan {r.workedDays} − dam {r.restDays} = {r.chargeDays ?? Math.max(0, (r.workedDays || 0) - (r.restDays || 0))} hisob kun
                          </Text>
                          {r.lines.map((l) => (
                            <Text key={l.itemId} className="text-xs text-slate-600 dark:text-slate-300">
                              • {l.name}: {l.qty} × {formatPrice(l.priceDay)} × {r.chargeDays ?? Math.max(0, (r.workedDays || 0) - (r.restDays || 0))} = {formatPrice(l.amount)}
                            </Text>
                          ))}
                        </View>
                      ))}
                    </>
                  )}

                  {/* Chegirma */}
                  <View className="bg-slate-50 dark:bg-slate-800 p-5 rounded-3xl mt-4 mb-4 border border-slate-100 dark:border-slate-700">
                    <Text className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Chegirma (so‘m)</Text>
                    <TextInput
                      keyboardType="numeric"
                      value={selectedOrder.discount ? String(selectedOrder.discount) : ''}
                      placeholder="0" placeholderTextColor="#a09d97"
                      editable={selectedOrder.status !== 'returned'}
                      onChangeText={(t) => setOrderDiscount(selectedOrder.id, parseInt(t.replace(/[^0-9]/g, ''), 10) || 0)}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-3 rounded-2xl font-medium"
                    />
                  </View>

                  {/* Yakuniy hisob */}
                  <View className="bg-blue-50 dark:bg-slate-800 p-5 rounded-2xl border border-blue-100 dark:border-slate-700">
                    <View className="flex-row justify-between mb-1">
                      <Text className="text-sm text-slate-600 dark:text-slate-400">Yig‘ilgan (qaytganlar):</Text>
                      <Text className="text-sm font-bold text-slate-900 dark:text-white">{formatPrice(selectedOrder.accruedTotal)}</Text>
                    </View>
                    <View className="flex-row justify-between mb-1">
                      <Text className="text-sm text-slate-600 dark:text-slate-400">Chegirma:</Text>
                      <Text className="text-sm font-bold text-slate-900 dark:text-white">− {formatPrice(selectedOrder.discount || 0)}</Text>
                    </View>
                    {selectedOrder.status !== 'returned' && (
                      <View className="flex-row justify-between mb-1">
                        <Text className="text-sm text-slate-600 dark:text-slate-400">Mijozda qolgan (taxminiy):</Text>
                        <Text className="text-sm font-bold text-amber-600 dark:text-amber-400">≈ {formatPrice(estimateOutstanding(selectedOrder))}</Text>
                      </View>
                    )}
                    <View className="flex-row justify-between mt-2 pt-2 border-t border-blue-200 dark:border-slate-700">
                      <Text className="text-base font-bold text-slate-900 dark:text-white">
                        {selectedOrder.status === 'returned' ? 'Yakuniy to‘lov:' : 'Hozirgi to‘lov:'}
                      </Text>
                      <Text className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{formatPrice(selectedOrder.total)}</Text>
                    </View>
                  </View>

                  <TouchableOpacity onPress={closeDetail} className="mt-6 bg-slate-100 dark:bg-slate-800 py-4 rounded-2xl items-center">
                    <Text className="text-slate-700 dark:text-slate-200 font-bold">Yopish</Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
