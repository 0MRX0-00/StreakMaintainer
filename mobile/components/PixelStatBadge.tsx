// PixelStatBadge — small labelled stat box (STR / INT / streak etc.)
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing } from './Theme';

interface PixelStatBadgeProps {
  label: string;
  value: string | number;
  emoji?: string;
  accentColor?: string;
}

export function PixelStatBadge({
  label,
  value,
  emoji,
  accentColor = Colors.lightViolet,
}: PixelStatBadgeProps) {
  return (
    <View style={[styles.badge, { borderColor: accentColor + '55' }]}>
      {emoji ? (
        <Text style={styles.emoji}>{emoji}</Text>
      ) : null}
      <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: Colors.statBg,
    borderWidth: 1.5,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 60,
  },
  emoji: {
    fontSize: 16,
    marginBottom: 2,
  },
  value: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 1,
  },
});
