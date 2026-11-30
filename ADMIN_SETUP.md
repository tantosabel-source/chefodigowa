# Chefodigowa studio

The studio is included in the same Next.js project as the public website. It reads and writes
`src/data/posts.json`; uploaded photos go into `public/images/uploads/`. No database is needed for
recipes or journal posts.

## Vercel

Sign in at `https://chefodigowa.vercel.app/admin`.

Required environment variables (already configured on the Vercel project):

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Studio password. Required in production. |
| `GITHUB_TOKEN` | Token with **Contents: read and write** access to `tantosabel-source/chefodigowa`. |
| `GITHUB_REPO` | Repository slug, e.g. `tantosabel-source/chefodigowa`. |
| `GITHUB_BRANCH` | Optional. Defaults to `main`. |

Saving a recipe or journal post makes a small commit to the repository. Vercel then rebuilds and
publishes the site automatically, usually within a minute.

## cPanel

Use the same project folder and keep it linked to the same domain. In cPanel's Node.js setup:

1. Install dependencies with `npm install`.
2. Build with `npm run build`.
3. Start with `npm run start` (or the cPanel Node.js app start command).
4. Set `ADMIN_PASSWORD` to a strong password.
5. Set `CONTENT_STORAGE=local`.
6. Make sure the Node.js user can write to `src/data/posts.json` and create/write files in
   `public/images/uploads/`.

With `CONTENT_STORAGE=local`, changes are written straight to those files instead of going through
GitHub, so no redeploy is needed. Keep regular backups of the project folder.

## Editing content

- **Overview** shows counts and the five most recently dated entries.
- **Recipes & journal** lists, searches, publishes, unpublishes, features and deletes entries.
- **New entry** creates a recipe or journal post.
- Choose an image URL, a quick-pick image, or upload a photo. Uploads are limited to 8 MB and must
  be JPG, PNG, WebP, GIF or AVIF.
- Ingredients and method steps are one item per line. Body paragraphs are separated by a blank
  line; start a line with `##` for a subheading.

## Audience analytics

The studio dashboard shows total visits, today's visits, post reads and the most-read posts. Public
pages report one visit per browser per day, and one read per post per browser per day, so refreshes
do not inflate the numbers.

On Vercel, counts live in a private Vercel Blob file (`studio/analytics.json`) already linked to
this project through `BLOB_READ_WRITE_TOKEN`. On cPanel with `CONTENT_STORAGE=local`, counts are
written to `src/data/analytics.json` on disk; make sure the Node.js user can write there.

The contact inbox still uses PostgreSQL. It is separate from recipe and journal publishing.
