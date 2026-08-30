const { PercentageStrategy, LetterGradeStrategy } = require('../domain/grading/GradingStrategies');
const { NotificationCenter, DatabaseNotifier } = require('../domain/notifications/NotificationCenter');

class GradingService {
  constructor(assignmentRepository, notificationRepository, strategy = new PercentageStrategy(), notificationCenter = null) {
    this.assignments = assignmentRepository;
    this.notifications = notificationRepository;
    this.strategy = strategy;
    this.notificationCenter = notificationCenter || new NotificationCenter();
    this.notificationCenter.subscribe(new DatabaseNotifier(notificationRepository));
  }

  grade({ submissionId, studentId, score, maxScore = 100, feedback = 'Reviewed by instructor.' }) {
    const percentage = this.strategy.grade(score, maxScore);
    const letter = new LetterGradeStrategy().grade(score, maxScore);
    const submission = this.assignments.gradeSubmission({ submissionId, score: percentage, feedback });
    this.notificationCenter.publish({
      type: 'GRADE_PUBLISHED',
      userId: studentId,
      message: `Grade published: ${percentage}% (${letter})`
    });
    return submission;
  }
}

module.exports = GradingService;
