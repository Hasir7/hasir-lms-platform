class NotificationRepository {
  constructor(database) {
    this.db = database.db;
  }

  allForUser(userId) {
    return this.db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC').all(userId);
  }

  create(userId, message) {
    return this.db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)').run(userId, message);
  }
}

module.exports = NotificationRepository;
