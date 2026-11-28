// Register screen — Habicat pixel-art Hero creation + Male/Female class picker
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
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
import { PixelHeroSprite } from '../../components/PixelHeroSprite';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { useAuth } from '../../services/authContext';
import { AvatarGender } from '../../services/tokenStorage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AVATARS: {
  key: AvatarGender;
  name: string;
  role: string;
  img: ReturnType<typeof require>;
}[] = [
  {
    key: 'male',
    name: 'Martial Striker',
    role: 'STR Fighter',
    img: require('../../assets/avatars/male_3d.jpg'),
  },
  {
    key: 'female',
    name: 'Urban Mystic',
    role: 'INT Mage',
    img: require('../../assets/avatars/female_3d.jpg'),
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
    if (trimmedName.length < 2) {
      setError('Hero name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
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
    {
      key: 'name',
      label: 'Hero Name',
      value: fullName,
      setter: setFullName,
      placeholder: 'Your hero name',
      autoCapitalize: 'words' as const,
    },
    {
      key: 'email',
      label: 'Email Address',
      value: email,
      setter: setEmail,
      placeholder: 'hero@realm.com',
      keyboardType: 'email-address' as const,
      autoCapitalize: 'none' as const,
    },
    {
      key: 'password',
      label: 'Password (min 8 chars)',
      value: password,
      setter: setPassword,
      placeholder: 'Create a strong password',
      secureTextEntry: true,
      autoCapitalize: 'none' as const,
    },
    {
      key: 'confirm',
      label: 'Confirm Password',
      value: confirmPassword,
      setter: setConfirmPassword,
      placeholder: 'Re-enter password',
      secureTextEntry: true,
      autoCapitalize: 'none' as const,
    },
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Create Your Hero</Text>
            <Text style={styles.subtitle}>
              Choose your pixel class and start building streaks
            </Text>
          </View>

          {/* Character Class Picker */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Select Character</Text>

            <View style={styles.avatarRow}>
              {AVATARS.map((av) => {
                const active = selectedAvatar === av.key;
                return (
                  <Pressable
                    key={av.key}
                    onPress={() => setSelectedAvatar(av.key)}
                    style={({ pressed }) => [
                      styles.avatarCard,
                      active && styles.avatarCardActive,
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.previewPair}>
                      <PixelHeroSprite gender={av.key} stage="Warrior" size={56} />
                      <View style={[styles.thumbWrap, active && { borderColor: Colors.primary }]}>
                        <Image source={av.img} style={styles.thumbImg} resizeMode="cover" />
                      </View>
                    </View>
                    <Text style={[styles.avatarName, active && { color: Colors.textPrimary }]}>
                      {av.name}
                    </Text>
                    <Text style={styles.avatarRole}>{av.role}</Text>
                    <View style={[styles.selectedPill, active && styles.selectedPillActive]}>
                      <Text style={styles.selectedPillText}>
                        {active ? 'Selected ✓' : 'Choose'}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Form Card */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Hero Details</Text>

            {fields.map((f) => (
              <View key={f.key} style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <View
                  style={[
                    styles.inputWrap,
                    focused === f.key && styles.inputWrapFocused,
                  ]}
                >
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
                styles.submitBtn,
                pressed && { opacity: 0.9, transform: [{ translateY: 1 }] },
                isSubmitting && { opacity: 0.55 },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={Colors.textPrimary} />
              ) : (
                <Text style={styles.submitText}>Begin Quest</Text>
              )}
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
  title: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 24,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },

  sectionCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 10,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },

  avatarRow: { flexDirection: 'row', gap: 10 },
  avatarCard: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: 10,
    alignItems: 'center',
    gap: 5,
  },
  avatarCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  previewPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  thumbWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  thumbImg: { width: '100%', height: '160%', top: '-10%' },
  avatarName: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  avatarRole: { color: Colors.textMuted, fontSize: 10 },
  selectedPill: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 2,
  },
  selectedPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  selectedPillText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },

  fieldGroup: { gap: 4 },
  fieldLabel: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  inputWrap: {
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
  },
  inputWrapFocused: { borderColor: Colors.primary },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 14,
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

  submitBtn: {
    backgroundColor: Colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: Colors.deepViolet,
    borderRadius: Radii.sm,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
  },

  loginRow: { flexDirection: 'row', justifyContent: 'center' },
  loginText: { color: Colors.textSecondary, fontSize: 13 },
  loginLink: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
});
