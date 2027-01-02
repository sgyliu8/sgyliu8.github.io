# Rules for work on this repository

- This repository is public and holds only what the website needs. No notes, plans, design records or account details, also not in commit messages.
- Edit the pages in `public/` only. Then run `npm run sync:root`, which refreshes the copy in the root, and `npm run check`.
- Change the English and the Chinese pages together, and keep dates, roles and links the same in both.
- After a change to a CV page or `assets/css/cv.css`: `npm run build:cv-pdf` before `npm run sync:root`.
- After a change to a script of the pages: `npm test` and `npm run test:browser`.
- The reheat engine in the Cranfield card (3D model, view, calculation) is loaded from `/sgyliu8/`, the page of another repository. Keep no copy here, and never remove its copyright line, its terms link or the marks in its pictures.
- A push to `master` puts the site online. Work on a branch and open a pull request; merge only when the owner says so.
