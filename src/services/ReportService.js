class ReportService {
  constructor(courseRepository, assignmentRepository) {
    this.courses = courseRepository;
    this.assignments = assignmentRepository;
  }

  statusFor(submission) {
    if (submission.score === null || submission.score === undefined || submission.score === '') return 'Pending Review';
    return Number(submission.score) >= 60 ? 'Task Completed' : 'Try Again';
  }

  summary(options = {}) {
    const courses = this.courses.all();
    const assignments = this.assignments.all();
    const submissions = this.assignments.submissions({ studentId: options.studentId }).map(item => ({
      ...item,
      statusLabel: item.status_label || this.statusFor(item)
    }));
    const graded = submissions.filter(item => item.score !== null && item.score !== undefined && item.score !== '');
    const completed = submissions.filter(item => Number(item.score) >= 60).length;
    const pending = Math.max(assignments.length - completed, 0);
    const average = graded.length
      ? Math.round(graded.reduce((sum, item) => sum + Number(item.score || 0), 0) / graded.length)
      : 0;

    return {
      courses: courses.length,
      assignments: assignments.length,
      submissions: submissions.length,
      graded: graded.length,
      completed,
      pending,
      recentSubmissions: submissions.slice(0, 8),
      average,
      completionRate: assignments.length ? Math.round((completed / assignments.length) * 100) : 0
    };
  }
}

module.exports = ReportService;
