import mongoose, { Document, Schema } from 'mongoose';

export interface ISpendingPersonality extends Document {
  userId: mongoose.Types.ObjectId;
  personality: 'saver' | 'impulse_buyer' | 'lifestyle_spender' | 'investor_mindset' | 'risk_taker';
  scores: { saver: number; impulse: number; lifestyle: number; investor: number; riskTaker: number };
  insights: string[];
  roadmap: string[];
  analyzedAt: Date;
}

const SpendingPersonalitySchema = new Schema<ISpendingPersonality>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  personality: { type: String, enum: ['saver', 'impulse_buyer', 'lifestyle_spender', 'investor_mindset', 'risk_taker'] },
  scores: { saver: Number, impulse: Number, lifestyle: Number, investor: Number, riskTaker: Number },
  insights: [String],
  roadmap: [String],
  analyzedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model<ISpendingPersonality>('SpendingPersonality', SpendingPersonalitySchema);
