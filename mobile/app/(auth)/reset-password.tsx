import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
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
import { useAuth } from '../../services/authContext';

export default function ResetPasswordScreen() {
  const { token: paramToken } = useLocalSearchParams<{ token?: string }>();
  const { logout } = useAuth();
  const router = useRouter();

  const [token, setToken] = useState(typeof paramToken === 'string' ? paramToken : '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof paramToken === 'string' && paramToken.trim()) {
      setToken(paramToken.trim());
    }
  }, [paramToken]);

  async function handleReset() {
    const trimmedToken = token.trim();
    if (!trimmedToken) {
      setError('Please paste the reset token from your email.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await api.resetPassword({
        token: trimmedToken,
        newPassword,
        confirmPassword,
      });
      await logout();
      setSuccessMsg(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reset password'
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
              <Ionicons name="lock-open-outline" size={28} color={Colors.lightViolet} />
            </View>
            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>
              Choose a new password for your StreakUp account.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Reset Token</Text>
            <TextInput
              style={styles.input}
              value={token}
              onChangeText={setToken}
              placeholder="Paste token from reset email"
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>New Password (min 8 characters)</Text>
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Enter new password"
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              autoCapitalize="none"
            />

            <Text style={styles.label}>Confirm New Password</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              autoCapitalize="none"
              onSubmitEditing={handleReset}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {successMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{successMsg}</Text>
                <Pressable onPress={() => router.replace('/(auth)/login')}>
                  <Text style={styles.goLoginText}>Go to Login →</Text>
                </Pressable>
              </View>
            ) : null}

            <Pressable
              onPress={handleReset}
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
                <Text style={styles.submitText}>Reset Password</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={styles.footerLink}>Back to Login</Text>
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
    marginTop: 12,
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
  goLoginText: {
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
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  footerLink: {
    color: Colors.lightViolet,
    fontSize: 14,
    fontWeight: '700',
  },
});
