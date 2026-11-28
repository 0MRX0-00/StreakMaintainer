// Login screen — dark RPG world-entry gate aesthetic
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Image,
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
import { Colors, Radii, Spacing } from '../../components/Theme';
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
          {/* ── HERO BRAND HEADER ── */}
          <View style={styles.brandArea}>
            {/* Glow behind avatar */}
            <View style={styles.heroBgGlow} />

            {/* Character avatar */}
            <View style={styles.heroAvatarRing}>
              <Image
                source={require('../../assets/avatars/male_3d.jpg')}
                style={styles.heroAvatarImg}
                resizeMode="cover"
              />
            </View>

            <Text style={styles.appName}>⚔️ StreakUp</Text>
            <Text style={styles.appTagline}>Build habits. Level up your hero.</Text>

            {/* Stat chips */}
            <View style={styles.chipRow}>
              <View style={styles.chip}><Text style={styles.chipText}>🔥 Streaks</Text></View>
              <View style={styles.chip}><Text style={styles.chipText}>✨ XP & Levels</Text></View>
              <View style={styles.chip}><Text style={styles.chipText}>🛡️ RPG Hero</Text></View>
            </View>
          </View>

          {/* ── FORM CARD ── */}
          <View style={styles.formCard}>
            <Text style={styles.cardTitle}>Enter the Realm</Text>
            <Text style={styles.cardSub}>Sign in to continue your adventure</Text>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>📧 Email Address</Text>
              <View style={[
                styles.inputWrap,
                focusedField === 'email' && styles.inputWrapFocused,
              ]}>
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

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>🔑 Password</Text>
              <View style={[
                styles.inputWrap,
                focusedField === 'password' && styles.inputWrapFocused,
              ]}>
                <TextInput
                  style={[styles.input, styles.inputFlex]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Your secret passphrase"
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
                    size={20}
                    color={Colors.textSecondary}
                  />
                </Pressable>
              </View>
            </View>

            {/* Forgot */}
            <View style={styles.forgotRow}>
              <Link href="/(auth)/forgot-password" asChild>
                <Pressable>
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </Pressable>
              </Link>
            </View>

            {/* Error */}
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={15} color={Colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Login button */}
            <Pressable
              onPress={handleLogin}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.loginBtnWrap,
                pressed && { opacity: 0.88 },
                isSubmitting && { opacity: 0.55 },
              ]}
            >
              <LinearGradient
                colors={[Colors.accentViolet, Colors.primary, '#A78BFA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.loginBtn}
              >
                <Text style={styles.loginBtnText}>⚔️ Enter the Realm</Text>
              </LinearGradient>
            </Pressable>

            {/* Register link */}
            <View style={styles.registerRow}>
              <Text style={styles.registerText}>New adventurer? </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable>
                  <Text style={styles.registerLink}>Create Account →</Text>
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

  // Brand area
  brandArea: {
    alignItems: 'center',
    gap: 10,
  },
  heroBgGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(139,92,246,0.12)',
    top: -20,
  },
  heroAvatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: Colors.primary,
    overflow: 'hidden',
    backgroundColor: Colors.cardBackground,
    elevation: 12,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  heroAvatarImg: { width: '100%', height: '100%' },
  appName: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  appTagline: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  chip: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },

  // Form card
  formCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  cardTitle: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  cardSub: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginBottom: 4,
  },

  // Fields
  fieldGroup: { gap: 5 },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    overflow: 'hidden',
  },
  inputWrapFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.questBg,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  inputFlex: { flex: 1 },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 10 },

  // Forgot
  forgotRow: { alignItems: 'flex-end', marginTop: -4 },
  forgotLink: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '600',
  },

  // Error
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
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },

  // Login button
  loginBtnWrap: { borderRadius: Radii.md, overflow: 'hidden', marginTop: 4 },
  loginBtn: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Register
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  registerText: { color: Colors.textSecondary, fontSize: 13 },
  registerLink: { color: Colors.lightViolet, fontSize: 13, fontWeight: '700' },
});
