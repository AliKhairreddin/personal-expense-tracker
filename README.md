# Personal Expense Tracker

## Project Description

Personal Expense Tracker is a full-stack web application designed to help students and young adults record income and expenses, organize transactions, create budgets, and understand their spending habits through simple financial summaries.

The application is being developed for **CP476B – Internet Computing** and will include a functional front end, a Node.js back end, and a relational database.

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
├── activity-blog.md
├── links.txt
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

Install dependencies and start the API:

```bash
npm install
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

The seeded demo account has user ID `1`. API routes use this account until the
authentication work is merged.

### Front End

In another terminal, run:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend uses `http://localhost:3000` for the
API by default. To use another API URL, define `VITE_API_URL` in
`frontend/.env.local`.

## Back-End API Structure

The Node.js back-end skeleton currently includes route and controller files for:

- Authentication
- Transactions
- Categories
- Budgets and budget comparison
- Dashboard summaries
- Shared expenses
- Shared-expense members

The health-check, API overview, category CRUD, shared-expense CRUD/member
management, and dashboard summary endpoints are functional. Authentication,
transaction CRUD/filtering, and budget management are being completed and
integrated by their assigned team members.

## Milestone Progress

- **Milestone 1:** Planning and design completed
- **Milestone 2:** Front-end implementation, database design, and back-end foundation completed
- **Milestone 3:** Full-stack integration, testing, documentation, and final demonstration in progress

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

### Milestone 3 — Current Assignments

- **Muhammad Wasay Munawar:** Database setup, back-end database connection, and full-stack category integration
- **Aryan Tyagi:** User registration, login, logout, and authentication
- **Ashrey Mathews and Jazib Zaidi:** Transaction CRUD operations and filtering
- **Jagshan Sangha:** Budgets and budget-versus-spending calculations
- **Ali Khairreddin:** Dashboard summaries and final front-end completion
- **Christian Elyasi:** Shared expenses and member management
- **Arshia Gole Sorkhi:** Testing report, final testing, and known limitations
- **Hartaj Sangha and Alexander Ristic:** README, GitHub Kanban, activity blog, presentation slides, and demo coordination
- **All group members:** Final presentation and application demonstration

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
