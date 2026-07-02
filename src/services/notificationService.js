const { db } = require('../db/database');

const MIN_DELAY = Number(process.env.NOTIFICATION_MIN_DELAY_MS) || 500;
const MAX_DELAY = Number(process.env.NOTIFICATION_MAX_DELAY_MS) || 1000;
const FAIL_RATE = Number(process.env.NOTIFICATION_FAILURE_RATE) || 0.1;

// fakes sending an email - waits a random amount of time then randomly fails ~10% of the time
function simulateSend() {
  return new Promise((resolve) => {
    const delay = Math.floor(Math.random() * (MAX_DELAY - MIN_DELAY + 1)) + MIN_DELAY;
    setTimeout(() => {
      const failed = Math.random() < FAIL_RATE;
      resolve(!failed);
    }, delay);
  });
}

function updateNotificationStatus(notification_id, status) {
  if (status === 'failed') {
    return db
      .prepare(
        `UPDATE notifications SET status = ?, retry_count = retry_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
      )
      .run(status, notification_id);
  }

  return db
    .prepare(`UPDATE notifications SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .run(status, notification_id);
}

module.exports = { simulateSend, updateNotificationStatus };
