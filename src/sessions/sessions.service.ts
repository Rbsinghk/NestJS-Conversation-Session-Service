import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { SessionRepository } from './repositories/session.repository';
import { EventRepository } from './repositories/event.repository';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { QuerySessionDto } from './dto/query-session.dto';
import { SessionStatus } from './schemas/conversation-session.schema';

@Injectable()
export class SessionsService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly eventRepository: EventRepository,
  ) {}

  async createOrGetSession(createSessionDto: CreateSessionDto) {
    try {
      const sessionData = {
        sessionId: createSessionDto.sessionId,
        status: createSessionDto.status || SessionStatus.ACTIVE,
        language: createSessionDto.language || 'en',
        metadata: createSessionDto.metadata || {},
      };

      // Idempotent and concurrency-safe: findOneAndUpdate with upsert
      const session = await this.sessionRepository.findByIdOrCreate(
        createSessionDto.sessionId,
        sessionData,
      );

      return session;
    } catch (error: any) {
      if (error.code === 11000) {
        // Duplicate key error - session already exists, return it
        return this.sessionRepository.findById(createSessionDto.sessionId);
      }
      throw error;
    }
  }

  async addEvent(sessionId: string, createEventDto: CreateEventDto) {
    // Verify session exists
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    // Check if session is completed
    if (session.status === SessionStatus.COMPLETED) {
      throw new BadRequestException(
        `Cannot add events to completed session ${sessionId}`,
      );
    }

    try {
      // Idempotent: findOneAndUpdate with upsert ensures no duplicates
      const event = await this.eventRepository.findByIdOrCreate(
        sessionId,
        createEventDto.eventId,
        {
          sessionId,
          eventId: createEventDto.eventId,
          type: createEventDto.type,
          payload: createEventDto.payload,
          timestamp: createEventDto.timestamp,
        },
      );

      return event;
    } catch (error: any) {
      if (error.code === 11000) {
        // Duplicate key error - event already exists, return it
        return this.eventRepository.findById(sessionId, createEventDto.eventId);
      }
      throw error;
    }
  }

  async getSession(sessionId: string, queryDto: QuerySessionDto) {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const { events, total, page, limit } = await this.eventRepository.findBySessionId(
      sessionId,
      queryDto.page,
      queryDto.limit,
    );

    return {
      session: {
        sessionId: session.sessionId,
        status: session.status,
        language: session.language,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        metadata: session.metadata,
      },
      events: events.map((event) => ({
        eventId: event.eventId,
        type: event.type,
        payload: event.payload,
        timestamp: event.timestamp,
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async completeSession(sessionId: string) {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    // Idempotent: if already completed, return the session
    if (session.status === SessionStatus.COMPLETED) {
      return session;
    }

    const endedAt = new Date();
    const updatedSession = await this.sessionRepository.updateStatus(
      sessionId,
      SessionStatus.COMPLETED,
      endedAt,
    );

    if (!updatedSession) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    return updatedSession;
  }
}

