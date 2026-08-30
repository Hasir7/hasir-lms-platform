# Hasir LMS Platform

Hasir LMS Platform is a real-style EdTech Learning Management System built with Node.js, Express, EJS and SQLite. It shows real signup/signin, sessions, admin dashboard, courses, lessons, coding assignments, auto-check grading, reports, OOP, SOLID and design patterns.

Frontend upgraded to professional LMS dashboard style.

## Links

- GitHub: https://github.com/Hasir7/hasir-lms-platform
- Azure: https://hasir-lms-platform-hasir96.azurewebsites.net

## What problem it solves

Small colleges and training centers need a simple LMS to manage learners, courses, sessions, coding tasks, grades and reports. This project solves that problem with a simple but professional full-stack web app.

## Main features

- Real signup and signin using hashed passwords with `bcryptjs`
- Session-based login with secure HTTP-only cookies
- Logout route
- Admin dashboard at `/admin`
- Admin can add courses, lessons and coding assignments
- Real course content with lesson notes, YouTube link field, outcome and time
- Coding assignment auto-check without dangerous code execution
- Reports with mini projects completed, pending mini projects, course progress and average grade
- Modern dark, emerald and glass LMS UI
- Responsive pages for desktop and mobile
- Mock-based tests and route tests

## Demo accounts

All seeded demo accounts use this password:

```text
password123
```

| Role | Email |
| --- | --- |
| Student | `hasir@gmail.com` |
| Admin | `admin@gmail.com` |

## Run locally

```bash
npm install
npm test
npm start
```

Open:

```text
http://localhost:3000/signin
```

## Important routes

| Route | Purpose |
| --- | --- |
| `/signup` | Create student account with name, email and password |
| `/signin` | Login with email and password |
| `/logout` | End current session |
| `/` | Student/instructor dashboard |
| `/courses` | Course catalogue |
| `/courses/:id` | Course overview, lessons and assignments |
| `/assignments` | Coding tasks and submissions |
| `/reports` | LMS analytics and grades |
| `/admin` | Admin dashboard |
| `/api/health` | Health check |

## Deployment note

SQLite is used for this capstone/demo project. PostgreSQL is recommended for a real production LMS.

## Coding assignment auto-check

The app does not run user code. That would be unsafe. Instead, each task has required keywords or an expected answer. Student submission text is normalized and checked against those keywords.

Result:

- Score `60%` or above: `Task Completed` / `Passed`
- Score below `60%`: `Try Again`
- Empty score: `Pending Review`

## Mini project and course completion rule

A mini project is one coding assignment. A course is completed only when all mini projects inside that course are passed.

Example:

- If a student passes 3 mini projects inside one course, the dashboard shows `3 Mini Projects Completed`.
- It does not show `3 Courses Completed`.
- The course completed count becomes 1 only when every mini project in that course has score `60%` or above.
- Course progress is calculated as passed mini projects divided by total mini projects in that course.

## Database tables

| Table | Purpose |
| --- | --- |
| `users` | Users, roles and password hashes |
| `courses` | Course title, level, duration, category and progress |
| `lessons` | Lesson notes, YouTube links, outcomes and estimated time |
| `assignments` | Coding tasks, starter code and validation rules |
| `submissions` | Submitted code/text, score, feedback and correctness |
| `notifications` | User notification messages |

## Design patterns kept

| Pattern | File |
| --- | --- |
| Singleton | `src/config/AppConfig.js` |
| Factory | `src/domain/users/UserFactory.js` |
| Builder | `src/domain/courses/Course.js` |
| Adapter, Bridge, Decorator | `src/patterns/structural.js` |
| Observer | `src/domain/notifications/NotificationCenter.js` |
| Strategy | `src/domain/grading/GradingStrategies.js` |
| State | `src/domain/assignments/Submission.js` |

## Test

```bash
npm test
```

Tests cover signup, signin, admin access, course lesson rendering, coding assignment correct/wrong answers, reports and role-based access control.
