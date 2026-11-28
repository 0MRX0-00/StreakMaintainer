import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
  completingHabitId: string | null;
  onCreateHabit: (name: string) => Promise<void>;
  onUpdateHabit: (id: string, name: string) => Promise<void>;
  onDeleteHabit: (id: string) => Promise<void>;
  onCompleteHabit: (id: string) => Promise<void>;
}

export function HabitCard({
  habits,
  completingHabitId,
  onCreateHabit,
  onUpdateHabit,
  onDeleteHabit,
  onCompleteHabit,
}: HabitCardProps) {
  const [newName, setNewName] = useState('');
  const [editingHabit, setEditingHabit] = useState<HabitDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const completedCount = habits.filter((h) => h.completedToday).length;

  async function handleCreate() {
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError('Please enter a task name.');
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      await onCreateHabit(trimmed);
      setNewName('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add task');
    } finally {
      setIsSaving(false);
    }
  }

  function openEditModal(habit: HabitDTO) {
    setEditingHabit(habit);
    setEditName(habit.name);
    setFormError(null);
  }

  async function handleSaveEdit() {
    if (!editingHabit) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setFormError('Task name cannot be empty.');
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      await onUpdateHabit(editingHabit.id, trimmed);
      setEditingHabit(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setIsSaving(false);
    }
  }

  function confirmDelete(habit: HabitDTO) {
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm(`Delete "${habit.name}"? Your XP and level will remain saved.`)
      ) {
        void onDeleteHabit(habit.id);
      }
      return;
    }
    Alert.alert(
      'Delete Daily Task',
      `Delete "${habit.name}"? Your total XP, level, and longest streak will remain saved.`,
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
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionLabel}>TODAY&apos;S DAILY TASKS</Text>
        {habits.length > 0 ? (
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {completedCount}/{habits.length} Done
            </Text>
          </View>
        ) : null}
      </View>

      {/* Add new task bar */}
      <View style={styles.addRow}>
        <TextInput
          style={styles.addInput}
          value={newName}
          onChangeText={setNewName}
          placeholder="Add a daily task (e.g. Solve 1 LeetCode)"
          placeholderTextColor={Colors.textMuted}
          maxLength={120}
          returnKeyType="done"
          onSubmitEditing={handleCreate}
        />
        <Pressable
          style={({ pressed }) => [
            styles.addBtn,
            pressed && styles.pressed,
            isSaving && styles.disabledBtn,
          ]}
          onPress={handleCreate}
          disabled={isSaving}
        >
          {isSaving && !editingHabit ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Ionicons name="add" size={22} color="#FFFFFF" />
          )}
        </Pressable>
      </View>

      {formError && !editingHabit ? (
        <Text style={styles.errorText}>{formError}</Text>
      ) : null}

      {habits.length === 0 ? (
        <Text style={styles.emptySubtitle}>
          Add one or more daily tasks above to start earning +10 XP per task!
        </Text>
      ) : (
        <View style={styles.listWrap}>
          {habits.map((habit) => {
            const isCompleting = completingHabitId === habit.id;
            return (
              <View key={habit.id} style={styles.habitItem}>
                <View style={styles.habitTop}>
                  <View style={styles.habitInfo}>
                    <Text style={styles.habitTitle}>{habit.name}</Text>
                    <View style={styles.streakBadge}>
                      <Ionicons
                        name="flame"
                        size={13}
                        color={Colors.accentFlame}
                      />
                      <Text style={styles.streakBadgeText}>
                        {habit.currentStreak}d streak
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actionsRow}>
                    <Pressable
                      onPress={() => openEditModal(habit)}
                      style={({ pressed }) => [
                        styles.iconBtn,
                        pressed && styles.pressed,
                      ]}
                      accessibilityLabel="Edit task"
                    >
                      <Ionicons
                        name="pencil"
                        size={15}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDelete(habit)}
                      style={({ pressed }) => [
                        styles.iconBtn,
                        pressed && styles.pressed,
                      ]}
                      accessibilityLabel="Delete task"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={Colors.danger}
                      />
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={() => onCompleteHabit(habit.id)}
                  disabled={habit.completedToday || isCompleting}
                  style={({ pressed }) => [
                    styles.doneBtnWrap,
                    pressed && !habit.completedToday && { opacity: 0.9 },
                  ]}
                >
                  <LinearGradient
                    colors={
                      habit.completedToday
                        ? ['#166534', '#14532D']
                        : [Colors.accentFlame, '#EA580C']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.doneBtn}
                  >
                    {isCompleting ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <View style={styles.doneBtnContent}>
                        <Ionicons
                          name={
                            habit.completedToday
                              ? 'checkmark-done-circle'
                              : 'flash'
                          }
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.doneBtnText}>
                          {habit.completedToday
                            ? 'Completed Today'
                            : 'Mark as Done'}
                        </Text>
                        {!habit.completedToday ? (
                          <View style={styles.xpChip}>
                            <Text style={styles.xpChipText}>+10 XP</Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </LinearGradient>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <Modal
        visible={Boolean(editingHabit)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingHabit(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Daily Task</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter task name"
              placeholderTextColor={Colors.textMuted}
              maxLength={120}
              autoFocus
            />
            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setEditingHabit(null)}
                disabled={isSaving}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveBtn}
                onPress={handleSaveEdit}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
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
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  countPill: {
    backgroundColor: 'rgba(124, 92, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(124, 92, 255, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  countText: {
    color: '#C4B5FD',
    fontSize: 11,
    fontWeight: '700',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addInput: {
    flex: 1,
    backgroundColor: Colors.bgDeep,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentPurple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  listWrap: {
    marginTop: 14,
    gap: 12,
  },
  habitItem: {
    backgroundColor: Colors.bgMid,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 10,
  },
  habitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  habitInfo: {
    flex: 1,
    gap: 6,
  },
  habitTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: Colors.accentFlameSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  streakBadgeText: {
    color: Colors.accentFlame,
    fontSize: 11,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    padding: 6,
    borderRadius: Radii.sm,
    backgroundColor: Colors.cardElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  doneBtnWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  doneBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  xpChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  xpChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  input: {
    backgroundColor: Colors.bgDeep,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 13,
    marginTop: 8,
  },
  pressed: {
    opacity: 0.85,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 15, 0.78)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    padding: Spacing.lg,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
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
    backgroundColor: Colors.cardElevated,
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentPurple,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
