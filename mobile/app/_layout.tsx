import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Colors } from '../components/Theme';
import { AuthProvider, useAuth } from '../services/authContext';

function RootNavigationGuard() {
  const { user, isHydrating } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isHydrating) return;

    const segmentList = segments as string[];
    const inAuthGroup = segmentList[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      const currentAuthScreen = segmentList[1];
      if (
        currentAuthScreen !== 'forgot-password' &&
        currentAuthScreen !== 'reset-password'
      ) {
        router.replace('/(app)');
      }
    }
  }, [user, isHydrating, segments, router]);

  if (isHydrating) {
    return <View style={styles.splash} />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
      <Stack.Screen
        name="settings"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PixelRegular: require('../assets/fonts/PixelifySans-Regular.ttf'),
    PixelDisplay: require('../assets/fonts/Silkscreen-Regular.ttf'),
    PixelBold: require('../assets/fonts/Silkscreen-Bold.ttf'),
  });

  if (!fontsLoaded) {
    return <View style={styles.splash} />;
  }

  return (
    <SafeAreaProvider style={{ backgroundColor: Colors.background }}>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigationGuard />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
