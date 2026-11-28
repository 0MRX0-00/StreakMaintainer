import { Stack } from 'expo-router';
import React from 'react';
import { Colors } from '../../components/Theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.bgDeep },
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
