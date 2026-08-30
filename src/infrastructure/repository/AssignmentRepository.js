class AssignmentRepository {
  constructor(database) {
    this.db = database.db;
  }

  all() {
    return this.db.prepare(`
      SELECT assignments.*, courses.title AS course
      FROM assignments
      JOIN courses ON courses.id = assignments.course_id
      ORDER BY courses.id, assignments.due_date, assignments.id
    `).all();
  }

  find(id) {
    return this.db.prepare(`
      SELECT assignments.*, courses.title AS course
      FROM assignments
      JOIN courses ON courses.id = assignments.course_id
      WHERE assignments.id = ?
    `).get(id);
  }

  add({ courseId, title, problemStatement, starterCode = '', expectedAnswer = '', validationKeywords = '', dueDate, maxScore = 100 }) {
    return this.db.prepare(`
      INSERT INTO assignments (course_id,title,problem_statement,starter_code,expected_answer,validation_keywords,due_date,max_score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(courseId, title, problemStatement, starterCode, expectedAnswer, validationKeywords, dueDate, maxScore);
  }

  submissions(options = {}) {
    const where = options.studentId ? 'WHERE submissions.student_id = ?' : '';
    const params = options.studentId ? [options.studentId] : [];
    return this.db.prepare(`
      SELECT submissions.*, assignments.title AS assignment, courses.title AS course, users.name AS student,
        CASE
          WHEN submissions.score IS NULL THEN 'Pending Review'
          WHEN submissions.score >= 60 THEN 'Task Completed'
          ELSE 'Try Again'
        END AS status_label
      FROM submissions
      JOIN assignments ON assignments.id = submissions.assignment_id
      JOIN courses ON courses.id = assignments.course_id
      JOIN users ON users.id = submissions.student_id
      ${where}
      ORDER BY submissions.created_at DESC, submissions.id DESC
    `).all(...params);
  }

  createSubmission({ assignmentId, studentId, content }) {
    const assignment = this.find(assignmentId);
    const keywords = String(assignment.validation_keywords || assignment.expected_answer || '')
      .split(',')
      .map(item => item.trim().toLowerCase())
      .filter(Boolean);
    const normalized = String(content || '').toLowerCase().replace(/\s+/g, ' ');
    const isCorrect = keywords.length ? keywords.every(keyword => normalized.includes(keyword)) : normalized.includes(String(assignment.expected_answer || '').toLowerCase());
    const score = isCorrect ? Number(assignment.max_score || 100) : 0;
    const feedback = isCorrect ? 'Task Completed. Your answer matched the expected concepts.' : 'Try Again. Check the problem statement and include the required concepts.';
    const result = this.db.prepare(`
      INSERT INTO submissions (assignment_id, student_id, content, state, score, feedback, is_correct)
      VALUES (?, ?, ?, 'graded', ?, ?, ?)
    `).run(assignmentId, studentId, content, score, feedback, isCorrect ? 1 : 0);
    return this.db.prepare('SELECT * FROM submissions WHERE id = ?').get(result.lastInsertRowid);
  }

  gradeSubmission({ submissionId, score, feedback }) {
    this.db.prepare(`
      UPDATE submissions
      SET score = ?, feedback = ?, state = 'graded', is_correct = ?
      WHERE id = ?
    `).run(score, feedback, Number(score) >= 60 ? 1 : 0, submissionId);
    return this.db.prepare('SELECT * FROM submissions WHERE id = ?').get(submissionId);
  }
}

module.exports = AssignmentRepository;
