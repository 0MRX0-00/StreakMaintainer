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
  habit: HabitDTO | null;
  onCreateHabit: (name: string) => Promise<void>;
  onUpdateHabit: (id: string, name: string) => Promise<void>;
  onDeleteHabit: (id: string) => Promise<void>;
}

export function HabitCard({
  habit,
  onCreateHabit,
  onUpdateHabit,
  onDeleteHabit,
}: HabitCardProps) {
  const [newName, setNewName] = useState('');
  const [editName, setEditName] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleCreate() {
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError('Please enter a daily habit name.');
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      await onCreateHabit(trimmed);
      setNewName('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create habit');
    } finally {
      setIsSaving(false);
    }
  }

  function openEditModal() {
    if (!habit) return;
    setEditName(habit.name);
    setFormError(null);
    setIsEditOpen(true);
  }

  async function handleSaveEdit() {
    if (!habit) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setFormError('Habit name cannot be empty.');
      return;
    }
    setFormError(null);
    setIsSaving(true);
    try {
      await onUpdateHabit(habit.id, trimmed);
      setIsEditOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update habit');
    } finally {
      setIsSaving(false);
    }
  }

  function confirmDelete() {
    if (!habit) return;
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm('Delete your daily habit? Your XP and longest streak will be preserved.')
      ) {
        void onDeleteHabit(habit.id);
      }
      return;
    }
    Alert.alert(
      'Delete Daily Habit',
      'Delete your current daily habit? Your XP, level, and longest streak will remain saved.',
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

  if (!habit) {
    return (
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>CREATE YOUR DAILY HABIT</Text>
        <Text style={styles.emptySubtitle}>
          Choose one daily habit to build consistency and grow your hero.
        </Text>

        <TextInput
          style={styles.input}
          value={newName}
          onChangeText={setNewName}
          placeholder="e.g. Solve one LeetCode problem"
          placeholderTextColor={Colors.textSecondary}
          maxLength={120}
          returnKeyType="done"
          onSubmitEditing={handleCreate}
        />

        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

        <Pressable
          style={({ pressed }) => [
            styles.createBtn,
            pressed && styles.pressed,
            isSaving && styles.disabledBtn,
          ]}
          onPress={handleCreate}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color={Colors.textPrimary} />
          ) : (
            <Text style={styles.createBtnText}>Set Daily Habit</Text>
          )}
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.sectionLabel}>TODAY&apos;S HABIT</Text>
        <View style={styles.actionsRow}>
          <Pressable
            onPress={openEditModal}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Edit habit"
          >
            <Ionicons name="pencil" size={15} color={Colors.lightViolet} />
          </Pressable>
          <Pressable
            onPress={confirmDelete}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Delete habit"
          >
            <Ionicons name="trash-outline" size={15} color={Colors.error} />
          </Pressable>
        </View>
      </View>

      <Text style={styles.habitTitle}>{habit.name}</Text>

      <View
        style={[
          styles.statusPill,
          habit.completedToday ? styles.statusDone : styles.statusPending,
        ]}
      >
        <Ionicons
          name={habit.completedToday ? 'checkmark-circle' : 'time-outline'}
          size={15}
          color={habit.completedToday ? Colors.success : Colors.lightViolet}
        />
        <Text
          style={[
            styles.statusText,
            { color: habit.completedToday ? Colors.success : Colors.lightViolet },
          ]}
        >
          {habit.completedToday
            ? 'Completed Today (+10 XP)'
            : 'Pending Today • +10 XP'}
        </Text>
      </View>

      <Modal
        visible={isEditOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsEditOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Daily Habit</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter habit name"
              placeholderTextColor={Colors.textSecondary}
              maxLength={120}
              autoFocus
            />
            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setIsEditOpen(false)}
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
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    padding: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  habitTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 25,
    marginBottom: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  statusDone: {
    backgroundColor: Colors.successSoft,
  },
  statusPending: {
    backgroundColor: Colors.primarySoft,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 12,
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
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginTop: 8,
  },
  createBtn: {
    marginTop: 14,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  createBtnText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 11, 31, 0.84)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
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
    backgroundColor: Colors.secondaryBackground,
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
  },
  saveBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
});
