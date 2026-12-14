# sarang.bg admin

A full admin dashboard for the gallery, built with React, Neon Auth, and the Neon Data API. It runs at `/sarang.bg/admin/` on GitHub Pages and does not need a separate application server.

## Features

- Email/password sign-in with Neon Auth sessions
- Image create, edit, delete, publish, and unpublish
- URL and local-file image inputs, including original/altered pairs
- Prompt and credit editing with source links and rights notes
- Site title, description, featured image, default view, and theme settings
- Bulk publish, unpublish, delete, and export
- ZIP and JSON backup/restore, including uploaded image data
- Activity history
- Owner-only admin creation, role changes, password resets, bans, session revocation, and deletion

## Security model

- GitHub Pages serves only the interface.
- Neon Auth handles sign-in and issues the session JWT.
- The Data API enforces PostgreSQL GRANT statements and Row-Level Security.
- Public readers can read published images and public settings.
- Editors can manage content and settings.
- Only the owner can manage admin users and backups.
- The database connection string, admin password, and session secrets are never committed.

## Provision the project

1. Create a Neon project and enable the Data API with `neon_auth` and default grants.
2. Add `https://sarang-cmd.github.io` to the trusted auth domains.
3. Enable email/password auth and create the owner account.
4. Assign the owner the Neon `admin` role through the management API or Console.
5. Run the seed script with values supplied only for this command:

```sh
DATABASE_URL="postgresql://..." ADMIN_AUTH_USER_ID="00000000-0000-0000-0000-000000000000" npm run setup:neon
```

The script creates the tables, RLS policies, helper functions, initial settings, and imports the current `data/images.json` entries. It is safe to run again because imports use conflict updates.

## Build and deploy

From the repository root:

```sh
npm ci
npm run build
```

The build creates the public gallery in `dist/` and the admin app in `dist/admin/`. The existing Pages workflow publishes both.

For local admin development, run `npm --prefix admin run dev` after installing the root dependencies. The admin app uses the public Neon endpoint defaults unless `VITE_NEON_AUTH_URL` and `VITE_NEON_DATA_API_URL` are set. Those URLs are not secrets.

## Backup behavior

Backups include image metadata, settings, activity, and owner-only admin data. Uploaded image data is included directly. Static images are fetched from the public site when the host permits it, and any fetch failures are recorded in `warnings.txt`. Restoring replaces entries with matching IDs, so create a rollback backup first.
