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
    setNewName('');
    try {
      await onCreateHabit(trimmed);
    } catch (err) {
      setNewName(trimmed);
      setFormError(err instanceof Error ? err.message : 'Failed to add task');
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
    const targetId = editingHabit.id;
    setEditingHabit(null);
    try {
      await onUpdateHabit(targetId, trimmed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update task');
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
      `Delete "${habit.name}"? Your XP, level, and longest streak will remain saved.`,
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
        <Text style={styles.sectionLabel}>TODAY&apos;S QUESTS</Text>
        {habits.length > 0 ? (
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {completedCount}/{habits.length} Done
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.addRow}>
        <TextInput
          style={styles.addInput}
          value={newName}
          onChangeText={setNewName}
          placeholder="Add a daily task..."
          placeholderTextColor={Colors.textMuted}
          maxLength={120}
          returnKeyType="done"
          onSubmitEditing={handleCreate}
        />
        <Pressable
          style={({ pressed }) => [
            styles.addBtnWrap,
            pressed && { transform: [{ scale: 0.96 }] },
          ]}
          onPress={handleCreate}
        >
          <LinearGradient
            colors={[Colors.accentPurple, Colors.accentMagenta]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>
      </View>

      {formError && !editingHabit ? (
        <Text style={styles.errorText}>{formError}</Text>
      ) : null}

      {habits.length === 0 ? (
        <Text style={styles.emptySubtitle}>
          Add your daily quests above to earn +10 XP for every task you complete!
        </Text>
      ) : (
        <View style={styles.listWrap}>
          {habits.map((habit) => {
            const isCompleting = completingHabitId === habit.id;
            return (
              <View
                key={habit.id}
                style={[
                  styles.habitItem,
                  habit.completedToday && styles.habitItemDone,
                ]}
              >
                <View style={styles.habitTop}>
                  <View style={styles.habitInfo}>
                    <Text style={styles.habitTitle}>{habit.name}</Text>
                    <View style={styles.streakBadge}>
                      <Ionicons name="flame" size={12} color={Colors.accentOrchid} />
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
                        size={14}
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
                        size={14}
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
                        ? ['#065F46', '#047857']
                        : [Colors.accentPurple, Colors.accentMagenta]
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
                          size={17}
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
            <Text style={styles.modalTitle}>Edit Daily Quest</Text>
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
                <Text style={styles.saveBtnText}>Save</Text>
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
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  countPill: {
    backgroundColor: Colors.accentVioletSoft,
    borderWidth: 1,
    borderColor: Colors.accentViolet,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  countText: {
    color: Colors.accentLavender,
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
  addBtnWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  addBtn: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySubtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  listWrap: {
    marginTop: 12,
    gap: 10,
  },
  habitItem: {
    backgroundColor: Colors.cardElevated,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 10,
  },
  habitItemDone: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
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
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: Colors.accentVioletSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  streakBadgeText: {
    color: Colors.accentLavender,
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
    backgroundColor: Colors.bgMid,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  doneBtnWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  doneBtn: {
    paddingVertical: 11,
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
    opacity: 0.8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 4, 20, 0.85)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.accentViolet,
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
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentPurple,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
