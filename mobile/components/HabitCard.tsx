// HabitCard — Habicat-style quest-row habit list
// Each habit looks like a quest entry with checkbox, icon, name, streak badge
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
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

// Pixel-art habit icons cycling through quest emojis
const QUEST_ICONS = ['⚔️', '📖', '🏃', '🧘', '🎯', '💪', '🌟', '🔥', '🛡️', '⚡'];

function getQuestIcon(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return QUEST_ICONS[Math.abs(hash) % QUEST_ICONS.length];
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
  const icon = getQuestIcon(habit.name);
  const done = habit.completedToday;

  return (
    <View style={[styles.questRow, done && styles.questRowDone]}>
      {/* Quest icon */}
      <View style={[styles.questIcon, done && styles.questIconDone]}>
        <Text style={styles.questIconText}>{icon}</Text>
      </View>

      {/* Quest name + streak badge */}
      <View style={styles.questMid}>
        <Text
          style={[styles.questName, done && styles.questNameDone]}
          numberOfLines={1}
        >
          {habit.name}
        </Text>
        {habit.currentStreak > 0 && (
          <View style={styles.streakBadge}>
            <Text style={styles.streakBadgeText}>🔥 {habit.currentStreak}d</Text>
          </View>
        )}
      </View>

      {/* Action area */}
      <View style={styles.questActions}>
        {/* Edit / delete icons (compact) */}
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          style={({ pressed }) => [styles.miniBtn, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="pencil" size={13} color={Colors.textMuted} />
        </Pressable>
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          style={({ pressed }) => [styles.miniBtn, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="trash-outline" size={13} color={Colors.error + 'AA'} />
        </Pressable>

        {/* Check box — large, tappable */}
        <Pressable
          onPress={onComplete}
          disabled={done || isCompleting}
          style={({ pressed }) => [
            styles.checkBox,
            done && styles.checkBoxDone,
            pressed && !done && { opacity: 0.75 },
          ]}
          hitSlop={4}
        >
          {isCompleting ? (
            <ActivityIndicator size={14} color={Colors.textPrimary} />
          ) : done ? (
            <Ionicons name="checkmark" size={16} color="#fff" />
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
}: HabitCardProps) {
  const [newName, setNewName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const doneCount = habits.filter((h) => h.completedToday).length;
  const total = habits.length;

  async function handleCreate() {
    const t = newName.trim();
    if (!t) { setErrorMsg('Enter a habit name'); return; }
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onCreateHabit(t);
      setNewName('');
      setIsAdding(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveEdit() {
    if (!editingHabit) return;
    const t = editName.trim();
    if (!t) { setErrorMsg('Habit name cannot be empty.'); return; }
    setErrorMsg(null);
    setIsSavingEdit(true);
    try {
      await onUpdateHabit(editingHabit.id, t);
      setEditingHabit(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed');
    } finally {
      setIsSavingEdit(false);
    }
  }

  function confirmDelete(habit: HabitDTO) {
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${habit.name}"?`)) void onDeleteHabit(habit.id);
      return;
    }
    Alert.alert('Delete Quest', `Remove "${habit.name}" from your quest log?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void onDeleteHabit(habit.id) },
    ]);
  }

  return (
    <View style={styles.container}>
      {/* Quest log header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>📜 QUEST LOG</Text>
          {total > 0 && (
            <Text style={styles.sectionSub}>
              {doneCount}/{total} quests completed
            </Text>
          )}
        </View>
        {total > 0 && !isAdding && (
          <Pressable
            onPress={() => { setErrorMsg(null); setIsAdding(true); }}
            style={({ pressed }) => [styles.addQuestBtn, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="add" size={16} color={Colors.lightViolet} />
            <Text style={styles.addQuestText}>New Quest</Text>
          </Pressable>
        )}
      </View>

      {/* Quest list */}
      {habits.map((habit) => (
        <QuestRow
          key={habit.id}
          habit={habit}
          onComplete={() => void onCompleteHabit(habit.id)}
          onEdit={() => { setEditingHabit(habit); setEditName(habit.name); setErrorMsg(null); }}
          onDelete={() => confirmDelete(habit)}
          isCompleting={completingHabitId === habit.id}
        />
      ))}

      {/* No habits — start quest */}
      {total === 0 && !isAdding && (
        <Pressable
          onPress={() => { setErrorMsg(null); setIsAdding(true); }}
          style={({ pressed }) => [styles.startQuestBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.startQuestIcon}>⚔️</Text>
          <Text style={styles.startQuestTitle}>Begin Your First Quest</Text>
          <Text style={styles.startQuestSub}>Complete daily habits to earn XP & level up</Text>
        </Pressable>
      )}

      {/* Inline new quest form */}
      {isAdding && (
        <View style={styles.addForm}>
          <Text style={styles.addFormTitle}>
            {total === 0 ? '⚔️ Create Your First Quest' : '+ New Quest'}
          </Text>
          <TextInput
            style={styles.addInput}
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Read 20 minutes, Run 3km..."
            placeholderTextColor={Colors.textMuted}
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={handleCreate}
            autoFocus
          />
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          <View style={styles.addFormBtns}>
            {total > 0 && (
              <Pressable
                style={styles.cancelBtn}
                onPress={() => { setIsAdding(false); setErrorMsg(null); }}
                disabled={isSaving}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            )}
            <Pressable
              style={[styles.saveBtn, isSaving && { opacity: 0.6 }]}
              onPress={handleCreate}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color={Colors.textPrimary} size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save Quest</Text>
              )}
            </Pressable>
          </View>
        </View>
      )}

      {/* Edit modal */}
      <Modal
        visible={Boolean(editingHabit)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingHabit(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>✏️ Edit Quest</Text>
            <TextInput
              style={styles.addInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Quest name"
              placeholderTextColor={Colors.textMuted}
              maxLength={120}
              autoFocus
            />
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            <View style={styles.addFormBtns}>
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
  container: { gap: 0 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  sectionSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  addQuestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  addQuestText: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '700',
  },

  // Quest row (Habicat-style)
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 6,
    gap: 10,
  },
  questRowDone: {
    backgroundColor: Colors.successSoft,
    borderColor: Colors.borderSuccess,
  },
  questIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questIconDone: {
    backgroundColor: 'rgba(52,211,153,0.1)',
    borderColor: Colors.borderSuccess,
  },
  questIconText: { fontSize: 18 },

  questMid: { flex: 1, gap: 3 },
  questName: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  questNameDone: {
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  streakBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.flameSoft,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  streakBadgeText: {
    color: Colors.flame,
    fontSize: 10,
    fontWeight: '800',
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
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },

  // Start quest placeholder
  startQuestBtn: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  startQuestIcon: { fontSize: 36 },
  startQuestTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  startQuestSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },

  // Add form
  addForm: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 10,
    marginBottom: 6,
  },
  addFormTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  addInput: {
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  addFormBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  errorText: { color: Colors.error, fontSize: 12 },
  cancelBtn: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelBtnText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.sm,
    paddingHorizontal: 16,
    paddingVertical: 9,
    alignItems: 'center',
  },
  saveBtnText: { color: Colors.textPrimary, fontSize: 13, fontWeight: '800' },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16,11,31,0.85)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: 12,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
});
