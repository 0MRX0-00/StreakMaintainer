// GameButton — reusable violet RPG-style button with pixel-art border treatment
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { Colors, Radii } from './Theme';

interface GameButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'success' | 'ghost';
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function GameButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  style,
  fullWidth = true,
}: GameButtonProps) {
  const bg = {
    primary: Colors.primary,
    secondary: Colors.cardBackground,
    success: 'rgba(52,211,153,0.15)',
    ghost: 'transparent',
  }[variant];

  const border = {
    primary: Colors.accentViolet,
    secondary: Colors.border,
    success: Colors.success,
    ghost: Colors.border,
  }[variant];

  const textColor = {
    primary: Colors.textPrimary,
    secondary: Colors.textSecondary,
    success: Colors.success,
    ghost: Colors.lightViolet,
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: border },
        fullWidth && { alignSelf: 'stretch' },
        (disabled || loading) && { opacity: 0.55 },
        pressed && { opacity: 0.82 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
