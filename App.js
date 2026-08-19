import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';

const customers = [
  { id: 'c1', name: 'Oquv Jamoasi', phone: '+998 90 123 45 67' },
  { id: 'c2', name: 'Qurilish Servis', phone: '+998 93 765 43 21' },
  { id: 'c3', name: 'Katta Binolar MCHJ', phone: '+998 97 112 22 33' },
  { id: 'c4', name: 'Shahar Ta’mirlash', phone: '+998 55 432 10 90' },
];

const inventorySeed = [
  { id: 'i1', name: 'Lessa 3m', category: 'Qurilish materiallari', stock: 14, available: 8, priceHour: 2500, priceHalfDay: 12000, priceDay: 22000, status: 'mavjud' },
  { id: 'i2', name: 'Taxta 2x4', category: 'Material', stock: 42, available: 30, priceHour: 1800, priceHalfDay: 9000, priceDay: 17000, status: 'mavjud' },
  { id: 'i3', name: 'Apalovka', category: 'Asbob', stock: 20, available: 12, priceHour: 3000, priceHalfDay: 15000, priceDay: 28000, status: 'mavjud' },
  { id: 'i4', name: 'Bayok', category: 'Qurilish asboblari', stock: 8, available: 4, priceHour: 4000, priceHalfDay: 18000, priceDay: 34000, status: 'mavjud' },
  { id: 'i5', name: 'Arava', category: 'Transport', stock: 5, available: 3, priceHour: 7000, priceHalfDay: 26000, priceDay: 46000, status: 'mavjud' },
];

const orderSeed = [
  { id: 'o1', customerId: 'c1', customerName: 'Oquv Jamoasi', item: 'Lessa 3m', qty: 4, total: 96000, status: 'active', date: '2026-08-18' },
  { id: 'o2', customerId: 'c2', customerName: 'Qurilish Servis', item: 'Apalovka', qty: 2, total: 56000, status: 'returned', date: '2026-08-12' },
  { id: 'o3', customerId: 'c3', customerName: 'Katta Binolar MCHJ', item: 'Bayok', qty: 1, total: 34000, status: 'pending', date: '2026-08-19' },
  { id: 'o4', customerId: 'c4', customerName: 'Shahar Ta’mirlash', item: 'Arava', qty: 1, total: 46000, status: 'active', date: '2026-08-17' },
];

const tabs = ['Dashboard', 'Inventory', 'Orders', 'Returns', 'Reports', 'Settings'];

const tariffPlans = [
  { name: 'Ijaralar Standart', price: '149 000 so’m/oy', description: 'Kichik va o’rta biznes uchun' },
  { name: 'Ijaralar Oddiy', price: '299 000 so’m/oy', description: 'Kengaytirilgan reportlar va qo’shimcha xususiyatlar' },
  { name: 'Ijaralar Pro', price: '499 000 so’m/oy', description: 'Katta jamoa va avtomatlashtirilgan hisobotlar' },
];

function formatPrice(value) {
  return `${value.toLocaleString('uz-UZ')} so’m`;
}

function App() {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [inventory, setInventory] = useState(inventorySeed);
  const [orders, setOrders] = useState(orderSeed);
  const [customerId, setCustomerId] = useState(customers[0].id);
  const [itemId, setItemId] = useState(inventorySeed[0].id);
  const [quantity, setQuantity] = useState(1);
  const [rentalDays, setRentalDays] = useState(2);

  const dashboardStats = useMemo(() => {
    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
    const activeOrders = orders.filter((order) => order.status === 'active').length;
    const returnedOrders = orders.filter((order) => order.status === 'returned').length;
    const totalProducts = inventory.reduce((sum, item) => sum + item.available, 0);
    const customersServed = new Set(orders.map((order) => order.customerId)).size;

    return {
      totalRevenue,
      activeOrders,
      returnedOrders,
      totalProducts,
      customersServed,
    };
  }, [inventory, orders]);

  const revenueBars = [42, 64, 58, 88, 72, 96];

  const addOrder = () => {
    const selectedCustomer = customers.find((customer) => customer.id === customerId);
    const selectedItem = inventory.find((product) => product.id === itemId);

    if (!selectedCustomer || !selectedItem) {
      return;
    }

    const finalQty = Number(quantity);
    const rentalPrice = selectedItem.priceDay * finalQty * Number(rentalDays);

    if (finalQty > selectedItem.available) {
      return;
    }

    const newOrder = {
      id: `o${Date.now()}`,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      item: selectedItem.name,
      qty: finalQty,
      total: rentalPrice,
      status: 'active',
      date: new Date().toISOString().slice(0, 10),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setInventory((prev) =>
      prev.map((product) =>
        product.id === selectedItem.id
          ? { ...product, available: product.available - finalQty }
          : product
      )
    );
    setQuantity(1);
  };

  const returnOrder = (orderId) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: 'returned' } : order
      )
    );
  };

  const renderDashboard = () => (
    <View style={styles.screen}> 
      <Text style={styles.sectionTitle}>Dashboard</Text>
      <Text style={styles.subTitle}>Umumiy ko’rsatkichlar</Text>

      <View style={styles.cardGrid}>
        <StatCard label="Jami daromad" value={formatPrice(dashboardStats.totalRevenue)} accent="#5B8CFF" />
        <StatCard label="Faol buyurtmalar" value={String(dashboardStats.activeOrders)} accent="#22C55E" />
        <StatCard label="Qaytarilgan" value={String(dashboardStats.returnedOrders)} accent="#F59E0B" />
        <StatCard label="Barcha mahsulotlar" value={String(dashboardStats.totalProducts)} accent="#8B5CF6" />
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.cardLabel}>Oy bo’yicha daromad</Text>
        <View style={styles.chartRow}>
          {revenueBars.map((bar, index) => (
            <View key={index} style={styles.chartColumnWrap}>
              <View style={[styles.chartBar, { height: bar * 2 }]} />
              <Text style={styles.chartLabel}>{['Yan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][index]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.listCard}>
        <Text style={styles.cardLabel}>Eng faol mijozlar</Text>
        {customers.slice(0, 3).map((customer) => (
          <View key={customer.id} style={styles.listRow}>
            <View>
              <Text style={styles.listTitle}>{customer.name}</Text>
              <Text style={styles.listMeta}>{customer.phone}</Text>
            </View>
            <Text style={styles.badge}>{customer.id === 'c1' ? '2 ta buyurtma' : '1 ta buyurtma'}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderInventory = () => (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Inventory</Text>
      <Text style={styles.subTitle}>Mavjud asboblar va qolgan soni</Text>
      {inventory.map((item) => (
        <View key={item.id} style={styles.itemCard}>
          <View>
            <Text style={styles.itemTitle}>{item.name}</Text>
            <Text style={styles.itemMeta}>{item.category}</Text>
          </View>
          <View style={styles.itemRight}>
            <Text style={styles.itemStock}>{item.available} ta mavjud</Text>
            <Text style={styles.itemPrice}>{formatPrice(item.priceDay)} / kun</Text>
          </View>
        </View>
      ))}
    </View>
  );

  const renderOrders = () => (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Buyurtmalar</Text>
      <Text style={styles.subTitle}>Yangi buyurtma yaratish</Text>

      <View style={styles.formCard}>
        <Text style={styles.formLabel}>Mijoz</Text>
        {customers.map((customer) => (
          <Pressable
            key={customer.id}
            style={[styles.optionButton, customerId === customer.id && styles.optionButtonActive]}
            onPress={() => setCustomerId(customer.id)}
          >
            <Text style={customerId === customer.id ? styles.optionTextActive : styles.optionText}>{customer.name}</Text>
          </Pressable>
        ))}

        <Text style={[styles.formLabel, { marginTop: 16 }]}>Mahsulot</Text>
        {inventory.map((item) => (
          <Pressable
            key={item.id}
            style={[styles.optionButton, itemId === item.id && styles.optionButtonActive]}
            onPress={() => setItemId(item.id)}
          >
            <Text style={itemId === item.id ? styles.optionTextActive : styles.optionText}>{item.name}</Text>
          </Pressable>
        ))}

        <View style={styles.counterRow}>
          <Text style={styles.formLabel}>Miqdor</Text>
          <View style={styles.counterButtonWrap}>
            <Pressable style={styles.counterButton} onPress={() => setQuantity((value) => Math.max(1, value - 1))}><Text>-</Text></Pressable>
            <Text style={styles.counterValue}>{quantity}</Text>
            <Pressable style={styles.counterButton} onPress={() => setQuantity((value) => value + 1)}><Text>+</Text></Pressable>
          </View>
        </View>

        <View style={styles.counterRow}>
          <Text style={styles.formLabel}>Kunlar</Text>
          <View style={styles.counterButtonWrap}>
            <Pressable style={styles.counterButton} onPress={() => setRentalDays((value) => Math.max(1, value - 1))}><Text>-</Text></Pressable>
            <Text style={styles.counterValue}>{rentalDays}</Text>
            <Pressable style={styles.counterButton} onPress={() => setRentalDays((value) => value + 1)}><Text>+</Text></Pressable>
          </View>
        </View>

        <Pressable style={styles.primaryButton} onPress={addOrder}>
          <Text style={styles.primaryButtonText}>Buyurtma yaratish</Text>
        </Pressable>
      </View>

      <View style={styles.listCard}>
        <Text style={styles.cardLabel}>So’nggi buyurtmalar</Text>
        {orders.slice(0, 4).map((order) => (
          <View key={order.id} style={styles.listRow}>
            <View>
              <Text style={styles.listTitle}>{order.customerName}</Text>
              <Text style={styles.listMeta}>{order.item} • {order.qty} dona</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.listPrice}>{formatPrice(order.total)}</Text>
              <Text style={[styles.statusText, order.status === 'active' ? styles.statusActive : styles.statusReturned]}>{order.status}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const renderReturns = () => (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Qaytaruv</Text>
      <Text style={styles.subTitle}>Mijozdan qaytgan mahsulotlar va holatlari</Text>
      {orders.map((order) => (
        <View key={order.id} style={styles.itemCard}>
          <View>
            <Text style={styles.itemTitle}>{order.customerName}</Text>
            <Text style={styles.itemMeta}>{order.item} • {order.qty} dona • {order.date}</Text>
          </View>
          <Pressable
            style={[styles.smallButton, order.status === 'returned' ? styles.smallButtonDisabled : styles.smallButtonPrimary]}
            onPress={() => returnOrder(order.id)}
            disabled={order.status === 'returned'}
          >
            <Text style={styles.smallButtonText}>{order.status === 'returned' ? 'Qaytarildi' : 'Qaytardi'}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );

  const renderReports = () => (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Hisobotlar</Text>
      <Text style={styles.subTitle}>Har oy, hafta va yillik ko’rsatkichlar</Text>

      <View style={styles.reportCard}>
        <Text style={styles.reportTitle}>Oylik daromad</Text>
        <Text style={styles.reportValue}>{formatPrice(dashboardStats.totalRevenue)}</Text>
      </View>
      <View style={styles.reportCard}>
        <Text style={styles.reportTitle}>Harakat qilingan mijozlar</Text>
        <Text style={styles.reportValue}>{dashboardStats.customersServed} kishi</Text>
      </View>
      <View style={styles.reportCard}>
        <Text style={styles.reportTitle}>Faol asboblar</Text>
        <Text style={styles.reportValue}>{dashboardStats.totalProducts} dona</Text>
      </View>
    </View>
  );

  const renderSettings = () => (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Settings</Text>
      <Text style={styles.subTitle}>Tariflar va profil sozlamalari</Text>

      {tariffPlans.map((plan) => (
        <View key={plan.name} style={styles.tariffCard}>
          <Text style={styles.tariffName}>{plan.name}</Text>
          <Text style={styles.tariffPrice}>{plan.price}</Text>
          <Text style={styles.tariffText}>{plan.description}</Text>
        </View>
      ))}

      <Pressable style={styles.primaryButton}>
        <Text style={styles.primaryButtonText}>Log out</Text>
      </Pressable>
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'Dashboard':
        return renderDashboard();
      case 'Inventory':
        return renderInventory();
      case 'Orders':
        return renderOrders();
      case 'Returns':
        return renderReturns();
      case 'Reports':
        return renderReports();
      case 'Settings':
        return renderSettings();
      default:
        return renderDashboard();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>RentalHub</Text>
        <Text style={styles.headerSubtitle}>Qurilish asboblari ijara boshqaruvi</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>{renderContent()}</ScrollView>

      <View style={styles.tabBar}>
        {tabs.map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tabItem, activeTab === tab && styles.tabItemActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <View style={[styles.statCard, { borderColor: accent }]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FF',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 14,
    backgroundColor: '#102A43',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    color: '#CBF1FF',
    marginTop: 4,
    fontSize: 14,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  screen: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#102A43',
  },
  subTitle: {
    fontSize: 14,
    color: '#52657A',
    marginTop: 4,
    marginBottom: 16,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#102A43',
  },
  statLabel: {
    marginTop: 8,
    color: '#52657A',
    fontSize: 12,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardLabel: {
    color: '#102A43',
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 16,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    justifyContent: 'space-between',
  },
  chartColumnWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  chartBar: {
    width: 18,
    backgroundColor: '#5B8CFF',
    borderRadius: 10,
    minHeight: 20,
  },
  chartLabel: {
    marginTop: 8,
    fontSize: 10,
    color: '#52657A',
  },
  listCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2FF',
  },
  listTitle: {
    color: '#102A43',
    fontWeight: '600',
    fontSize: 15,
  },
  listMeta: {
    color: '#52657A',
    fontSize: 12,
    marginTop: 3,
  },
  listPrice: {
    color: '#102A43',
    fontWeight: '700',
    fontSize: 13,
  },
  badge: {
    backgroundColor: '#E0F2FE',
    color: '#0369A1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 11,
    fontWeight: '600',
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#102A43',
  },
  itemMeta: {
    color: '#52657A',
    marginTop: 4,
    fontSize: 12,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemStock: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 12,
  },
  itemPrice: {
    marginTop: 4,
    color: '#52657A',
    fontSize: 12,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  formLabel: {
    color: '#102A43',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 8,
  },
  optionButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    marginBottom: 8,
  },
  optionButtonActive: {
    backgroundColor: '#102A43',
  },
  optionText: {
    color: '#102A43',
    fontWeight: '600',
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  counterRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterButtonWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  counterButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#102A43',
    minWidth: 24,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: '#5B8CFF',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 18,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
    marginTop: 4,
  },
  statusActive: {
    color: '#0F766E',
  },
  statusReturned: {
    color: '#7C3AED',
  },
  smallButton: {
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  smallButtonPrimary: {
    backgroundColor: '#10B981',
  },
  smallButtonDisabled: {
    backgroundColor: '#E2E8F0',
  },
  smallButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  reportCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  reportTitle: {
    color: '#52657A',
    fontSize: 13,
  },
  reportValue: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: '700',
    color: '#102A43',
  },
  tariffCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  tariffName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#102A43',
  },
  tariffPrice: {
    marginTop: 8,
    color: '#5B8CFF',
    fontWeight: '700',
    fontSize: 18,
  },
  tariffText: {
    marginTop: 6,
    color: '#52657A',
    fontSize: 12,
  },
  tabBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  tabItem: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
  },
  tabItemActive: {
    backgroundColor: '#E0EAFF',
  },
  tabText: {
    fontSize: 11,
    color: '#52657A',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#102A43',
  },
});

export default App;
