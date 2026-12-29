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
          <Stack.Screen name="broilers" options={{ title: 'Broiler Rates' }} />
          <Stack.Screen name="chicks" options={{ title: 'Chick Prices' }} />
          <Stack.Screen name="eggs" options={{ title: 'Egg Prices (NECC)' }} />
          <Stack.Screen name="layers" options={{ title: 'Layer & Cull Birds' }} />
          <Stack.Screen name="parents" options={{ title: 'Parent Stock' }} />
          <Stack.Screen name="feed" options={{ title: 'Feed & Raw Materials' }} />
          <Stack.Screen name="markets" options={{ title: 'All India Markets' }} />
          <Stack.Screen name="comparison" options={{ title: 'Market Comparisons' }} />
          <Stack.Screen name="companies" options={{ title: 'Company-Wise Rates' }} />
          <Stack.Screen name="alerts" options={{ title: 'Price Alerts' }} />
          <Stack.Screen name="calculators" options={{ title: 'Poultry Calculators' }} />
          <Stack.Screen name="farm" options={{ title: 'Farm Management' }} />
          <Stack.Screen name="sources" options={{ title: 'Source Information' }} />
          <Stack.Screen name="profile" options={{ title: 'Settings' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
