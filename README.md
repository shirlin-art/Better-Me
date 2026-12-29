# Better-Me

A personal growth planner: daily tasks, a calendar that remembers every past day, yearly targets, a vision board and monthly reflections. It is a static site with Supabase accounts, and it can be installed as an app.

## Install as an app
- **iPhone / iPad:** open the site in Safari → Share → Add to Home Screen.
- **Android:** open it in Chrome → 安装 (or ⋮ → Install app).
- **Computer:** Chrome or Edge → install icon in the address bar. Mac Safari → File → Add to Dock.

Installed copies pick up new versions the next time they open online.

## How it works
- Each account has its own planner, stored as one JSON payload in `growth_profiles`, protected by row-level security. New accounts go through a short set-up and start with neutral content.
- **Daily tasks** reopen each day. One-off tasks leave the list once done. Completed and missed tasks stay visible in the calendar.
- **Yearly targets** belong to a year and can have a number and unit (e.g. 150 次), or a simple percentage.
- **个人设置** customises the year, title, motto, theme, first day of the week, target categories and plan types.
- **Gratitude journal** saves as you type, counts as done at five entries, and appears in the calendar.
- **Languages:** Chinese, English, Malay. In `app.js`, wrap new text in `L('中文')` and add its translations to `i18n.js`.
- **Backup**: Settings can save everything except photos to the user's own Google Drive, and restore it into the same account. The current data is saved there before each restore.
- **Reminders** show inside the app with a chime. Once the server part below is set up, each device can also turn on notifications that arrive while the app is closed.
- Edits made offline are kept on the device and sent when the connection returns.

## Phone notifications (one-time Supabase set-up)
1. Edge Functions → deploy a function with the contents of `supabase/functions/send-reminders/index.ts`, and turn **Verify JWT** off for it (it checks its own secret).
2. SQL Editor → run `supabase/push.sql`. Its address near the end must match the deployed function (this project: `hyper-api`).

Until both are done, the app simply hides the notification option. There are no keys to copy: the function creates its own signing key in the database.

## Sign in with Google (one-time set-up)
1. Google Cloud Console → create an OAuth client of type *Web application* with the redirect URI `https://opkwgrwpgrjawukmwmoh.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Providers → Google → switch on and enter the client ID and secret. The secret belongs only there, never in this repository.
3. Supabase → Authentication → URL Configuration → the site address must be in the redirect URLs.

The app shows the Google button only while the provider is on.

**Save to Google Drive** uses the same client: enable the Google Drive API in the project, add the app's address to the client's redirect URIs, and put the public client ID in `GOOGLE_CLIENT_ID` in `app.js`.

## Files
`index.html`, `style.css`, `app.js` (the app) · `i18n.js` (English and Malay text) · `manifest.webmanifest`, `sw.js`, `icons/` (installable app and offline) · `vendor/supabase.js` (supabase-js 2.121.0, MIT) · `schema.sql` (database table and policies)

## Run locally
`python3 -m http.server` in this folder, then open http://localhost:8000. A service worker needs `localhost` or HTTPS.

## Publish
GitHub Pages: Settings → Pages → deploy from `main`, `/ (root)`. The Supabase URL and publishable key are at the top of `app.js`; never put a `service_role` key there. The site's address must be in Supabase → Authentication → URL Configuration for sign-up emails to return to it.
