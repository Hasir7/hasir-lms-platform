# Hasir LMS Platform Architecture

This document explains the upgraded LMS in simple English for capstone presentation.

## Project overview

Hasir LMS Platform is an EdTech LMS for students, instructors and admins. It has real signup and signin, course sessions, coding assignments, auto-check grading, notifications, reports and an admin dashboard.

## Authentication

The app now uses real authentication.

- `/signup` creates a new user.
- Passwords are hashed with `bcryptjs`.
- `/signin` checks email and password.
- Login state is stored in an Express session.
- `/logout` destroys the session.

Seeded reviewer users use password `password123`.

| Role | Email | Password |
| --- | --- | --- |
| Student | `hasir@gmail.com` | `password123` |
| Admin | `admin@gmail.com` | `password123` |

## Admin dashboard

The admin page is available at `/admin`. Only admin users can open it. The route uses role-based access control.

Admin can:

- Add courses
- Add lessons or sessions
- Add coding assignments
- View users
- View submissions and grades

## Real courses and sessions

Each course has:

- Title
- Description
- Level
- Instructor
- Duration
- Category
- Progress
- Lessons/sessions

Each lesson has:

- Title
- Notes
- YouTube link field
- Learning outcome
- Estimated time

Seeded courses:

- JavaScript OOP and SOLID Principles
- Full Stack Web Development
- Data Structures and Algorithms
- System Design Basics
- Database Design with SQL
- Design Patterns in JavaScript

## Coding assignment auto-check

Assignments are coding-style tasks. Each task has problem statement, starter code, expected answer and validation keywords.

The app does not run submitted code. This is safer. It checks normalized text against required keywords.

- If score is `60%` or above, result is `Task Completed` / `Passed`.
- If score is below `60%`, result is `Try Again`.
- If score is empty, result is `Pending Review`.
- Score and feedback are saved in the `submissions` table.

## Mini project and course completion

One assignment is called one mini project. Course completion is different.

- Mini project completed means one assignment has score `60%` or above.
- Pending mini project means the assignment is not passed yet.
- Course completed means every assignment inside that course is passed.
- Course progress is passed assignments divided by total assignments in that course.

So if a student completes 3 mini projects inside one course, the LMS shows `3 Mini Projects Completed`. It does not show `3 Courses Completed`.

## Routes table

| Route | Method | Purpose |
| --- | --- | --- |
| `/signup` | GET/POST | Create account |
| `/signin` | GET/POST | Login |
| `/logout` | GET/POST | Logout |
| `/` | GET | Dashboard |
| `/courses` | GET/POST | View and add courses |
| `/courses/:id` | GET | Course detail with lessons |
| `/assignments` | GET | Coding assignments |
| `/assignments/:id/submit` | POST | Submit answer and auto-check |
| `/submissions/:id/grade` | POST | Instructor/admin manual grading |
| `/reports` | GET | Analytics and grades |
| `/admin` | GET | Admin dashboard |
| `/admin/lessons` | POST | Add lesson |
| `/admin/assignments` | POST | Add coding assignment |
| `/api/health` | GET | Health check |

## MVC and layered architecture

```mermaid
flowchart TD
  View["EJS Views + CSS"] --> Routes["Express Routes / Controllers"]
  Routes --> Services["Auth, Dashboard, Grading, Reports"]
  Services --> Domain["User, Course, Submission, Strategies"]
  Services --> Repositories["SQLite Repositories"]
  Repositories --> DB[("SQLite Database")]
```

## Database design

| Table | Purpose | Important fields |
| --- | --- | --- |
| `users` | Stores users and login data | `id`, `name`, `email`, `role`, `password_hash` |
| `courses` | Stores courses | `title`, `description`, `level`, `duration`, `category`, `progress` |
| `lessons` | Stores course sessions | `course_id`, `title`, `notes`, `youtube_url`, `outcome`, `estimated_time` |
| `assignments` | Stores coding tasks | `course_id`, `problem_statement`, `starter_code`, `validation_keywords`, `max_score` |
| `submissions` | Stores submitted answers and grades | `assignment_id`, `student_id`, `content`, `score`, `feedback`, `is_correct` |
| `notifications` | Stores user messages | `user_id`, `message`, `created_at` |

```mermaid
erDiagram
  USERS ||--o{ SUBMISSIONS : submits
  USERS ||--o{ NOTIFICATIONS : receives
  COURSES ||--o{ LESSONS : has
  COURSES ||--o{ ASSIGNMENTS : has
  ASSIGNMENTS ||--o{ SUBMISSIONS : receives
```

## OOP and patterns

| Concept or pattern | File | Simple explanation |
| --- | --- | --- |
| Encapsulation | `User.js` | Email is private inside `User` |
| Inheritance | `User.js` | `Student` and `Instructor` extend `User` |
| Polymorphism | `GradingStrategies.js` | Different grading classes use same `grade()` method |
| Singleton | `AppConfig.js` | One app config instance |
| Factory | `UserFactory.js` | Creates correct user role object |
| Builder | `Course.js` | Builds course object step by step |
| Adapter | `structural.js` | Adapts old report service |
| Bridge | `structural.js` | Separates course and platform delivery |
| Decorator | `structural.js` | Adds role access check |
| Observer | `NotificationCenter.js` | Publishes notification events |
| Strategy | `GradingStrategies.js` | Changes grading algorithm |
| State | `Submission.js` | Controls submission state changes |

## Reports and grades

The reports page shows:

- Total courses
- Total assignments
- Mini projects completed
- Pending mini projects
- Course progress
- Average grade
- Recent submissions table

Grades update after assignment submission because auto-check saves score and feedback immediately.

## Security

- Passwords are hashed.
- Sessions use HTTP-only cookies.
- Admin route is protected by role.
- SQL queries use prepared statements.
- User code is not executed.

For production, add HTTPS, CSRF protection, rate limiting and stronger session storage.

## Testing

Run:

```bash
npm test
```

Tests cover signup, signin, admin dashboard access, lesson rendering, auto-check correct answer, auto-check wrong answer, report grade update and role-based access control.
