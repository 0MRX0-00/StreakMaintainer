// Login screen — Habicat dark pixel-art RPG world entry
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LoadingState,
  LoginLoadingOverlay,
} from '../../components/LoginLoadingOverlay';
import { PixelHeroSprite } from '../../components/PixelHeroSprite';
import { PixelCrownIcon, PixelGemIcon, PixelHeartIcon } from '../../components/PixelIcons';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { useAuth } from '../../services/authContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingState, setLoadingState] = useState<LoadingState>('initial');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  async function handleLogin() {
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    setLoadingState('authenticating');
    try {
      const loginPromise = login(trimmedEmail, password);
      const stateTimer = setTimeout(() => setLoadingState('loading'), 1200);
      await loginPromise;
      clearTimeout(stateTimer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log in');
    } finally {
      setIsSubmitting(false);
      setLoadingState('initial');
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <LoginLoadingOverlay visible={isSubmitting} state={loadingState} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Pixel Hero Header */}
          <View style={styles.brandArea}>
            <View style={styles.hudBadges}>
              <View style={styles.hudBadge}>
                <PixelCrownIcon size={15} />
                <Text style={styles.hudBadgeText}>Levels</Text>
              </View>
              <View style={styles.hudBadge}>
                <PixelHeartIcon size={14} />
                <Text style={styles.hudBadgeText}>Streaks</Text>
              </View>
              <View style={styles.hudBadge}>
                <PixelGemIcon size={14} />
                <Text style={styles.hudBadgeText}>XP</Text>
              </View>
            </View>

            <View style={styles.heroFrame}>
              <PixelHeroSprite gender="male" stage="Warrior" size={82} />
              <PixelHeroSprite gender="female" stage="Warrior" size={82} />
            </View>

            <Text style={styles.appName}>StreakUp</Text>
            <Text style={styles.appTagline}>
              Build daily habits & evolve your pixel hero
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.cardTitle}>Sign In</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <View
                style={[
                  styles.inputWrap,
                  focusedField === 'email' && styles.inputWrapFocused,
                ]}
              >
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="hero@example.com"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View
                style={[
                  styles.inputWrap,
                  focusedField === 'password' && styles.inputWrapFocused,
                ]}
              >
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter password"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  onSubmitEditing={handleLogin}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <Pressable
                  onPress={() => setShowPassword((p) => !p)}
                  style={styles.eyeBtn}
                  hitSlop={8}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={Colors.textSecondary}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.forgotRow}>
              <Link href="/(auth)/forgot-password" asChild>
                <Pressable>
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </Pressable>
              </Link>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={15} color={Colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleLogin}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.loginBtn,
                pressed && { opacity: 0.9, transform: [{ translateY: 1 }] },
                isSubmitting && { opacity: 0.55 },
              ]}
            >
              <Text style={styles.loginBtnText}>Enter Realm</Text>
            </Pressable>

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>New adventurer? </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable>
                  <Text style={styles.registerLink}>Create Hero →</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: Spacing.lg,
  },

  brandArea: {
    alignItems: 'center',
    gap: 8,
  },
  hudBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  hudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  hudBadgeText: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  heroFrame: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 4,
  },
  appName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 28,
  },
  appTagline: {
    color: Colors.textSecondary,
    fontSize: 13,
  },

  formCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: 12,
  },
  cardTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 19,
  },

  fieldGroup: { gap: 5 },
  fieldLabel: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
  },
  inputWrapFocused: {
    borderColor: Colors.primary,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  eyeBtn: { paddingHorizontal: 12 },

  forgotRow: { alignItems: 'flex-end' },
  forgotLink: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radii.sm,
    padding: 10,
  },
  errorText: { color: Colors.error, fontSize: 12, flex: 1 },

  loginBtn: {
    backgroundColor: Colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: Colors.deepViolet,
    borderRadius: Radii.sm,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
  },
  loginBtnText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
  },

  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  registerText: { color: Colors.textSecondary, fontSize: 13 },
  registerLink: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
});
