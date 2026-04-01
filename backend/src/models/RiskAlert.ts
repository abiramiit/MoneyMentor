import mongoose, { Document, Schema } from 'mongoose';

export interface IRiskAlert extends Document {
  userId: mongoose.Types.ObjectId;
  alertType: 'low_balance' | 'emi_stress' | 'insurance_gap' | 'emergency_fund_low' | 'overspend_category' | 'no_investment';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  recommendation: string;
  isResolved: boolean;
  resolvedAt?: Date;
  metadata?: Record<string, unknown>;
}

const RiskAlertSchema = new Schema<IRiskAlert>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  alertType: { type: String, enum: ['low_balance', 'emi_stress', 'insurance_gap', 'emergency_fund_low', 'overspend_category', 'no_investment'], required: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  recommendation: { type: String, required: true },
  isResolved: { type: Boolean, default: false },
  resolvedAt: Date,
  metadata: Schema.Types.Mixed,
}, { timestamps: true });

export default mongoose.model<IRiskAlert>('RiskAlert', RiskAlertSchema);
