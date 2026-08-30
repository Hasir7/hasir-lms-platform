class NotificationCenter {
  constructor() {
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
  }

  publish(event) {
    this.listeners.forEach(listener => listener.update(event));
  }
}

class EmailNotifier {
  constructor() {
    this.messages = [];
  }

  update(event) {
    this.messages.push(`Email: ${event.message}`);
  }
}

class DatabaseNotifier {
  constructor(notificationRepository) {
    this.notifications = notificationRepository;
  }

  update(event) {
    this.notifications.create(event.userId, event.message);
  }
}

module.exports = { NotificationCenter, EmailNotifier, DatabaseNotifier };
