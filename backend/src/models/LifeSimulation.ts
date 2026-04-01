import mongoose, { Document, Schema } from 'mongoose';

export interface ILifeSimulation extends Document {
  userId: mongoose.Types.ObjectId;
  scenario: 'buy_house' | 'higher_studies' | 'career_break' | 'startup' | 'marriage' | 'move_abroad' | 'have_child';
  inputs: Record<string, number | string>;
  results: {
    netWorthProjection: { year: number; withDecision: number; withoutDecision: number }[];
    retirementImpact: number;
    riskScore: number;
    summary: string;
    warnings: string[];
    opportunities: string[];
  };
  createdAt: Date;
}

const LifeSimulationSchema = new Schema<ILifeSimulation>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scenario: { type: String, enum: ['buy_house', 'higher_studies', 'career_break', 'startup', 'marriage', 'move_abroad', 'have_child'], required: true },
  inputs: Schema.Types.Mixed,
  results: {
    netWorthProjection: [{ year: Number, withDecision: Number, withoutDecision: Number }],
    retirementImpact: Number,
    riskScore: Number,
    summary: String,
    warnings: [String],
    opportunities: [String],
  },
}, { timestamps: true });

export default mongoose.model<ILifeSimulation>('LifeSimulation', LifeSimulationSchema);
