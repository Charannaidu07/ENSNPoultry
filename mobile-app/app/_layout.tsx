import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider } from '../storage/AppContext';
import { COLORS } from '../constants/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" backgroundColor={COLORS.primaryDark} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.primaryDark },
            headerTintColor: '#ffffff',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: COLORS.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="markets" options={{ title: 'All India Markets' }} />
          <Stack.Screen name="comparison" options={{ title: 'Company & Market Compare' }} />
          <Stack.Screen name="alerts" options={{ title: 'Alerts & Notifications' }} />
          <Stack.Screen name="predictions" options={{ title: 'AI Market Intelligence' }} />
          <Stack.Screen name="calculators" options={{ title: 'Poultry Calculators' }} />
          <Stack.Screen name="farm" options={{ title: 'Farm Management' }} />
          <Stack.Screen name="submit-rate" options={{ title: 'Submit Market Rate' }} />
          <Stack.Screen name="profile" options={{ title: 'Profile & Settings' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
