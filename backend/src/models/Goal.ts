import mongoose, { Document, Schema } from 'mongoose';

export interface IGoal extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  type: 'retirement' | 'house' | 'car' | 'education' | 'travel' | 'emergency_fund' | 'wedding' | 'other';
  targetAmount: number;
  currentAmount: number;
  targetDate: Date;
  monthlyContribution: number;
  priority: 'high' | 'medium' | 'low';
  isCompleted: boolean;
  aiSuggestions: string[];
}

const GoalSchema = new Schema<IGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    type: {
      type: String,
      enum: ['retirement', 'house', 'car', 'education', 'travel', 'emergency_fund', 'wedding', 'other'],
      required: true,
    },
    targetAmount: { type: Number, required: true },
    currentAmount: { type: Number, default: 0 },
    targetDate: { type: Date, required: true },
    monthlyContribution: { type: Number, default: 0 },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    isCompleted: { type: Boolean, default: false },
    aiSuggestions: [String],
  },
  { timestamps: true }
);

export default mongoose.model<IGoal>('Goal', GoalSchema);
