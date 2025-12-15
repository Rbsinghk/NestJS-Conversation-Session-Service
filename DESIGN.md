# Design Document: Conversation Session Service

## Overview

This document describes the architectural decisions, design patterns, and implementation details for the Conversation Session Service.

## Architecture

### Layered Architecture

The application follows a clean layered architecture:

1. **Controller Layer**: Handles HTTP requests/responses and validation
2. **Service Layer**: Contains business logic and orchestration
3. **Repository Layer**: Abstracts database operations
4. **Schema Layer**: Defines data models and indexes

### Technology Stack

- **Framework**: NestJS (Node.js framework with TypeScript)
- **Database**: MongoDB with Mongoose ODM
- **Validation**: class-validator and class-transformer
- **Error Handling**: Global exception filters

## Idempotency

### Design Principles

All write operations are designed to be **idempotent** and **concurrency-safe**. This ensures that:

1. Duplicate requests produce the same result
2. Concurrent requests don't create duplicate records
3. The system can safely retry failed operations

### Implementation Strategy

#### 1. Session Creation (`POST /sessions`)

**Approach**: Use MongoDB's `findOneAndUpdate` with `upsert: true` and `$setOnInsert`

```typescript
findOneAndUpdate(
  { sessionId },
  { $setOnInsert: { sessionId, ...sessionData } },
  { upsert: true, new: true }
)
```

**Why this works:**
- `$setOnInsert` only sets fields when creating a new document
- If the document exists, it returns the existing document unchanged
- Atomic operation prevents race conditions
- Unique index on `sessionId` ensures no duplicates

**Concurrency Safety:**
- Multiple concurrent requests with the same `sessionId` will:
  - First request: Creates the session
  - Subsequent requests: Return the existing session
  - No duplicate sessions created

#### 2. Event Creation (`POST /sessions/:sessionId/events`)

**Approach**: Compound unique index on `(sessionId, eventId)` + `findOneAndUpdate` with upsert

```typescript
// Schema index
index({ sessionId: 1, eventId: 1 }, { unique: true })

// Repository operation
findOneAndUpdate(
  { sessionId, eventId },
  { $setOnInsert: { sessionId, eventId, ...eventData } },
  { upsert: true, new: true }
)
```

**Why this works:**
- Compound unique index ensures `eventId` is unique per `sessionId`
- `$setOnInsert` ensures existing events aren't modified
- Atomic operation prevents race conditions
- Duplicate requests return the existing event

**Concurrency Safety:**
- Multiple concurrent requests with the same `(sessionId, eventId)` will:
  - First request: Creates the event
  - Subsequent requests: Return the existing event
  - MongoDB's unique index constraint prevents duplicates

#### 3. Session Completion (`POST /sessions/:sessionId/complete`)

**Approach**: Check status before update, idempotent update

```typescript
if (session.status === SessionStatus.COMPLETED) {
  return session; // Already completed, return as-is
}
updateStatus(sessionId, SessionStatus.COMPLETED, endedAt);
```

**Why this works:**
- Explicit check prevents unnecessary updates
- Safe to call multiple times
- Returns consistent result regardless of call count

## MongoDB Indexes

### Performance Indexes

#### ConversationSession Collection

1. **Unique Index on `sessionId`**
   ```typescript
   index({ sessionId: 1 }, { unique: true })
   ```
   - Purpose: Enforce uniqueness and fast lookups
   - Query pattern: `findOne({ sessionId })`

2. **Index on `status`**
   ```typescript
   index({ status: 1 })
   ```
   - Purpose: Fast filtering by status
   - Query pattern: `find({ status: 'active' })`

3. **Index on `startedAt` (descending)**
   ```typescript
   index({ startedAt: -1 })
   ```
   - Purpose: Fast sorting by creation time
   - Query pattern: `find().sort({ startedAt: -1 })`

#### ConversationEvent Collection

1. **Compound Unique Index on `(sessionId, eventId)`**
   ```typescript
   index({ sessionId: 1, eventId: 1 }, { unique: true })
   ```
   - Purpose: Enforce idempotency (eventId unique per session)
   - Query pattern: `findOne({ sessionId, eventId })`

2. **Compound Index on `(sessionId, timestamp)`**
   ```typescript
   index({ sessionId: 1, timestamp: 1 })
   ```
   - Purpose: Efficient pagination and sorting
   - Query pattern: `find({ sessionId }).sort({ timestamp: 1 })`

### Index Strategy Rationale

- **Unique indexes**: Enforce data integrity and idempotency at the database level
- **Compound indexes**: Support common query patterns (filter by sessionId, sort by timestamp)
- **Single-field indexes**: Support filtering and sorting operations

## Concurrency Handling

### Race Condition Prevention

1. **Atomic Operations**: All write operations use MongoDB's atomic `findOneAndUpdate`
2. **Unique Constraints**: Database-level constraints prevent duplicates
3. **Optimistic Concurrency**: `$setOnInsert` ensures existing documents aren't overwritten

### Example: Concurrent Session Creation

**Scenario**: Two requests simultaneously create session with `sessionId: "session-123"`

**Timeline**:
1. Request A: `findOneAndUpdate({ sessionId: "session-123" }, { $setOnInsert: {...} }, { upsert: true })`
2. Request B: `findOneAndUpdate({ sessionId: "session-123" }, { $setOnInsert: {...} }, { upsert: true })`

**Outcome**:
- One request creates the document
- The other request finds the existing document and returns it
- Both requests return the same session
- No duplicate sessions created

### Example: Concurrent Event Creation

**Scenario**: Two requests simultaneously add event with `eventId: "event-456"` to `sessionId: "session-123"`

**Timeline**:
1. Request A: `findOneAndUpdate({ sessionId, eventId }, { $setOnInsert: {...} }, { upsert: true })`
2. Request B: `findOneAndUpdate({ sessionId, eventId }, { $setOnInsert: {...} }, { upsert: true })`

**Outcome**:
- One request creates the event
- The other request finds the existing event and returns it
- Both requests return the same event
- Unique index constraint prevents duplicates

## Error Handling

### Error Types

1. **Validation Errors** (400): Invalid request data
2. **Not Found Errors** (404): Session or event not found
3. **Conflict Errors** (409): Business rule violations (e.g., adding events to completed session)
4. **Server Errors** (500): Unexpected errors

### Error Response Format

```json
{
  "statusCode": 404,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/sessions/invalid-id",
  "message": "Session with ID invalid-id not found"
}
```

### Global Exception Filter

All exceptions are caught by a global exception filter that:
- Formats error responses consistently
- Logs errors for debugging
- Returns appropriate HTTP status codes

## Pagination

### Implementation

Events are paginated using MongoDB's `skip` and `limit`:

```typescript
const skip = (page - 1) * limit;
const events = await eventModel
  .find({ sessionId })
  .sort({ timestamp: 1 })
  .skip(skip)
  .limit(limit)
  .exec();
```

### Pagination Response

```json
{
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

### Performance Considerations

- **Index Usage**: Compound index `(sessionId, timestamp)` supports efficient pagination
- **Skip Limitation**: For very large datasets, consider cursor-based pagination
- **Default Limits**: Default page size of 10 prevents excessive data transfer

## Scaling Considerations

### Horizontal Scaling

1. **Stateless Design**: Application is stateless, can scale horizontally
2. **Database Sharding**: MongoDB can be sharded by `sessionId` for large-scale deployments
3. **Read Replicas**: Use MongoDB read replicas for read-heavy workloads

### Performance Optimization

1. **Indexes**: All query patterns are covered by indexes
2. **Connection Pooling**: Mongoose handles connection pooling automatically
3. **Caching**: Consider Redis for frequently accessed sessions (out of scope)

### Database Scaling

- **Sharding Strategy**: Shard by `sessionId` for even distribution
- **Replica Sets**: Use MongoDB replica sets for high availability
- **Index Maintenance**: Monitor index usage and optimize as needed

## Out-of-Scope Decisions

The following features were intentionally excluded from the initial implementation:

### 1. Authentication & Authorization
- **Reason**: Not specified in requirements
- **Future Consideration**: Add JWT-based authentication if needed

### 2. Rate Limiting
- **Reason**: Not specified in requirements
- **Future Consideration**: Add rate limiting middleware for production

### 3. Caching
- **Reason**: Not specified in requirements
- **Future Consideration**: Add Redis caching for frequently accessed sessions

### 4. Event Streaming
- **Reason**: Not specified in requirements
- **Future Consideration**: Add WebSocket support for real-time event streaming

### 5. Event Filtering/Querying
- **Reason**: Basic pagination only specified
- **Future Consideration**: Add filtering by event type, date range, etc.

### 6. Session Expiration
- **Reason**: Not specified in requirements
- **Future Consideration**: Add TTL indexes for automatic session cleanup

### 7. Audit Logging
- **Reason**: Not specified in requirements
- **Future Consideration**: Add comprehensive audit logging

### 8. Metrics & Monitoring
- **Reason**: Not specified in requirements
- **Future Consideration**: Add Prometheus metrics, health checks

### 9. Data Validation Beyond DTOs
- **Reason**: Basic validation sufficient for MVP
- **Future Consideration**: Add schema validation for event payloads

### 10. Transaction Support
- **Reason**: Current operations are atomic, transactions not needed
- **Future Consideration**: Add transactions for multi-document operations

## Testing Strategy

### Unit Tests
- Test service layer business logic
- Mock repository layer
- Test idempotency behavior

### Integration Tests
- Test API endpoints
- Test database operations
- Test concurrent request handling

### E2E Tests
- Test complete user flows
- Test error scenarios
- Test pagination

## Security Considerations

### Input Validation
- All inputs validated using `class-validator`
- DTOs enforce type safety
- MongoDB injection prevented by Mongoose

### Data Sanitization
- `whitelist: true` in ValidationPipe removes unknown properties
- `forbidNonWhitelisted: true` rejects requests with unknown properties

### Error Information
- Error messages don't expose sensitive information
- Stack traces not exposed in production

## Future Enhancements

1. **WebSocket Support**: Real-time event streaming
2. **Event Replay**: Ability to replay session events
3. **Analytics**: Session analytics and reporting
4. **Multi-tenancy**: Support for multiple tenants/organizations
5. **Event Schema Validation**: JSON Schema validation for event payloads
6. **Bulk Operations**: Batch create events
7. **Session Search**: Full-text search across sessions
8. **Export Functionality**: Export sessions to various formats

