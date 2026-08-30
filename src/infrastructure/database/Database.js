const path = require('path');
const fs = require('fs');
const DatabaseDriver = require('better-sqlite3');
const bcrypt = require('bcryptjs');

class Database {
  constructor(filePath = path.join(__dirname, '../../../data/lms.sqlite')) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.db = new DatabaseDriver(filePath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.migrate();
    this.seed();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL CHECK(role IN ('student','instructor','admin')),
        password_hash TEXT
      );
      CREATE TABLE IF NOT EXISTS courses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        instructor TEXT NOT NULL,
        level TEXT NOT NULL,
        duration TEXT DEFAULT '6 weeks',
        category TEXT DEFAULT 'Software Engineering',
        status TEXT NOT NULL DEFAULT 'published',
        progress INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS lessons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        notes TEXT NOT NULL,
        youtube_url TEXT,
        outcome TEXT NOT NULL,
        estimated_time TEXT NOT NULL,
        FOREIGN KEY(course_id) REFERENCES courses(id)
      );
      CREATE TABLE IF NOT EXISTS assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        problem_statement TEXT DEFAULT 'Submit your answer.',
        starter_code TEXT DEFAULT '',
        expected_answer TEXT DEFAULT '',
        validation_keywords TEXT DEFAULT '',
        due_date TEXT NOT NULL,
        max_score INTEGER NOT NULL DEFAULT 100,
        FOREIGN KEY(course_id) REFERENCES courses(id)
      );
      CREATE TABLE IF NOT EXISTS submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        assignment_id INTEGER NOT NULL,
        student_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'submitted',
        score INTEGER,
        feedback TEXT,
        is_correct INTEGER DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(assignment_id) REFERENCES assignments(id),
        FOREIGN KEY(student_id) REFERENCES users(id)
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        message TEXT NOT NULL,
        read_at TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      );
    `);
    this.addColumn('users', 'password_hash', 'TEXT');
    this.addColumn('courses', 'duration', "TEXT DEFAULT '6 weeks'");
    this.addColumn('courses', 'category', "TEXT DEFAULT 'Software Engineering'");
    this.addColumn('assignments', 'problem_statement', "TEXT DEFAULT 'Submit your answer.'");
    this.addColumn('assignments', 'starter_code', "TEXT DEFAULT ''");
    this.addColumn('assignments', 'expected_answer', "TEXT DEFAULT ''");
    this.addColumn('assignments', 'validation_keywords', "TEXT DEFAULT ''");
    this.addColumn('submissions', 'is_correct', 'INTEGER DEFAULT 0');
  }

  addColumn(table, column, definition) {
    const exists = this.db.prepare(`PRAGMA table_info(${table})`).all().some(item => item.name === column);
    if (!exists) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }

  seed() {
    const defaultPassword = bcrypt.hashSync('password123', 10);

    const addUser = this.db.prepare('INSERT OR IGNORE INTO users (name,email,role,password_hash) VALUES (?,?,?,?)');
    addUser.run('Mohamed Hasir', 'hasir@gmail.com', 'student', defaultPassword);
    addUser.run('Admin User', 'admin@gmail.com', 'admin', defaultPassword);
    addUser.run('Mohamed Hasir', 'hasir@example.com', 'student', defaultPassword);
    addUser.run('Aisha Khan', 'aisha@example.com', 'instructor', defaultPassword);
    addUser.run('Admin User', 'admin@example.com', 'admin', defaultPassword);
    this.db.prepare('UPDATE users SET password_hash = ? WHERE password_hash IS NULL').run(defaultPassword);

    const sampleCourses = [
      ['JavaScript OOP and SOLID Principles','Learn classes, encapsulation, inheritance, polymorphism and SOLID with practical JavaScript examples.','Aisha Khan','Beginner','4 weeks','Programming',0],
      ['Full Stack Web Development','Build Express, EJS, SQLite and service-layer web applications from frontend to backend.','Rahul Menon','Intermediate','8 weeks','Web Development',0],
      ['Data Structures and Algorithms','Practice arrays, stacks, queues, maps, recursion and problem solving for interviews.','Meera Joseph','Intermediate','6 weeks','DSA',0],
      ['System Design Basics','Understand caching, load balancing, queues, concurrency and scalable architecture.','Arjun Nair','Advanced','5 weeks','Architecture',0],
      ['Database Design with SQL','Design normalized tables, relationships, indexes and SQL queries for real applications.','Priya Sharma','Beginner','4 weeks','Database',0],
      ['Design Patterns in JavaScript','Apply creational, structural and behavioral patterns in simple JavaScript systems.','Aisha Khan','Advanced','5 weeks','Software Design',0]
    ];
    const addCourse = this.db.prepare('INSERT INTO courses (title,description,instructor,level,duration,category,progress) VALUES (?,?,?,?,?,?,?)');
    const courseExists = this.db.prepare('SELECT COUNT(*) AS total FROM courses WHERE title = ?');
    sampleCourses.forEach(course => {
      if (!courseExists.get(course[0]).total) addCourse.run(...course);
    });
    sampleCourses.forEach(course => {
      this.db.prepare('UPDATE courses SET progress = 0 WHERE title = ?').run(course[0]);
    });

    const courses = this.db.prepare('SELECT id,title FROM courses').all();
    const courseId = title => courses.find(course => course.title === title)?.id || 1;
    this.seedLessons();

    const addAssignment = this.db.prepare('INSERT INTO assignments (course_id,title,problem_statement,starter_code,expected_answer,validation_keywords,due_date,max_score) VALUES (?,?,?,?,?,?,?,?)');
    const assignmentExists = this.db.prepare('SELECT COUNT(*) AS total FROM assignments WHERE title = ?');
    [
      [courseId('JavaScript OOP and SOLID Principles'), 'Create a User class', 'Write code or text that shows a User class with constructor and can method.', 'class User {\n  constructor(name) {}\n  can(action) {}\n}', 'class constructor can', 'class,constructor,can', '2026-09-05', 100],
      [courseId('Full Stack Web Development'), 'Build an Express route', 'Write an Express GET route for /health that returns healthy.', "app.get('/health', (req, res) => {\n  // code here\n});", 'app.get res healthy', 'app.get,res,healthy', '2026-09-09', 100],
      [courseId('Data Structures and Algorithms'), 'Array maximum problem', 'Write logic to find maximum number from an array.', 'function maxNumber(items) {\n  // return max\n}', 'Math.max return', 'max,return', '2026-09-12', 100],
      [courseId('System Design Basics'), 'Caching answer', 'Explain why Redis cache improves report page performance.', 'Write your answer here.', 'redis cache database', 'redis,cache,database', '2026-09-15', 100],
      [courseId('Database Design with SQL'), 'SQL relationship design', 'Write SQL or explanation for courses having many assignments.', 'CREATE TABLE assignments (...);', 'foreign key course_id', 'foreign key,course_id', '2026-09-18', 100],
      [courseId('Design Patterns in JavaScript'), 'Strategy pattern grading', 'Write or explain Strategy pattern for grading percentage and letter grades.', 'class PercentageStrategy {\n  grade(score, max) {}\n}', 'strategy grade class', 'strategy,grade,class', '2026-09-20', 100]
    ].forEach(assignment => {
      if (!assignmentExists.get(assignment[1]).total) addAssignment.run(...assignment);
    });

    this.db.prepare("DELETE FROM submissions WHERE content = 'class User constructor can' AND feedback = 'Task Completed. Good answer.'").run();
    this.db.prepare("DELETE FROM notifications WHERE message LIKE 'Welcome to Hasir LMS.%'").run();
  }

  seedLessons() {
    const addLesson = this.db.prepare('INSERT INTO lessons (course_id,title,notes,youtube_url,outcome,estimated_time) VALUES (?,?,?,?,?,?)');
    const lessonCount = this.db.prepare('SELECT COUNT(*) AS total FROM lessons WHERE course_id = ?');
    const updateLessonLink = this.db.prepare('UPDATE lessons SET youtube_url = ? WHERE course_id = ? AND title = ?');
    const courses = this.db.prepare('SELECT id,title FROM courses ORDER BY id').all();
    const lessonsByCourse = {
      'JavaScript OOP and SOLID Principles': [
        ['Classes and Objects in JavaScript', 'Learn how classes create objects, how constructors store data, and how methods keep behavior inside the object. This lesson connects directly with the User and Course classes in this LMS.', 'https://www.youtube.com/results?search_query=javascript+object+oriented+programming+tutorial', 'Create simple JavaScript classes with constructor and methods.', '45 min'],
        ['Encapsulation, Inheritance and Polymorphism', 'Understand private fields, child classes and common method names. Student and Instructor are examples of inheritance from User, while grading strategies show polymorphism.', 'https://www.youtube.com/results?search_query=javascript+encapsulation+inheritance+polymorphism', 'Explain and identify the four OOP concepts in code.', '55 min'],
        ['SOLID Principles in LMS Code', 'Study SRP, OCP, LSP, ISP and DIP using services, repositories and strategies. You will learn why controllers should not contain database or grading logic.', 'https://www.youtube.com/results?search_query=solid+principles+javascript+tutorial', 'Map each SOLID principle to this project.', '60 min']
      ],
      'Full Stack Web Development': [
        ['Express Routes and EJS Views', 'Learn how browser requests reach Express routes and how EJS renders dashboard, courses, assignments and reports pages.', 'https://www.youtube.com/results?search_query=full+stack+web+development+mern+tutorial', 'Build a server-rendered route with EJS data.', '50 min'],
        ['Services and Repositories', 'Understand how services handle use cases and repositories handle database work. This keeps the project clean and testable.', 'https://www.youtube.com/results?search_query=full+stack+web+development+node+express+tutorial', 'Separate controller, service and repository logic.', '55 min'],
        ['Forms, Sessions and Validation', 'Learn how signup, signin, course creation and assignment submission forms send data safely to the backend.', 'https://www.youtube.com/results?search_query=full+stack+web+development+authentication+tutorial', 'Create a secure form workflow with sessions.', '60 min']
      ],
      'Data Structures and Algorithms': [
        ['Arrays and Searching', 'Practice reading arrays, looping through values and finding results like maximum number, minimum number and matching item.', 'https://www.youtube.com/results?search_query=data+structures+and+algorithms+javascript+tutorial', 'Solve basic array interview problems.', '45 min'],
        ['Stacks, Queues and Maps', 'Learn where stacks, queues and maps are used in real apps, including notifications, task queues and lookup tables.', 'https://www.youtube.com/results?search_query=data+structures+stack+queue+map+javascript+tutorial', 'Choose the correct data structure for a problem.', '50 min'],
        ['Problem Solving Method', 'Break a problem into input, process and output. Write starter code, test examples and explain time complexity in simple words.', 'https://www.youtube.com/results?search_query=data+structures+algorithms+problem+solving+javascript', 'Explain and solve a coding problem step by step.', '60 min']
      ],
      'System Design Basics': [
        ['Load Balancing and Stateless Apps', 'Learn how many Node.js servers can run behind a load balancer and why sessions should use a shared store in production.', 'https://www.youtube.com/results?search_query=system+design+basics+tutorial', 'Explain load balancing for LMS traffic.', '45 min'],
        ['Caching with Redis', 'Understand how course catalogue and reports can be cached for faster response and less database load.', 'https://www.youtube.com/results?search_query=system+design+caching+redis+tutorial', 'Explain what to cache and when to expire cache.', '50 min'],
        ['Concurrency and Background Jobs', 'Learn how many users submit assignments at the same time and how queues can process emails, certificates and reports.', 'https://www.youtube.com/results?search_query=system+design+concurrency+background+jobs+tutorial', 'Explain concurrency and async processing.', '55 min']
      ],
      'Database Design with SQL': [
        ['Tables and Relationships', 'Learn how users, courses, lessons, assignments and submissions connect using primary keys and foreign keys.', 'https://www.youtube.com/results?search_query=sql+database+design+tutorial', 'Design related tables for an LMS.', '45 min'],
        ['Normalization and Clean Data', 'Understand why lesson data should stay in lessons table and submission data should stay in submissions table.', 'https://www.youtube.com/results?search_query=sql+database+normalization+tutorial', 'Reduce duplicate data with normalization.', '50 min'],
        ['Indexes, Reports and Queries', 'Learn how reports use SQL joins and counts, and how indexes can improve performance in production.', 'https://www.youtube.com/results?search_query=sql+database+design+indexes+joins+tutorial', 'Write basic report queries from relational tables.', '55 min']
      ],
      'Design Patterns in JavaScript': [
        ['Creational Patterns', 'Study Singleton, Factory and Builder using AppConfig, UserFactory and CourseBuilder from this project.', 'https://www.youtube.com/results?search_query=design+patterns+javascript+tutorial', 'Explain creational patterns with LMS code.', '45 min'],
        ['Structural Patterns', 'Study Adapter, Bridge and Decorator. The Decorator protects role-based actions like admin and grading access.', 'https://www.youtube.com/results?search_query=design+patterns+javascript+adapter+decorator+tutorial', 'Explain structural patterns in a capstone demo.', '55 min'],
        ['Behavioral Patterns', 'Study Observer, Strategy and State using notifications, grading and submission workflow.', 'https://www.youtube.com/results?search_query=design+patterns+javascript+observer+strategy+state+tutorial', 'Explain behavioral patterns with examples.', '60 min']
      ]
    };

    courses.forEach(course => {
      const lessons = lessonsByCourse[course.title] || [
        ['Course Overview', `This lesson introduces ${course.title}, key terms and where the topic is used in real software projects.`, 'https://www.youtube.com/results?search_query=software+engineering+tutorial', 'Understand the course purpose and first concepts.', '40 min'],
        ['Hands-on Practice', `This session gives a practical exercise for ${course.title} so students can connect theory with code.`, 'https://www.youtube.com/results?search_query=programming+practice+tutorial', 'Apply the topic with a small practical task.', '50 min'],
        ['Capstone Connection', `This lesson explains how ${course.title} can be shown in the final capstone project and video demo.`, 'https://www.youtube.com/results?search_query=capstone+project+presentation+software', 'Prepare notes for project explanation.', '45 min']
      ];
      lessons.forEach(lesson => updateLessonLink.run(lesson[2], course.id, lesson[0]));
      if (lessonCount.get(course.id).total >= 3) return;
      lessons.forEach(lesson => addLesson.run(course.id, ...lesson));
    });
  }
}

module.exports = Database;
