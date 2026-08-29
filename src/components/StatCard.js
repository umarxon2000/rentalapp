import React from 'react';
import { View, Text } from 'react-native';

export default function StatCard({ label, value, accentColor }) {
  return (
    <View 
      className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border"
      style={{ 
        borderColor: accentColor, 
        borderWidth: 1,
      }}
    >
      <Text 
        className="text-xl font-extrabold text-slate-900 dark:text-white"
        numberOfLines={1} 
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2">
        {label}
      </Text>
    </View>
  );
}