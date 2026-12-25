# Anatomy study crew

A study website for Science Olympiad Division B Anatomy and Physiology: daily tasks, lessons, flash cards and key dates.

## Add content

Edit the files in `site/data`, then run `npm test`.

| File | Holds |
| --- | --- |
| `settings.json` | Nicknames, key dates, test list. To change a displayed name, use `names`; the entries in `kids` must match `KIDS` in both Google scripts |
| `plan.json` | Daily tasks, then weekly themes |
| `lessons.json` | Study guide lessons |
| `cards.json` | Flash card decks |
| `sample.json` | Made-up numbers for previewing the parent page; used only when `sample` is true in settings |

Progress is saved in a private Google Sheet through `backend/Code.gs`. See `backend/SETUP.md`.

Card and lesson ids must never change or be reused, because saved progress points to them. Add new cards to the end of a deck.

**Never commit answer keys.** This repository is public, and old versions stay visible. Keys belong in the private Google Sheet.

## Run it

- `npm start` opens the site at http://localhost:8000
- `npm run test:quick` checks logic and content, with nothing to install
- `npm test` also opens the site in a real browser (run `npm install` and `npx playwright install chromium` once)

Changes to `main` go live only if every test passes. In the repository settings, set Pages to deploy from GitHub Actions.
