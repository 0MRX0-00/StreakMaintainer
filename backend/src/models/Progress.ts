import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IProgress extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  habitName: string | null;
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  currentLevel: number;
  streakDates: string[];
  lastCompletedDate: Date | null;
  lastCompletedDayKey: string | null;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

const progressSchema = new Schema<IProgress>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    habitName: {
      type: String,
      default: null,
      trim: true,
      maxlength: [120, 'Habit name must be at most 120 characters'],
    },
    currentStreak: {
      type: Number,
      default: 0,
      min: [0, 'Current streak cannot be negative'],
    },
    longestStreak: {
      type: Number,
      default: 0,
      min: [0, 'Longest streak cannot be negative'],
    },
    totalXp: {
      type: Number,
      default: 0,
      min: [0, 'Total XP cannot be negative'],
    },
    currentLevel: {
      type: Number,
      default: 1,
      min: [1, 'Current level cannot be below 1'],
    },
    streakDates: {
      type: [String],
      default: [],
    },
    lastCompletedDate: {
      type: Date,
      default: null,
    },
    lastCompletedDayKey: {
      type: String,
      default: null,
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'progress',
  }
);

progressSchema.index({ userId: 1 }, { unique: true });
progressSchema.index({ userId: 1, lastCompletedDayKey: 1 });

export const Progress: Model<IProgress> =
  mongoose.models.Progress || mongoose.model<IProgress>('Progress', progressSchema);
