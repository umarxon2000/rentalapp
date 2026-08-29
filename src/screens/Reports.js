import React, { useMemo } from 'react';
import { View, Text, ScrollView } from 'react-native';
import {
  useAppStore,
  ORDER_STATUS_LABEL,
  estimateOutstanding,
  remainingQtyOf,
} from '../store/useAppStore';

function formatPrice(value = 0) {
  try {
    return `${Number(value).toLocaleString('uz-UZ')} so‘m`;
  } catch (e) {
    return `${value} so‘m`;
  }
}

function orderMetrics(order) {
  const totalQty = (order.items || []).reduce((sum, e) => sum + (Number(e.qty) || 0), 0);
  const returnedQty = (order.items || []).reduce((sum, e) => sum + (Number(e.returnedQty) || 0), 0);
  const discountApplied =
    order.status === 'partial' || order.status === 'returned' ? Number(order.discount) || 0 : 0;

  return {
    totalQty,
    returnedQty,
    remainingQty: remainingQtyOf(order),
    accrued: Number(order.accruedTotal) || 0,
    discountApplied,
    outstanding: estimateOutstanding(order),
    net: Math.max(0, (Number(order.accruedTotal) || 0) - discountApplied),
  };
}

export default function Reports() {
  const orders = useAppStore((s) => s.orders);
  const inventory = useAppStore((s) => s.inventory);

  const report = useMemo(() => {
    const rows = (orders || []).map((order) => ({ order, m: orderMetrics(order) }));
    return {
      netRevenue: rows.reduce((sum, r) => sum + r.m.net, 0),
      totalOutstanding: rows.reduce((sum, r) => sum + r.m.outstanding, 0),
      totalReturnedQty: rows.reduce((sum, r) => sum + r.m.returnedQty, 0),
      totalDiscount: rows.reduce((sum, r) => sum + r.m.discountApplied, 0),
      totalProducts: (inventory || []).reduce((sum, item) => sum + (Number(item.available) || 0), 0),
      rows,
    };
  }, [orders, inventory]);

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900 p-4">
      <Text className="text-2xl font-bold text-slate-900 dark:text-white">Hisobotlar</Text>
      <Text className="text-sm text-slate-500 dark:text-slate-300 mb-4">Ijara va qaytaruv tahlili</Text>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View className="mb-4 flex-row flex-wrap -mx-2">
          <View className="w-1/2 px-2 mb-3">
            <View className="rounded-2xl bg-blue-50 dark:bg-blue-900/30 p-4">
              <Text className="text-sm text-blue-700 dark:text-blue-200">Sof yig‘ilgan daromad</Text>
              <Text className="mt-2 text-lg font-bold text-blue-900 dark:text-white">{formatPrice(report.netRevenue)}</Text>
            </View>
          </View>
          <View className="w-1/2 px-2 mb-3">
            <View className="rounded-2xl bg-amber-50 dark:bg-amber-900/30 p-4">
              <Text className="text-sm text-amber-700 dark:text-amber-200">Mijozdagi qoldiq (taxminiy)</Text>
              <Text className="mt-2 text-lg font-bold text-amber-900 dark:text-white">{formatPrice(report.totalOutstanding)}</Text>
            </View>
          </View>
          <View className="w-1/2 px-2 mb-3">
            <View className="rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 p-4">
              <Text className="text-sm text-emerald-700 dark:text-emerald-200">Qaytarilgan asboblar</Text>
              <Text className="mt-2 text-lg font-bold text-emerald-900 dark:text-white">{report.totalReturnedQty} ta</Text>
            </View>
          </View>
          <View className="w-1/2 px-2 mb-3">
            <View className="rounded-2xl bg-violet-50 dark:bg-violet-900/30 p-4">
              <Text className="text-sm text-violet-700 dark:text-violet-200">Berilgan chegirma</Text>
              <Text className="mt-2 text-lg font-bold text-violet-900 dark:text-white">{formatPrice(report.totalDiscount)}</Text>
            </View>
          </View>
          <View className="w-1/2 px-2 mb-3">
            <View className="rounded-2xl bg-sky-50 dark:bg-sky-900/30 p-4">
              <Text className="text-sm text-sky-700 dark:text-sky-200">Ombordagi asboblar</Text>
              <Text className="mt-2 text-lg font-bold text-sky-900 dark:text-white">{report.totalProducts} ta</Text>
            </View>
          </View>
        </View>

        <View className="rounded-2xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
          <Text className="text-lg font-bold text-slate-900 dark:text-white mb-3">Buyurtmalar bo‘yicha</Text>
          {report.rows.length === 0 && (
            <Text className="text-sm text-slate-500 dark:text-slate-400">Hozircha buyurtma yo‘q.</Text>
          )}
          {report.rows.map(({ order, m }) => (
            <View key={order.id} className="mb-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3">
              <View className="flex-row justify-between">
                <Text className="font-semibold text-slate-900 dark:text-white">{order.customerName}</Text>
                <Text className="text-xs text-slate-500 dark:text-slate-300">{ORDER_STATUS_LABEL[order.status]}</Text>
              </View>
              <Text className="mt-1 text-sm text-slate-600 dark:text-slate-300" numberOfLines={2}>{order.itemsSummary}</Text>

              <View className="mt-2 flex-row justify-between">
                <Text className="text-sm text-slate-600 dark:text-slate-300">Qaytgan: {m.returnedQty}/{m.totalQty}</Text>
                <Text className="text-sm text-slate-600 dark:text-slate-300">Mijozda: {m.remainingQty}</Text>
              </View>
              <View className="mt-1 flex-row justify-between">
                <Text className="text-sm text-slate-600 dark:text-slate-300">Yig‘ilgan (sof)</Text>
                <Text className="text-sm font-medium text-slate-900 dark:text-white">{formatPrice(m.net)}</Text>
              </View>
              {m.discountApplied > 0 && (
                <View className="mt-1 flex-row justify-between">
                  <Text className="text-sm text-slate-600 dark:text-slate-300">Chegirma</Text>
                  <Text className="text-sm font-medium text-violet-700 dark:text-violet-300">− {formatPrice(m.discountApplied)}</Text>
                </View>
              )}
              {m.remainingQty > 0 && (
                <View className="mt-1 flex-row justify-between">
                  <Text className="text-sm text-slate-600 dark:text-slate-300">Qoldiq (taxminiy)</Text>
                  <Text className="text-sm font-medium text-amber-700 dark:text-amber-300">≈ {formatPrice(m.outstanding)}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
