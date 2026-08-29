import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList } from 'react-native';
import useAppStore from '../store/useAppStore';
import { confirmAction, notify } from '../utils/confirm';

export default function Inventory() {
  const inventory = useAppStore((s) => s.inventory);
  const saveItem = useAppStore((s) => s.saveItem);
  const deleteItem = useAppStore((s) => s.deleteItem);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ id: '', name: '', category: '', stock: '', available: '', priceHour: '', priceHalfDay: '', priceDay: '', status: 'mavjud' });

  const openForCreate = () => {
    setForm({ id: `i${Date.now()}`, name: '', category: '', stock: '', available: '', priceHour: '', priceHalfDay: '', priceDay: '', status: 'mavjud' });
    setEditing(true);
  };

  const openForEdit = (item) => {
    setForm({ ...item });
    setEditing(true);
  };

  const onSave = () => {
    if (!form.name || !form.category) {
      notify('Toʻldiring', 'Iltimos, nom va kategoriya kiriting');
      return;
    }
    saveItem(form);
    setEditing(false);
  };

  const onDelete = (id) => {
    confirmAction('Oʻchirish', 'Haqiqatdan ham oʻchirmoqchimisiz?', () => deleteItem(id), 'Oʻchirish');
  };

  const totalProducts = useMemo(() => (inventory || []).reduce((sum, it) => sum + (Number(it.available) || 0), 0), [inventory]);

  const renderItem = ({ item }) => (
    <View className="bg-white dark:bg-slate-800 rounded-lg p-3 mb-3 border border-gray-200 dark:border-slate-700">
      <View className="flex-row justify-between">
        <Text className="text-lg font-semibold text-slate-900 dark:text-white">{item.name}</Text>
        <Text className="text-sm text-slate-500 dark:text-slate-300">{item.category}</Text>
      </View>

      <View className="flex-row justify-between mt-2">
        <View>
          <Text className="text-sm text-slate-600 dark:text-slate-300">Mavjud: <Text className="font-medium text-slate-900 dark:text-white">{item.available}</Text></Text>
          <Text className="text-sm text-slate-600 dark:text-slate-300">Zaxira: {item.stock}</Text>
        </View>
        <View className="items-end">
          <Text className="text-sm text-slate-600 dark:text-slate-300">/soat: {item.priceHour}</Text>
          <Text className="text-sm text-slate-600 dark:text-slate-300">/yarim: {item.priceHalfDay}</Text>
          <Text className="text-sm text-slate-600 dark:text-slate-300">/kun: {item.priceDay}</Text>
        </View>
      </View>

      <View className="flex-row mt-3 gap-3">
        <TouchableOpacity onPress={() => openForEdit(item)} className="bg-yellow-500 px-3 py-2 rounded">
          <Text className="text-white">Tahrirlash</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onDelete(item.id)} className="bg-red-600 px-3 py-2 rounded">
          <Text className="text-white">Oʻchirish</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900 p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-2xl font-bold text-slate-900 dark:text-white">Inventarizatsiya</Text>
          <Text className="text-sm text-slate-600 dark:text-slate-300">Jami mavjud asboblar: {totalProducts}</Text>
        </View>
        <TouchableOpacity onPress={openForCreate} className="bg-blue-600 px-4 py-2 rounded">
          <Text className="text-white">Yangi qo'shish</Text>
        </TouchableOpacity>
      </View>

      {editing && (
        <View className="mb-4 bg-white dark:bg-slate-800 p-3 rounded border border-gray-200 dark:border-slate-700">
          <Text className="text-base font-semibold text-slate-900 dark:text-white mb-2">Mahsulot ma'lumotlari</Text>

          <TextInput className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Nomi" value={form.name} onChangeText={(t) => setForm((s) => ({ ...s, name: t }))} />
          <TextInput className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Kategoriya" value={form.category} onChangeText={(t) => setForm((s) => ({ ...s, category: t }))} />

          <View className="flex-row gap-2">
            <TextInput className="flex-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Zaxira (stock)" keyboardType="numeric" value={String(form.stock)} onChangeText={(t) => setForm((s) => ({ ...s, stock: t }))} />
            <TextInput className="flex-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Mavjud (available)" keyboardType="numeric" value={String(form.available)} onChangeText={(t) => setForm((s) => ({ ...s, available: t }))} />
          </View>

          <View className="flex-row gap-2">
            <TextInput className="flex-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Narx /soat" keyboardType="numeric" value={String(form.priceHour)} onChangeText={(t) => setForm((s) => ({ ...s, priceHour: t }))} />
            <TextInput className="flex-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Narx /yarim kun" keyboardType="numeric" value={String(form.priceHalfDay)} onChangeText={(t) => setForm((s) => ({ ...s, priceHalfDay: t }))} />
          </View>

          <TextInput className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded mb-2" placeholder="Narx /kun" keyboardType="numeric" value={String(form.priceDay)} onChangeText={(t) => setForm((s) => ({ ...s, priceDay: t }))} />

          <View className="flex-row gap-2 mt-2">
            <TouchableOpacity onPress={onSave} className="bg-green-600 px-4 py-2 rounded">
              <Text className="text-white">Saqlash</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setEditing(false)} className="bg-gray-400 px-4 py-2 rounded">
              <Text className="text-white">Bekor</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList data={inventory} keyExtractor={(i) => i.id} renderItem={renderItem} contentContainerStyle={{ paddingBottom: 140 }} />
    </View>
  );
}
