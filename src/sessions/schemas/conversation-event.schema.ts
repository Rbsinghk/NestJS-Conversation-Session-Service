import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ConversationEventDocument = ConversationEvent & Document;

export enum EventType {
  MESSAGE = 'message',
  ACTION = 'action',
  SYSTEM = 'system',
}

@Schema({ timestamps: true })
export class ConversationEvent {
  @Prop({ required: true })
  eventId: string;

  @Prop({ required: true, index: true })
  sessionId: string;

  @Prop({ required: true, enum: EventType })
  type: EventType;

  @Prop({ type: Object, required: true })
  payload: Record<string, any>;

  @Prop({ required: true, default: Date.now, index: true })
  timestamp: Date;
}

export const ConversationEventSchema =
  SchemaFactory.createForClass(ConversationEvent);

// Create compound unique index for idempotency (eventId + sessionId)
ConversationEventSchema.index(
  { sessionId: 1, eventId: 1 },
  { unique: true },
);

// Create index for efficient querying by sessionId and timestamp
ConversationEventSchema.index({ sessionId: 1, timestamp: 1 });

