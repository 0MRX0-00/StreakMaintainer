import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  passwordHash: string;
  tokenVersion: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [80, 'Full name must be at most 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email address is too long'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    reminderEnabled: {
      type: Boolean,
      default: false,
    },
    reminderHour: {
      type: Number,
      default: 20,
      min: 0,
      max: 23,
    },
    reminderMinute: {
      type: Number,
      default: 0,
      min: 0,
      max: 59,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

// Unique index on normalized (trimmed + lowercased) email address
userSchema.index({ email: 1 }, { unique: true });

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', userSchema);
