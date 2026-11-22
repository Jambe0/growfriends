# GrowFriends Design Direction & Rationale (`DESIGN.md`)

**Design Read:** Student campus item-sharing platform for Indonesian university students, in a warm illustrated botanical-paper editorial style, dial `ENERGY 2 / RHYTHM 3 / MOTION 1`.

---

## 1. Dials & Identity Motif

- **Dial:** `ENERGY 2 / RHYTHM 3 / MOTION 1`
- **Identity Motif:** **Warm Illustrated Campus Stationery**.
  - Custom flat-editorial print illustrations drawn in one consistent palette (warm cream `#FAFBF8`, soft sage `#DCEADE`, forest green `#2B6244`, terracotta `#B3531B`, deep pine ink `#1E2E25`) lead the opening experience and auth screens so users grasp the product visually without reading walls of text.
- **One Deliberate Accent:** Warm terracotta (`#B3531B` / `#FDF4EC`) reserved for community help actions (*Papan Kebutuhan* and *Saya Bisa Membantu*).

---

## 2. One-Line Rationale for Every Major Decision (R-31)

| Decision Area | Choice | One-Line Reason |
|---|---|---|
| **Typography** | `Bricolage Grotesque` (headings) + `DM Sans` (body/UI), zero decorative monospace eyebrows | Replaces default AI fonts (`Inter` + uppercase monospace labels) with a warm, readable neo-grotesque and humanist pairing suited to Indonesian student communities (R-06). |
| **Illustrations** | 5 handcrafted monochrome black-and-white editorial SVG line-art illustrations (`hero-sharing.svg`, `mode-borrowing.svg`, `mode-donation.svg`, `mode-exchange.svg`, `auth-campus.svg`) | Pure `#181A19` ink on warm paper eliminates generic AI-generated cartoon looks, renders crisp at any resolution, and depicts real campus items across both landing and auth pages (R-22). |
| **Color Palette** | Warm cream/paper `#FAFBF8` / `#F7F8F5`, Soft Sage `#DCEADE`, Forest Green `#2B6244`, Deep Pine `#1E2E25`, Terracotta `#B3531B` | Eliminates harsh dark-vs-white auth contrast while preserving WCAG AA contrast (>= 4.5:1) on every surface (R-25, R-29). |
| **Theme** | Daytime warm paper light palette | Fits daytime campus coordination and blends seamlessly with the editorial illustrations (R-21). |
| **Button Architecture** | Tactile `rounded-lg` (8px) buttons with `1px` framing, forest `#2B6244`, terracotta `#B3531B`, and crisp outline variants | Separates primary sharing actions, community-help triggers, and secondary links without generic pill clutter (R-11, R-15). |
| **Layout Rhythm (`RHYTHM 3`)** | Visual split hero + 3 illustrated modes + category chips on `/`; calm sage-illustrated split on `/login` & `/register`; 8/4 workspace on `/home`; 3/9 filter rail on `/explore`; single-sheet rows on `/activity`, `/notifications`, `/admin` | Tailors each route's structure to its content density instead of repeating identical card templates (R-05, R-14). |
| **Logo Treatment** | Typographic wordmark `GrowFriends` in `Bricolage Grotesque` | Keeps branding distinct and uncluttered without unconfirmed decorative icon boxes (R-23). |
| **Blur & Elevation** | Flat `1px` borders on surfaces; `backdrop-blur-[2px]` used only on `DialogOverlay` | Stays within the 1-element blur cap and keeps navigation crisp (R-10, R-12). |
| **Icons (`lucide-react`)** | Required by project specification; used functionally beside labels or with `aria-label` | Supports quick scanning of categories, actions, and statuses without decorative AI glyphs (R-04). |
