# API Reference

Base URL: `http://localhost:3000`

All endpoints return JSON responses.

## Response Format

All API responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "data": {
    // Response data here
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "statusCode": 400,
    "message": "Error message or array of validation errors",
    "path": "/sessions",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

**Note**: The `success` field indicates whether the request was successful (`true`) or failed (`false`). All successful responses include a `data` field with the actual response data, while error responses include an `error` field with error details.

---

## 1. Create or Get Session

**POST** `/sessions`

Creates a new session or returns an existing one (idempotent - safe to call multiple times).

### Request Headers
```
Content-Type: application/json
```

### Request Body
```json
{
  "sessionId": "session-123",
  "status": "active",
  "language": "en",
  "metadata": {
    "userId": "user-456",
    "source": "web",
    "device": "desktop"
  }
}
```

### Request Body Fields
- `sessionId` (string, **required**): Unique identifier for the session
- `status` (string, optional): Session status - `"active"`, `"completed"`, or `"cancelled"` (default: `"active"`)
- `language` (string, optional): Language code (default: `"en"`)
- `metadata` (object, optional): Additional metadata as key-value pairs (default: `{}`)

### Response: 201 Created
```json
{
  "success": true,
  "data": {
    "_id": "6940046bfafe7f4b16c3cc95",
    "sessionId": "session-123",
    "status": "active",
    "language": "en",
    "startedAt": "2024-01-01T00:00:00.000Z",
    "endedAt": null,
    "metadata": {
      "userId": "user-456",
      "source": "web",
      "device": "desktop"
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "__v": 0
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### cURL Example
```bash
curl -X POST http://localhost:3000/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "session-123",
    "language": "en",
    "metadata": {
      "userId": "user-456",
      "source": "web"
    }
  }'
```

---

## 2. Add Event to Session

**POST** `/sessions/:sessionId/events`

Adds an event to a session. Duplicate requests with the same `eventId` will not create duplicate events (idempotent).

### Request Headers
```
Content-Type: application/json
```

### URL Parameters
- `sessionId` (string, **required**): The session ID to add the event to

### Request Body
```json
{
  "eventId": "event-789",
  "type": "message",
  "payload": {
    "text": "Hello, world!",
    "sender": "user",
    "timestamp": "2024-01-01T00:00:00.000Z"
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Request Body Fields
- `eventId` (string, **required**): Unique identifier for the event (unique per session)
- `type` (string, **required**): Event type - must be one of: `"message"`, `"action"`, or `"system"`
- `payload` (object, **required**): Event data as key-value pairs
- `timestamp` (string, optional): ISO 8601 timestamp (default: current time)

### Response: 201 Created
```json
{
  "success": true,
  "data": {
    "_id": "6940046dfafe7f4b16c3cc98",
    "eventId": "event-789",
    "sessionId": "session-123",
    "type": "message",
    "payload": {
      "text": "Hello, world!",
      "sender": "user",
      "timestamp": "2024-01-01T00:00:00.000Z"
    },
    "timestamp": "2024-01-01T00:00:00.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "__v": 0
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Event Type Examples

#### Message Event
```json
{
  "eventId": "event-msg-001",
  "type": "message",
  "payload": {
    "text": "Hello, how can I help you?",
    "sender": "user",
    "messageId": "msg-123"
  }
}
```

#### Action Event
```json
{
  "eventId": "event-action-001",
  "type": "action",
  "payload": {
    "action": "click",
    "target": "button-submit",
    "elementId": "btn-123"
  }
}
```

#### System Event
```json
{
  "eventId": "event-sys-001",
  "type": "system",
  "payload": {
    "event": "session_started",
    "reason": "user_initiated"
  }
}
```

### cURL Example
```bash
curl -X POST http://localhost:3000/sessions/session-123/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "event-789",
    "type": "message",
    "payload": {
      "text": "Hello, world!",
      "sender": "user"
    }
  }'
```

### Error Responses

**404 Not Found** - Session doesn't exist
```json
{
  "success": false,
  "error": {
    "statusCode": 404,
    "message": "Session with ID invalid-session not found",
    "path": "/sessions/invalid-session/events",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

**400 Bad Request** - Cannot add events to completed session
```json
{
  "success": false,
  "error": {
    "statusCode": 400,
    "message": "Cannot add events to completed session session-123",
    "path": "/sessions/session-123/events",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## 3. Get Session with Events

**GET** `/sessions/:sessionId`

Retrieves a session and its associated events with pagination support.

### URL Parameters
- `sessionId` (string, **required**): The session ID to retrieve

### Query Parameters
- `page` (number, optional): Page number (default: `1`, minimum: `1`)
- `limit` (number, optional): Number of events per page (default: `10`, minimum: `1`)

### Response: 200 OK
```json
{
  "success": true,
  "data": {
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
      },
      {
        "eventId": "event-790",
        "type": "action",
        "payload": {
          "action": "click",
          "target": "button-1"
        },
        "timestamp": "2024-01-01T00:01:00.000Z"
      }
    ],
    "pagination": {
      "total": 2,
      "page": 1,
      "limit": 10,
      "totalPages": 1
    }
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Response Fields
- `session`: Session object (without MongoDB internal fields)
- `events`: Array of events ordered by timestamp (ascending)
- `pagination`: Pagination metadata
  - `total`: Total number of events
  - `page`: Current page number
  - `limit`: Events per page
  - `totalPages`: Total number of pages

### cURL Examples

**Get session with default pagination**
```bash
curl http://localhost:3000/sessions/session-123
```

**Get session with custom pagination**
```bash
curl "http://localhost:3000/sessions/session-123?page=1&limit=5"
```

**Get second page**
```bash
curl "http://localhost:3000/sessions/session-123?page=2&limit=10"
```

### Error Response

**404 Not Found** - Session doesn't exist
```json
{
  "success": false,
  "error": {
    "statusCode": 404,
    "message": "Session with ID invalid-session not found",
    "path": "/sessions/invalid-session",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## 4. Complete Session

**POST** `/sessions/:sessionId/complete`

Marks a session as completed and sets the `endedAt` timestamp. Idempotent - safe to call multiple times.

### URL Parameters
- `sessionId` (string, **required**): The session ID to complete

### Request Body
None required

### Response: 200 OK
```json
{
  "success": true,
  "data": {
    "_id": "6940046bfafe7f4b16c3cc95",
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
    "updatedAt": "2024-01-01T01:00:00.000Z",
    "__v": 0
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### cURL Example
```bash
curl -X POST http://localhost:3000/sessions/session-123/complete
```

### Error Response

**404 Not Found** - Session doesn't exist
```json
{
  "success": false,
  "error": {
    "statusCode": 404,
    "message": "Session with ID invalid-session not found",
    "path": "/sessions/invalid-session/complete",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## Common Error Responses

### 400 Bad Request - Validation Error
```json
{
  "success": false,
  "error": {
    "statusCode": 400,
    "message": [
      "sessionId must be a string",
      "status must be one of the following values: active, completed, cancelled"
    ],
    "path": "/sessions",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": {
    "statusCode": 500,
    "message": "Internal server error",
    "path": "/sessions",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## Complete Workflow Example

### 1. Create a session
```bash
curl -X POST http://localhost:3000/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "my-session-001",
    "language": "en",
    "metadata": {
      "userId": "user-123",
      "source": "mobile-app"
    }
  }'
```

### 2. Add events
```bash
# Add a message event
curl -X POST http://localhost:3000/sessions/my-session-001/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "msg-001",
    "type": "message",
    "payload": {
      "text": "Hello!",
      "sender": "user"
    }
  }'

# Add an action event
curl -X POST http://localhost:3000/sessions/my-session-001/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "action-001",
    "type": "action",
    "payload": {
      "action": "click",
      "target": "submit-button"
    }
  }'
```

### 3. Get session with events
```bash
curl "http://localhost:3000/sessions/my-session-001?page=1&limit=10"
```

### 4. Complete the session
```bash
curl -X POST http://localhost:3000/sessions/my-session-001/complete
```

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- All endpoints are idempotent where applicable
- Event `eventId` must be unique per session
- Session `sessionId` must be globally unique
- Events are automatically ordered by timestamp (ascending) when retrieved
- Completed sessions cannot have new events added to them

