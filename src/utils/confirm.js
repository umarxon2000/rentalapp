import { Alert, Platform } from 'react-native';

// react-native-web'da Alert.alert ko'p tugmali dialogni ko'rsatmaydi,
// shuning uchun web'da window.confirm / window.alert ishlatamiz.

export function confirmAction(title, message, onConfirm, confirmLabel = 'Tasdiqlash') {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    if (typeof window !== 'undefined' && window.confirm(text)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Bekor qilish', style: 'cancel' },
    { text: confirmLabel, onPress: onConfirm },
  ]);
}

export function notify(title, message) {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    if (typeof window !== 'undefined') window.alert(text);
    return;
  }
  Alert.alert(title, message);
}
