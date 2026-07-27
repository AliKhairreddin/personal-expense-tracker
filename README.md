# Personal Expense Tracker

## Project Description

Personal Expense Tracker is a full-stack web application that helps students and young adults record income and expenses, organize transactions, create budgets, and understand their spending habits through simple financial summaries.

The application was developed for **CP476B – Internet Computing** and includes a React front end, a Node.js API, and a MySQL relational database.

## Team Members

- Muhammad Wasay Munawar
- Ali Khairreddin
- Aryan Tyagi
- Jagshan Sangha
- Christian Elyasi
- Hartaj Sangha
- Ashrey Mathews
- Alexander Ristic
- Jazib Zaidi
- Arshia Gole Sorkhi

## Main Features

- User registration, login, logout, and account sessions
- Add, view, edit, delete, and filter transactions
- Organize transactions using default or custom categories
- Create and track budgets
- Compare budgeted amounts with actual spending
- View dashboard summaries for income, expenses, and remaining balance
- Create shared expenses and manage participating members

## Technology Stack

### Current

- **Back end:** Node.js with the `mysql2` database driver
- **API format:** JSON over HTTP
- **Database:** MySQL
- **Front end:** React and Vite
- **Version control and project management:** GitHub and GitHub Projects

## Project Structure

```text
personal-expense-tracker/
├── backend/
│   ├── package.json
│   ├── MILESTONE2_BACKEND_SUMMARY.md
│   └── src/
│       ├── server.js
│       ├── app.js
│       ├── controllers/
│       ├── routes/
│       ├── services/
│       ├── data/
│       └── utils/
├── frontend/
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       └── utils/
├── docs/
│   ├── DEMO_SCRIPT.md
│   ├── KNOWN_LIMITATIONS.md
│   ├── TESTING_REPORT.md
│   └── CP476B_Milestone_3_Presentation.pptx
├── activity-blog.md
└── README.md
```

The repository now contains the React front end, Node.js API, MySQL schema,
database-backed feature integrations, and automated tests used during
Milestone 3 development.

## How to Run Locally

### Prerequisites

- Node.js and npm installed
- MySQL installed and running
- A local copy of this GitHub repository

### Back End

Create the database and seed the demo user and categories:

```bash
cd backend
mysql -u root -p < src/data/schema.sql
```

This schema command recreates `expense_tracker`, so do not run it against a
database containing data you need to keep.

Create a local environment file and update it for your MySQL account:

```bash
cp .env.example .env
```

Set `DB_USER`, `DB_PASSWORD`, and a private `JWT_SECRET` in `.env`. A secret can
be generated with:

```bash
openssl rand -hex 32
```

Install dependencies and start the API:

```bash
npm ci
npm start
```

The server starts at:

```text
http://localhost:3000
```

Verify that it is running by opening:

```text
http://localhost:3000/api/health
```

A successful response includes:

```json
{
  "status": "ok"
}
```

Open the following endpoint to view the initialized API route groups:

```text
http://localhost:3000/api
```

To run the server on another port, update `PORT` in `backend/.env`.

The schema includes this demo account:

```text
Email: alex@example.com
Password: Demo123!
```

All protected API routes use the signed-in account from its bearer token. They
do not accept a client-supplied user ID.

### Front End

In another terminal, run:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The frontend uses `http://localhost:3000` for the
API by default. To use another API URL, define `VITE_API_URL` in
`frontend/.env.local`.

## Testing

Run the automated checks from each package:

```bash
cd backend
npm test
npm audit --omit=dev

cd ../frontend
npm test
npm run lint
npm run build
```

The final integration pass also exercised authentication, categories,
transaction CRUD, budget-versus-spending calculations, dashboard summaries,
account isolation, and cleanup against an ephemeral MySQL 8.4 server. See the
[testing report](docs/TESTING_REPORT.md) and
[known limitations](docs/KNOWN_LIMITATIONS.md).

## Back-End API

The Node.js API includes database-backed routes and controllers for:

- Authentication
- Transactions
- Categories
- Budgets and budget comparison
- Dashboard summaries
- Shared expenses
- Shared-expense members

Registration hashes passwords with bcrypt. Login issues a signed JWT, and
categories, transactions, budgets, dashboard data, shared expenses, and member
records are scoped to the authenticated user. Transaction filters support type,
category, date range, and description search.

## Milestone Progress

- **Milestone 1:** Planning and design completed
- **Milestone 2:** Front-end implementation, database design, and back-end foundation completed
- **Milestone 3:** Required software integration, automated testing, and repository documentation completed; final presentation rehearsal and submission remain team activities

## Contribution Summary

### Milestone 1

- **Muhammad Wasay Munawar and Jagshan Sangha:** Project proposal
- **Arshia Gole Sorkhi and Ashrey Mathews:** Requirements and user stories
- **Christian Elyasi and Aryan Tyagi:** Wireframes and UI planning
- **Hartaj Sangha and Ali Khairreddin:** Data planning
- **Ali Khairreddin:** Team plan and GitHub setup
- **Hartaj Sangha and Jazib Zaidi:** Activity blog

### Milestone 2

- **Muhammad Wasay Munawar and Jagshan Sangha:** Database design package, including the ER diagram and SQL `CREATE TABLE` statements
- **Ali Khairreddin:** Node.js back-end project skeleton, runnable server entry point, health-check endpoint, and initial routes/controllers
- **Hartaj Sangha and Aryan Tyagi:** Working front-end implementation, including the core application screens, navigation, and primary user workflow using mock data
- **Jazib Zaidi and Ashrey Mathews:** GitHub Projects Kanban updates, including creating, assigning, organizing, and moving tasks through the required workflow columns
- **Christian Elyasi, Arshia Gole Sorkhi, and Alexander Ristic:** Activity Blog/Wiki updates covering Milestone 2 progress, meeting minutes, assignments, decisions, and development updates

### Milestone 3

- **Muhammad Wasay Munawar:** Database setup, back-end database connection, and full-stack category integration
- **Aryan Tyagi:** User registration, login, logout, and authentication
- **Ashrey Mathews and Jazib Zaidi:** Transaction CRUD operations and filtering
- **Jagshan Sangha:** Budgets and budget-versus-spending calculations
- **Ali Khairreddin:** Dashboard summaries and final front-end completion
- **Christian Elyasi:** Shared expenses and member management
- **Arshia Gole Sorkhi:** Testing report, final testing, and known limitations
- **Hartaj Sangha and Alexander Ristic:** README, GitHub Kanban, activity blog, presentation slides, and demo coordination
- **All group members:** Final presentation and application demonstration

The authentication and transaction branches were integrated into `main`.
Missing budget CRUD, budget-versus-spending calculations, user authorization,
front-end wiring, data validation, and integration tests were completed during
the final review. The older `frontend` branch was reviewed but not merged
because its static mock screens were superseded by the current database-backed
application. The excluded `full-system` branch was not used.

## Team Communication

The team holds milestone planning and review meetings to assign work, discuss
integration decisions, and review progress. Between meetings, members use the
WhatsApp group for quick updates, availability, reminders, and questions.
Discord is used for longer technical discussions, troubleshooting, sharing code
or screenshots, and coordinating integration and demo preparation. GitHub and
the project Kanban board are used to track code changes and task status.

## Links

- **GitHub Repository:** https://github.com/AliKhairreddin/personal-expense-tracker
- **GitHub Project Board:** https://github.com/users/AliKhairreddin/projects/2
- **Activity Blog:** https://github.com/AliKhairreddin/personal-expense-tracker/blob/main/activity-blog.md
