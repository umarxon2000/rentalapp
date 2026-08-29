import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Linking, Share } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { computeLicense, STATUS_LABEL } from '../license/status';
import { verifyToken } from '../license/verify';
import { BILLING } from '../license/config';
import { confirmAction, notify } from '../utils/confirm';

function money(v = 0) {
  try {
    return `${Number(v).toLocaleString('uz-UZ')} so‘m`;
  } catch (e) {
    return `${v} so‘m`;
  }
}

const STATUS_TONE = {
  trial: { box: 'bg-gold-500/15 border-gold-500/40', text: 'text-gold-600 dark:text-gold-400' },
  active: { box: 'bg-emerald-500/15 border-emerald-500/40', text: 'text-emerald-600 dark:text-emerald-400' },
  grace: { box: 'bg-red-500/15 border-red-500/40', text: 'text-red-600 dark:text-red-400' },
  expired: { box: 'bg-red-500/15 border-red-500/40', text: 'text-red-600 dark:text-red-400' },
};

function Card({ title, children }) {
  return (
    <View className="rounded-2xl bg-white dark:bg-ink-950 border border-ink-200 dark:border-ink-800 p-4 mb-4">
      {title ? (
        <Text className="text-sm font-bold text-ink-400 uppercase tracking-wider mb-3">{title}</Text>
      ) : null}
      {children}
    </View>
  );
}

function Row({ label, value, valueClass = '' }) {
  return (
    <View className="flex-row justify-between py-2 border-b border-ink-100 dark:border-ink-900">
      <Text className="text-sm text-ink-500">{label}</Text>
      <Text className={`text-sm font-semibold text-ink-950 dark:text-ink-100 ${valueClass}`} selectable>
        {value}
      </Text>
    </View>
  );
}

const FIELD =
  'w-full rounded-xl border border-ink-300 dark:border-ink-700 bg-white dark:bg-ink-950 px-3 py-2.5 text-sm text-ink-950 dark:text-ink-100';

export default function Settings() {
  const license = useAppStore((s) => s.license);
  const businessProfile = useAppStore((s) => s.businessProfile);
  const setBusinessProfile = useAppStore((s) => s.setBusinessProfile);
  const setLicenseToken = useAppStore((s) => s.setLicenseToken);
  const clearLicenseToken = useAppStore((s) => s.clearLicenseToken);

  const lic = useMemo(() => computeLicense(license || {}), [license]);

  const [biz, setBiz] = useState(businessProfile || { name: '', owner: '', phone: '' });
  const [tokenInput, setTokenInput] = useState('');

  const saveBiz = () => {
    setBusinessProfile({
      name: biz.name.trim(),
      owner: biz.owner.trim(),
      phone: biz.phone.trim(),
    });
    notify('Saqlandi', 'Biznes ma’lumotlari yangilandi.');
  };

  const activate = () => {
    const t = tokenInput.trim();
    if (!t) return notify('E‘tibor bering', 'Faollashtirish kalitini kiriting.');
    const v = verifyToken(t);
    if (!v.ok) return notify('Kalit qabul qilinmadi', v.reason);
    const dev = v.payload.device;
    if (dev && license?.deviceId && String(dev) !== String(license.deviceId)) {
      return notify('Kalit qabul qilinmadi', 'Bu kalit boshqa qurilma uchun berilgan.');
    }
    setLicenseToken(t);
    setTokenInput('');
    notify('Faollashtirildi', `Obuna ${v.payload.exp} gacha faol.`);
  };

  const removeLicense = () => {
    confirmAction(
      'Litsenziyani olib tashlash',
      'Joriy kalit o‘chiriladi va ilova sinov/faqat o‘qish holatiga qaytadi.',
      () => clearLicenseToken(),
      'Olib tashlash'
    );
  };

  const shareDeviceId = () => {
    Share.share({
      message: `renthub qurilma ID: ${license?.deviceId || '—'}${
        biz.name ? `\nBiznes: ${biz.name}` : ''
      }`,
    });
  };

  const openTelegram = () => {
    const u = (BILLING.telegram || '').replace(/^@/, '');
    if (u) Linking.openURL(`https://t.me/${u}`).catch(() => {});
  };
  const openPhone = () => {
    if (BILLING.supportPhone) Linking.openURL(`tel:${BILLING.supportPhone.replace(/\s/g, '')}`).catch(() => {});
  };

  const tone = STATUS_TONE[lic.status] || STATUS_TONE.trial;
  const statusLabel = STATUS_LABEL[lic.status];

  return (
    <ScrollView
      className="flex-1 bg-ink-50 dark:bg-black"
      contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <Text className="text-2xl font-bold text-ink-950 dark:text-ink-100">Profil</Text>
      <Text className="text-sm text-ink-500 mb-4">Obuna, to‘lov va biznes ma’lumotlari</Text>

      {/* Obuna holati */}
      <Card title="Obuna holati">
        <View className={`self-start rounded-full border px-3 py-1 mb-3 ${tone.box}`}>
          <Text className={`text-xs font-bold ${tone.text}`}>{statusLabel}</Text>
        </View>

        {lic.status === 'trial' && (
          <Row label="Sinov tugaydi" value={`${lic.validUntil} • ${Math.max(0, lic.daysLeft)} kun qoldi`} />
        )}
        {lic.status === 'active' && (
          <>
            <Row label="Amal qiladi" value={`${lic.validUntil} gacha`} />
            <Row label="Qolgan" value={`${Math.max(0, lic.daysLeft)} kun`} />
          </>
        )}
        {lic.status === 'grace' && (
          <>
            <Row label="Muddat tugagan" value={lic.validUntil} />
            <Row label="Grace" value={`yana ${lic.graceLeft} kun`} valueClass="text-red-500" />
          </>
        )}
        {lic.status === 'expired' && (
          <Row label="Holat" value="Faqat o‘qish rejimi" valueClass="text-red-500" />
        )}

        {lic.plan ? <Row label="Tarif" value={lic.plan} /> : null}
        {lic.biz ? <Row label="Biznes" value={lic.biz} /> : null}
        {lic.tokenReason ? (
          <Text className="text-xs text-red-500 mt-2">Kalit muammosi: {lic.tokenReason}</Text>
        ) : null}
      </Card>

      {/* To'lov */}
      <Card title="To‘lov">
        <Row label="Oylik obuna" value={money(BILLING.priceMonthly)} />
        <Row label="Karta raqami" value={BILLING.cardNumber} />
        <Row label="Karta egasi" value={BILLING.cardHolder} />
        <View className="flex-row gap-2 mt-3">
          <TouchableOpacity onPress={openTelegram} className="flex-1 rounded-xl bg-gold-500 py-2.5 items-center">
            <Text className="font-bold text-black">Telegram</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openPhone}
            className="flex-1 rounded-xl border border-ink-300 dark:border-ink-700 py-2.5 items-center"
          >
            <Text className="font-bold text-ink-800 dark:text-ink-200">Qo‘ng‘iroq</Text>
          </TouchableOpacity>
        </View>
        <Text className="text-xs text-ink-500 mt-3">
          Kartaga o‘tkazma qilib, chekni Telegram orqali yuboring. Javoban faollashtirish kaliti keladi.
        </Text>
      </Card>

      {/* Faollashtirish */}
      <Card title="Faollashtirish">
        <Text className="text-xs text-ink-500 mb-2">Kalitni shu yerga qo‘ying:</Text>
        <TextInput
          value={tokenInput}
          onChangeText={setTokenInput}
          placeholder="eyJ...  .  ..."
          placeholderTextColor="#a09d97"
          multiline
          className={`${FIELD} h-24`}
          style={{ textAlignVertical: 'top' }}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity onPress={activate} className="mt-3 rounded-xl bg-gold-500 py-3 items-center">
          <Text className="font-bold text-black">Faollashtirish</Text>
        </TouchableOpacity>

        <View className="mt-4 rounded-xl bg-ink-100 dark:bg-ink-900 p-3">
          <Text className="text-xs text-ink-500">Qurilma ID (kalit shu ID ga bog‘lanadi):</Text>
          <Text className="text-sm font-bold text-ink-950 dark:text-ink-100 mt-1" selectable>
            {license?.deviceId || '—'}
          </Text>
          <View className="flex-row gap-2 mt-3">
            <TouchableOpacity
              onPress={shareDeviceId}
              className="rounded-lg border border-ink-300 dark:border-ink-700 px-3 py-1.5"
            >
              <Text className="text-xs text-ink-800 dark:text-ink-200">ID ni ulashish</Text>
            </TouchableOpacity>
            {license?.token ? (
              <TouchableOpacity
                onPress={removeLicense}
                className="rounded-lg border border-red-500 px-3 py-1.5"
              >
                <Text className="text-xs text-red-500">Litsenziyani olib tashlash</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Card>

      {/* Biznes ma'lumotlari */}
      <Card title="Biznes ma’lumotlari">
        <Text className="text-xs text-ink-500 mb-2">Ism</Text>
        <TextInput
          value={biz.name}
          onChangeText={(t) => setBiz((s) => ({ ...s, name: t }))}
          placeholder="Masalan: Qarshi Prokat"
          placeholderTextColor="#a09d97"
          className={FIELD}
        />
        <Text className="text-xs text-ink-500 mb-2 mt-3">Egasi</Text>
        <TextInput
          value={biz.owner}
          onChangeText={(t) => setBiz((s) => ({ ...s, owner: t }))}
          placeholder="Ism familiya"
          placeholderTextColor="#a09d97"
          className={FIELD}
        />
        <Text className="text-xs text-ink-500 mb-2 mt-3">Telefon</Text>
        <TextInput
          value={biz.phone}
          onChangeText={(t) => setBiz((s) => ({ ...s, phone: t }))}
          placeholder="+998 ..."
          placeholderTextColor="#a09d97"
          keyboardType="phone-pad"
          className={FIELD}
        />
        <TouchableOpacity onPress={saveBiz} className="mt-3 rounded-xl bg-gold-500 py-2.5 items-center">
          <Text className="font-bold text-black">Saqlash</Text>
        </TouchableOpacity>
      </Card>

      <Text className="text-center text-xs text-ink-400 mt-2">
        renthub • litsenziya {license?.deviceId ? `#${String(license.deviceId).slice(-4)}` : ''}
      </Text>
    </ScrollView>
  );
}
