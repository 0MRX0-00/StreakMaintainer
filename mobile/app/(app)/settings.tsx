// Settings Screen — Exact Habicat Screenshots 7 & 10 Layout
// '< Settings' header -> Lifetime VIP Banner with Pixel Cat -> Account -> Features (Pro Unlocked) -> Customize Toggles -> Reminders -> About Developer
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PixelHeroSprite } from '../../components/PixelHeroSprite';
import { PixelCatPeekIcon } from '../../components/PixelIcons';
import { PixelToggle } from '../../components/PixelToggle';
import { RankInfoModal } from '../../components/RankInfoModal';
import { getLeagueRank } from '../../components/RankSystem';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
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

export default function SettingsScreen() {
  const { user, token, selectedAvatar, setAvatar, updateReminder, deleteAccount, logout } = useAuth();
  const router = useRouter();

  // Reminder State
  const [enabled, setEnabled] = useState(user?.reminderEnabled ?? false);
  const [hour, setHour] = useState(user?.reminderHour ?? 20);
  const [minute, setMinute] = useState(user?.reminderMinute ?? 0);
  const [heroLevel, setHeroLevel] = useState(1);
  const [isSavingReminder, setIsSavingReminder] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [isTestingNotification, setIsTestingNotification] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  // Habicat Customization Toggles (Screenshot 7 & 10)
  const [pixelFont, setPixelFont] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [launchAnim, setLaunchAnim] = useState(true);
  const [survivalModePro, setSurvivalModePro] = useState(true);
  const [widgetPro, setWidgetPro] = useState(true);
  const [startDayOfWeek, setStartDayOfWeek] = useState<'Monday' | 'Sunday'>('Monday');

  // Modals
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setEnabled(user.reminderEnabled);
      setHour(user.reminderHour);
      setMinute(user.reminderMinute);
    }
  }, [user]);

  useEffect(() => {
    if (!token) return;
    api
      .getProgress(token)
      .then((res) => setHeroLevel(res.progress.currentLevel))
      .catch(() => {});
  }, [token]);

  function adjustHour(d: number) {
    setHour((h) => (h + d + 24) % 24);
  }
  function adjustMinute(d: number) {
    setMinute((m) => (m + d + 60) % 60);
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
        setReminderError('Notification permission denied. Enable in Android Settings.');
      } else {
        setReminderFeedback(
          nextEnabled
            ? `Daily reminder set for ${formatTime(hour, minute)}.`
            : 'Daily reminder disabled.'
        );
      }
    } catch (err) {
      setReminderError(err instanceof Error ? err.message : 'Unable to save reminder.');
    } finally {
      setIsSavingReminder(false);
    }
  }

  async function handleToggle(val: boolean) {
    setEnabled(val);
    await handleSaveReminder(val);
  }

  async function handleTestNotification() {
    setIsTestingNotification(true);
    setTestFeedback(null);
    try {
      const ok = await sendTestNotification(3);
      setTestFeedback(
        ok
          ? 'Notification dispatched! Exit the app to see it pop up in 3 seconds.'
          : 'Could not send notification. Please enable notifications in Android Settings.'
      );
    } catch (err) {
      setTestFeedback(err instanceof Error ? err.message : 'Test failed.');
    } finally {
      setIsTestingNotification(false);
    }
  }

  function handleLogout() {
    Alert.alert('Log Out', 'Are you sure you want to log out of your hero account?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => void logout() },
    ]);
  }

  async function handleConfirmDelete() {
    if (!deletePassword) {
      setDeleteError('Please enter your password.');
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(deletePassword);
      setIsDeleteModalOpen(false);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account.');
    } finally {
      setIsDeleting(false);
    }
  }

  const league = getLeagueRank(heroLevel);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Top Header with Back button */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Purple VIP Promo Banner with Pixel Cat (Screenshot 7) */}
        <LinearGradient
          colors={['#8B5CF6', '#6D28D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.bannerTitle}>
              👑 Lifetime VIP Version Active!
            </Text>
            <Text style={styles.bannerSub}>
              Unlimited habits, achievements, more accessories...{'\n'}
              100% Free Lifetime VIP Access Unlocked!
            </Text>
          </View>
          <View style={styles.bannerCat}>
            <PixelCatPeekIcon size={58} />
          </View>
        </LinearGradient>

        {/* Account Section (Screenshot 7) */}
        <View style={styles.groupCard}>
          <Pressable
            onPress={handleLogout}
            style={[styles.listRow, styles.rowBorder]}
          >
            <Ionicons name="person-circle-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Manage Account</Text>
            <Text style={styles.rowActionPurple}>
              {user ? 'Log Out' : 'Log In'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setIsCharModalOpen(true)}
            style={[styles.listRow, styles.rowBorder]}
          >
            <Ionicons name="body-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Character & Nickname</Text>
            <Text style={styles.rowActionPurple}>Edit</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Alert.alert('Share Achievement', 'Achievement copied to clipboard! Share your streak with friends.');
            }}
            style={styles.listRow}
          >
            <Ionicons name="share-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Share Achievement</Text>
            <Text style={styles.rowActionPurple}>Share</Text>
          </Pressable>
        </View>

        {/* Features Section (Screenshot 7 — Pro Unlocked Free!) */}
        <Text style={styles.sectionLabel}>Features</Text>
        <View style={styles.groupCard}>
          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="happy-outline" size={20} color={Colors.textPrimary} />
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.rowLabel}>Survival Mode</Text>
              <View style={styles.proBadge}>
                <Text style={styles.proBadgeText}>Pro</Text>
              </View>
            </View>
            <Text style={styles.rowActionMuted}>
              {survivalModePro ? 'Enabled ✓' : 'Disabled'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </View>

          <View style={styles.listRow}>
            <Ionicons name="grid-outline" size={20} color={Colors.textPrimary} />
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.rowLabel}>Widget</Text>
              <View style={styles.proBadge}>
                <Text style={styles.proBadgeText}>Pro</Text>
              </View>
            </View>
            <Text style={styles.rowActionMuted}>
              {widgetPro ? 'Active ✓' : 'Setup'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </View>
        </View>

        {/* Customize Section (Screenshot 7 & 10) */}
        <Text style={styles.sectionLabel}>Customize</Text>
        <View style={styles.groupCard}>
          {/* Pixel Font Toggle */}
          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="text-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Pixel Font</Text>
            <PixelToggle
              value={pixelFont}
              onValueChange={setPixelFont}
            />
          </View>

          {/* Audio Toggle */}
          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="musical-notes-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Audio</Text>
            <PixelToggle
              value={audioEnabled}
              onValueChange={setAudioEnabled}
            />
          </View>

          {/* Haptic Toggle */}
          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="phone-portrait-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Haptic</Text>
            <PixelToggle
              value={hapticEnabled}
              onValueChange={setHapticEnabled}
            />
          </View>

          {/* Launch Animation Toggle */}
          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="power-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Launch Animation</Text>
            <PixelToggle
              value={launchAnim}
              onValueChange={setLaunchAnim}
            />
          </View>

          {/* Theme */}
          <Pressable
            onPress={() => Alert.alert('Theme', 'Dark Violet Pixel Theme active.')}
            style={[styles.listRow, styles.rowBorder]}
          >
            <Ionicons name="moon-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Theme</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </Pressable>

          {/* Start Day of Week */}
          <Pressable
            onPress={() => {
              setStartDayOfWeek((prev) => (prev === 'Monday' ? 'Sunday' : 'Monday'));
            }}
            style={styles.listRow}
          >
            <Ionicons name="calendar-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Start Day of Week</Text>
            <Text style={styles.rowActionMuted}>{startDayOfWeek}</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </Pressable>
        </View>

        {/* Reminders / Push Notifications Section */}
        <Text style={styles.sectionLabel}>Reminders</Text>
        <View style={styles.groupCard}>
          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="notifications-outline" size={19} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Daily Reminder</Text>
            <PixelToggle
              value={enabled}
              onValueChange={(v) => void handleToggle(v)}
              disabled={isSavingReminder}
            />
          </View>

          <View style={[styles.listRow, styles.rowBorder]}>
            <Ionicons name="time-outline" size={19} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Reminder Time</Text>
            <View style={styles.stepperWrap}>
              <Pressable onPress={() => adjustHour(-1)} style={styles.stepBtn}>
                <Ionicons name="remove" size={13} color={Colors.textPrimary} />
              </Pressable>
              <Text style={styles.timeVal}>{formatTime(hour, minute)}</Text>
              <Pressable onPress={() => adjustHour(1)} style={styles.stepBtn}>
                <Ionicons name="add" size={13} color={Colors.textPrimary} />
              </Pressable>
              <Pressable onPress={() => adjustMinute(15)} style={styles.minBtn}>
                <Text style={styles.minBtnText}>+15m</Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() => void handleSaveReminder(enabled)}
            disabled={isSavingReminder}
            style={[styles.listRow, styles.rowBorder]}
          >
            <Ionicons name="checkmark-circle-outline" size={19} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Save Schedule</Text>
            {isSavingReminder ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Text style={styles.rowActionPurple}>Save</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => void handleTestNotification()}
            disabled={isTestingNotification}
            style={styles.listRow}
          >
            <Ionicons name="paper-plane-outline" size={19} color={Colors.primary} />
            <Text style={[styles.rowLabel, { flex: 1, color: Colors.primary }]}>
              Push Test Notification Now
            </Text>
            {isTestingNotification ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
            )}
          </Pressable>
        </View>

        {reminderError ? <Text style={styles.errMsg}>{reminderError}</Text> : null}
        {reminderFeedback ? <Text style={styles.okMsg}>{reminderFeedback}</Text> : null}
        {testFeedback ? <Text style={styles.okMsg}>{testFeedback}</Text> : null}

        {/* About the Developer Section (Screenshot 10) */}
        <Text style={styles.sectionLabel}>About the Developer</Text>
        <View style={styles.groupCard}>
          <Pressable
            onPress={() => Alert.alert('Rate App', 'Thank you for your rating and support!')}
            style={[styles.listRow, styles.rowBorder]}
          >
            <Ionicons name="thumbs-up-outline" size={20} color={Colors.textPrimary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Rate App</Text>
              <Text style={styles.rowSub}>I value every comment and suggestion!</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => Alert.alert('Feedback', 'Send suggestions to: support@streakup.app')}
            style={[styles.listRow, styles.rowBorder]}
          >
            <Ionicons name="mail-outline" size={20} color={Colors.textPrimary} />
            <Text style={[styles.rowLabel, { flex: 1 }]}>Submit Feedback</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => {
              setDeletePassword('');
              setDeleteError(null);
              setIsDeleteModalOpen(true);
            }}
            style={styles.listRow}
          >
            <Ionicons name="trash-outline" size={19} color={Colors.error} />
            <Text style={[styles.rowLabel, { flex: 1, color: Colors.error }]}>
              Delete Account
            </Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.error} />
          </Pressable>
        </View>

        {/* Footer (Screenshot 10) */}
        <Text style={styles.versionFooter}>Habicat v2.4.3 · StreakUp VIP Edition</Text>
      </ScrollView>

      {/* Character Switcher Modal */}
      <Modal
        visible={isCharModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCharModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Choose Avatar Sprite</Text>
              <Pressable onPress={() => setIsCharModalOpen(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.charPickerRow}>
              {(
                [
                  {
                    key: 'male' as AvatarGender,
                    name: 'Martial Striker',
                    img: require('../../assets/avatars/male_3d.jpg'),
                  },
                  {
                    key: 'female' as AvatarGender,
                    name: 'Urban Mystic',
                    img: require('../../assets/avatars/female_3d.jpg'),
                  },
                ]
              ).map((av) => {
                const active = selectedAvatar === av.key;
                return (
                  <Pressable
                    key={av.key}
                    onPress={() => {
                      void setAvatar(av.key);
                      setIsCharModalOpen(false);
                    }}
                    style={[styles.charBox, active && styles.charBoxActive]}
                  >
                    <PixelHeroSprite gender={av.key} stage="Warrior" size={56} />
                    <Text style={[styles.charBoxName, active && { color: Colors.primary }]}>
                      {av.name}
                    </Text>
                    {active ? <Text style={styles.activeCheck}>Active ✓</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        visible={isDeleteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDeleteModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete Account</Text>
            <Text style={styles.modalBody}>
              This permanently removes your hero, streaks, XP, and habits. Enter your password to confirm.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Enter password"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
            />
            {deleteError ? <Text style={styles.errMsg}>{deleteError}</Text> : null}
            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.dangerBtn, isDeleting && { opacity: 0.6 }]}
                onPress={() => void handleConfirmDelete()}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.dangerBtnText}>Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <RankInfoModal
        visible={isRankModalOpen}
        currentLevel={heroLevel}
        onClose={() => setIsRankModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixelHud,
    fontSize: 16,
  },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 14,
  },

  // Purple VIP Promo Banner (Screenshot 7)
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixelHud,
    fontSize: 14,
  },
  bannerSub: {
    color: '#EDE9FE',
    fontSize: 11,
    lineHeight: 16,
  },
  bannerCat: {
    marginLeft: 8,
  },

  // Grouped Settings Cards (Screenshot 7 & 10)
  groupCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
    marginTop: 6,
    marginBottom: -4,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  rowLabel: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  rowSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  rowActionPurple: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  rowActionMuted: {
    color: Colors.textMuted,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  proBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  proBadgeText: {
    color: '#C4B5FD',
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },

  // Stepper
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 26,
    height: 26,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timeVal: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixelHud,
    fontSize: 12,
    minWidth: 80,
    textAlign: 'center',
  },
  minBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  minBtnText: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },

  errMsg: {
    color: Colors.error,
    fontSize: 11,
    paddingHorizontal: 4,
  },
  okMsg: {
    color: Colors.success,
    fontSize: 11,
    paddingHorizontal: 4,
  },
  versionFooter: {
    color: Colors.textMuted,
    fontFamily: Fonts.pixel,
    fontSize: 11,
    textAlign: 'center',
    paddingVertical: 14,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixelHud,
    fontSize: 15,
  },
  modalBody: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    padding: 10,
    color: Colors.textPrimary,
    fontSize: 13,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: Colors.surfaceRaised,
    paddingVertical: 10,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  dangerBtn: {
    flex: 1,
    backgroundColor: Colors.error,
    paddingVertical: 10,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  dangerBtnText: {
    color: '#FFF',
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },

  charPickerRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  charBox: {
    flex: 1,
    backgroundColor: '#242132',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    alignItems: 'center',
    padding: 12,
    gap: 6,
  },
  charBoxActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  charBoxName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  activeCheck: {
    color: Colors.success,
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },
});
