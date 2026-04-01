import mongoose, { Document, Schema } from 'mongoose';

export interface IFinancialStreak extends Document {
  userId: mongoose.Types.ObjectId;
  savingStreak: number;
  noSpendDays: number;
  investmentStreak: number;
  xpPoints: number;
  level: number;
  badges: { name: string; icon: string; earnedAt: Date; description: string }[];
  weeklyChallenge: { title: string; target: number; current: number; deadline: Date; completed: boolean };
  lastActivityDate: Date;
  totalNoSpendDays: number;
}

const FinancialStreakSchema = new Schema<IFinancialStreak>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  savingStreak: { type: Number, default: 0 },
  noSpendDays: { type: Number, default: 0 },
  investmentStreak: { type: Number, default: 0 },
  xpPoints: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  badges: [{ name: String, icon: String, earnedAt: Date, description: String }],
  weeklyChallenge: { title: String, target: Number, current: Number, deadline: Date, completed: Boolean },
  lastActivityDate: { type: Date, default: Date.now },
  totalNoSpendDays: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model<IFinancialStreak>('FinancialStreak', FinancialStreakSchema);
