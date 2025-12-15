import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ConversationEvent,
  ConversationEventDocument,
} from '../schemas/conversation-event.schema';

@Injectable()
export class EventRepository {
  constructor(
    @InjectModel(ConversationEvent.name)
    private eventModel: Model<ConversationEventDocument>,
  ) {}

  async findBySessionId(
    sessionId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    events: ConversationEventDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    const skip = (page - 1) * limit;
    const [events, total] = await Promise.all([
      this.eventModel
        .find({ sessionId })
        .sort({ timestamp: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.eventModel.countDocuments({ sessionId }).exec(),
    ]);

    return {
      events,
      total,
      page,
      limit,
    };
  }

  async findById(sessionId: string, eventId: string): Promise<ConversationEventDocument | null> {
    return this.eventModel.findOne({ sessionId, eventId }).exec();
  }

  async create(
    eventData: Partial<ConversationEvent>,
  ): Promise<ConversationEventDocument> {
    const event = new this.eventModel({
      ...eventData,
      timestamp: eventData.timestamp || new Date(),
    });
    return event.save();
  }

  async findByIdOrCreate(
    sessionId: string,
    eventId: string,
    eventData: Partial<ConversationEvent>,
  ): Promise<ConversationEventDocument> {
    // Use findOneAndUpdate with upsert for atomic operation (idempotent)
    return this.eventModel
      .findOneAndUpdate(
        { sessionId, eventId },
        {
          $setOnInsert: {
            sessionId,
            eventId,
            ...eventData,
            timestamp: eventData.timestamp || new Date(),
          },
        },
        { upsert: true, new: true, runValidators: true },
      )
      .exec();
  }
}

