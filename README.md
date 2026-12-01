# ecyb.org — El Cerrito Youth Baseball

[![CI](https://github.com/cmiller01/ecyb/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cmiller01/ecyb/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/website?url=https%3A%2F%2Fecyb.christian-david-miller.workers.dev&label=live%20site&logo=cloudflare&logoColor=white&up_color=F38020&up_message=open)](https://ecyb.christian-david-miller.workers.dev/)

A static site for El Cerrito Youth Baseball built with [Astro](https://astro.build). It's hosted on Cloudflare Workers (static assets), and volunteers edit it through [Pages CMS](https://pagescms.org).

Nothing on the site needs a server or database. Content lives in YAML and Markdown files in this repo. Each edit is a commit, and Cloudflare rebuilds the site in about a minute.

## Where things live

| What | File | Pages CMS section |
| --- | --- | --- |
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

The site deploys as a Cloudflare Worker with static assets, which Cloudflare recommends over Pages for new projects. There's no Worker code: `wrangler.jsonc` points Cloudflare at the built `dist/` folder, and static requests are free.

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

## Set up Pages CMS for editors

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Install the Pages CMS GitHub app on this repo when prompted.
3. Open the repo. The editing forms come from `.pages.yml`.
4. To add editors who don't use GitHub, go to **Settings → Collaborators** and invite them by email. They sign in with a magic link and never see git.

## Notes for cutover

- Old `Default.aspx?tabid=…` links from the previous site won't match any page here, so they land on the 404 page. If those links matter, add a few lines of Worker code that redirect them to the new paths.
- The rule PDFs and forms were copied from the old Sports Connect CDN into `public/uploads/docs/`, so they keep working after that account goes away.
