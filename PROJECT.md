# Arte del Lusso — project status

Prototype website for Arte del Lusso (curtains, blinds, outdoor shading, carpets; showrooms in San Pedro de Alcántara, Marbella). Static Vite site with GSAP/Lenis/Barba; see `README.md` for setup. Creative rules: `CREATIVE.md`. Agent rules: `PROJECT_INSTRUCTIONS.md`.

## Current phase and next action
- **Phase 4 — Creative evolution** (Fantasive Project Standard v2.1). Phases 1–2 done (Lenval principles reference, runnable prototype); phase 3 rules were implicit and are now recorded in `CREATIVE.md`.
- **Next action:** creative director runs the Safari device pass (iPad / Mac / iPhone checklist at the end of `qa/reports/2026-10-23-fixes.md`) and reports per item. Then: `npm run qa` (light) → creative-lock decision.

## Confirmed decisions (creative director, Oct 2026)
- Content/structure from the client handoff document; English UI copy; home copy revised per CD review (hero “Your space, in a new light.”).
- Palette indigo `#2e2c47` + teal `#62c4ca`; client logo mark vectorised from supplied PNG.
- Hero text left, shaded hero media; header auto-hides; preloader thumbnail grows into hero.
- Stacked project cards with dwell and soft dimming (GSAP pin); larger titles; stronger bottom fade.
- Plain light sections for showrooms and final CTA; FAQ; two showrooms with own pages (Google Maps embed, Call/WhatsApp/Directions).
- Projects page: clean staggered grid (bbf-inspired). Booking: 5-step wizard (Square-inspired).
- Footer wordmark removed; wider side gutter.
- **Light theme only** (CD, 2026-10-26). Switcher removed; dark CSS kept but unused.

- Solution page and project page layouts are **on hold for client review** (CD, 2026-12-29). Once approved they become the official templates; no further category or project pages until then.

- “For professionals” opens partners.artedellusso.es directly (CD, 2026-12-29); `/professionals` redirects there and `professionals.html` is no longer linked.
- Current site audit and gaps: `docs/content-audit.md`.

- Languages: English and Spanish certain, Russian to be confirmed (CD, 2026-12-29). CMS: Sanity, after layout approval. The whole blog must be migrated.
- Team: 4 cards on About (`content/team.json`), one page per person from `person.html` + `content/team/<slug>.json`. Only Svetlana for now; names, roles and photos of the other three are needed from the client.
- Media rights: Svetlana confirmed to the CD that all project clients agreed to the photos and videos, which were made for portfolio and public use. ARTE’s own project photos and videos (website, partner site, Instagram, YouTube) may be used on the site. This does not cover manufacturer images (`*-supplier-temp.jpg`). Original files are still needed: Instagram cannot be downloaded without login.
- Films: six from ARTE’s YouTube channel (`content/films.json`), loaded only on play. The cookies policy must mention YouTube before launch.
- Figures on the About page: 10+ years, 100+ projects (CD; placeholder until the client confirms). Not used: 500+, 5 stars.
- Blog, legal texts and images are imported by `tools/import-content.py` into `content/blog/{en,es}` and `content/legal` (60 English, 55 Spanish articles; word-for-word check passed). English is published at `journal-<slug>.html`; Spanish waits for the Spanish site.
- **The preview is hidden from search engines** (`X-Robots-Tag: noindex` in `vercel.json`): remove at launch, and make the old-address redirects permanent.

## Open questions and blockers
| Item | Owner | Next step |
|---|---|---|
| Final hero video and showroom reels | CD | Supply files; agent optimises/replaces `public/video/*` |
| Copy approval incl. first FAQ answer (temporary treatments) | CD + client | Confirm or replace |
| Showroom addresses, hours, phones | Client | Confirm (taken from artedellusso.es/contacts) |
| Consultation durations, specialists, real availability, form backend | Client | Define before integration |
| Carpets & rugs destination page | CD | Decide (currently links to booking) |
| Solutions page: category pages for blinds & screens, carpets & rugs, wallcoverings | CD | Until they exist, entries open the booking form with that interest preselected (`content/solutions.json`) |
| Solutions page temporary images | CD + client | `img/solutions/*-supplier-temp.jpg` are manufacturer images from artedellusso.es (blinds, wallcoverings); replace with ARTE photography. Pergolas/outdoor screens have no imagery yet (text entries) |
| Solutions page copy: motorisation note | CD + client | Confirm “Motorisation can be added to many awnings, screens and blinds” |
| Curtains page facts (FAQ + imagery) | Client | Each FAQ entry in `content/curtains.json` has a `confirm` note (measuring/installation charges, lead times, motorised systems, limits, care services, aftersales terms); plus the `confirm` list at the end of that file |
| Curtain brochures / catalogues | Client | Not published yet; page links to the partner site and a professional enquiry instead of downloads |
| Villa Albinoni page | Client | Architect and interior designer names (shown as “To be confirmed”); real reels to replace the two labelled samples; whether `img/albinoni.jpg` (hero, home, projects, curtains) shows this villa — it is not among the client’s photos of the project |
| Project carousels on solution pages (built for 15–20 projects each) | Client + CD | Approve naming the projects and designers (`confirm` in `content/projects.json`); only Villa Albinoni has its own page, the rest open the photo full screen until theirs exist |
| Blog | SEO agency / client | Search Console access; the 5 articles without Spanish; one article links to a Google Drive folder; topics were assigned by us |
| Legal pages | Client’s lawyer | Texts copied unchanged from the current site; must be updated for the new forms, cookies and CMS |
| Outdoor page facts and imagery | Client | FAQ `confirm` notes in `content/outdoor.json` (survey/installation charges, motorisation and wind guidance, approvals wording, lead times, maintenance, aftersales); name the villa in the awning footage; pergola and outdoor-screen photography (entries are text-only until then) |

## Prototype reality
- Booking form sends nothing; calendar slots are deterministic sample availability; `.ics` download works locally.
- Reels and hero video are cut from client footage as placeholders; showroom media marked “sample clip”.
- Contact data from client site, unconfirmed. Google Maps embed is live third-party content.
- WebKit/iOS Safari not verified by automation in this environment (see QA).

## First public preview (retroactive record)
- Public Vercel preview (`arte-woad.vercel.app`) and an earlier private Claude artifact existed before this record. Public build at time of recording: commit `d2792bc` and later.
- Originality: code written for this project; no Lenval assets/copy/fonts. Fonts: Newsreader, Inter Tight (OFL). Logo, photos, videos and copy: client sources (artedellusso.es, partners.artedellusso.es, Sanity CDN, client handoff document) — use confirmed by the user in chat, not by written client permission.
- Access control: none (public, unlisted URL).
- **Outstanding:** human publishing approval is not recorded (media rights for ARTE’s own project material are confirmed, see decisions). Owner: creative director.

## Baseline and evidence
- Creative lock: not yet approved (see `CREATIVE.md`).
- QA 2026-10-23 (Chromium only; WebKit unavailable here): D1 Prev/Next, D2 reduced motion, D3 cookie-banner overlap fixed and verified. Full `npm run qa` 748 s, 98 pass / 4 expected-fail (D3, before its fix) / 7 skip; after D3: overlaps + consent 16/16 (light), 8/8 (dark); `npm run qa:quick` 106 s, 19 pass / 2 skip. Open: Safari device pass, theme switch covers the hero label on the phone (temporary), dark theme full run. Reports: `qa/reports/2026-10-23.md`, `qa/reports/2026-10-23-fixes.md`. Candidate learnings: fantasive-knowledge PR #4.

## Session handoff
Last meaningful change: project page rebuilt around a photo/reel carousel (2026-12-29); facts and photos from partners.artedellusso.es/en/projects/villa-albinoni, which also confirms ARTE curtains in Villa in La Quinta and Montemayor and lists further projects (Zarina, Villa Padierna, Janis Peide, Markilux outdoor and others). Resume from the open-items table above.
