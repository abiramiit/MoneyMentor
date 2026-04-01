import mongoose, { Document, Schema } from 'mongoose';

export interface IAIInsight extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'overspending' | 'saving_opportunity' | 'investment_nudge' | 'balance_prediction' | 'daily_tip' | 'risk_alert';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'positive';
  isRead: boolean;
  actionable: boolean;
  actionLabel?: string;
  actionRoute?: string;
  metadata?: Record<string, unknown>;
  expiresAt?: Date;
}

const AIInsightSchema = new Schema<IAIInsight>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['overspending', 'saving_opportunity', 'investment_nudge', 'balance_prediction', 'daily_tip', 'risk_alert'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical', 'positive'], default: 'info' },
  isRead: { type: Boolean, default: false },
  actionable: { type: Boolean, default: false },
  actionLabel: String,
  actionRoute: String,
  metadata: Schema.Types.Mixed,
  expiresAt: Date,
}, { timestamps: true });

AIInsightSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IAIInsight>('AIInsight', AIInsightSchema);
