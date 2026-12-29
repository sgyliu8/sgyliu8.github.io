# Rules for work on this repository

- This repository is public and holds only what the website needs. Notes, plans, design records, the analytics backend and account details belong in the owner's private repository, never here, also not in commit messages.
- Edit the pages in `public/` only. Then run `npm run sync:root`, which refreshes the copy in the root, and `npm run check`.
- Change the English and the Chinese pages together, and keep dates, roles and links the same in both.
- After a change to a CV page or `assets/css/cv.css`: `npm run build:cv-pdf` before `npm run sync:root`.
- After a change to a script of the pages: `npm test` and `npm run test:browser`.
- A push to `master` puts the site online. Work on a branch and open a pull request; merge only when the owner says so.
