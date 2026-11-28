import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radii, Spacing } from '../../components/Theme';
import { api } from '../../services/apiClient';
import { useAuth } from '../../services/authContext';
import {
  sendTestNotification,
  syncDailyReminder,
} from '../../services/notificationService';

function formatTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

export default function SettingsScreen() {
  const { user, token, selectedAvatar, setAvatar, updateReminder, deleteAccount, logout } =
    useAuth();
  const router = useRouter();

  const [enabled, setEnabled] = useState(user?.reminderEnabled ?? false);
  const [hour, setHour] = useState(user?.reminderHour ?? 20);
  const [minute, setMinute] = useState(user?.reminderMinute ?? 0);
  const [isSavingReminder, setIsSavingReminder] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [isTestingNotification, setIsTestingNotification] = useState(false);
  const [testNotificationFeedback, setTestNotificationFeedback] = useState<string | null>(null);

  async function handleTestNotification() {
    setIsTestingNotification(true);
    setTestNotificationFeedback(null);
    setReminderError(null);
    try {
      const ok = await sendTestNotification(3);
      if (!ok) {
        setReminderError('Notification permission not granted. Please enable notifications in your phone settings.');
      } else {
        setTestNotificationFeedback('✓ Test alert scheduled! Exit the app or lock screen now — it will arrive in 3 seconds.');
      }
    } catch {
      setReminderError('Could not schedule test notification.');
    } finally {
      setIsTestingNotification(false);
    }
  }

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setEnabled(user.reminderEnabled);
      setHour(user.reminderHour);
      setMinute(user.reminderMinute);
    }
  }, [user]);

  function adjustHour(delta: number) {
    setHour((h) => (h + delta + 24) % 24);
  }

  function adjustMinute(delta: number) {
    setMinute((m) => (m + delta + 60) % 60);
  }

  async function handleSaveReminder(nextEnabled = enabled) {
    setIsSavingReminder(true);
    setReminderFeedback(null);
    setReminderError(null);
    try {
      await updateReminder({
        reminderEnabled: nextEnabled,
        reminderHour: hour,
        reminderMinute: minute,
      });

      let habits: Array<{ id: string; name: string; completedToday: boolean }> = [];
      if (token) {
        const res = await api.getProgress(token);
        habits = res.progress.habits;
      }

      const ok = await syncDailyReminder({
        enabled: nextEnabled,
        hour,
        minute,
        habits,
      });

      if (nextEnabled && !ok) {
        setReminderError(
          'Notification permission was not granted. Enable notifications in device settings.'
        );
      } else {
        setReminderFeedback(
          nextEnabled
            ? `Daily reminder set for ${formatTime(hour, minute)}.`
            : 'Daily reminders disabled.'
        );
      }
    } catch (err) {
      setReminderError(
        err instanceof Error ? err.message : 'Failed to save reminder settings'
      );
    } finally {
      setIsSavingReminder(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletePassword) {
      setDeleteError('Please enter your current password to confirm.');
      return;
    }
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteAccount(deletePassword);
      setIsDeleteModalOpen(false);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete account'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>Profile &amp; Settings</Text>

        {/* Profile Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>
          <Text style={styles.profileName}>{user?.fullName ?? 'Adventurer'}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
        </View>

        {/* 3D Hero Character Selector */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>3D HERO CHARACTER</Text>
          <Text style={styles.helperText}>
            Select your active 3D avatar displayed on your dashboard
          </Text>
          <View style={styles.avatarRow}>
            <Pressable
              onPress={() => void setAvatar('male')}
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
              onPress={() => void setAvatar('female')}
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
        </View>

        {/* Daily Reminder Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.sectionLabel}>DAILY REMINDER</Text>
              <Text style={styles.helperText}>
                Local notification in your device&apos;s timezone
              </Text>
            </View>
            <Switch
              value={enabled}
              onValueChange={(val) => {
                setEnabled(val);
                if (!val) {
                  void handleSaveReminder(false);
                }
              }}
              trackColor={{ false: Colors.secondaryBackground, true: Colors.deepViolet }}
              thumbColor={enabled ? Colors.primary : Colors.textSecondary}
            />
          </View>

          {enabled ? (
            <View style={styles.timePickerWrap}>
              <Text style={styles.timePreview}>{formatTime(hour, minute)}</Text>
              <View style={styles.stepperRow}>
                <View style={styles.stepperGroup}>
                  <Text style={styles.stepperLabel}>Hour</Text>
                  <View style={styles.stepperBtns}>
                    <Pressable style={styles.stepBtn} onPress={() => adjustHour(-1)}>
                      <Ionicons name="remove" size={18} color={Colors.textPrimary} />
                    </Pressable>
                    <Pressable style={styles.stepBtn} onPress={() => adjustHour(1)}>
                      <Ionicons name="add" size={18} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.stepperGroup}>
                  <Text style={styles.stepperLabel}>Minute</Text>
                  <View style={styles.stepperBtns}>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinute(-5)}>
                      <Ionicons name="remove" size={18} color={Colors.textPrimary} />
                    </Pressable>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinute(5)}>
                      <Ionicons name="add" size={18} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>
              </View>

              <Pressable
                style={styles.saveReminderBtn}
                onPress={() => handleSaveReminder(true)}
                disabled={isSavingReminder}
              >
                {isSavingReminder ? (
                  <ActivityIndicator color={Colors.textPrimary} size="small" />
                ) : (
                  <Text style={styles.saveReminderText}>Save Reminder Time</Text>
                )}
              </Pressable>

              {/* Instant Test Notification Button */}
              <Pressable
                style={styles.testNotificationBtn}
                onPress={handleTestNotification}
                disabled={isTestingNotification}
              >
                {isTestingNotification ? (
                  <ActivityIndicator color={Colors.textPrimary} size="small" />
                ) : (
                  <>
                    <Ionicons name="notifications-outline" size={16} color={Colors.lightViolet} />
                    <Text style={styles.testNotificationBtnText}>
                      Send Test Notification (3s)
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          ) : null}

          {reminderFeedback ? (
            <Text style={styles.successText}>{reminderFeedback}</Text>
          ) : null}
          {testNotificationFeedback ? (
            <Text style={styles.testSuccessText}>{testNotificationFeedback}</Text>
          ) : null}
          {reminderError ? (
            <Text style={styles.errorText}>{reminderError}</Text>
          ) : null}
        </View>

        {/* Security & Actions */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>SECURITY</Text>

          <Pressable
            style={styles.actionRow}
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="key-outline" size={18} color={Colors.lightViolet} />
              <Text style={styles.actionText}>Reset Password</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable style={styles.actionRow} onPress={logout}>
            <View style={styles.actionLeft}>
              <Ionicons name="log-out-outline" size={18} color={Colors.textPrimary} />
              <Text style={styles.actionText}>Logout</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            style={styles.actionRow}
            onPress={() => {
              setDeletePassword('');
              setDeleteError(null);
              setIsDeleteModalOpen(true);
            }}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="trash-outline" size={18} color={Colors.error} />
              <Text style={[styles.actionText, { color: Colors.error }]}>
                Delete Account
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.error} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Account Deletion Confirmation Modal */}
      <Modal
        visible={isDeleteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDeleteModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete Account Permanently</Text>
            <Text style={styles.modalBody}>
              This will permanently erase your account, daily habit, completion history,
              XP, and streaks. Enter your password to confirm.
            </Text>

            <TextInput
              style={styles.input}
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Current password"
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              autoCapitalize="none"
            />

            {deleteError ? <Text style={styles.errorText}>{deleteError}</Text> : null}

            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.deleteBtn}
                onPress={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator color={Colors.textPrimary} size="small" />
                ) : (
                  <Text style={styles.deleteBtnText}>Delete Forever</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: { flex: 1 },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  pageTitle: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  profileName: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  profileEmail: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 2,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  helperText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  timePickerWrap: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  timePreview: {
    color: Colors.lightViolet,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stepperGroup: {
    flex: 1,
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    alignItems: 'center',
    gap: 8,
  },
  stepperLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  stepperBtns: {
    flexDirection: 'row',
    gap: 12,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveReminderBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveReminderText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  testNotificationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    borderRadius: Radii.md,
    paddingVertical: 12,
    marginTop: 8,
  },
  testNotificationBtnText: {
    color: Colors.lightViolet,
    fontSize: 14,
    fontWeight: '700',
  },
  testSuccessText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
    lineHeight: 18,
  },
  successText: {
    color: Colors.success,
    fontSize: 13,
    marginTop: 10,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginTop: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 11, 31, 0.85)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.error,
    padding: Spacing.lg,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  modalBody: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  input: {
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.secondaryBackground,
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  deleteBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.error,
  },
  deleteBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  avatarRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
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
    width: 68,
    height: 68,
    borderRadius: 34,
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
