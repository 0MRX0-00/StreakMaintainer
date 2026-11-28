// PixelToggle — Square Habicat-style dark toggle switch
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Colors } from './Theme';

interface PixelToggleProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}

export function PixelToggle({ value, onValueChange, disabled }: PixelToggleProps) {
  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}
      hitSlop={8}
      style={[
        styles.track,
        value && styles.trackOn,
        disabled && { opacity: 0.5 },
      ]}
    >
      <View
        style={[
          styles.thumb,
          value ? styles.thumbOn : styles.thumbOff,
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 46,
    height: 24,
    borderRadius: 6,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.trackBorder,
    paddingHorizontal: 3,
    justifyContent: 'center',
  },
  trackOn: {
    borderColor: Colors.primary,
  },
  thumb: {
    width: 16,
    height: 16,
    borderRadius: 3,
  },
  thumbOn: {
    backgroundColor: Colors.primary,
    alignSelf: 'flex-end',
  },
  thumbOff: {
    backgroundColor: Colors.textMuted,
    alignSelf: 'flex-start',
  },
});
