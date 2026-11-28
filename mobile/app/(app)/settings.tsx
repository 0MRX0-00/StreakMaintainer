// Settings screen — RPG profile & quest preferences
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
import { AvatarGender } from '../../services/tokenStorage';

function formatTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

const AVATAR_OPTIONS: { key: AvatarGender; name: string; role: string; img: ReturnType<typeof require>; color: string }[] = [
  { key: 'male', name: 'Martial Artist', role: 'Striker · STR', img: require('../../assets/avatars/male_3d.jpg'), color: Colors.primary },
  { key: 'female', name: 'Urban Mystic', role: 'Ronin · INT', img: require('../../assets/avatars/female_3d.jpg'), color: '#A78BFA' },
];

export default function SettingsScreen() {
  const { user, token, selectedAvatar, setAvatar, updateReminder, deleteAccount, logout } = useAuth();
  const router = useRouter();

  const [enabled, setEnabled] = useState(user?.reminderEnabled ?? false);
  const [hour, setHour] = useState(user?.reminderHour ?? 20);
  const [minute, setMinute] = useState(user?.reminderMinute ?? 0);
  const [isSavingReminder, setIsSavingReminder] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [isTestingNotification, setIsTestingNotification] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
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

  function adjustHour(d: number) { setHour((h) => (h + d + 24) % 24); }
  function adjustMinute(d: number) { setMinute((m) => (m + d + 60) % 60); }

  async function handleSaveReminder(nextEnabled = enabled) {
    setIsSavingReminder(true);
    setReminderFeedback(null);
    setReminderError(null);
    try {
      await updateReminder({ reminderEnabled: nextEnabled, reminderHour: hour, reminderMinute: minute });
      let habits: Array<{ id: string; name: string; completedToday: boolean }> = [];
      if (token) {
        const res = await api.getProgress(token);
        habits = res.progress.habits;
      }
      const ok = await syncDailyReminder({ enabled: nextEnabled, hour, minute, habits });
      if (nextEnabled && !ok) {
        setReminderError('Notification permission not granted. Enable in device settings.');
      } else {
        setReminderFeedback(nextEnabled ? `✅ Reminder set for ${formatTime(hour, minute)}` : '🔕 Reminders disabled.');
      }
    } catch (err) {
      setReminderError(err instanceof Error ? err.message : 'Failed to save reminder');
    } finally {
      setIsSavingReminder(false);
    }
  }

  async function handleTestNotification() {
    setIsTestingNotification(true);
    setTestFeedback(null);
    setReminderError(null);
    try {
      const ok = await sendTestNotification(3);
      if (!ok) {
        setReminderError('Notification permission not granted.');
      } else {
        setTestFeedback('🔔 Test alert in 3s — lock screen or exit app now!');
      }
    } catch {
      setReminderError('Could not schedule test notification.');
    } finally {
      setIsTestingNotification(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletePassword) { setDeleteError('Enter your password to confirm.'); return; }
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteAccount(deletePassword);
      setIsDeleteModalOpen(false);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Page header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>⚙️ Hero Profile</Text>
          <Text style={styles.pageSub}>Manage your account & preferences</Text>
        </View>

        {/* ── PROFILE CARD ── */}
        <View style={styles.card}>
          <View style={styles.profileRow}>
            <View style={styles.bigAvatarRing}>
              <Image
                source={selectedAvatar === 'female'
                  ? require('../../assets/avatars/female_3d.jpg')
                  : require('../../assets/avatars/male_3d.jpg')}
                style={styles.bigAvatarImg}
                resizeMode="cover"
              />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.fullName ?? 'Adventurer'}</Text>
              <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>
                  {selectedAvatar === 'female' ? '🌙 Urban Mystic' : '⚔️ Martial Artist'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── HERO SELECTION ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>🛡️ Hero Character</Text>
          <Text style={styles.sectionSub}>Select your active quest avatar</Text>

          <View style={styles.avatarRow}>
            {AVATAR_OPTIONS.map((av) => {
              const active = selectedAvatar === av.key;
              return (
                <Pressable
                  key={av.key}
                  onPress={() => void setAvatar(av.key)}
                  style={({ pressed }) => [
                    styles.avatarCard,
                    active && { borderColor: av.color, backgroundColor: av.color + '18' },
                    pressed && { opacity: 0.82 },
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
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* ── DAILY REMINDER ── */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <Text style={styles.sectionTitle}>🔔 Daily Quest Reminder</Text>
              <Text style={styles.sectionSub}>Local notification to complete your habit</Text>
            </View>
            <Switch
              value={enabled}
              onValueChange={(val) => { setEnabled(val); if (!val) void handleSaveReminder(false); }}
              trackColor={{ false: Colors.mutedSurface, true: Colors.deepViolet }}
              thumbColor={enabled ? Colors.primary : Colors.textMuted}
            />
          </View>

          {enabled && (
            <View style={styles.timeArea}>
              <Text style={styles.timePreview}>{formatTime(hour, minute)}</Text>

              <View style={styles.stepperRow}>
                {/* Hour stepper */}
                <View style={styles.stepperGroup}>
                  <Text style={styles.stepperLabel}>Hour</Text>
                  <View style={styles.stepperBtns}>
                    <Pressable style={styles.stepBtn} onPress={() => adjustHour(-1)}>
                      <Ionicons name="remove" size={18} color={Colors.textPrimary} />
                    </Pressable>
                    <Text style={styles.stepperVal}>{String(hour).padStart(2, '0')}</Text>
                    <Pressable style={styles.stepBtn} onPress={() => adjustHour(1)}>
                      <Ionicons name="add" size={18} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.colon}>:</Text>

                {/* Minute stepper */}
                <View style={styles.stepperGroup}>
                  <Text style={styles.stepperLabel}>Minute</Text>
                  <View style={styles.stepperBtns}>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinute(-5)}>
                      <Ionicons name="remove" size={18} color={Colors.textPrimary} />
                    </Pressable>
                    <Text style={styles.stepperVal}>{String(minute).padStart(2, '0')}</Text>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinute(5)}>
                      <Ionicons name="add" size={18} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>
              </View>

              <Pressable
                style={[styles.saveReminderBtn, isSavingReminder && { opacity: 0.6 }]}
                onPress={() => void handleSaveReminder(true)}
                disabled={isSavingReminder}
              >
                {isSavingReminder ? (
                  <ActivityIndicator color={Colors.textPrimary} size="small" />
                ) : (
                  <Text style={styles.saveReminderText}>💾 Save Reminder Time</Text>
                )}
              </Pressable>

              <Pressable
                style={[styles.testBtn, isTestingNotification && { opacity: 0.6 }]}
                onPress={handleTestNotification}
                disabled={isTestingNotification}
              >
                {isTestingNotification ? (
                  <ActivityIndicator color={Colors.lightViolet} size="small" />
                ) : (
                  <>
                    <Ionicons name="notifications-outline" size={16} color={Colors.lightViolet} />
                    <Text style={styles.testBtnText}>Send Test (3s)</Text>
                  </>
                )}
              </Pressable>
            </View>
          )}

          {reminderFeedback ? <Text style={styles.successText}>{reminderFeedback}</Text> : null}
          {testFeedback ? <Text style={styles.successText}>{testFeedback}</Text> : null}
          {reminderError ? <Text style={styles.errorText}>{reminderError}</Text> : null}
        </View>

        {/* ── SECURITY ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>🔐 Security</Text>

          <Pressable style={styles.actionRow} onPress={() => router.push('/(auth)/forgot-password')}>
            <Ionicons name="key-outline" size={18} color={Colors.lightViolet} />
            <Text style={styles.actionText}>Reset Password</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} style={styles.chevron} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable style={styles.actionRow} onPress={() => void logout()}>
            <Ionicons name="log-out-outline" size={18} color={Colors.warning} />
            <Text style={[styles.actionText, { color: Colors.warning }]}>Logout</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} style={styles.chevron} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            style={styles.actionRow}
            onPress={() => { setDeletePassword(''); setDeleteError(null); setIsDeleteModalOpen(true); }}
          >
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
            <Text style={[styles.actionText, { color: Colors.error }]}>Delete Account</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.error} style={styles.chevron} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Delete confirmation modal */}
      <Modal visible={isDeleteModalOpen} transparent animationType="fade" onRequestClose={() => setIsDeleteModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>⚠️ Delete Account?</Text>
            <Text style={styles.modalBody}>
              This permanently erases your account, habits, XP, and streaks. This cannot be undone.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Enter your password to confirm"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
            />
            {deleteError ? <Text style={styles.errorText}>{deleteError}</Text> : null}
            <View style={styles.modalBtns}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setIsDeleteModalOpen(false)} disabled={isDeleting}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalDeleteBtn} onPress={handleConfirmDelete} disabled={isDeleting}>
                {isDeleting ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.modalDeleteText}>Delete Forever</Text>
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
  screen: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 28 },

  pageHeader: { gap: 2 },
  pageTitle: { color: Colors.textPrimary, fontSize: 22, fontWeight: '900' },
  pageSub: { color: Colors.textSecondary, fontSize: 12 },

  card: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '800' },
  sectionSub: { color: Colors.textSecondary, fontSize: 12, marginTop: -4 },

  // Profile
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bigAvatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: Colors.primary,
    overflow: 'hidden',
    backgroundColor: Colors.deepViolet,
  },
  bigAvatarImg: { width: '100%', height: '100%' },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { color: Colors.textPrimary, fontSize: 17, fontWeight: '800' },
  profileEmail: { color: Colors.textSecondary, fontSize: 12 },
  heroBadge: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  heroBadgeText: { color: Colors.lightViolet, fontSize: 11, fontWeight: '700' },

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
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: Colors.border,
  },
  avatarThumb: { width: '100%', height: '100%' },
  checkBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 18, height: 18, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#FFF',
  },
  avatarName: { color: Colors.textSecondary, fontSize: 12, fontWeight: '800' },
  avatarRole: { color: Colors.textMuted, fontSize: 10, fontWeight: '600' },

  // Reminder
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flex1: { flex: 1 },
  timeArea: { gap: 10, marginTop: 4 },
  timePreview: {
    color: Colors.lightViolet,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stepperGroup: { alignItems: 'center', gap: 4 },
  stepperLabel: { color: Colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  stepperBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 36, height: 36,
    borderRadius: 10,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  stepperVal: { color: Colors.textPrimary, fontSize: 20, fontWeight: '900', minWidth: 36, textAlign: 'center' },
  colon: { color: Colors.textSecondary, fontSize: 24, fontWeight: '900', marginTop: 16 },
  saveReminderBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveReminderText: { color: Colors.textPrimary, fontSize: 14, fontWeight: '800' },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingVertical: 10,
  },
  testBtnText: { color: Colors.lightViolet, fontSize: 13, fontWeight: '700' },
  successText: { color: Colors.success, fontSize: 13, fontWeight: '600' },
  errorText: { color: Colors.error, fontSize: 13 },

  // Security actions
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  actionText: { color: Colors.textPrimary, fontSize: 15, fontWeight: '600', flex: 1 },
  chevron: { marginLeft: 'auto' },
  divider: { height: 1, backgroundColor: Colors.border },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16,11,31,0.88)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: 12,
  },
  modalTitle: { color: Colors.textPrimary, fontSize: 18, fontWeight: '900' },
  modalBody: { color: Colors.textSecondary, fontSize: 13, lineHeight: 20 },
  modalInput: {
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancelBtn: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.sm,
    paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  modalCancelText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '700' },
  modalDeleteBtn: {
    backgroundColor: Colors.error,
    borderRadius: Radii.sm,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  modalDeleteText: { color: '#FFF', fontSize: 14, fontWeight: '900' },
});
