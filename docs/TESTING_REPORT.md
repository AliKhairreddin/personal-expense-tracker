# Milestone 3 Testing Report

## Test environment

- Date: July 27, 2026
- Node.js API with MySQL 8.4
- React/Vite production build
- Isolated ephemeral database created only for the integration test

## Automated results

| Area | Command | Result |
| --- | --- | --- |
| Back-end unit tests | `cd backend && npm test` | 19 passed, 0 failed |
| Production dependency audit | `cd backend && npm audit --omit=dev` | 0 vulnerabilities |
| Front-end unit tests | `cd frontend && npm test` | 5 passed, 0 failed |
| Front-end lint | `cd frontend && npm run lint` | Passed |
| Front-end production build | `cd frontend && npm run build` | Passed |

The back-end tests cover JWT authentication, authorization failures,
transaction filtering and user isolation, transaction CRUD service behavior,
budget calculations and user isolation, dashboard summaries (including
overlapping overall/category budgets), and shared expenses/member behavior.

## MySQL integration smoke test

The final test initialized `backend/src/data/schema.sql` on a clean temporary
MySQL 8.4 server and exercised the application over HTTP.

1. Logged in with the seeded account.
2. Loaded the signed-in user's categories.
3. Created and updated an expense transaction.
4. Created a category budget and verified its spent and remaining values.
5. Verified the dashboard totals matched the transaction and budget.
6. Registered a second account and verified it could not see the first
   account's transaction.
7. Deleted the temporary transaction and budget.
8. Logged out successfully.

Result: all smoke-test assertions passed.

## Validation and integration fixes

- Replaced temporary authentication responses with bcrypt password hashing and
  signed bearer tokens.
- Removed user-ID fallbacks and scoped every protected feature to the token's
  user.
- Added category ownership/type checks for transactions and budgets.
- Prevented category type changes that would invalidate existing transactions
  or budgets.
- Prevented shared-expense member assignments from exceeding the expense total.
- Added database-backed transaction and budget screens and aligned request and
  response field names.

## Release assessment

The required application workflows are implemented and verified. No known
missing code blocks or unimplemented required API routes remain.
