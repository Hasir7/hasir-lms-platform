const UserFactory = require('../../domain/users/UserFactory');

class UserRepository {
  constructor(database) {
    this.db = database.db;
  }

  all() {
    return this.db.prepare('SELECT * FROM users ORDER BY id').all().map(UserFactory.create);
  }

  find(id) {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    return row ? UserFactory.create(row) : null;
  }

  findByEmail(email) {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    return row ? UserFactory.create(row) : null;
  }

  findRecordByEmail(email) {
    return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }

  create({ name, email, passwordHash, role }) {
    const result = this.db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)')
      .run(name, email, passwordHash, role);
    return this.find(result.lastInsertRowid);
  }
}

module.exports = UserRepository;
