const { db } = require('../db/database');

const DEFAULT_CHANNEL = 'email';

// saves the raw event, returns the new event id
function saveEvent(event_type, data) {
  const payload = JSON.stringify(data || {});
  const stmt = db.prepare('INSERT INTO events (event_type, payload) VALUES (?, ?)');
  const result = stmt.run(event_type, payload);
  return result.lastInsertRowid;
}

// creates the notification row with status pending
function createNotification(event_id, recipient, channel = DEFAULT_CHANNEL) {
  const stmt = db.prepare(
    `INSERT INTO notifications (event_id, recipient, channel, status, retry_count)
     VALUES (?, ?, ?, 'pending', 0)`
  );
  const result = stmt.run(event_id, recipient, channel);
  return result.lastInsertRowid;
}

module.exports = { DEFAULT_CHANNEL, saveEvent, createNotification };
