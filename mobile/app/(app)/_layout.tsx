// Bottom Tab Bar — Exact Habicat 4-tab clean pixel-icon navigation bar
// Tab 1: Quests (Scroll) | Tab 2: Challenges & Leaderboard (Swords) | Tab 3: Inventory & Gear (Chest) | Tab 4: Profile & Journal (ID Card)
import { Tabs } from 'expo-router';
import React from 'react';
import { PixelTabIcon } from '../../components/PixelIcons';
import { Colors } from '../../components/Theme';

export default function AppTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.secondaryBackground,
          borderTopColor: Colors.divider,
          borderTopWidth: 1,
          height: 60,
          paddingTop: 6,
          paddingBottom: 8,
          elevation: 0,
        },
        tabBarShowLabel: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
      }}
    >
      {/* Tab 1: Daily Quests / Habits */}
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <PixelTabIcon tab="quests" active={focused} size={24} />
          ),
        }}
      />

      {/* Tab 2: Monthly Challenges & Leaderboard */}
      <Tabs.Screen
        name="leagues"
        options={{
          tabBarIcon: ({ focused }) => (
            <PixelTabIcon tab="leagues" active={focused} size={24} />
          ),
        }}
      />

      {/* Tab 3: Inventory, Equipment & Free Unboxing */}
      <Tabs.Screen
        name="inventory"
        options={{
          tabBarIcon: ({ focused }) => (
            <PixelTabIcon tab="inventory" active={focused} size={24} />
          ),
        }}
      />

      {/* Tab 4: Profile, Stats (STR/INT/AGI) & Paw Matrix Journal */}
      <Tabs.Screen
        name="calendar"
        options={{
          tabBarIcon: ({ focused }) => (
            <PixelTabIcon tab="profile" active={focused} size={24} />
          ),
        }}
      />

      {/* Settings Screen — Navigated from Profile header 'Settings' link */}
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
