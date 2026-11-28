import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IHabitCompletion extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  habitId: mongoose.Types.ObjectId;
  completionDate: string; // 'YYYY-MM-DD' in user's local calendar
  completedAt: Date; // UTC timestamp
}

const habitCompletionSchema = new Schema<IHabitCompletion>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    habitId: {
      type: Schema.Types.ObjectId,
      ref: 'Habit',
      required: true,
    },
    completionDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'completionDate must be YYYY-MM-DD'],
    },
    completedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  {
    timestamps: false,
    collection: 'habit_completions',
  }
);

// Prevent duplicate completion records for the same user, habit, and calendar date
habitCompletionSchema.index(
  { userId: 1, habitId: 1, completionDate: 1 },
  { unique: true }
);
habitCompletionSchema.index({ userId: 1, completionDate: 1 });

export const HabitCompletion: Model<IHabitCompletion> =
  mongoose.models.HabitCompletion ||
  mongoose.model<IHabitCompletion>('HabitCompletion', habitCompletionSchema);
