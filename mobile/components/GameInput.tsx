// GameInput — styled RPG text input with glow-border on focus
import React, { useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Colors, Radii } from './Theme';

interface GameInputProps extends TextInputProps {
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function GameInput({ icon, rightElement, style, ...props }: GameInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.wrap,
        focused && styles.wrapFocused,
      ]}
    >
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      <TextInput
        style={[styles.input, style]}
        placeholderTextColor={Colors.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
      />
      {rightElement ? <View style={styles.rightWrap}>{rightElement}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  wrapFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.questBg,
  },
  iconWrap: {
    paddingLeft: 14,
    paddingRight: 6,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  rightWrap: {
    paddingRight: 12,
  },
});
