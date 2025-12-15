# Conversation Session Service

A NestJS + TypeScript + MongoDB backend service for managing conversation sessions and events.

## Features

- **Idempotent Operations**: All create operations are idempotent and concurrency-safe
- **Session Management**: Create, retrieve, and complete conversation sessions
- **Event Tracking**: Add and retrieve events associated with sessions
- **Pagination**: Efficient pagination for session events
- **MongoDB Indexes**: Optimized database queries with proper indexing

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (v5.0 or higher)
- npm or yarn

## Installation

1. Clone the repository and navigate to the project directory:

```bash
cd "New Dum Porject"
```

2. Install dependencies:

```bash
npm install
```

## Configuration

Set the following environment variables (or use defaults):

- `MONGODB_URI`: MongoDB connection string (default: `mongodb://localhost:27017/conversation-sessions`)
- `PORT`: Server port (default: `3000`)

Create a `.env` file in the root directory:

```env
MONGODB_URI=mongodb://localhost:27017/conversation-sessions
PORT=3000
```

## Running the Application

### Development Mode

```bash
npm run start:dev
```

The application will start on `http://localhost:3000` (or your configured PORT).

### Production Mode

```bash
npm run build
npm run start:prod
```

## API Endpoints

### 1. Create or Get Session

**POST** `/sessions`

Creates a new session or returns an existing one (idempotent).

**Request Body:**
```json
{
  "sessionId": "session-123",
  "status": "active",
  "language": "en",
  "metadata": {
    "userId": "user-456",
    "source": "web"
  }
}
```

**Response:** `201 Created`
```json
{
  "_id": "...",
  "sessionId": "session-123",
  "status": "active",
  "language": "en",
  "startedAt": "2024-01-01T00:00:00.000Z",
  "endedAt": null,
  "metadata": {
    "userId": "user-456",
    "source": "web"
  },
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 2. Add Event to Session

**POST** `/sessions/:sessionId/events`

Adds an event to a session. Duplicate requests with the same `eventId` will not create duplicate events (idempotent).

**Request Body:**
```json
{
  "eventId": "event-789",
  "type": "message",
  "payload": {
    "text": "Hello, world!",
    "sender": "user"
  }
}
```

**Response:** `201 Created`
```json
{
  "_id": "...",
  "eventId": "event-789",
  "sessionId": "session-123",
  "type": "message",
  "payload": {
    "text": "Hello, world!",
    "sender": "user"
  },
  "timestamp": "2024-01-01T00:00:00.000Z",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 3. Get Session with Events

**GET** `/sessions/:sessionId?page=1&limit=10`

Retrieves a session and its associated events with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:** `200 OK`
```json
{
  "session": {
    "sessionId": "session-123",
    "status": "active",
    "language": "en",
    "startedAt": "2024-01-01T00:00:00.000Z",
    "endedAt": null,
    "metadata": {
      "userId": "user-456",
      "source": "web"
    }
  },
  "events": [
    {
      "eventId": "event-789",
      "type": "message",
      "payload": {
        "text": "Hello, world!",
        "sender": "user"
      },
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

### 4. Complete Session

**POST** `/sessions/:sessionId/complete`

Marks a session as completed and sets the `endedAt` timestamp. Idempotent - safe to call multiple times.

**Response:** `200 OK`
```json
{
  "_id": "...",
  "sessionId": "session-123",
  "status": "completed",
  "language": "en",
  "startedAt": "2024-01-01T00:00:00.000Z",
  "endedAt": "2024-01-01T01:00:00.000Z",
  "metadata": {
    "userId": "user-456",
    "source": "web"
  },
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T01:00:00.000Z"
}
```

## Event Types

The following event types are supported:

- `message`: User or system messages
- `action`: User actions (clicks, selections, etc.)
- `system`: System-generated events

## Error Responses

All errors follow this format:

```json
{
  "statusCode": 404,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/sessions/invalid-id",
  "message": "Session with ID invalid-id not found"
}
```

Common status codes:
- `400`: Bad Request (validation errors)
- `404`: Not Found (session/event not found)
- `500`: Internal Server Error

## Testing

Run unit tests:

```bash
npm run test
```

Run e2e tests:

```bash
npm run test:e2e
```

## Project Structure

```
src/
├── main.ts                          # Application entry point
├── app.module.ts                    # Root module
├── sessions/
│   ├── schemas/                     # Mongoose schemas
│   │   ├── conversation-session.schema.ts
│   │   └── conversation-event.schema.ts
│   ├── dto/                         # Data Transfer Objects
│   │   ├── create-session.dto.ts
│   │   ├── create-event.dto.ts
│   │   └── query-session.dto.ts
│   ├── repositories/                # Data access layer
│   │   ├── session.repository.ts
│   │   └── event.repository.ts
│   ├── sessions.service.ts          # Business logic
│   ├── sessions.controller.ts       # API endpoints
│   └── sessions.module.ts           # Sessions module
└── common/
    └── filters/                     # Exception filters
        └── http-exception.filter.ts
```

## License

MIT

