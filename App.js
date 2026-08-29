import './global.css';
import React, { useEffect, useMemo } from 'react';
import { View, Text, Dimensions, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useColorScheme } from 'nativewind';

// Global Store
import { useAppStore } from './src/store/useAppStore';
import { computeLicense } from './src/license/status';

// Ekranlar
import Dashboard from './src/screens/Dashboard';
import Inventory from './src/screens/Inventory';
import Orders from './src/screens/Orders';
import Returns from './src/screens/Returns';
import Reports from './src/screens/Reports';
import Settings from './src/screens/Settings';

const TAB_ICONS = {
  Dashboard: '🏠',
  Inventory: '📦',
  Orders: '🧾',
  Returns: '🔄',
  Reports: '📊',
  Settings: '⚙️',
};

// Dizayn ranglari: tilla + qora + kul
const C = {
  black: '#0e0d0c',
  greyDark: '#1a1917',
  greyBorderDark: '#2a2925',
  greyBorderLight: '#e0dedb',
  sceneLight: '#f7f7f6',
  white: '#ffffff',
  gold: '#bd9128',
};

const Tab = createBottomTabNavigator();

// Sinov/grace/muddat tugash haqidagi ogohlantirish tasmasi
function LicenseBanner({ lic, onPress }) {
  let text = null;
  let tone = 'bg-gold-500';
  if (lic.status === 'expired') {
    text = 'Faqat o‘qish rejimi — obunani yangilang. Profil ▸';
    tone = 'bg-red-600';
  } else if (lic.status === 'grace') {
    text = `To‘lov muddati o‘tdi — ${lic.graceLeft} kun ichida to‘lang. Profil ▸`;
    tone = 'bg-red-600';
  } else if (lic.status === 'trial' && lic.daysLeft <= 7) {
    text = `Sinov muddati: ${Math.max(0, lic.daysLeft)} kun qoldi. Profil ▸`;
    tone = 'bg-gold-600';
  } else if (lic.status === 'active' && lic.daysLeft <= 5) {
    text = `Obuna ${Math.max(0, lic.daysLeft)} kundan keyin tugaydi. Profil ▸`;
    tone = 'bg-gold-600';
  }
  if (!text) return null;
  return (
    <TouchableOpacity onPress={onPress} className={`${tone} px-5 py-2`}>
      <Text className="text-center text-xs font-bold text-black">{text}</Text>
    </TouchableOpacity>
  );
}

function AppShell() {
  const windowWidth = Dimensions.get('window').width;
  const isSmall = windowWidth < 420;
  const insets = useSafeAreaInsets();
  const navRef = useNavigationContainerRef();

  const { colorScheme, setColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const themePref = useAppStore((state) => state.theme);
  const setThemePref = useAppStore((state) => state.setTheme);

  // Litsenziya
  const license = useAppStore((state) => state.license);
  const initLicense = useAppStore((state) => state.initLicense);
  const setReadOnly = useAppStore((state) => state.setReadOnly);
  const lic = useMemo(() => computeLicense(license || {}), [license]);

  useEffect(() => {
    initLicense();
  }, [initLicense]);

  useEffect(() => {
    setReadOnly(lic.status === 'expired');
  }, [lic.status, setReadOnly]);

  useEffect(() => {
    if (!setColorScheme) return;
    setColorScheme(themePref);
  }, [themePref, setColorScheme]);

  const onTogglePress = () => setThemePref(isDark ? 'light' : 'dark');
  const goProfile = () => {
    try {
      navRef.navigate('Settings');
    } catch (e) {}
  };

  // Telefon tizim navigatsiya paneli tab bar'ni to'sib qo'ymasligi uchun:
  // haqiqiy pastki inset olinadi, lekin kamida 28px joy qoldiriladi
  // (ba'zi qurilmalarда inset xato 0 qaytadi).
  const bottomInset = Math.max(insets.bottom, 28);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-ink-900 dark:bg-ink-950">
      <StatusBar barStyle="light-content" backgroundColor={C.black} />

      <NavigationContainer ref={navRef}>
        {/* Global Header */}
        <View className="px-5 pt-6 pb-4 bg-ink-950 flex-row items-center justify-between">
          <View>
            <Text className={`font-bold text-gold-400 tracking-wide ${isSmall ? 'text-2xl' : 'text-3xl'}`}>
              renthub
            </Text>
            <Text className="text-sm text-ink-400 mt-1">Qurilish asboblari ijara boshqaruvi</Text>
          </View>

          <TouchableOpacity
            onPress={onTogglePress}
            className="ml-2 w-9 h-9 items-center justify-center rounded-xl border border-ink-800 active:bg-ink-800"
          >
            <Text className="text-xl">{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
        </View>

        <LicenseBanner lic={lic} onPress={goProfile} />

        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarShowLabel: false,
            tabBarIcon: ({ focused }) => {
              const icon = TAB_ICONS[route.name] || '❓';
              return (
                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: isSmall ? 26 : 30, opacity: focused ? 1 : 0.5 }}>{icon}</Text>
                  <View
                    style={{
                      marginTop: 6,
                      width: 26,
                      height: 3.5,
                      borderRadius: 2,
                      backgroundColor: focused ? C.gold : 'transparent',
                    }}
                  />
                </View>
              );
            },
            tabBarItemStyle: { paddingTop: 6 },
            tabBarStyle: {
              backgroundColor: isDark ? C.black : C.white,
              borderTopWidth: 1,
              borderTopColor: isDark ? C.greyBorderDark : C.greyBorderLight,
              height: 76 + bottomInset,
              paddingBottom: bottomInset,
              paddingTop: 14,
              elevation: 12,
              shadowOpacity: 0.12,
              shadowRadius: 12,
            },
            sceneContainerStyle: {
              backgroundColor: isDark ? C.greyDark : C.sceneLight,
            },
          })}
        >
          <Tab.Screen name="Dashboard" component={Dashboard} />
          <Tab.Screen name="Inventory" component={Inventory} />
          <Tab.Screen name="Orders" component={Orders} />
          <Tab.Screen name="Returns" component={Returns} />
          <Tab.Screen name="Reports" component={Reports} />
          <Tab.Screen name="Settings" component={Settings} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppShell />
    </SafeAreaProvider>
  );
}
