import mongoose, { Document, Schema } from 'mongoose';

export interface IAIChatHistory extends Document {
  userId: mongoose.Types.ObjectId;
  sessionId: string;
  messages: {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    metadata?: Record<string, unknown>;
  }[];
  context: {
    lastExpenseLogged?: Date;
    topicsDiscussed: string[];
    userMood?: string;
  };
}

const AIChatHistorySchema = new Schema<IAIChatHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sessionId: { type: String, required: true },
    messages: [
      {
        role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        metadata: { type: Schema.Types.Mixed },
      },
    ],
    context: {
      lastExpenseLogged: Date,
      topicsDiscussed: [String],
      userMood: String,
    },
  },
  { timestamps: true }
);

AIChatHistorySchema.index({ userId: 1, sessionId: 1 });

export default mongoose.model<IAIChatHistory>('AIChatHistory', AIChatHistorySchema);
