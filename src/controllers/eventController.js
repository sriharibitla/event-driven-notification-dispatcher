const { saveEvent, createNotification, DEFAULT_CHANNEL } = require('../services/eventService');
const queueWorker = require('../services/queueWorker');

// POST /api/v1/events
function handleCreateEvent(req, res) {
  const { event_type, recipient, data } = req.body || {};

  if (!event_type || !recipient) {
    return res.status(400).json({ error: 'event_type and recipient are required' });
  }

  try {
    const event_id = saveEvent(event_type, data);
    const notification_id = createNotification(event_id, recipient, DEFAULT_CHANNEL);

    // push to queue and respond right away, don't wait for it to actually send
    queueWorker.enqueue({ notification_id, event_id, recipient, channel: DEFAULT_CHANNEL });

    return res.status(202).json({
      message: 'Event accepted for processing',
      tracking_id: event_id,
      notification_id,
      status: 'pending',
    });
  } catch (err) {
    console.error('error creating event:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { handleCreateEvent };
