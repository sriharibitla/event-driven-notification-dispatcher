const EventEmitter = require('events');
const { simulateSend, updateNotificationStatus } = require('./notificationService');

// simple in-memory queue using an array + EventEmitter
// not using Redis/Bull etc since assignment says plain node stuff only
class QueueWorker extends EventEmitter {
  constructor() {
    super();
    this.queue = [];
    this.working = false;
    this.on('task:added', () => this.processQueue());
  }

  enqueue(task) {
    this.queue.push(task);
    this.emit('task:added');
  }

  async processQueue() {
    if (this.working) return;
    this.working = true;

    while (this.queue.length > 0) {
      const task = this.queue.shift();
      await this.processTask(task);
    }

    this.working = false;
  }

  async processTask(task) {
    const { notification_id } = task;
    try {
      const sent = await simulateSend();
      const status = sent ? 'completed' : 'failed';
      updateNotificationStatus(notification_id, status);
      console.log(`notification ${notification_id} -> ${status}`);
    } catch (err) {
      console.error('worker error for notification', notification_id, err);
      try {
        updateNotificationStatus(notification_id, 'failed');
      } catch (e) {
        console.error('could not even mark notification as failed', notification_id, e);
      }
    }
  }
}

const queueWorker = new QueueWorker();
module.exports = queueWorker;
