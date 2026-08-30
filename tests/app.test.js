const os = require('os');
const path = require('path');
const request = require('supertest');
const createApp = require('../src/app');
const ReportService = require('../src/services/ReportService');

const app = () => createApp({
  databasePath: path.join(os.tmpdir(), `hasir-lms-${Date.now()}-${Math.random()}.sqlite`),
  sessionSecret: 'test-secret'
});

async function signin(application, email = 'hasir@gmail.com', password = 'password123') {
  const agent = request.agent(application);
  await agent.post('/signin').send({ email, password });
  return agent;
}

test('health endpoint works', async () => {
  const response = await request(app()).get('/api/health');
  expect(response.status).toBe(200);
  expect(response.body.status).toBe('healthy');
});

test('main protected routes work after signin', async () => {
  const application = app();
  const agent = await signin(application);
  for (const route of ['/', '/courses', '/courses/1', '/assignments', '/reports']) {
    const response = await agent.get(route);
    expect(response.status).toBe(200);
  }
  const logout = await agent.get('/logout');
  expect(logout.status).toBe(302);
  expect(logout.headers.location).toBe('/signin');
});

test('signup creates a real session', async () => {
  const application = app();
  const agent = request.agent(application);
  const response = await agent.post('/signup').send({
    name: 'New Student',
    email: 'new@example.com',
    password: 'secret123',
    role: 'student'
  });
  expect(response.status).toBe(302);
  expect(response.headers.location).toBe('/');
  const dashboard = await agent.get('/');
  expect(dashboard.text).toContain('New Student');
});

test('signup always creates student even if admin role is posted', async () => {
  const application = app();
  const agent = request.agent(application);
  await agent.post('/signup').send({
    name: 'Role Hacker',
    email: 'role-hacker@example.com',
    password: 'secret123',
    role: 'admin'
  });
  const dashboard = await agent.get('/');
  expect(dashboard.text).toContain('student Account');
  const admin = await agent.get('/admin');
  expect(admin.status).toBe(403);
});

test('signin page has create student account link', async () => {
  const response = await request(app()).get('/signin');
  expect(response.status).toBe(200);
  expect(response.text).toContain('Create student account');
  expect(response.text).toContain('/signup');
});

test('signin page displays reviewer demo credentials', async () => {
  const response = await request(app()).get('/signin');
  expect(response.text).toContain('Admin Demo Login');
  expect(response.text).toContain('admin@gmail.com');
  expect(response.text).toContain('Student Demo Login');
  expect(response.text).toContain('hasir@gmail.com');
  expect(response.text).toContain('Sign in as Admin');
  expect(response.text).toContain('Sign in as Student');
});

test('signin allows seeded users to open dashboard', async () => {
  const application = app();
  const agent = await signin(application);
  const response = await agent.get('/');
  expect(response.status).toBe(200);
  expect(response.text).toContain('JavaScript OOP and SOLID Principles');
});

test('dashboard uses real completed count and no fake activity', async () => {
  const application = app();
  const agent = await signin(application);
  const response = await agent.get('/');
  expect(response.status).toBe(200);
  expect(response.text).toContain('Courses Available');
  expect(response.text).toContain('Assignments Available');
  expect(response.text).toContain('Average Grade');
  expect(response.text).toContain('Course Progress');
  expect(response.text).toContain('No activity yet');
  expect(response.text).not.toContain('Mini Projects Completed');
  expect(response.text).not.toContain('Pending Mini Projects');
  expect(response.text).not.toContain('Projects Completed');
  expect(response.text).not.toContain('Courses Completed');
  expect(response.text).not.toContain('9 projects completed');
  expect(response.text).not.toContain('Mentor Connect');
  expect(response.text).not.toContain('Today, 7:30 PM');
});

test('admin can open admin dashboard and create course', async () => {
  const application = app();
  const agent = await signin(application, 'admin@gmail.com');
  const admin = await agent.get('/admin');
  expect(admin.status).toBe(200);
  expect(admin.text).toContain('Manage the LMS platform');
  const create = await agent.post('/courses').send({
    title: 'Testing LMS',
    level: 'Beginner',
    duration: '2 weeks',
    category: 'Testing',
    instructor: 'Admin User',
    description: 'Learn unit testing'
  });
  expect(create.status).toBe(302);
});

test('course detail renders lessons and assignments', async () => {
  const application = app();
  const agent = await signin(application);
  const response = await agent.get('/courses/1');
  expect(response.status).toBe(200);
  expect(response.text).toContain('Sessions and lesson notes');
  expect(response.text).toContain('Classes and Objects in JavaScript');
  expect(response.text).toContain('Learn how classes create objects');
  expect(response.text).toContain('Watch YouTube');
  expect(response.text).toContain('https://www.youtube.com/results?search_query=javascript+object+oriented+programming+tutorial');
  expect(response.text).toContain('Create a User class');
});

test('course detail shows related youtube search keywords', async () => {
  const application = app();
  const agent = await signin(application);
  const oop = await agent.get('/courses/1');
  const fullStack = await agent.get('/courses/2');
  expect(oop.text).toContain('javascript+object+oriented+programming+tutorial');
  expect(oop.text).toContain('solid+principles+javascript+tutorial');
  expect(fullStack.text).toContain('full+stack+web+development+mern+tutorial');
});

test('admin can add lesson to selected course', async () => {
  const application = app();
  const agent = await signin(application, 'admin@gmail.com');
  const response = await agent.post('/admin/lessons').send({
    courseId: 1,
    title: 'Extra Admin Lesson',
    notes: 'Admin added lesson notes for testing.',
    youtubeUrl: 'https://www.youtube.com/results?search_query=admin+lesson',
    outcome: 'Admin can add lessons.',
    estimatedTime: '30 min'
  });
  expect(response.status).toBe(302);
  const course = await agent.get('/courses/1');
  expect(course.text).toContain('Extra Admin Lesson');
  expect(course.text).toContain('Admin added lesson notes for testing.');
});

test('coding assignment correct answer auto-grades completed', async () => {
  const application = app();
  const agent = await signin(application);
  const response = await agent.post('/assignments/1/submit').send({
    content: 'class User { constructor(name){} can(action){ return true } }'
  });
  expect(response.status).toBe(302);
  expect(response.headers.location).toBe('/assignments#assignment-1');
  const reports = await agent.get('/reports');
  expect(reports.text).toContain('Task Completed');
  expect(reports.text).toContain('100%');
  const assignments = await agent.get('/assignments');
  expect(assignments.text).toContain('id="assignment-1"');
  expect(assignments.text).toContain('Create a User class');
  expect(assignments.text).toContain('✓ Correct - Task Completed');
});

test('coding assignment wrong answer shows try again', async () => {
  const application = app();
  const agent = await signin(application);
  await agent.post('/assignments/1/submit').send({ content: 'hello world' });
  const assignments = await agent.get('/assignments');
  expect(assignments.text).toContain('Try Again');
  expect(assignments.text).toContain('✗ Wrong - Try Again');
});

test('manual score 88 shows task completed and not try again', async () => {
  const application = app();
  const student = await signin(application);
  await student.post('/assignments/1/submit').send({ content: 'wrong first answer' });
  const admin = await signin(application, 'admin@gmail.com');
  await admin.post('/submissions/1/grade').send({
    studentId: 1,
    score: 88,
    feedback: 'Good work'
  });
  const reports = await admin.get('/reports');
  expect(reports.text).toContain('88%');
  expect(reports.text).toContain('Task Completed');
  expect(reports.text).not.toContain('<td>Try Again</td><td>88%</td>');
});

test('admin dashboard shows completed submissions from all students', async () => {
  const application = app();
  const secondStudent = request.agent(application);
  await secondStudent.post('/signup').send({
    name: 'Second Student',
    email: 'second@example.com',
    password: 'secret123',
    role: 'admin'
  });
  await secondStudent.post('/assignments/1/submit').send({
    content: 'class User constructor can'
  });
  const admin = await signin(application, 'admin@gmail.com');
  const response = await admin.get('/admin');
  expect(response.status).toBe(200);
  expect(response.text).toContain('Second Student');
  expect(response.text).toContain('JavaScript OOP and SOLID Principles');
  expect(response.text).toContain('Create a User class');
  expect(response.text).toContain('Task Completed');
  expect(response.text).toContain('100%');
});

test('report grade update shows completed tasks', async () => {
  const application = app();
  const agent = await signin(application);
  await agent.post('/assignments/1/submit').send({
    content: 'class constructor can'
  });
  const response = await agent.get('/reports');
  expect(response.status).toBe(200);
  expect(response.text).toContain('Mini Projects Completed');
});

test('reports start from real database data without fake completions', async () => {
  const application = app();
  const agent = await signin(application);
  const response = await agent.get('/reports');
  expect(response.status).toBe(200);
  expect(response.text).toContain('Mini Projects Completed');
  expect(response.text).toContain('Pending Mini Projects');
  expect(response.text).not.toContain('9 projects completed');
});

test('report service uses score based completion rules', () => {
  const courses = { all: jest.fn().mockReturnValue([{ id: 1 }]) };
  const assignments = {
    all: jest.fn().mockReturnValue([
      { id: 1, course_id: 1 },
      { id: 2, course_id: 1 },
      { id: 3, course_id: 1 }
    ]),
    submissions: jest.fn().mockReturnValue([
      { assignment_id: 1, score: 88, state: 'graded', student: 'A', assignment: 'High score' },
      { assignment_id: 2, score: 40, state: 'graded', student: 'B', assignment: 'Low score' },
      { assignment_id: 3, score: null, state: 'submitted', student: 'C', assignment: 'No score' }
    ])
  };
  const report = new ReportService(courses, assignments).summary();
  expect(report.completed).toBe(1);
  expect(report.miniProjectsCompleted).toBe(1);
  expect(report.pending).toBe(2);
  expect(report.pendingMiniProjects).toBe(2);
  expect(report.coursesCompleted).toBe(0);
  expect(report.courseProgress[0].percent).toBe(33);
  expect(report.average).toBe(64);
  expect(report.recentSubmissions.map(item => item.statusLabel)).toEqual([
    'Task Completed',
    'Try Again',
    'Pending Review'
  ]);
});

test('three passed mini projects in one course do not become three completed courses', async () => {
  const application = app();
  const admin = await signin(application, 'admin@gmail.com');
  await admin.post('/admin/assignments').send({
    courseId: 1,
    title: 'Prototype a Profile Card',
    problemStatement: 'Use the words profile and render in your answer.',
    starterCode: 'function profileCard() {}',
    validationKeywords: 'profile,render',
    expectedAnswer: 'profile render',
    dueDate: '2026-12-01',
    maxScore: 100
  });
  await admin.post('/admin/assignments').send({
    courseId: 1,
    title: 'Protect an Admin Route',
    problemStatement: 'Use the words admin and middleware in your answer.',
    starterCode: 'function protect() {}',
    validationKeywords: 'admin,middleware',
    expectedAnswer: 'admin middleware',
    dueDate: '2026-12-02',
    maxScore: 100
  });

  const student = await signin(application);
  await student.post('/assignments/1/submit').send({ content: 'class constructor can' });
  await student.post('/assignments/7/submit').send({ content: 'profile render' });
  await student.post('/assignments/8/submit').send({ content: 'admin middleware' });

  const dashboard = await student.get('/');
  expect(dashboard.text).toContain('Courses Available');
  expect(dashboard.text).toContain('Assignments Available');
  expect(dashboard.text).toContain('Average Grade');
  expect(dashboard.text).not.toContain('Mini Projects Completed');
  expect(dashboard.text).not.toContain('3 Courses Completed');
  expect(dashboard.text).not.toContain('Courses Completed');

  const reports = await student.get('/reports');
  expect(reports.text).toContain('3/3 mini projects passed');
  expect(reports.text).toContain('Courses Completed');
});

test('course completed count waits until all course assignments are passed', () => {
  const courses = { all: jest.fn().mockReturnValue([{ id: 1, title: 'Course A' }]) };
  const assignments = {
    all: jest.fn().mockReturnValue([
      { id: 1, course_id: 1 },
      { id: 2, course_id: 1 },
      { id: 3, course_id: 1 }
    ]),
    submissions: jest.fn().mockReturnValue([
      { assignment_id: 1, score: 88, state: 'graded', student: 'A', assignment: 'One' },
      { assignment_id: 2, score: 90, state: 'graded', student: 'A', assignment: 'Two' }
    ])
  };
  const report = new ReportService(courses, assignments).summary();
  expect(report.miniProjectsCompleted).toBe(2);
  expect(report.coursesCompleted).toBe(0);
  expect(report.courseProgress[0]).toMatchObject({ passed: 2, total: 3, percent: 67, completed: false });
});

test('student report does not show other students submissions', async () => {
  const application = app();
  const other = request.agent(application);
  await other.post('/signup').send({
    name: 'Other Student',
    email: 'other@example.com',
    password: 'secret123'
  });
  await other.post('/assignments/1/submit').send({
    content: 'class User constructor can'
  });
  const student = await signin(application, 'hasir@gmail.com');
  const response = await student.get('/reports');
  expect(response.status).toBe(200);
  expect(response.text).not.toContain('Other Student');
});

test('role-based access control blocks student admin page', async () => {
  const application = app();
  const agent = await signin(application);
  const response = await agent.get('/admin');
  expect(response.status).toBe(403);
  expect(response.text).toContain('Access denied');
});
