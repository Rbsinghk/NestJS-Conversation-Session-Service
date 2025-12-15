import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ConversationSession,
  ConversationSessionDocument,
} from '../schemas/conversation-session.schema';

@Injectable()
export class SessionRepository {
  constructor(
    @InjectModel(ConversationSession.name)
    private sessionModel: Model<ConversationSessionDocument>,
  ) {}

  async findById(sessionId: string): Promise<ConversationSessionDocument | null> {
    return this.sessionModel.findOne({ sessionId }).exec();
  }

  async create(
    sessionData: Partial<ConversationSession>,
  ): Promise<ConversationSessionDocument> {
    const session = new this.sessionModel(sessionData);
    return session.save();
  }

  async findByIdOrCreate(
    sessionId: string,
    sessionData: Partial<ConversationSession>,
  ): Promise<ConversationSessionDocument> {
    // Use findOneAndUpdate with upsert for atomic operation (idempotent & concurrency-safe)
    return this.sessionModel
      .findOneAndUpdate(
        { sessionId },
        {
          $setOnInsert: {
            sessionId,
            ...sessionData,
            startedAt: sessionData.startedAt || new Date(),
          },
        },
        { upsert: true, new: true, runValidators: true },
      )
      .exec();
  }

  async updateStatus(
    sessionId: string,
    status: string,
    endedAt?: Date,
  ): Promise<ConversationSessionDocument | null> {
    const update: any = { status };
    if (endedAt) {
      update.endedAt = endedAt;
    }
    return this.sessionModel
      .findOneAndUpdate({ sessionId }, update, { new: true })
      .exec();
  }
}

