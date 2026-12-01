# ecyb.org — El Cerrito Youth Baseball

A static site for El Cerrito Youth Baseball built with [Astro](https://astro.build). It's hosted on Cloudflare Pages, and volunteers edit it through [Pages CMS](https://pagescms.org).

Nothing on the site needs a server or database. Content lives in YAML and Markdown files in this repo. Each edit is a commit, and Cloudflare rebuilds the site in about a minute.

## Where things live

| What | File | Pages CMS section |
| --- | --- | --- |
| Field status (rain days) | `src/data/field-status.yml` | Field status |
| News posts | `src/content/news/*.md` | News |
| Announcement bar, links, contacts, key dates | `src/data/site.yml` | Site settings |
| Divisions, fees, deadlines | `src/data/divisions.yml` | Divisions & fees |
| FAQ | `src/data/faq.yml` | FAQ |
| Rulebooks, policies, forms | `src/data/documents.yml` | Rules, policies & forms |
| Parks and addresses | `src/data/fields.yml` | Parks |
| Board and league volunteers | `src/data/board.yml` | Board & volunteers |
| Volunteer requirement and jobs | `src/data/volunteer.yml` | Volunteer page |
| Sponsors and tiers | `src/data/sponsors.yml` | Sponsors |
| Uploaded PDFs and images | `public/uploads/` | Media |

Page layouts are in `src/pages/`, shared pieces are in `src/components/`, and all styling is in `src/styles/global.css`, which also defines the color tokens.

Registration, the team store, donations and volunteer sign-ups stay on their existing services (Sports Connect, SquadLocker, PayPal, SignUpGenius). The site links out to them, and the URLs are set in **Site settings → Links**.

## Local development

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

`npm run dev` serves the site at http://localhost:4321. `npm run build` writes the site to `dist/`.

## Deploy on Cloudflare Pages

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and pick this repo.
2. Set the framework preset to **Astro**, the build command to `npm run build`, and the output directory to `dist`.
3. Optionally, set an environment variable `NODE_VERSION=22`. The `.node-version` file already asks for Node 22.
4. Every push to the production branch deploys the site. Other branches get preview URLs.

While this is a demo, every page carries `<meta name="robots" content="noindex">` so search engines won't index it. Remove that tag in `src/layouts/Base.astro` and set `site` in `astro.config.mjs` when the domain is cut over.

## Set up Pages CMS for editors

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Install the Pages CMS GitHub app on this repo when prompted.
3. Open the repo. The editing forms come from `.pages.yml`.
4. To add editors who don't use GitHub, go to **Settings → Collaborators** and invite them by email. They sign in with a magic link and never see git.

On a rain day, open **Field status**, change parks to `closed`, set **Last updated** to now, and save. The site updates in about a minute.

## Notes for cutover

- Old `Default.aspx?tabid=…` links from the previous site won't match any page here, so they land on the 404 page. If those links matter, add a small Pages Function that maps query strings to the new paths.
- The rule PDFs and forms were copied from the old Sports Connect CDN into `public/uploads/docs/`, so they keep working after that account goes away.
