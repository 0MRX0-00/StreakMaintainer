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
import { Colors, Radii, Spacing } from './Theme';

interface HabitCardProps {
  habits: HabitDTO[];
  onCreateHabit: (name: string) => Promise<void>;
  onUpdateHabit: (id: string, name: string) => Promise<void>;
  onDeleteHabit: (id: string) => Promise<void>;
  onCompleteHabit: (id: string) => Promise<void>;
  completingHabitId: string | null;
}

export function HabitCard({
  habits,
  onCreateHabit,
  onUpdateHabit,
  onDeleteHabit,
  onCompleteHabit,
  completingHabitId,
}: HabitCardProps) {
  const [newHabitName, setNewHabitName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isSavingNew, setIsSavingNew] = useState(false);

  // Edit modal
  const [editingHabit, setEditingHabit] = useState<HabitDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleCreate() {
    const trimmed = newHabitName.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a habit name.');
      return;
    }
    setErrorMsg(null);
    setIsSavingNew(true);
    try {
      await onCreateHabit(trimmed);
      setNewHabitName('');
      setIsAdding(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create habit');
    } finally {
      setIsSavingNew(false);
    }
  }

  function openEdit(habit: HabitDTO) {
    setEditingHabit(habit);
    setEditName(habit.name);
    setErrorMsg(null);
  }

  async function handleSaveEdit() {
    if (!editingHabit) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setErrorMsg('Habit name cannot be empty.');
      return;
    }
    setErrorMsg(null);
    setIsSavingEdit(true);
    try {
      await onUpdateHabit(editingHabit.id, trimmed);
      setEditingHabit(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update habit');
    } finally {
      setIsSavingEdit(false);
    }
  }

  function confirmDelete(habit: HabitDTO) {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete "${habit.name}"?`)) {
        void onDeleteHabit(habit.id);
      }
      return;
    }
    Alert.alert(
      'Delete Habit',
      `Delete "${habit.name}"? Your XP and hero level will remain saved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void onDeleteHabit(habit.id);
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.sectionLabel}>DAILY HABITS</Text>
          <Text style={styles.subLabel}>
            {habits.length === 0
              ? 'Create daily habits to earn XP & level up'
              : `${habits.filter((h) => h.completedToday).length} of ${habits.length} completed today`}
          </Text>
        </View>

        {habits.length > 0 && !isAdding && (
          <Pressable
            onPress={() => {
              setErrorMsg(null);
              setIsAdding(true);
            }}
            style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="add-circle" size={18} color={Colors.lightViolet} />
            <Text style={styles.addBtnText}>Add Habit</Text>
          </Pressable>
        )}
      </View>

      {/* Inline Add Habit Form */}
      {(isAdding || habits.length === 0) && (
        <View style={styles.addCard}>
          <Text style={styles.addCardTitle}>
            {habits.length === 0 ? 'Create Your First Habit' : 'New Daily Habit'}
          </Text>
          <TextInput
            style={styles.input}
            value={newHabitName}
            onChangeText={setNewHabitName}
            placeholder="e.g. Read 15 mins, Workout, Code"
            placeholderTextColor={Colors.textSecondary}
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={handleCreate}
          />
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <View style={styles.addCardBtns}>
            {habits.length > 0 && (
              <Pressable
                onPress={() => {
                  setIsAdding(false);
                  setErrorMsg(null);
                }}
                style={styles.cancelBtn}
                disabled={isSavingNew}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            )}
            <Pressable
              onPress={handleCreate}
              style={[styles.saveBtn, isSavingNew && { opacity: 0.6 }]}
              disabled={isSavingNew}
            >
              {isSavingNew ? (
                <ActivityIndicator color={Colors.textPrimary} size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save Habit</Text>
              )}
            </Pressable>
          </View>
        </View>
      )}

      {/* List of Habits */}
      {habits.map((habit) => {
        const isCompleting = completingHabitId === habit.id;

        return (
          <View
            key={habit.id}
            style={[
              styles.habitCard,
              habit.completedToday && styles.habitCardDone,
            ]}
          >
            <View style={styles.habitTop}>
              <View style={styles.habitTitleRow}>
                <Text style={styles.habitName} numberOfLines={2}>
                  {habit.name}
                </Text>
                {habit.currentStreak > 0 && (
                  <View style={styles.streakBadge}>
                    <Ionicons name="flame" size={13} color={Colors.flame} />
                    <Text style={styles.streakText}>
                      {habit.currentStreak}d
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => openEdit(habit)}
                  style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
                  hitSlop={8}
                >
                  <Ionicons name="pencil" size={15} color={Colors.lightViolet} />
                </Pressable>
                <Pressable
                  onPress={() => confirmDelete(habit)}
                  style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={15} color={Colors.error} />
                </Pressable>
              </View>
            </View>

            {/* Complete Habit Button */}
            <Pressable
              onPress={() => onCompleteHabit(habit.id)}
              disabled={habit.completedToday || isCompleting}
              style={({ pressed }) => [
                styles.checkBtn,
                habit.completedToday
                  ? styles.checkBtnDone
                  : styles.checkBtnPending,
                pressed && !habit.completedToday && { opacity: 0.85 },
              ]}
            >
              {isCompleting ? (
                <ActivityIndicator size="small" color={Colors.textPrimary} />
              ) : (
                <>
                  <Ionicons
                    name={
                      habit.completedToday
                        ? 'checkmark-circle'
                        : 'ellipse-outline'
                    }
                    size={18}
                    color={
                      habit.completedToday ? Colors.success : Colors.lightViolet
                    }
                  />
                  <Text
                    style={[
                      styles.checkBtnText,
                      habit.completedToday && styles.checkBtnTextDone,
                    ]}
                  >
                    {habit.completedToday
                      ? 'Completed Today (+10 XP)'
                      : 'Mark as Done • +10 XP'}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );
      })}

      {/* Edit Habit Modal */}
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
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Habit name"
              placeholderTextColor={Colors.textSecondary}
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
                style={styles.saveBtn}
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
  container: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  subLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
  },
  addBtnText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  addCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 10,
  },
  addCardTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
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
  addCardBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  habitCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 12,
  },
  habitCardDone: {
    borderColor: 'rgba(52, 211, 153, 0.35)',
    backgroundColor: '#1E1B38',
  },
  habitTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  habitTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  habitName: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  streakText: {
    color: Colors.flame,
    fontSize: 11,
    fontWeight: '800',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 8,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  checkBtnPending: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkBtnDone: {
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderColor: '#34D399',
  },
  checkBtnText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  checkBtnTextDone: {
    color: Colors.success,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveBtnText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 11, 31, 0.8)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: 14,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
