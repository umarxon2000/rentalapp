import React, { useMemo } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useAppStore, estimateOutstanding } from '../store/useAppStore';
import StatCard from '../components/StatCard';

function formatPrice(value = 0) {
  try {
    return `${Number(value).toLocaleString('uz-UZ')} so‘m`;
  } catch (e) {
    return `${value} so‘m`;
  }
}

export default function Dashboard() {
  const inventory = useAppStore((s) => s.inventory);
  const orders = useAppStore((s) => s.orders);
  const customers = useAppStore((s) => s.customers);

  const dashboardStats = useMemo(() => {
    // Yig'ilgan daromad = qaytarilgan partiyalar yig'indisi (barcha buyurtmalar bo'yicha)
    const collected = (orders || []).reduce(
      (sum, order) => sum + (Number(order.accruedTotal) || 0),
      0
    );
    const discountsGiven = (orders || []).reduce(
      (sum, order) =>
        order.status === 'partial' || order.status === 'returned'
          ? sum + (Number(order.discount) || 0)
          : sum,
      0
    );
    const outstanding = (orders || []).reduce((sum, order) => sum + estimateOutstanding(order), 0);
    const openOrders = (orders || []).filter((order) => order.status !== 'returned').length;
    const returnedOrders = (orders || []).filter((order) => order.status === 'returned').length;
    const totalProducts = (inventory || []).reduce((sum, item) => sum + (Number(item.available) || 0), 0);

    return {
      netRevenue: Math.max(0, collected - discountsGiven),
      outstanding,
      openOrders,
      returnedOrders,
      totalProducts,
    };
  }, [inventory, orders]);

  // Har bir mijoz bo'yicha buyurtmalar sonini hisoblab, eng faollarini ko'rsatamiz
  const topCustomers = useMemo(() => {
    const counts = new Map();
    (orders || []).forEach((order) => {
      const key = order.customerPhone || order.customerName || order.customerId;
      if (!key) return;
      const prev = counts.get(key) || { name: order.customerName, phone: order.customerPhone, count: 0 };
      prev.count += 1;
      counts.set(key, prev);
    });

    const ranked = Array.from(counts.values()).sort((a, b) => b.count - a.count);
    if (ranked.length > 0) return ranked.slice(0, 3);

    // Hali buyurtma bo'lmasa, ro'yxatdagi mijozlarni 0 ta bilan ko'rsatamiz
    return (customers || []).slice(0, 3).map((c) => ({ name: c.name, phone: c.phone, count: 0 }));
  }, [orders, customers]);

  // Dinamik Oylik Daromad Hisoblagichi
  const monthlyData = useMemo(() => {
    const monthNames = ['Yan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
    const currentMonth = new Date().getMonth(); 
    
    // So'nggi 6 oyni olish
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      let d = new Date();
      d.setMonth(currentMonth - i);
      last6Months.push({
        monthIndex: d.getMonth(),
        year: d.getFullYear(),
        label: monthNames[d.getMonth()],
        total: 0
      });
    }

    // Har bir qaytarish partiyasini o'z sanasi bo'yicha oyга yozamiz
    (orders || []).forEach((order) => {
      (order.returns || []).forEach((batch) => {
        if (!batch.date) return;
        const d = new Date(batch.date);
        const match = last6Months.find(
          (m) => m.monthIndex === d.getMonth() && m.year === d.getFullYear()
        );
        if (match) match.total += Number(batch.batchTotal) || 0;
      });
    });

    // Grafik proporsiyasini to'g'ri chizish uchun eng katta summani topamiz
    const maxTotal = Math.max(...last6Months.map(m => m.total), 1); // 0 ga bo'linishni oldini olish uchun kamida 1

    return last6Months.map(m => ({
      label: m.label,
      total: m.total,
      // Foiz hisobida balandlik (maksimal 100%)
      heightPercentage: (m.total / maxTotal) * 100, 
      // Qisqartirilgan matn (Masalan: 1,500,000 -> 1.5M, 250,000 -> 250k)
      displayValue: m.total > 1000000 
        ? (m.total / 1000000).toFixed(1) + 'M' 
        : m.total > 0 
          ? (m.total / 1000).toFixed(0) + 'k' 
          : ''
    }));
  }, [orders]);

  return (
    <ScrollView 
      className="flex-1 bg-slate-50 dark:bg-slate-900" 
      contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-6">
        <Text className="text-3xl font-extrabold text-slate-900 dark:text-white mb-1">Dashboard</Text>
        <Text className="text-sm text-slate-500 dark:text-slate-400">Umumiy ko’rsatkichlar</Text>
      </View>

      <View className="mb-4">
        <View className="w-full mb-4">
          <StatCard label="Yig‘ilgan daromad (chegirmasiz sof)" value={formatPrice(dashboardStats.netRevenue)} accentColor="#bd9128" />
        </View>
        <View className="w-full mb-4">
          <StatCard label="Mijozdagi qoldiq (taxminiy)" value={formatPrice(dashboardStats.outstanding)} accentColor="#e0ad2a" />
        </View>
        <View className="w-full mb-4">
          <StatCard label="Ochiq buyurtmalar" value={String(dashboardStats.openOrders)} accentColor="#d4a933" />
        </View>
        <View className="w-full mb-4">
          <StatCard label="To‘liq qaytgan" value={String(dashboardStats.returnedOrders)} accentColor="#8a7128" />
        </View>
        <View className="w-full mb-4">
          <StatCard label="Ombordagi asboblar" value={String(dashboardStats.totalProducts)} accentColor="#78756f" />
        </View>
      </View>

      {/* Dinamik Grafik Qismi */}
      <View className="bg-white dark:bg-slate-800 rounded-3xl p-5 shadow-sm mb-8">
        <View className="flex-row justify-between items-center mb-10">
          <Text className="text-lg font-bold text-slate-900 dark:text-white">Oylik tushumlar</Text>
          <View className="bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-lg">
            <Text className="text-xs font-semibold text-blue-600 dark:text-blue-400">So'nggi 6 oy</Text>
          </View>
        </View>
        
        <View className="flex-row items-end justify-between h-48 pb-2">
          {monthlyData.map((data, index) => (
            <View key={index} className="flex-1 items-center justify-end h-full">
              
              {/* Ustun tepasidagi summa (k, M yozuvlari) */}
              <Text className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-2 h-4 text-center">
                {data.displayValue}
              </Text>
              
              {/* Dinamik ustun */}
              <View 
                className="w-8 rounded-lg bg-blue-500 dark:bg-blue-400" 
                style={{ 
                  // Agar ma'lumot bo'lmasa, ustun ko'rinmasin (eng kami 5% chiziqcha)
                  height: data.total > 0 ? `${Math.max(10, data.heightPercentage)}%` : '5%',
                  opacity: data.total > 0 ? 1 : 0.2
                }} 
              />
              
              <Text className="text-xs font-medium text-slate-400 dark:text-slate-400 mt-3">
                {data.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="bg-white dark:bg-slate-800 rounded-3xl p-5 shadow-sm">
        <Text className="text-lg font-bold text-slate-900 dark:text-white mb-4">Faol mijozlar</Text>
        {topCustomers.map((customer, index) => (
          <View
            key={customer.phone || customer.name || index}
            className={`flex-row justify-between items-center py-4 ${index !== topCustomers.length - 1 ? 'border-b border-slate-100 dark:border-slate-700' : ''}`}
          >
            <View>
              <Text className="text-base font-bold text-slate-900 dark:text-white">{customer.name || 'Nomaʼlum mijoz'}</Text>
              <Text className="text-sm text-slate-500 dark:text-slate-400 mt-1">{customer.phone || '—'}</Text>
            </View>
            <View className="px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 rounded-full">
              <Text className="text-xs font-semibold text-blue-600 dark:text-blue-300">
                {customer.count} ta buyurtma
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}