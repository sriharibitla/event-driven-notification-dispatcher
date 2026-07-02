# Event-Driven Notification Dispatcher

Small Express + SQLite project that accepts an event through an API, saves it in the DB, and sends the notification in the background using an in-memory queue. The API responds right away with 202, it doesn't wait for the notification to actually finish sending.

![architecture](./architecture-diagram.png)

## Project Overview

When you hit `POST /api/v1/events`, the server:
1. checks that `event_type` and `recipient` are present
2. saves the event to the `events` table
3. creates a row in `notifications` with status `pending`
4. pushes a task into an in-memory queue
5. returns `202 Accepted` immediately

After that, a background worker picks the task from the queue, "sends" it (just a fake delay + random failure), and updates the notification status to `completed` or `failed`.

## Tech Stack

- Node.js + Express
- SQLite (better-sqlite3)
- In-memory queue (array + EventEmitter, no Redis/Bull/etc)

## Installation

```bash
git clone <repo-url>
cd project-root
npm install
```

`better-sqlite3` needs to build a native module the first time, so make sure you have internet + build tools when running npm install.

## Run

```bash
cp .env.example .env
npm start
```

Server runs on `http://localhost:3000` by default. There's also `npm run dev` if you want auto-restart.

The DB file gets created automatically at `./data/notifications.db` on first run, tables are created if they don't exist yet.

## API

`POST /api/v1/events`

### Sample Request

```bash
curl -X POST http://localhost:3000/api/v1/events \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "order_placed",
    "recipient": "user@example.com",
    "data": { "order_id": 101 }
  }'
```

### Sample Response

```json
{
  "message": "Event accepted for processing",
  "tracking_id": 1,
  "notification_id": 1,
  "status": "pending"
}
```

If `event_type` or `recipient` is missing you get a `400`:
```json
{ "error": "event_type and recipient are required" }
```

Server errors (db failure etc) return `500`:
```json
{ "error": "Internal server error" }
```

## Queue Working

The queue is just a JS array. When a request comes in, the controller pushes a task object onto it and fires an event. A worker (EventEmitter based) picks tasks off one by one and processes them - waits a random 500-1000ms then randomly fails about 10% of the time (using Math.random), then writes the status back to SQLite. Since this all happens after the response is already sent, the client never waits on it.

## Limitations

- Queue is in-memory only, if the server restarts while something is still `pending` in the queue, that task is lost (row stays pending in db forever)
- Notifications are processed one at a time, not in parallel
- "Sending" a notification is fake, there's no real email being sent
- No retry logic beyond incrementing `retry_count` - it doesn't actually get retried automatically
- No auth on the endpoint
