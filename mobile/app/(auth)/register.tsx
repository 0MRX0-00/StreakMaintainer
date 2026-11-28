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
import { Colors, Radii, Spacing } from '../../components/Theme';
import { useAuth } from '../../services/authContext';
import { AvatarGender } from '../../services/tokenStorage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarGender>('male');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRegister() {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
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
      await register(
        trimmedName,
        trimmedEmail,
        password,
        confirmPassword,
        selectedAvatar
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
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
              <Ionicons name="shield-checkmark" size={28} color={Colors.lightViolet} />
            </View>
            <Text style={styles.title}>Begin Your Quest</Text>
            <Text style={styles.subtitle}>
              Create your StreakUp account to start leveling up.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Alex Mercer"
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="words"
            />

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
            />

            <Text style={styles.label}>Password (min 8 characters)</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Create a strong password"
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              autoCapitalize="none"
            />

            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter your password"
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              autoCapitalize="none"
              onSubmitEditing={handleRegister}
            />

            {/* 3D Hero Selection */}
            <Text style={styles.avatarSectionLabel}>Choose Your 3D Hero</Text>
            <Text style={styles.avatarSectionSub}>Select your starting avatar</Text>
            <View style={styles.avatarRow}>
              <Pressable
                onPress={() => setSelectedAvatar('male')}
                style={[
                  styles.avatarCard,
                  selectedAvatar === 'male' && styles.avatarCardActive,
                ]}
              >
                <View style={styles.avatarThumbWrap}>
                  <Image
                    source={require('../../assets/avatars/male_3d.jpg')}
                    style={styles.avatarThumb}
                    resizeMode="cover"
                  />
                  {selectedAvatar === 'male' && (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark-sharp" size={12} color="#FFF" />
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.avatarTitle,
                    selectedAvatar === 'male' && styles.avatarTitleActive,
                  ]}
                >
                  Martial Artist
                </Text>
                <Text style={styles.avatarClass}>Striker</Text>
              </Pressable>

              <Pressable
                onPress={() => setSelectedAvatar('female')}
                style={[
                  styles.avatarCard,
                  selectedAvatar === 'female' && styles.avatarCardActive,
                ]}
              >
                <View style={styles.avatarThumbWrap}>
                  <Image
                    source={require('../../assets/avatars/female_3d.jpg')}
                    style={styles.avatarThumb}
                    resizeMode="cover"
                  />
                  {selectedAvatar === 'female' && (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark-sharp" size={12} color="#FFF" />
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.avatarTitle,
                    selectedAvatar === 'female' && styles.avatarTitleActive,
                  ]}
                >
                  Urban Mystic
                </Text>
                <Text style={styles.avatarClass}>Ronin</Text>
              </Pressable>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              onPress={handleRegister}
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
                <Text style={styles.submitText}>Create Account</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={styles.footerLink}>Login</Text>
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
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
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
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginTop: 12,
  },
  submitBtn: {
    marginTop: Spacing.lg,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    alignItems: 'center',
  },
  submitText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  footerText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  footerLink: {
    color: Colors.lightViolet,
    fontSize: 14,
    fontWeight: '700',
  },
  avatarSectionLabel: {
    color: Colors.lightViolet,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 2,
  },
  avatarSectionSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginBottom: 10,
  },
  avatarRow: {
    flexDirection: 'row',
    gap: 12,
  },
  avatarCard: {
    flex: 1,
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderColor: Colors.border,
    padding: 12,
    alignItems: 'center',
  },
  avatarCardActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  avatarThumbWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.borderActive,
    marginBottom: 8,
  },
  avatarThumb: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  avatarTitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  avatarTitleActive: {
    color: Colors.textPrimary,
  },
  avatarClass: {
    color: Colors.lightViolet,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
