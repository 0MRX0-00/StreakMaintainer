import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { api } from '../../services/apiClient';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSendReset() {
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await api.forgotPassword(trimmed);
      setSuccessMsg(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send reset link'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons name="key-outline" size={28} color={Colors.lightViolet} />
            </View>
            <Text style={styles.title}>Forgot Password</Text>
            <Text style={styles.subtitle}>
              Enter your email address and we&apos;ll send you a reset link.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={handleSendReset}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {successMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{successMsg}</Text>
                <Pressable
                  style={styles.haveTokenBtn}
                  onPress={() => router.push('/(auth)/reset-password')}
                >
                  <Text style={styles.haveTokenText}>Enter Reset Token →</Text>
                </Pressable>
              </View>
            ) : null}

            <Pressable
              onPress={handleSendReset}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.submitBtn,
                pressed && { opacity: 0.9 },
                isSubmitting && { opacity: 0.65 },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={Colors.textPrimary} />
              ) : (
                <Text style={styles.submitText}>Send Reset Link</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={styles.footerLink}>Back to Login</Text>
                </Pressable>
              </Link>
              <Text style={styles.dot}>•</Text>
              <Link href="/(auth)/reset-password" asChild>
                <Pressable>
                  <Text style={styles.footerLink}>Have a token?</Text>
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  iconBadge: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 24,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  label: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginTop: 12,
  },
  successBox: {
    backgroundColor: Colors.successSoft,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.success,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  successText: {
    color: Colors.success,
    fontSize: 13,
    lineHeight: 19,
  },
  haveTokenBtn: {
    alignSelf: 'flex-start',
  },
  haveTokenText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: Spacing.lg,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: Colors.deepViolet,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.lg,
  },
  footerLink: {
    color: Colors.lightViolet,
    fontSize: 14,
    fontWeight: '700',
  },
  dot: {
    color: Colors.textSecondary,
  },
});
