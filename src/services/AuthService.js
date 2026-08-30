const bcrypt = require('bcryptjs');

class AuthService {
  constructor(userRepository) {
    this.users = userRepository;
  }

  signup({ name, email, password }) {
    if (!name || !email || !password) throw new Error('All fields are required');
    if (this.users.findByEmail(email)) throw new Error('Email already exists');
    return this.users.create({
      name,
      email,
      role: 'student',
      passwordHash: bcrypt.hashSync(password, 10)
    });
  }

  login(email, password) {
    const record = this.users.findRecordByEmail(email);
    if (!record) throw new Error('Invalid email or password');
    if (!bcrypt.compareSync(password || '', record.password_hash || '')) throw new Error('Invalid email or password');
    return this.users.find(record.id);
  }
}

module.exports = AuthService;
