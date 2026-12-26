// HabitCard — Habicat-style dark quest rows + square violet checkboxes + pixel empty state
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HabitDTO } from '../services/apiClient';
import { PixelCatGoalIllustration, PixelQuestIcon } from './PixelIcons';
import { Colors, Fonts, Radii, Spacing } from './Theme';

interface HabitCardProps {
  habits: HabitDTO[];
  onCreateHabit: (name: string) => Promise<void>;
  onUpdateHabit: (id: string, name: string) => Promise<void>;
  onDeleteHabit: (id: string) => Promise<void>;
  onCompleteHabit: (id: string) => Promise<void>;
  completingHabitId: string | null;
  isAddModalOpen?: boolean;
  onCloseAddModal?: () => void;
  onOpenAddModal?: () => void;
}

function QuestRow({
  habit,
  onComplete,
  onEdit,
  onDelete,
  isCompleting,
}: {
  habit: HabitDTO;
  onComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isCompleting: boolean;
}) {
  const done = habit.completedToday;

  return (
    <View style={[styles.questRow, done && styles.questRowDone]}>
      {/* Pixel Quest Icon */}
      <View style={styles.questIconWrap}>
        <PixelQuestIcon name={habit.name} size={28} />
      </View>

      {/* Title & Subtitle */}
      <View style={styles.questMid}>
        <Text
          style={[styles.questName, done && styles.questNameDone]}
          numberOfLines={1}
        >
          {habit.name}
        </Text>
        <Text style={styles.questSub} numberOfLines={1}>
          {done
            ? 'Completed today · Tap box to undo'
            : habit.currentStreak > 0
              ? `Streak: ${habit.currentStreak}d · Tap box for +10 XP`
              : `Daily quest · Tap box for +10 XP`}
        </Text>
      </View>

      {/* Edit / Delete + Habicat Square Checkbox */}
      <View style={styles.questActions}>
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          style={({ pressed }) => [styles.miniBtn, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="pencil" size={13} color={Colors.textSecondary} />
        </Pressable>
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          style={({ pressed }) => [styles.miniBtn, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="trash-outline" size={13} color={Colors.error + 'BB'} />
        </Pressable>

        <Pressable
          onPress={onComplete}
          disabled={isCompleting}
          accessibilityLabel={done ? `Undo ${habit.name}` : `Complete ${habit.name}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done, disabled: isCompleting }}
          style={({ pressed }) => [
            styles.checkBox,
            done && styles.checkBoxDone,
            pressed && !isCompleting && { opacity: 0.75 },
          ]}
          hitSlop={6}
        >
          {isCompleting ? (
            <ActivityIndicator size={14} color={Colors.textPrimary} />
          ) : done ? (
            <Ionicons name="checkmark-sharp" size={17} color="#FFFFFF" />
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

export function HabitCard({
  habits,
  onCreateHabit,
  onUpdateHabit,
  onDeleteHabit,
  onCompleteHabit,
  completingHabitId,
  isAddModalOpen = false,
  onCloseAddModal,
  onOpenAddModal,
}: HabitCardProps) {
  const [newName, setNewName] = useState('');
  const [localAddOpen, setLocalAddOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const modalVisible = isAddModalOpen || localAddOpen;
  const closeModal = () => {
    setLocalAddOpen(false);
    setErrorMsg(null);
    onCloseAddModal?.();
  };
  const openModal = () => {
    setErrorMsg(null);
    if (onOpenAddModal) {
      onOpenAddModal();
    } else {
      setLocalAddOpen(true);
    }
  };

  async function handleCreate() {
    const t = newName.trim();
    if (!t) {
      setErrorMsg('Enter a quest name');
      return;
    }
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onCreateHabit(t);
      setNewName('');
      closeModal();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveEdit() {
    if (!editingHabit) return;
    const t = editName.trim();
    if (!t) {
      setErrorMsg('Quest name cannot be empty.');
      return;
    }
    setErrorMsg(null);
    setIsSavingEdit(true);
    try {
      await onUpdateHabit(editingHabit.id, t);
      setEditingHabit(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setIsSavingEdit(false);
    }
  }

  function confirmDelete(habit: HabitDTO) {
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${habit.name}"?`)) void onDeleteHabit(habit.id);
      return;
    }
    Alert.alert('Delete Habit', `Remove "${habit.name}" from your daily habits?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void onDeleteHabit(habit.id) },
    ]);
  }

  return (
    <View style={styles.container}>
      {/* Empty state matching Screenshot 4 */}
      {habits.length === 0 ? (
        <Pressable
          onPress={openModal}
          style={({ pressed }) => [styles.emptyWrap, pressed && { opacity: 0.85 }]}
        >
          <PixelCatGoalIllustration size={124} />
          <Text style={styles.emptyTitle}>Add habits you&apos;d like to cultivate</Text>
          <Text style={styles.emptySub}>
            Reading, exercising, learning new skills — all are great!
          </Text>
        </Pressable>
      ) : (
        <View style={styles.listWrap}>
          {habits.map((habit) => (
            <QuestRow
              key={habit.id}
              habit={habit}
              onComplete={() => void onCompleteHabit(habit.id)}
              onEdit={() => {
                setEditingHabit(habit);
                setEditName(habit.name);
                setErrorMsg(null);
              }}
              onDelete={() => confirmDelete(habit)}
              isCompleting={completingHabitId === habit.id}
            />
          ))}
        </View>
      )}

      {/* Add Quest Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Daily Habit</Text>
            <Text style={styles.modalSub}>
              Each daily check-in grants +10 XP and builds your streak.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Exercise for 30 minutes"
              placeholderTextColor={Colors.textMuted}
              maxLength={120}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
              autoFocus
            />
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={closeModal}
                disabled={isSaving}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, isSaving && { opacity: 0.6 }]}
                onPress={handleCreate}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color={Colors.textPrimary} size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Add Habit</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Quest Modal */}
      <Modal
        visible={Boolean(editingHabit)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingHabit(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Habit</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Habit name"
              placeholderTextColor={Colors.textMuted}
              maxLength={120}
              autoFocus
            />
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setEditingHabit(null)}
                disabled={isSavingEdit}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, isSavingEdit && { opacity: 0.6 }]}
                onPress={handleSaveEdit}
                disabled={isSavingEdit}
              >
                {isSavingEdit ? (
                  <ActivityIndicator color={Colors.textPrimary} size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Save</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Empty state (Screenshot 4)
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 17,
    textAlign: 'center',
    marginTop: 6,
  },
  emptySub: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },

  // List
  listWrap: {
    gap: 8,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 12,
  },
  questRowDone: {
    opacity: 0.72,
    borderColor: Colors.divider,
  },
  questIconWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questMid: {
    flex: 1,
    gap: 2,
  },
  questName: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },
  questNameDone: {
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  questSub: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  questActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#5E5875',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  checkBoxDone: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 18, 0.85)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: 10,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 18,
  },
  modalSub: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  modalInput: {
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 14,
    marginTop: 2,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
  },
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.sm,
    borderBottomWidth: 3,
    borderBottomColor: Colors.deepViolet,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  saveBtnText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
});
