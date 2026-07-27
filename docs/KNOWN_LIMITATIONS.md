# Known Limitations

The required Milestone 3 workflows are complete. The following are deployment
or future-product limitations rather than missing required features:

- MySQL must be installed and initialized manually for local use.
- JWT logout clears the browser session, but the server does not maintain a
  token revocation list; a copied token remains valid until its 24-hour expiry.
- The development API allows cross-origin requests from any origin. A deployed
  version should restrict CORS to its real front-end domain.
- The application does not yet provide password reset, email verification,
  multi-factor authentication, recurring transactions, or data export.
- Currency formatting is Canadian-dollar focused and there is no per-user
  currency or timezone preference.
- The repository does not include a hosted production environment or managed
  database.

Before the final class demonstration, the team still needs to confirm which
member speaks for each section, rehearse the demo order, and submit the required
course files.
