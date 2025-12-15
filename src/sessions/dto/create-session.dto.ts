import { IsString, IsOptional, IsEnum, IsObject } from 'class-validator';
import { SessionStatus } from '../schemas/conversation-session.schema';

export class CreateSessionDto {
  @IsString()
  sessionId: string;

  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

