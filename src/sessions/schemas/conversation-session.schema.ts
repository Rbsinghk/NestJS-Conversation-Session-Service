import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ConversationSessionDocument = ConversationSession & Document;

export enum SessionStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true })
export class ConversationSession {
  @Prop({ required: true, unique: true, index: true })
  sessionId: string;

  @Prop({
    required: true,
    enum: SessionStatus,
    default: SessionStatus.ACTIVE,
    index: true,
  })
  status: SessionStatus;

  @Prop({ required: true, default: 'en' })
  language: string;

  @Prop({ required: true, default: Date.now })
  startedAt: Date;

  @Prop({ default: null })
  endedAt: Date | null;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

export const ConversationSessionSchema =
  SchemaFactory.createForClass(ConversationSession);

// Create indexes for performance
ConversationSessionSchema.index({ sessionId: 1 }, { unique: true });
ConversationSessionSchema.index({ status: 1 });
ConversationSessionSchema.index({ startedAt: -1 });

