// Register screen — RPG hero creation gate
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { Colors, Radii, Spacing } from '../../components/Theme';
import { useAuth } from '../../services/authContext';
import { AvatarGender } from '../../services/tokenStorage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AVATARS: { key: AvatarGender; name: string; role: string; img: ReturnType<typeof require>; color: string }[] = [
  {
    key: 'male',
    name: 'Martial Artist',
    role: 'Striker • STR build',
    img: require('../../assets/avatars/male_3d.jpg'),
    color: Colors.primary,
  },
  {
    key: 'female',
    name: 'Urban Mystic',
    role: 'Ronin • INT build',
    img: require('../../assets/avatars/female_3d.jpg'),
    color: '#A78BFA',
  },
];

export default function RegisterScreen() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarGender>('male');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  async function handleRegister() {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) { setError('Full name must be at least 2 characters.'); return; }
    if (!EMAIL_REGEX.test(trimmedEmail)) { setError('Please enter a valid email address.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters long.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setError(null);
    setIsSubmitting(true);
    try {
      await register(trimmedName, trimmedEmail, password, confirmPassword, selectedAvatar);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setIsSubmitting(false);
    }
  }

  const fields = [
    { key: 'name', label: '🧙 Hero Name', value: fullName, setter: setFullName, placeholder: 'Your hero name', autoCapitalize: 'words' as const },
    { key: 'email', label: '📧 Email Address', value: email, setter: setEmail, placeholder: 'hero@realm.com', keyboardType: 'email-address' as const, autoCapitalize: 'none' as const },
    { key: 'password', label: '🔑 Password (min 8 chars)', value: password, setter: setPassword, placeholder: 'Create a strong password', secureTextEntry: true, autoCapitalize: 'none' as const },
    { key: 'confirm', label: '🔑 Confirm Password', value: confirmPassword, setter: setConfirmPassword, placeholder: 'Re-enter your password', secureTextEntry: true, autoCapitalize: 'none' as const },
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>⚔️ Create Your Hero</Text>
            <Text style={styles.subtitle}>Choose your character and begin your adventure</Text>
          </View>

          {/* ── AVATAR SELECTOR ── */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>🛡️ Choose Your Hero Class</Text>
            <Text style={styles.sectionSub}>Your avatar and class define your quest journey</Text>

            <View style={styles.avatarRow}>
              {AVATARS.map((av) => {
                const active = selectedAvatar === av.key;
                return (
                  <Pressable
                    key={av.key}
                    onPress={() => setSelectedAvatar(av.key)}
                    style={({ pressed }) => [
                      styles.avatarCard,
                      active && { borderColor: av.color, backgroundColor: av.color + '18' },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={[styles.avatarThumbWrap, active && { borderColor: av.color }]}>
                      <Image source={av.img} style={styles.avatarThumb} resizeMode="cover" />
                      {active && (
                        <View style={[styles.checkBadge, { backgroundColor: av.color }]}>
                          <Ionicons name="checkmark-sharp" size={12} color="#FFF" />
                        </View>
                      )}
                    </View>
                    <Text style={[styles.avatarName, active && { color: av.color }]}>{av.name}</Text>
                    <Text style={styles.avatarRole}>{av.role}</Text>
                    {active && (
                      <View style={[styles.selectedPill, { backgroundColor: av.color + '25', borderColor: av.color + '55' }]}>
                        <Text style={[styles.selectedPillText, { color: av.color }]}>Selected ✓</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* ── FORM CARD ── */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>📋 Account Details</Text>

            {fields.map((f) => (
              <View key={f.key} style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <View style={[
                  styles.inputWrap,
                  focused === f.key && styles.inputWrapFocused,
                ]}>
                  <TextInput
                    style={styles.input}
                    value={f.value}
                    onChangeText={f.setter}
                    placeholder={f.placeholder}
                    placeholderTextColor={Colors.textMuted}
                    secureTextEntry={f.secureTextEntry}
                    autoCapitalize={f.autoCapitalize ?? 'sentences'}
                    keyboardType={f.keyboardType ?? 'default'}
                    autoCorrect={false}
                    onFocus={() => setFocused(f.key)}
                    onBlur={() => setFocused(null)}
                    onSubmitEditing={f.key === 'confirm' ? handleRegister : undefined}
                  />
                </View>
              </View>
            ))}

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={15} color={Colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleRegister}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.submitWrap,
                pressed && { opacity: 0.88 },
                isSubmitting && { opacity: 0.55 },
              ]}
            >
              <LinearGradient
                colors={[Colors.accentViolet, Colors.primary, '#A78BFA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitBtn}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={Colors.textPrimary} />
                ) : (
                  <Text style={styles.submitText}>🚀 Begin Your Quest</Text>
                )}
              </LinearGradient>
            </Pressable>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>Already an adventurer? </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={styles.loginLink}>Sign In →</Text>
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
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: 32,
  },

  header: { alignItems: 'center', paddingTop: 4 },
  title: { color: Colors.textPrimary, fontSize: 24, fontWeight: '900' },
  subtitle: { color: Colors.textSecondary, fontSize: 13, marginTop: 4, textAlign: 'center' },

  sectionCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '800' },
  sectionSub: { color: Colors.textSecondary, fontSize: 12, marginTop: -4 },

  // Avatar picker
  avatarRow: { flexDirection: 'row', gap: 10 },
  avatarCard: {
    flex: 1,
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    padding: 12,
    alignItems: 'center',
    gap: 5,
  },
  avatarThumbWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: Colors.border,
  },
  avatarThumb: { width: '100%', height: '100%' },
  checkBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  avatarName: { color: Colors.textSecondary, fontSize: 13, fontWeight: '800' },
  avatarRole: { color: Colors.textMuted, fontSize: 10, fontWeight: '600' },
  selectedPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: 1,
    marginTop: 2,
  },
  selectedPillText: { fontSize: 10, fontWeight: '800' },

  // Fields
  fieldGroup: { gap: 5 },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  inputWrap: {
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
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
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
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },

  submitWrap: { borderRadius: Radii.md, overflow: 'hidden', marginTop: 4 },
  submitBtn: { paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: Colors.textPrimary, fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },

  loginRow: { flexDirection: 'row', justifyContent: 'center' },
  loginText: { color: Colors.textSecondary, fontSize: 13 },
  loginLink: { color: Colors.lightViolet, fontSize: 13, fontWeight: '700' },
});
