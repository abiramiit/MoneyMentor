import mongoose, { Document, Schema } from 'mongoose';

export interface IAutopilotSettings extends Document {
  userId: mongoose.Types.ObjectId;
  isEnabled: boolean;
  autoRebalance: boolean;
  autoSIPSuggestions: boolean;
  taxOptimizationAlerts: boolean;
  monthlyReportEnabled: boolean;
  savingRules: { name: string; type: 'roundoff' | 'percentage' | 'fixed'; value: number; isActive: boolean }[];
  lastReportDate?: Date;
  lastRebalanceDate?: Date;
  monthlyReport?: { month: string; summary: string; actions: string[]; generatedAt: Date };
}

const AutopilotSettingsSchema = new Schema<IAutopilotSettings>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  isEnabled: { type: Boolean, default: false },
  autoRebalance: { type: Boolean, default: true },
  autoSIPSuggestions: { type: Boolean, default: true },
  taxOptimizationAlerts: { type: Boolean, default: true },
  monthlyReportEnabled: { type: Boolean, default: true },
  savingRules: [{ name: String, type: { type: String, enum: ['roundoff', 'percentage', 'fixed'] }, value: Number, isActive: Boolean }],
  lastReportDate: Date,
  lastRebalanceDate: Date,
  monthlyReport: { month: String, summary: String, actions: [String], generatedAt: Date },
}, { timestamps: true });

export default mongoose.model<IAutopilotSettings>('AutopilotSettings', AutopilotSettingsSchema);
