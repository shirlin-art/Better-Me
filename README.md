# 2027 Becoming Her — Web App MVP

A responsive, cloud-ready personal growth game dashboard.

## Run locally
Open `index.html` in a modern browser. Without Supabase credentials, progress is stored in that browser only.

## Enable cross-device cloud sync
1. Create a project at https://supabase.com.
2. In Supabase Dashboard, open SQL Editor and run the contents of `schema.sql`.
3. In Project Settings > API, copy the Project URL and anon/public key. Never use the `service_role` key in a browser app.
4. Open the app > 云端设置, paste the URL and anon/public key, and connect.
5. Use 登录 / 同步 to create an account or sign in. Use the same account on each device.

## Publish with GitHub Pages
Create a GitHub repository, upload `index.html`, `style.css`, `app.js`, `schema.sql`, and `README.md` to the repository root. In Settings > Pages, deploy from the `main` branch and `/ (root)`.

## MVP notes
- Data model is stored per authenticated user in one JSONB payload row, protected by row-level security.
- Current version includes task check-offs, XP, coins, attribute points, goals, wishes, badges, calendar and reports.
- Reflection notes are currently device-local; a future iteration should move them into the synced payload.
- Streak calculation and detailed report analytics are intentionally basic in this first prototype.
