# Aman Prasad Bari · Portfolio V2

Personal portfolio for Aman Prasad Bari, a Computer Science (IoT) undergraduate in Kolkata. The site highlights RepSense, SnapClass, and Expense Budget AI, and discovers other eligible projects from GitHub. It uses the Next.js App Router, React, and a lazy-loaded Three.js hero. The Vinext scripts support the original local ChatGPT Site workflow. Use native Next.js on Vercel.

Link: https://aman-prasad-bari-portfolio.vercel.app/

## Run locally

Use Node.js 24 LTS and npm. Run these commands from the checkout containing `package.json`.

```sh
npm ci
cp .env.example .env.local
npm run dev:next
```

In Windows PowerShell, use `Copy-Item .env.example .env.local` in place of `cp`. Open [http://localhost:3000](http://localhost:3000). Stop the development server with Ctrl+C before starting the production preview on the same port.

Use a separate terminal for the checks and the production preview.

```sh
npm run lint
npm run typecheck
npm test
npm run build:vercel
npm run start:next
```

The preview uses [http://localhost:3000](http://localhost:3000). Build with `npm run build` to check the existing Vinext target separately. The native Next build writes to `.next-native`. Neither build command publishes the site.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `GITHUB_USERNAME` | Public repository owner. Defaults to `Aman05cody`. |
| `GITHUB_TOKEN` | Optional server-only token for the public repository list. Use read-only access. Optional repository metadata is fetched anonymously. |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical HTTPS origin, including the scheme. On Vercel, the app can use the system production URL if this is blank. It otherwise uses the original ChatGPT Site URL. |

Keep actual token values in `.env.local` or in the Vercel environment settings. Commit only `.env.example`. In a development environment that uses an HTTP proxy, Node.js 24 can use the system proxy settings when `NODE_USE_ENV_PROXY=1` is set. Normal direct connections need no proxy setting.

## GitHub project publishing

1. Push a project to a public, active repository owned by the configured GitHub account.
2. Edit the repository’s About settings and add the `portfolio` topic. Repositories that are forks, archived, disabled, or on the exclusion list are filtered out by default.
3. Optionally add a root `portfolio.json` and a raster screenshot to the repository’s default branch. The project description and homepage from GitHub work even without this file.
4. Load the portfolio after successful cache revalidation. The server refreshes the cached list on demand, using a 900-second revalidation interval. A temporary GitHub error can leave the last successful snapshot visible. Before a successful sync, the site shows the hand-picked projects.

Publishing a card on the portfolio does not deploy its application. Deploy each app separately and set its HTTPS demo URL as the GitHub homepage or in `portfolio.json`.

```json
{
  "title": "Project name",
  "category": "Machine learning",
  "description": "A short description of the project.",
  "technologies": ["Python", "scikit-learn"],
  "thumbnail": "screenshots/dashboard.webp",
  "screenshots": ["screenshots/dashboard.webp"],
  "featured": true,
  "order": 10,
  "liveUrl": null
}
```

Use repository-relative paths to PNG, JPEG, WebP, AVIF, or GIF images. A missing `liveUrl` uses the GitHub homepage if it is valid. Set `liveUrl` to `null` to hide that link. The card falls back to its decorative cover if an image fails to load.

## Update portfolio content

- For a featured screenshot, put a real application image in `public/projects/`. Update the matching `image.src` and `image.alt` in `lib/portfolio.ts`. Local featured screenshots take priority over repository metadata.
- Place a new portrait in `public/profile/` and update `profile.portrait` in `lib/portfolio.ts`.
- Place the approved résumé PDF in `public/` and set `profile.resumePath`. Set it to `null` to hide the download.
- Edit `education` in `lib/portfolio.ts` to update the degree, university, dates, or CGPA. Set `education.cgpa` to `null` to hide it.
- Add future entries to `lib/credentials.ts`. Give each entry a unique ID and select its category. Supply the verified title, issuer, description, and date if available. Use `featured: true` for the credential that should span both columns.
- Put the approved originals in `public/certificates/`. For an image certificate, use its local URL and pixel dimensions. For a PDF, keep the original at `certificate.pdf` and set `certificate.src` and its dimensions to a WebP preview. The dialog loads the preview on demand and links to the full original. For a multi-page PDF, use the first page as the preview and keep the complete PDF as the original. These files become public on deployment.
- Edit `discovery.excludedRepositories` in `lib/portfolio.ts` to manage exclusions. AttendIQ, SkyGuard-AI, and T5 are currently excluded even if tagged. Remove the T5 entry and tag its repository if you want it to appear through discovery.
- Edit the CSS theme tokens in `app/globals.css` to change palettes. The site follows the system theme until a visitor chooses a theme, then stores that choice under `portfolio-theme` in local storage. Clear that key to restore system behavior.

## Manual Vercel deployment

1. From this checkout, commit the portfolio source and push it to a GitHub repository you own. Before committing, review `git status --short` to confirm the public assets, lockfile, and `vercel.json` are included and `.env.local` is excluded. If there is no remote, create an empty GitHub repository first and use its Git remote URL below.

   ```sh
   git add -A
   git commit -m "Prepare portfolio v2 for Vercel"
   git remote add origin YOUR_GITHUB_REPOSITORY_URL
   git push -u origin HEAD
   ```

   Skip the `git remote add` line if `origin` already points to the chosen repository.

2. In [Vercel](https://vercel.com/new), choose **Add New → Project**, then import that repository. Set **Framework Preset** to **Next.js**. Use the repository root if it contains `package.json`. If the project is in a subdirectory, select that directory as **Root Directory**.
3. Use **Node.js 24.x**, install command `npm ci`, and build command `npm run build:vercel`. Leave **Output Directory** on the Next.js default. The install and build commands are also declared in `vercel.json`.
4. Set `GITHUB_USERNAME=Aman05cody`. Add `GITHUB_TOKEN` only if you want authenticated listing requests. Enable Vercel’s system environment variables for its automatic production URL, or set `NEXT_PUBLIC_SITE_URL` to an actual HTTPS production URL you control.
5. Select **Deploy** yourself. After the deployment is ready, open the generated URL and confirm the canonical URL, sitemap, project cards, assets, résumé, and contact controls. If you add a custom domain later, update `NEXT_PUBLIC_SITE_URL` as needed and manually redeploy.

## Manual browser checklist

- Check a desktop, laptop, tablet, and 390px and 360px mobile sizes for overflow, clipped hero text, and the project column change.
- On a WebGL 2-capable browser, verify the sculpture responds to pointer and scroll, pauses out of view, and renders in both themes. Disable WebGL to check the illustrated fallback. Enable the operating system’s reduced-motion preference to check static behavior.
- Use Tab, Enter, and Escape to exercise the skip link, navigation, mobile menu, and theme switch. Reload to check theme persistence.
- Check that the portrait and screenshots load without cropping and that résumé, GitHub, demo, email, and LinkedIn links point to the intended destinations. Check that copying the email gives a status message.
- Open each credential using its View Certificate button. Confirm the original opens, Escape closes the dialog and restores focus, and the preview fits in both themes on mobile.
- Open `/robots.txt` and `/sitemap.xml`. Inspect the page source for the canonical URL, social preview, and Person and project structured data.
- To verify on-demand GitHub refresh after deployment, tag an eligible public test project and check again after revalidation. Remove the topic and repeat to confirm the card is removed.

## Contact form setup

The same-origin POST route at `/api/contact` validates requests before calling Upstash Redis and Resend. It uses a honeypot, an atomic limit of 3 attempts per 15 minutes per visitor and 25 attempts per day for the site, and a Resend idempotency key for identical messages. It sends plain text to `amanprasadbari05@gmail.com` with the visitor’s address as Reply-To. The form clears only after Resend accepts the request. The existing email link is available independently.

1. In [Resend](https://resend.com/), create a sending API key and add it as `RESEND_API_KEY`. For a no-domain test, set `CONTACT_FROM_EMAIL=onboarding@resend.dev` and use a Resend account whose own email is the fixed recipient above. This sender is for account-owner testing. For production sending, verify a domain you control in Resend, then set `CONTACT_FROM_EMAIL` to a sender at that domain.
2. In [Upstash](https://console.upstash.com/), create a Redis database and copy its HTTPS REST URL and write-capable REST token into `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Free-tier email and database usage are subject to provider quotas. Preview environments can use a separate Redis database to preserve the production quota.
3. Add the four variables in `.env.local` for local testing or in the Vercel project’s environment settings for Preview or Production. Keep them server-only. Locally run `npm run dev:next`, open the contact section, send a uniquely titled test message, and verify both the Resend delivery event and the recipient inbox. With settings absent, a valid submission returns an unavailable message and the direct email link remains usable.

The portfolio hosts the original no-phone résumé at its existing download URL. Its embedded Google Drive certificate links retain their Drive sharing permissions.

## V4 local review

The public ChatGPT Site and the local preview are separate releases. To review this checkout in VS Code, run `npm ci` if dependencies are missing, then `npm run dev:next -- --port 4173`. Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). In the managed workspace, use `sites-preview stop` and `sites-preview start /workspace/scratch/75e25ce12098/portfolio`, then open the returned URL.

Beyond Dimensions loads its Three.js scene on demand and supports horizontal touch drag. Browsers without WebGL 2 use static stage illustrations in both themes. The current résumé and the public credentials section contain Hardwired, Prime AI/ML, and Emertxe. Keep participation-only originals outside `public/`.
