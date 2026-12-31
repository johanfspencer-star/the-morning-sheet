# The Morning Sheet

A personal daily briefing page, styled like a matchday programme. An AI agent rebuilds it each morning: news, weather, a quiz, a chess puzzle, a language phrasebook, a job radar, sport, and a few small apps that save their own data (push-up tracker, calendar, training hub and a climbing logger).

This repo is the front end, with all personal content swapped for sample text. `index.html` is a sample issue, not a real one.

## What is in here

| Part | What it does |
| --- | --- |
| `index.html` | One issue of the Sheet. The agent edits only the content, so every section and data block has a fixed shape (JSON blocks for the calendar, weather, quiz, chess puzzle and language lesson). |
| `app.js` | Quiz with spaced repetition, chess puzzle board, Phrasebook (French, Russian, Mandarin) with games and spoken practice, job radar, weather picker |
| `pushups.js` | Daily push-up challenge with carry-over, streaks and charts |
| `calendar.js` | Month calendar fed from a shared Google Calendar, with add-event |
| `train.js`, `train-data.js` | Training hub: calisthenics skill trees and workout runner |
| `climb.js` | Climbing logger: sessions, attempts, flash and send rates, room map heat map, per-wall stats |
| `style.css` and the other `.css` files | Programme-style look, one file per feature |
| `demo-backend.js` | Fakes the database with `localStorage` so everything runs outside Claude |

## Run it

```sh
git clone https://github.com/johanfspencer-star/the-morning-sheet
cd the-morning-sheet
python3 -m http.server
```

Then open http://localhost:8000. Without Claude behind it, the Sheet keeps its data in your browser only, and features that need Claude (spoken practice, the shared calendar link, the "ask" buttons) switch themselves off.

The climbing logger is at `#climb`, the phrasebook at `#lang` and the job board at `#jobboard`.

## How it works for real

The live version is a Claude artifact. A scheduled task runs every morning with a long prompt that:

1. Copies yesterday's `index.html` and changes only the content sections.
2. Researches the day's news, weather, gigs and jobs from live sources.
3. Marks every row new, seen or updated against yesterday, and links a source on each news row.
4. Writes the day's language lesson, quiz questions and chess puzzle into the JSON blocks.
5. Publishes the page. The supporting `.js` and `.css` files are never touched.

Things you tick, answer or log (quiz results, push-ups, climbs, saved jobs) are stored in the artifact's document database, so they survive between issues.

## Design notes

- No framework and no build step. Plain JavaScript, one file per feature, one stylesheet per feature.
- Each feature talks to storage through four calls (`doc().get/set/update/delete` and `collection().onSnapshot`), which is what lets `demo-backend.js` stand in for the real thing.
- Mobile first, light theme only, keyboard and screen reader friendly (focus rings, roles, live regions).

## Licence

MIT, see `LICENSE`. That means anyone can use or change the code as long as the licence notice stays with it.
