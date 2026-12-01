# ecyb.org — El Cerrito Youth Baseball

[![CI](https://github.com/cmiller01/ecyb/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cmiller01/ecyb/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/website?url=https%3A%2F%2Fecyb.christian-david-miller.workers.dev&label=live%20site&logo=cloudflare&logoColor=white&up_color=F38020&up_message=open)](https://ecyb.christian-david-miller.workers.dev/)

A static site for El Cerrito Youth Baseball built with [Astro](https://astro.build). It's hosted on Cloudflare Workers (static assets), and volunteers edit it through [Pages CMS](https://pagescms.org).

Content lives in YAML and Markdown files in this repo. Each edit is a commit, and Cloudflare rebuilds the site in about a minute. The one exception is upcoming events, which come live from the league's Google Calendar (see [Upcoming events](#upcoming-events)).

## Where things live

| What | File | Pages CMS section |
| --- | --- | --- |
| News posts | `src/content/news/*.md` | News |
| Announcement bar, links, contacts, home page copy and photos, calendar ID | `src/data/site.yml` | Site settings |
| Upcoming events | The league's public Google Calendar | (edit in Google Calendar) |
| Divisions, fees, deadlines | `src/data/divisions.yml` | Divisions & fees |
| FAQ | `src/data/faq.yml` | FAQ |
| Rulebooks, policies, forms | `src/data/documents.yml` | Rules, policies & forms |
| Parks and addresses | `src/data/fields.yml` | Parks |
| Board and league volunteers | `src/data/board.yml` | Board & volunteers |
| Volunteer requirement and jobs | `src/data/volunteer.yml` | Volunteer page |
| Sponsors and tiers | `src/data/sponsors.yml` | Sponsors |
| Uploaded PDFs and images | `public/uploads/` | Media |

Page layouts are in `src/pages/`, shared pieces are in `src/components/`, and all styling is in `src/styles/global.css`, which also defines the color tokens.

Registration, the team store and donations stay on their existing services (Sports Connect, SquadLocker, PayPal). The site links out to them, and the URLs are set in **Site settings → Links**.

## Local development

The project uses pnpm. The version is pinned in `package.json`, and Corepack, which ships with Node, will fetch it for you:

```bash
corepack enable
```

```bash
pnpm install
```

```bash
pnpm dev
```

```bash
pnpm build
```

`pnpm dev` serves the site at http://localhost:4321. `pnpm build` writes the site to `dist/`.

## Deploy on Cloudflare Workers

The site deploys as a Cloudflare Worker with static assets, which Cloudflare recommends over Pages for new projects. `wrangler.jsonc` points Cloudflare at the built `dist/` folder, and static requests are free. The only Worker code is `worker/index.ts`, which answers `/api/events`.

**Automatic deploys from GitHub (recommended):**

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Import a repository** and pick this repo.
2. Set the build command to `pnpm run build` and the deploy command to `pnpm exec wrangler deploy`. Cloudflare picks up pnpm from `pnpm-lock.yaml` and the version from `packageManager`.
3. Under **Settings → Build → Branch control**, enable builds for non-production branches and set their deploy command to `pnpm exec wrangler preview`.
4. Every push to `main` deploys to [ecyb.christian-david-miller.workers.dev](https://ecyb.christian-david-miller.workers.dev/), and every other branch gets its own preview URL. `wrangler preview` needs the `previews` block in `wrangler.jsonc`, which is already there.
5. At cutover, go to **Settings → Domains & Routes** and add `ecyb.org` as a custom domain.

**Manual deploy from your machine:**

```bash
pnpm exec wrangler login
```

```bash
pnpm run deploy
```

While this is a demo, every page carries `<meta name="robots" content="noindex">` so search engines won't index it. Remove that tag in `src/layouts/Base.astro` when the domain is cut over.

## Upcoming events

The [/calendar](https://ecyb.org/calendar) page, the "Coming up" list on the home page and the short list on the registration page all come from a public Google Calendar. Its ID is in **Site settings → Calendar**.

- To add, change or cancel an event, edit it in Google Calendar. The site picks it up within about five minutes, with no rebuild.
- The calendar page shows each event in full: date, time, location with a directions link, and the whole description, with links clickable. The short lists show one line per event, and each title links to its full entry.
- All-day events show as dates ("Jan 17", "Jan 23–24"). Repeating events work too.
- **Approximate dates:** if the exact day isn't set yet, put the event on its likely day so it sorts in the right place, and make the first line of its description `When: Early June`. The site shows "Early June" instead of the date and notes that the exact date will be announced. Move the event to the real day once it's known. The event drops off the site after the day it's placed on, so don't pick a day earlier than it could happen.
- The calendar must be public: in Google Calendar, open its **Settings → Access permissions** and check **Make available to public**.
- Families can subscribe from the links under the list, so changes reach their phones.

How it works: each page is built with the events as they were at build time, and the browser then asks `/api/events` for the current list. That route, in `worker/index.ts`, reads the calendar's public iCal feed, parses it with `src/lib/calendar-feed.ts` (`src/lib/event-render.ts` draws the HTML), and caches the result for five minutes. If the calendar can't be reached, the page keeps the list it was built with. `pnpm dev` doesn't run the Worker, so to try the live route locally run `pnpm build` and then `pnpm exec wrangler dev`.

## Set up Pages CMS for editors

The hosted Pages CMS app is free, with no stated limit on editors.

1. Go to https://app.pagescms.org and sign in with GitHub. You need write access to this repo.
2. Install the Pages CMS GitHub App on this repo when prompted.
3. Open the repo. The editing forms come from `.pages.yml`.
4. To add editors, open the project and go to **Collaborators → Invite collaborator**, then enter their email addresses. Editors don't need a GitHub account. They get an invite email and must sign in with the address it was sent to. Try it first by inviting a second address of your own.

Editors can create, edit and delete anything the forms show, and upload images and PDFs. They can't change the configuration or invite anyone else.

Each save is a commit straight to `main`, so the live site updates about a minute later. Commits record the editor's name and email (`settings.commit.identity: user` in `.pages.yml`). If an edit breaks the build, Cloudflare keeps the previous version live and CI flags the failure.

## Notes for cutover

- Old `Default.aspx?tabid=…` links from the previous site won't match any page here, so they land on the 404 page. If those links matter, add a few lines of Worker code that redirect them to the new paths.
- The rule PDFs and forms were copied from the old Sports Connect CDN into `public/uploads/docs/`, so they keep working after that account goes away.
