# FoodShare Karnataka — upgraded application

This is an upgrade of the supplied HTML/CSS/JavaScript project. The original pages and content are retained. Shared registrations and donations now use an Express API backed by PostgreSQL instead of browser-only `localStorage`.

## Included
- Existing Home, About, Donate, Available Food, NGO Partners, NGO Register, NGO Login, Contact and Admin pages.
- Express backend and PostgreSQL schema.
- NGO registration with unique email/registration number and bcrypt password hashing.
- NGO login with signed 12-hour JWT sessions; passwords are not stored in browser storage.
- Admin-only NGO verification/rejection using a server-side secret.
- Donation creation/listing and expiry handling.
- Contact message persistence.
- Responsive styling, accessible focus states and custom toast notifications.
- `legacy-script-localstorage.js` preserves the supplied browser-storage JavaScript for reference.

## Run locally (Windows / VS Code)
1. Install Node.js 20 or newer and PostgreSQL.
2. Create a PostgreSQL database named `foodshare` (for example in pgAdmin: Databases → Create → Database → `foodshare`).
3. Open this project folder in VS Code terminal.
4. Run `npm install`.
5. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, and `ADMIN_KEY`. Use long, unique random secrets. Never share `.env` or upload it to GitHub.
6. Start with `npm start`.
7. Open `http://localhost:3000` (do not double-click the HTML file or use VS Code Live Server; API requests need the Node server).
8. Check `http://localhost:3000/api/health`; expected response includes `"database":"connected"`.

The server automatically creates the required tables from `db/schema.sql` at startup.

## Admin verification
Open `http://localhost:3000/admin.html`. Enter the `ADMIN_KEY` value from your server `.env` when prompted. Do not put this key into frontend source code or share it with NGO users. Admin status changes are saved in PostgreSQL.

## Database contents
- `ngos`: organisation details, password hash, verification status.
- `donations`: food listing, pickup details, deadlines and status.
- `contact_messages`: contact form submissions.

## Deploy publicly
The project is not published by this ZIP. To make it public, deploy the Node app to a Node-compatible host (for example Render or Railway) and create a managed PostgreSQL database. Configure the same environment variables in the host dashboard, using the provider's internal database URL and SSL setting. Deploy the repository, wait for the health check to pass, then open the host's HTTPS URL on a phone and another computer.

Before public launch:
- Replace the demo admin key with a strong random secret and keep it private.
- Set `NODE_ENV=production`; enable `PGSSL=true` if required by the database host.
- Restrict CORS to your own domain if frontend/API are hosted separately.
- Add a proper admin sign-in screen, audit logging, backups, privacy policy and terms before handling real NGO records.
- Verify NGO registrations manually before granting access to sensitive workflows.

## Important limitations in this first backend upgrade
This version supports shared NGO registration/login, admin verification, public verified-NGO directory, donation publishing/listing and contact message storage. NGO donation-request/collection workflow, email verification/password reset, file uploads, and a full admin user-management system are not yet implemented. Do not treat a submitted NGO as officially verified until the organisation has been independently checked.
