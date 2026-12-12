# Portfolio V2 progress

## Stage A

The existing checkout in `portfolio/` uses Next.js App Router components, React, Vinext/Vite, and a Cloudflare Worker for the ChatGPT Site. Its hero uses a WebP illustration, SVG, and CSS animation. The inspected source has no Three.js, WebGL scene, or earlier GitHub discovery implementation. The hero's existing artwork and effects were preserved.

- Updated the profile, availability, LinkedIn links, and Person metadata. Education now shows only Techno Main Salt Lake, MAKAUT. Set `education.cgpa` to `null` in `lib/portfolio.ts` to hide it. Removed the Achievements section and its navigation entry. Certification entries display only when marked verified.
- Kept RepSense and SnapClass, and replaced T5 with Expense Budget AI. Its public GitHub repo, documented stack, and Streamlit demo were verified. The featured list and exclusions live in `lib/portfolio.ts`. AttendIQ and `AI-Text-Summarizer` are excluded even when tagged. To restore T5 through discovery, remove its exclusion and add the `portfolio` topic on GitHub. Repo topics and source repositories were left alone.
- The old form wrote to D1. The local site now has a mailto link, Copy Email, GitHub, and LinkedIn. The footer also links to GitHub. The existing résumé PDF still downloads and matches its original Git blob.
- Added the supplied LinkedIn portrait to About and the supplied RepSense, SnapClass, and Expense Budget AI screenshots to their featured cards. The images are lazy-loaded, have descriptive alt text, and keep their original proportions. Paths are configured in `lib/portfolio.ts`. All four Stage A assets are present.

## GitHub discovery

The server lists the configured account's public owned repositories through the official GitHub REST API, then checks the `portfolio` topic and repository eligibility. It paginates, deduplicates by repository name, and validates optional root `portfolio.json` files. Raster paths resolve against each repository's default branch. Ordering uses explicit order, featured status, update time, and a stable tiebreaker. The three verified featured entries remain visible without the topic.

The Next.js Data Cache revalidates the last successful snapshot on demand with a 900-second interval. A failed refresh throws so a supported persistent cache can retain the previous snapshot. A cold failure displays the verified featured entries and a status message. The managed Worker preview exercised this fallback. The Node runtime successfully fetched the actual GitHub list. The account returned zero eligible tagged projects during that check. A tagged repository appearing after hosted revalidation remains to be verified on the eventual Vercel deployment.

See `.env.example`. The optional token is server-side and used for the public repository list. The optional Contents API requests use anonymous access. README and language-breakdown requests are omitted.

## Checks

- Passed `npm run lint`, `npm run typecheck`, `npm run build`, native `next build`, and `git diff --check`.
- Mocked REST checks passed for repository eligibility, AttendIQ and T5 exclusions, pagination, deduplication, ordering, custom default branches, missing and invalid metadata, empty results, timeout, rate limiting, and API failure.
- Browser preview showed the three updated cards, corrected education, and résumé link. The Copy Email action showed its accessible confirmation. The Expense Budget AI Streamlit URL returned HTTP 200. A follow-up preview confirmed all four supplied images loaded and the project screenshots used uncropped framing.

## Stage B

- Applied the graphite and warm-paper palettes with coral accents, Fontshare's Clash Grotesk and Satoshi with local/system fallbacks, and editorial layouts throughout. The navigation theme button uses the system setting initially and saves explicit selections before subsequent paints.
- Added a client-loaded Three.js hero with braided chrome geometry, generated reflections, neural nodes and links, particles, and orbital paths. Motion follows pointer position and scroll, pauses off-screen or when the page is hidden, and respects reduced-motion preferences. Theme changes reuse the current scene. The original neural illustration provides the fallback.
- Framed the supplied portrait and the three real screenshots without cropping. The project grid has two columns on desktop and one on narrow screens, and still renders the dynamic GitHub results. Project links and technology tags stay visible independently of hover.
- Kept the HTML skill filters and added interactive orbit labels, simplified the single college education section, and added a learning roadmap. Contact retains email, clipboard, GitHub, and LinkedIn actions. The footer includes navigation and a dynamic copyright year.
- Preview checks confirmed the theme control and persistence, portrait and uncropped screenshots, skill filters, project link destinations, and clipboard feedback. The 390px and 360px phone frames showed no horizontal overflow and the mobile menu and theme control worked. All supplied assets are present.
- `npm run lint`, `npm run typecheck`, `npm run build`, and `git diff --check` passed. Vite flagged the lazy 3D chunk at roughly 564 kB minified before compression.
- The managed Chrome environment could not create a WebGL context. The illustrated fallback rendered successfully. Live chrome appearance, frame rate, and GPU-specific behavior still need a WebGL-capable browser. GitHub discovery logic and exclusions were kept. The managed preview continued to use featured-project fallback after its outbound GitHub request failed.

## Stage C

- Kept the editorial design, genuine portrait and screenshots, dark/light theme, corrected education, contact actions, and GitHub discovery. No supplied assets are pending.
- Added visible keyboard focus on mobile navigation targets, Escape focus restoration, larger touch controls, forced-colors support, and image rendering that does not depend on client hydration. Browser checks at 1600, 1366, 768, 390, and 360 pixels found no horizontal overflow. Project columns switched at the mobile breakpoint. Keyboard navigation, theme changes and persistence, and click-to-copy feedback were verified.
- The 3D scene checks for WebGL 2 before downloading Three.js and starts only once visible. Smaller screens use lighter geometry and fewer particles. Sustained slow rendering lowers drawing resolution and particle count. The scene pauses out of view and releases its GPU resources when removed. The managed browser still has WebGL disabled. The illustration fallback was verified. Live reflections, context restoration, and GPU performance remain unmeasured.
- Added sitemap, robots, social metadata, and escaped project JSON-LD alongside existing Person data. Vercel builds use the configured HTTPS canonical origin or Vercel’s system production URL. Preview deployments are marked noindex. The native Next.js build returns restrictive framing, MIME, permissions, and referrer settings.
- Bounded GitHub synchronization time and pagination while retaining filtering, default-branch images, and the 900-second cache policy. Native Next production returned the featured projects and completed live GitHub discovery with the workspace proxy enabled. The final audit below adds a local production-mode cache test. A live Vercel verification still requires a deployment.
- Patched Next.js, React, the RSC development tooling, Vite, Zod, and compatible dependencies. Production dependency audit reported zero advisories. The full audit reported 13 development/tooling advisories, including four high and zero critical. Remaining high findings are in the existing Vinext and Cloudflare tooling dependency chain. Native Vercel builds use Next.js directly.
- Passed lint, TypeScript, seven automated tests, native Next production build, Vinext build, lockfile install dry run, and `git diff --check`. The native local production server returned 200 for the page, robots, sitemap, favicon, supplied assets, and résumé, and 404 for the removed contact endpoint. The Vinext build warns about its lazy 3D chunk size and future Vite config-loader conventions.

The local checkout contains the completed Stage A–C work. The [README](README.md) documents startup, project publishing, and manual Vercel deployment. The existing public site continues to serve its previous release.


## Final pre-deployment audit

**READY for manual Vercel deployment.** This audit did not deploy, push, or change any external account.

- Fixed the missing SkyGuard-AI exclusion. The actual SkyGuard-AI repository and the short SkyGuard spelling join AttendIQ and T5 in the exclusion list, even when tagged. RepSense, SnapClass, and Expense Budget AI remain featured. The Expense Budget AI URL appears in its GitHub README, and its Streamlit shell returned HTTP 200, as did the RepSense and SnapClass demo shells. Inside each third-party application, authenticated and interactive features were outside this audit. LinkedIn returned 999 to the automated request. The configured profile destination matches the supplied URL.
- Browser preview at 1440, 768, and 360 pixels showed no horizontal overflow and the project grid switched from two columns to one on mobile. Verified the editorial hero fallback, section navigation, keyboard menu and Escape focus, saved theme after reload, pause control, all four uncropped images, and copy-email feedback. The logs showed the managed preview’s GitHub timeout and browser-extension messages. No application hydration error was observed. This browser lacks WebGL, so live 3D, frame rate, and context recovery could not be measured. Reduced-motion handling was inspected in CSS and JavaScript, without an OS-level emulation run.
- Native Next.js production returned HTTP 200 for home, robots, sitemap, favicon, image assets, and the résumé. The former contact endpoint returned 404 and the mailto alternative is present. HTML checks confirmed canonical, Open Graph and Twitter metadata, Person and project JSON-LD, and security headers. School and achievements sections are absent from the site. The existing supplied résumé PDF still has its older school, T5, and certification entries and was left as supplied.
- The native production server successfully fetched GitHub with the workspace proxy enabled. A separate native production run with a mocked API and a simulated 900-second cache expiry showed that a new eligible repository replaced the old cached one without a rebuild or restart. The same run verified fresh-cache reuse, exclusion of tagged repositories, and stale successful content through mocked 429 and 503 failures. A sentinel GitHub token was absent from page HTML. Hosted cache behavior with a real tagged repository still needs an after-deployment check.
- Lint, TypeScript, 7 automated tests, native production build, and `git diff --check` passed. The production dependency audit found zero advisories. The prior full audit recorded 13 development-tooling advisories with zero critical. The working tree and ignore rules were checked for local secrets and common generated paths.

## Achievements & Credentials

- Added five credentials from the supplied originals between Education and Contact. The Hardwired INFOTSAV’25 finalist entry spans the grid. Labels distinguish achievements, course certifications, internships, and participation.
- Added a browser-native certificate dialog with keyboard dismissal and focus restoration, lightweight previews loaded on demand, and links to the full originals. The centralized configuration is in `lib/credentials.ts`, and the README covers adding future credentials.
- Lint, type checking, all 7 existing tests, the native production build, and `git diff --check` passed. The local production server returned HTTP 200 for all eight certificate files with the expected MIME types, and all five originals matched the uploads byte for byte. Interactive browser testing was blocked because the local Chromium executable was unavailable.
- Local changes only. GitHub push and deployment are on hold.

## Final portfolio refinement

- Preserved the pre-refinement release on local branch `backup/pre-final-refinement`.
- Replaced the navbar mark with `<aman />` and the knot with a four-stage Three.js data visualization, reusing lazy WebGL detection, reduced-motion behavior and renderer lifecycle. Removed Learning Journey. Preserved the five credentials and the existing featured projects and discovery implementation.
- Replaced the résumé with the original no-phone PDF byte for byte. Its five linked Drive certificates are restricted to their owner. The portfolio’s local certificate dialogs and originals work independently of Drive access.
- Added the contact form and server route with fixed recipient, validation, spam filtering, distributed limits, provider idempotency, and provider-confirmed acceptance. README and `.env.example` document Resend and Upstash. Live sending needs real configuration and inbox verification.
- Lint, TypeScript, all 10 automated tests, and the native Next production build passed. Desktop preview confirmed the wordmark, static hero and stage controls, theme toggle, five certificate dialogs, résumé download, three featured projects, and the form’s missing-configuration message. Live WebGL, mobile browser behavior, inbox delivery, and hosted GitHub refresh remain unverified.
- Local review only. Push and deployment are pending approval. The contact form is not production-ready until provider settings and delivery are verified.

## V4 editorial review

- Confirmed in the browser that the public ChatGPT Site still serves the older release with APB branding, the sculpture fallback and no direct contact form. The checkout already contained the new components, and its managed preview was stopped at the start of the review. Restarted the correct local checkout. Repaired the missing canvas layout rules so the WebGL mount has a measurable render area.
- Used Dennis Snellenberg’s oversized editorial typography and open composition as a reference for the new hero layout. Lusion’s visual-content hierarchy informed the large media framing, although its browser preloader prevented full inspection of its interactive presentation. Produced original theme-specific artwork for the no-WebGL path, alternating project spreads with the original screenshots, grouped skill listings, and a more spacious contact form.
- Removed Kharagpur and Techstorm from the visible credentials and from the public asset directory. Archived the originals and preview privately. The finalist still spans the credential grid. Before a future public GitHub push, prepare a history that excludes the retired PDF and images, which remain in the recoverable local commits. The previously published release requires a new publication to remove its older public copies.
- Browser checks at desktop and 390 CSS pixels confirmed the wordmark, visual fallback, contact form, three certificate dialogs, SnapClass destination and résumé download. Verified light and dark themes, mobile navigation, an Insights stage interaction and the contact form’s missing-configuration message. Saved six actual screenshots. The browser could not display WebGL. No email was sent, and hosted GitHub refresh remains unverified. GitHub discovery tests and the featured fallback passed.
- Lint, TypeScript, 11 automated tests, the Next production build and HTTP smoke checks passed. The served résumé matched the upload byte for byte. Both fallback assets served, the five retired or temporary routes returned 404, and the new SnapClass landing page returned HTTP 200.
- Local review at http://127.0.0.1:4173/. Waiting for approval before any push or deployment. Real contact delivery needs configured Resend and Upstash services and a successful inbox test.
