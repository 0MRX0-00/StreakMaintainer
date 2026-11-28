import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IHabit extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: Date | null;
  lastCompletedDayKey: string | null;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

const habitSchema = new Schema<IHabit>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Habit name is required'],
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
    collection: 'habits',
  }
);

habitSchema.index({ userId: 1, createdAt: 1 });
habitSchema.index({ _id: 1, userId: 1, lastCompletedDayKey: 1 });

export const Habit: Model<IHabit> =
  mongoose.models.Habit || mongoose.model<IHabit>('Habit', habitSchema);
