# Fellowsheap design guide

The reference for anyone (person or AI) changing the UI. Follow it unless the product owner asks for something different, and update this file when a rule changes.

Fellowsheap is a fundraising site for college students' everyday needs. The look is calm, flat and monochrome, with one accent color reserved for money. It is a website that feels like a native phone app.

---

## Public homepage (route `/` only)

Use the app's monochrome palette, Switzer type, Sunshiney wordmark, 46px rounded controls and Hugeicons. Preserve the approved supporter-first marketing layout: simple header without a hamburger, two-column hero using Hero04, with two attributed campus photos and no email field, full-width editorial sections with headings above content and no separator lines, expandable FAQs, quiet closing CTA and compact footer. Keep text at the full available width within the existing page margins; at desktop widths (1024px and above), containers span the viewport without a maximum width; the hero keeps its two-column photo layout on desktop and uses the full available text column. On mobile, stack content without changing its order. Retain functional control borders. All homepage non-heading text, including descriptions, navigation, step numbers, FAQ questions and answers, CTA labels, inputs, feedback, consent and footer credits, is 16px at all breakpoints. Headings and the wordmark retain their existing sizes. The Why Fellowsheap section has an explicit 12px regular-weight label above its heading. All homepage text uses the same near-black forest token (#161616), including descriptions, labels, placeholders and feedback; filled black buttons retain white text for contrast. The restored content follows eight sections: header, hero, Why Fellowsheap, Features (Campaigns, Messages, Profiles, written for visitors), How it works (separate student and donor journeys), FAQs, student recruitment CTA, footer. No feature cards, promotional panels, fabricated campaigns or live donation claims. The borderless header links to Sign in (Open app for signed-in users). The hero has one Get early access button linking to the launch signup below the closing student CTA, without a secondary link or donation-status note. The supporter launch signup is retained below the closing student CTA. Hero04 lives in components/ui/hero-04.tsx; supporting components in components/ui/hero-04-utils; shared style tokens remain in app/globals.css and tailwind.config.ts. The components/ui directory is the shadcn-compatible location for new reusable primitives; the existing components/ui.tsx remains unchanged. Desktop app layouts also span the viewport from 1024px; payment behavior and global color/type tokens remain unchanged.

## 1. Principles

1. **Monochrome first.** White page, near-black text, light gray lines. Color only carries meaning (money, status, unread).
2. **Flat.** No shadows, no blur, no gradients on UI chrome. Separate things with 1px borders, not fills.
3. **Borders over fills.** Secondary controls are outlined, never gray-filled. Only primary buttons and selected filter pills are filled (black). Navigation tabs are text on a shared gray underline with a black selected segment.
4. **Plain words.** Sentence case, active voice, name things the way a student or donor would. Buttons say what happens ("Submit campaign", "Save and exit").
5. **Calm motion.** Short (150–600ms), ease-out, one moment at a time. Everything respects reduced motion.
6. **Signed-out people never see private features** (Settings, Notifications, Messages, Bookmarks, Donations, Report/Block, bookmark actions).

---

## 2. Tokens

Defined in `tailwind.config.ts` and `app/globals.css`.

### Color

| Token | Value | Use |
|---|---|---|
| `cream` | `#FFFFFF` | Page and surface background (yes, "cream" is white) |
| `forest` | `#161616` | Primary text, icons, primary buttons, selected pills |
| `charcoal-60` | `rgba(26,26,26,.7)` | Secondary text, hints, meta lines, placeholders |
| `line` | `#DCDCDC` | Every border and separator |
| `money` | `#1F8A4C` | **Money and progress only**: amounts raised, progress fill, "Goal reached", thank-you check, "since your last visit" card |
| `money-50` | `#E8F5EC` | Reserved light tint for money (not used yet) |
| `status-live` | `#1F8A4C` | Live status pill |
| `status-review` | `#B26B00` | In review status pill |
| `status-changes` | `#D92D20` | Needs changes status pill |
| `status-closed` | `#8A8A8A` | Closed status pill |
| `alert` | `#E5484D` | Unread dots and unread counts only |
| `#D92D20` (inline) | | Destructive text: Delete, Sign out, Close campaign, inline errors |

Rules:
- The **Donate button stays black**. Do not color primary buttons.
- Never use `money` for anything that isn't money or progress.
- Status color always comes with the status in words. Color is never the only signal.

### Type

Font: **Switzer** (body and headings). Logo only: **Sunshiney** (Google Fonts).

| Class | Size / line | Use |
|---|---|---|
| `text-largetitle` | 35/42 semibold | Page titles ("Donate", "Notifications") |
| `text-title1` | 28/34 | Big moments (Thank you). Campaign title uses 28px semibold |
| `text-title2` | 22/28 semibold | Step titles in the campaign form ("Before you start") |
| `text-title3` | 18/24 semibold | Section headings, form questions |
| `text-headline` | 18/24 semibold | Emphasized labels |
| `text-body` | 16/24 | Default text, controls |
| `text-xs` | 12/16 regular | Campaign category labels |
| `text-subhead` | 16/24 | Secondary text, descriptions |
| `text-footnote` | 16/24 | Hints, meta, pills |
| `text-caption` | 16/24 | Timestamps, tiny labels |

- Controls (buttons, pills, inputs) use **regular** weight. Content (titles, names, amounts) uses **semibold (600)**.
- Semibold (600) is the maximum text weight throughout the site. Legacy bold, extrabold and black utility classes resolve to 600. Rich-text bold emphasis remains semantically intact and renders as semibold.
- Use `tabular-nums` on numbers that animate or change.
- No all-caps labels, no eyebrows above headings.

### Spacing and shape

| Thing | Value |
|---|---|
| Page side padding | 16px (`px-4`) |
| Space under the header | 30px |
| Between page sections | 28px (`mt-7`) |
| Between cards in a list | 10px (`gap-[10px]`) |
| Card radius / padding | 20px / 16px (`rounded-[20px] p-4`) |
| Images inside cards | 14px radius |
| Controls (buttons, inputs, pills, selects) | 46px tall, fully round |
| Small in-card buttons | 38px tall |
| Icons | Hugeicons, 24px, stroke 1.7 (`components/hi.tsx`) |

### Layout

**Phones and tablets (under 1024px):** the app column, 430px wide (760px from 768px). Phone layouts must not change when desktop work is done.

**Desktop (1024px+):** a full-width header, then content in one of these widths. Shell picks the width from the route (`pageWidth()` in `components/shell.tsx`; the classes are in `globals.css`).

| Class | Max width | Pages | Layout |
|---|---|---|---|
| `page-wide` | 1200px content | Donate, Bookmarks, Donations, public profiles | Grids: 3 columns at 1024px, 4 at 1280px+. Cards show the photo on top with the info below |
| `page-split` | 1200px | Campaign page, Fundraise | Main column plus a 360px right column that stays in view (`lg:sticky lg:top-6`) |
| `page-pane` | 1200px | Messages, Settings, Admin | Two panes: list on the left (380–400px), detail on the right. A placeholder fills the right pane when nothing is chosen |
| `page-form` | 960px column | Campaign form | Step list on the left (220px), the current step's fields in a 640px column |
| `page-narrow` | 680px column | Notifications, FAQs, legal, sign-in and the rest | Single reading column |

- Every page starts at the header's left edge. `page-form` and `page-narrow` keep the 1200px container and only cap each direct child (`.page-narrow > *`), so their content is left-aligned, never centered. To let one block run wider (like the legal contents list), give it `lg:!max-w-none`.

- The header content lines up with the wide, split and pane edges. Header links on desktop: Donate, Fundraise, Messages. The menu icon opens a dropdown under it.
- Campaign page on desktop: a big 4:3 photo with a row of square thumbnails underneath (the swipe carousel stays on phones). The student card, funding box and Donate / Message / ⋯ buttons sit in the right column.
- Campaign page on desktop: category and title come first, above the photos. A campaign with no photo gets a 2:1 gradient, not 4:3. Under the buttons, the right column holds the trust note and Share.
- Campaign page on phones: once the funding box scrolls off, a slim bar slides up from the bottom with the amount raised and Donate. Not shown on your own or closed campaigns.
- Public profile on desktop: a header band (photo, name, bio, counts, buttons) with a border under it, then campaigns as a 3–4 column card grid.
- Legal pages on desktop: a Contents list in a 240px column on the right that stays in view.
- Never stretch a control or text block to the full window. If something looks too wide, it belongs in a grid or a narrower width.
- When one block of content has to sit in a different place on phones and desktop, render it twice: once with `lg:hidden` where it goes on phones, once with `hidden lg:block` where it goes on desktop. Both copies come from one shared JSX variable (see the campaign and Fundraise pages).
- Sheets: bottom sheets on phones, centered 480px dialogs on desktop (`.sheet-panel`). The menu uses `desktopMenu` and becomes a dropdown.

---

## 3. Components

Shared pieces live in `components/`. Use them instead of rebuilding.

### Buttons (`Button` in `components/ui.tsx`)
- **Primary** (`variant="filled"`, default): black fill, white text. One per view where possible.
- **Secondary** (`variant="tinted"`): white with `line` border.
- Settings section labels (`Group header`) are 15px semibold black, not small gray.
- **Disabled** never fades the whole button. Filled becomes a light gray fill (`cream-200`) with muted text; outlined keeps its border with muted text. Don't add `opacity` to disabled buttons.
- A page action like Save sits in the title row, right of the title (`NavBar right`), as a filled pill. No floating text buttons above the title.
- Destructive actions: plain text button in `#D92D20`, no fill.
- Side-by-side pairs (Back / Continue) split the width equally.

### Pills and tabs
- Unselected: `border-line`, black text.
- Selected: black fill, white text.
- **Campaign form step tabs** are the exception: selected = light gray fill (`bg-line`), completed = black fill with a drawn checkmark, others = outline. No numbers.

### Inputs and selects
- 46px, fully round, `border-line`, placeholder in `charcoal-60`.
- Selects use `appearance-none` with a `ChevronDown` icon on the right.
- Eye icon sits inside password fields.
- Every control needs an accessible name: a visible label linked with `aria-labelledby`, or `aria-label`.

### Cards
- **Campaign card** (`CampaignCard`): bordered card. Phones: square photo (113px) on the left; category, title (2 lines max), name · location, and "**$raised** of $goal" on the right. From `sm` up the photo goes full width with the info underneath. No progress bar, no supporter count, no bookmark button.
- **Campaign row** (`CampaignRow`): compact version for lists (Bookmarks, profiles, Fundraise), with an optional right-side element like `StatusPill`.
- **Shelf tile** (Donate page sections): 180px wide on mobile/tablet, square photo, title, amount. From 1024px, shelves use four equal-width columns with wrapping rows.
- Other cards: `rounded-[20px] border border-line p-4`, white.

### Status pill (`StatusPill`)
Outlined pill in the status color: Draft, In review, Live, Needs changes, Closed.

### Sheets (`Sheet` in `components/ui.tsx`)
- Bottom sheet, white, 20px top corners, drag handle. Detents: `large`, `medium`, `auto` (fits content).
- Moves focus inside, traps Tab, closes on Escape, returns focus to the opener, locks page scroll.
- Uses a native modal dialog so covered content is inert. Nested sheets keep focus and scroll locked until the last sheet closes.
- Use for menus, Donate, Report, Verify, Thank you. The main menu uses a 380px right-side drawer on desktop and a bottom sheet on mobile; other sheets stay 430px wide.

### Empty states (`Empty`)
Left-aligned title, one line of text, an optional secondary button. **No icons.**

### Loading (`Skeleton`)
Gray `#F1F1F1` blocks with a soft pulse, shaped like the content they replace. Never show "Loading…" text on its own.

### Toasts
Black pill near the bottom. It slides up, then fades out. One short sentence. Never use a toast for something the person must act on.
While a sheet is open, the toast renders inside the topmost native dialog so feedback stays visible above the backdrop. It moves back to the parent sheet or page when that sheet closes.

### Avatars and photo fallbacks
When a person, campaign or donation has no photo, `toneOf(id)` in `components/ui.tsx` picks one of 14 hand-picked color pairs (ember, cherry, berry, violet, indigo, ocean, lagoon, mint, olive, caramel, sunset, slate, fern, orchid), stable per id. The pairs span warm and cool so a grid doesn't look all purple. Initials and icons on it are always white, so every pair stays dark enough for white text; check that before adding a new pair. Anonymous donors get their own gradient, keyed by the donation id. Don't add gray placeholder squares.

### Photos
- Campaign photos are always shown **square**, cropped using the student's chosen position (`#p=x,y` in the URL; read with `posStyle()` from `lib/photo.ts`).
- Campaign page carousel: one row, the next photo peeks in, 10px gap, the middle photos snap to center, dots below.
- Campaign form: one column, with "Reposition", "Set as cover" and "Delete" under each photo.
- Photos fade in on load (`FadeImg` or the `.img-fade` class).

### Rich text story
Edited with `RichEditor` (Tiptap) and shown with `Story` (sanitized with DOMPurify; only YouTube embeds are allowed). Styles live under `.story` in `globals.css`.

### Separators
Campaign page sections (Story, Updates, Supporters) are separated by a 1px `line` top border.

---

## 4. Motion

Utilities are in `components/motion.tsx` and the keyframes in `globals.css`.

| Moment | How |
|---|---|
| Raised amount on campaign page | `useCountUp` from the value this browser saw last time |
| Donate total | Counts up when the amount or tip changes (300ms) |
| Thank-you check | `CheckDraw`, the stroke draws in |
| Form step completed | `CheckDraw` in the tab |
| Goal reached (student, first time) | `Confetti`, one 1.4s burst |
| Bookmark | Heart pops (`animate-pop`) and fills |
| Follow / Following | Color eases (`transition-colors duration-300 ease-ios`) |
| Toast | `animate-toast` slides up |
| Sheets | `animate-sheet` slides up, backdrop fades |
| Photos | Fade in when loaded |
| Progress fill | Width eases over 700ms |
| Pull to refresh | `PullToRefresh` on Donate, Notifications, Messages |

Rules:
- Easing: `ease-ios` = `cubic-bezier(.32,.72,0,1)`. Durations 150–600ms, confetti excepted.
- Nothing loops except skeleton pulses.
- Animate only in response to something (an action, a change, a load). No decorative entrance animations on page sections.
- `prefers-reduced-motion` turns all animation off (handled globally in `globals.css`; `Confetti` renders nothing).

---

## 5. Pages at a glance

| Page | Notes |
|---|---|
| Donate (`/explore`) | Search plus a filter button (a dropdown panel with Sort and Category). With no search or filter and 4+ campaigns, shows "Almost there" and "New this week" shelves, then "All campaigns". The count only shows while searching or filtering. Campaign results and loading placeholders use one column on phones, two from 768px, and four from 1024px; browse shelves also show four per row on desktop. |
| Campaign (`/campaign/[id]`) | Photo carousel, status note if not live, category, title, student card, funding box (raised in `money`, progress, %, supporters, to go, last 24h, Goal reached), Donate / Message / more menu (Share, Bookmark, Report, Block), Story, Updates, Supporters. Link previews come from `layout.tsx`. |
| Thank you | Sheet after a confirmed donation: drawn check, amount, Share campaign, Done. |
| Fundraise (`/fundraise`) | Start a campaign, "since your last visit" card, All / Drafts / Published text tabs and payout setup. Drafts includes draft, pending-review and rejected campaigns; Published includes active and closed campaigns. No Supporters section. A student with no campaigns sees "What happens next": three numbered cards (Write it, We review it, It goes live). |
| Payouts (`/fundraise/payouts`) | Persistent link from Fundraise and Settings for verified students. Available and pending balances, recent bank payouts, Stripe's secure withdrawal/account tools and a Stripe dashboard fallback. Loading uses shaped skeletons. Preview balances are explicitly fictional; sandbox balances are labeled as test funds. |
| Campaign form (`/fundraise/edit`) | Tabs: Rules, About, Story, Photos, Preview. Rules are five bordered cards, each with a green check, a short bold rule and one line of detail. Questions as field titles. Drafts autosave. Preview has the two required checkboxes and Submit. |
| Notifications | Grouped Today / This week / Earlier. New items get a black border and an `alert` dot that stay for the whole visit, even though they're marked read when the page opens. |
| Bookmarks, Donations | Title plus one line saying what the page holds. Empty states point to Find campaigns. |
| Payouts | Preview and sandbox notes are one quiet footnote line, not a card. Balance card: Available and Pending side by side, then Bank and Payout schedule rows. |
| Messages | Inbox / Requests text tabs on the shared underline. |
| Conversation (`/messages/[id]`) | Header is a bordered card: avatar, name, then a status line (typing…, In this chat now with a green dot on the avatar, or @username) and ⋯. If the person has a live campaign, a small campaign card sits under it. Your messages are black bubbles with white text; theirs are white with a `line` border (max 82%, 520px on desktop). Day separators read Today, Yesterday, a weekday within a week, then a date. The time shows under the last bubble of each run; your latest message shows Sending…, Delivered or Seen with the time. Reactions (❤️ 👍 😂 🙏 😮 😢 🎉 🔥, one per person per message) sit as small bordered pills under the bubble; yours has a black border and tapping it removes it. Double-tap a bubble to ❤️; press and hold (right-click, or the smiley button on hover on desktop) for reactions, Copy and Unsend for everyone. Typing shows as three animated dots in a bubble. The message box is a bordered card with an emoji button, an auto-growing field and a send button that is outlined until there's text. A new conversation shows a left-aligned intro and three starter messages. Typing and "in this chat" use a Realtime channel per thread; nothing is stored. Reactions live in `thread_message_reactions`; Seen comes from `thread_messages.read_at`. |
| Campaign form, Photos and Preview | With no photos, the upload tile is full width (2:1 on desktop). Preview lists anything still missing as links back to the step that fixes it. |
| Sign in | Password sign-in plus an outlined Email me a sign-in code option using only the email field. Show an email code entry form and a 60-second resend cooldown. Signup confirms email with a code; password changes require a new email code in Settings. |
| 404 | Plain title, two buttons. |

---

## 6. Writing

- Sentence case everywhere. No exclamation marks in the UI.
- Errors say what happened and what to do: "You're offline. Reconnect and try the upload again."
- Keep an action's name the same through the flow: "Submit campaign" leads to "Submitted for review".
- Money: `$1,234` with no cents unless the amount has them (`dollars()` in `lib/categories.ts`).
- Donation confirmation stays pending until the server confirms payment. Keep a visible retry action and the checkout return context while pending; show Thank you only after confirmation. A fictional preview donation may demonstrate that confirmed state without charging money.
- Distinguish payment confirmation, funds pending settlement, available balance, and a bank payout on its way. Pending settlement cannot be withdrawn. A payout request does not mean the bank has received the money; arrival dates are estimates. Campaign goals are not a prerequisite for receiving available funds.
- Categories (in order): Childcare, Clothing, Food, Healthcare, Housing, Personal Care, School Supplies, Technology, Transportation, Tuition & Fees, Utilities, Other.

---

## 7. Accessibility checklist

- No focus rectangles or outlines anywhere (buttons, rows, sheets, close buttons). Only a text field's own border turns black while you type in it (`globals.css`).
- Sheets trap focus and restore it on close.
- Tap targets are at least 38px, usually 46px.
- Color is never the only signal (status pills have words, unread dots have `aria-label="Unread"`).
- Images have `alt` text; decorative ones use `alt=""`.

---

## 8. Before you ship a UI change

1. Uses the tokens above (no new grays, no new accent colors).
2. Uses shared components (`Button`, `Sheet`, `Empty`, `Skeleton`, `StatusPill`, `CampaignCard`).
3. Works at 320px, 390px and 1440px wide.
4. Works signed out (private features hidden).
5. Works with the keyboard and with reduced motion.
6. `npx tsc --noEmit` passes.

## Email code authentication

Email confirmation and email sign-in use six-digit codes, not action links. School verification is code-only. Password changes live at `/profile/password` under Settings and require email reauthentication. Emails have no logo or wordmark header and use system fonts; the subject and body still identify Fellowsheap. Code inputs support numeric keyboards, paste, one-time-code autofill, resend cooldowns and inline errors.

- Conversation: messages sit inside a rounded bordered card (20px) between the header card and the composer card; bubbles are fully rounded (no tail corner). No press-and-hold menu: each message has a vertical three-dot button.

- Landing page: no trust-card strip, no "Donations aren't open yet" / consent lines under the signup form, and no photo credit line in the footer.

- Type scale: regular text is 16px (body, callout, subhead, footnote, caption all 16/24); campaign categories use 12px. Every page title, including the campaign, profile and welcome pages, uses `text-largetitle`: 35px on phones, 45px from 768px up (iPad and desktop, rule in `globals.css`). Section titles stay 22px, sheet titles 20px.

- Landing features: "A better way to connect with and support students." with a 14px "Features" line above. Three alternating rows (`components/ui/feature-ui-row.tsx`): 28px name only (Campaigns, Messages, Profiles), 18px text, and a light-gray bordered panel holding an animated mock (campaign card with odometer and progress bar, a short chat with typing dots, reaction and Seen, a profile card that switches Follow to Following). Animations play once when scrolled into view and are skipped with reduced motion. No icons.

- How it works (landing): same layout as Features: 14px "How it works" line, heading, then two columns on iPad and desktop (stacked on phones), each: title ("For students", "For supporters"), the animated mock panel directly under the title, then the numbered 01 to 03 steps. Mocks (campaign checklist that ticks off and flips "In review" to "Live"; a donate card that picks $25, turns on anonymous and shows a thank-you). Sample person in all landing mocks: Nancy Jose (@nancy10).
- Profile details: Edit profile has School (College, Major, Degree, Year, Graduating), About you (City, State, Career aspirations, Interests as removable pills, up to 10) and Links (LinkedIn, Website, Portfolio; only http(s) links are saved or shown, opened in a new tab). The public profile shows an "About" section (bordered label/value card, Interests pills card, Links card) under the header; empty fields are hidden, and your own empty profile shows a link to add them. Stored on `profiles` (`major, degree, academic_year, grad_year, city, state, career, interests, links`) and returned by `my_account` and `public_profile`.

- Use cases (landing, after Features): heading "The many ways you can help.", then eight bordered 20px cards (280px wide, 320px from sm) in one row; the section pins to the screen and the row slides left as the page scrolls down, then the page continues. The row runs edge to edge (first card still lines up with the page margin): at the start the first card sits at the left page margin and at the end the last card sits at the right page margin; movement is smoothed with a spring (`components/ui/scroll-carousel.tsx`, motion useScroll); with reduced motion it is a swipeable row. The verify/review/Stripe note under How it works was removed.

- How it works and Use cases each have a 16px gray description (max 640px) under the heading. The Features rows (Campaigns, Messages, Profiles) have no section heading.

- Homepage descriptions (hero text, section descriptions, feature and use-case text, step text, FAQ answers, footer line) are 16px. Buttons, nav links, FAQ questions and form fields use 16px.

- "Why Fellowsheap?" label is 12px gray.

- Landing: the "Be among the first students" block is gone. Footer (top border): left column has the logo (34px), a one-line description, and "Get launch updates" with the email form; right side has three link groups (Fellowsheap, Support, Legal) with 14px gray headings and 16px links, 3 columns on sm+ and 2 on phones. Bottom bar (border-top, 14px gray): © 2026 Fellowsheap and "Made for college students".

- All navigation tabs use `components/tabs.tsx`: centered words in equal-width items, no pills or icons, a continuous 1px `line` underline with only the selected tab segment black. Arrow keys, Home and End move between local tabs; Settings uses native links with `aria-current`. Profiles have Campaigns / About; Settings has Account / Profile / Password / Notifications / Privacy across the top instead of the desktop sidebar. Campaign editor steps and Admin use the same text tabs. Narrow screens scroll the tab strip horizontally without widening the page.

## Visual change requirements

Follow the existing design system for every visual request and every element. Reuse existing components, tokens and patterns; do not introduce unrequested product elements or new designs. Tab items have equal widths, left-aligned words and no horizontal padding. Keep the shared gray underline and black selected segment. Do not repeat tab titles inside panels; Settings retains small text-subhead semibold headings. Group section headings align with the content edge without an extra left inset.

Profile detail subheadings such as Major, Degree, Location, Interests and link labels use muted `text-charcoal-60` at 16px regular weight (`text-subhead font-normal`), without bold or semibold. Section headings and body values retain their existing colors.

- Profile About uses plain, unboxed School / About you / Links groups matching Edit profile categories, with no card borders or inner padding. Detail labels and small headings use the existing 18px semibold headline style; values and helper text retain body styling. Public profiles show follower/following counts without a supported count. Settings moves Help and legal, Admin access, Sign out and Delete account into the Settings tab. Settings tab links use touch-action manipulation and release input focus when navigating to avoid unintended touch zoom/keyboard carryover; native form text remains at least 16px.

- Current typography: paragraphs, body values, helper text, tabs and regular controls are 16px; muted profile subheadings remain gray and regular at 16px. Campaign category labels on Donate cards, individual pages and previews use 12px (`text-xs font-normal`). Existing semibold headings retain their sizes. Native form inputs stay at least 16px to avoid mobile focus zoom. This supersedes earlier 18px body/minimum-size notes.

## Rent a College Student (pivot, Dec 2026)
- Product name "Rent a College Student"; logo text "racs" in Sunshiney everywhere the logo appears (header, landing, footer, welcome).
- Service catalog lives in `lib/services.ts` (14 categories plus Other, with subcategories). Categories are separate from delivery (in person/remote), pricing (hourly/fixed) and availability. Only subcategories with active providers should show in browse.
- Database: `services`, `service_bookings`, `service_reviews` plus `profiles.languages`; booking writes go through `request_booking`, `respond_booking`, `leave_review`. Old companionship-era `bookings`/`reviews` tables are untouched and unused.
- Landing copy is about hiring students; feature mocks show a service card (Book Nancy), a booking chat and a profile with Book; How it works is "For students" / "For clients".

### Marketplace screens (Dec 2026)
- Settings has a Services tab (`/profile/services`): list of your services as bordered cards (category · type, title, status pill Live/In review/Paused/Draft, price · delivery · availability, Edit/Pause/View). The editor (`/profile/services/edit`) uses the same pill Field/Select rows as Edit profile (`components/fields.tsx`): Service, Pricing (Hourly/Fixed tabs + price), Where (In person/Remote chips, city, state, travel radius), Availability (day chips, time-of-day chips, note), Photos, Rules. Payouts moved to `/profile/payouts`.
- Students (`/students`, was Explore): title, one line, search pill + filter button (count badge) + sort icon button (a native select laid over the icon). Results are students, grouped from their live services, as horizontal cards: portrait on the left (88px, 16px corners); name, services in black, then "From $X · City, ST" (or Remote) muted. No rating, college or degree on cards. The "N students · Sort" line shows only while searching; Relevance is the default sort while searching and is hidden otherwise (falls back to Highest rated). Filter sheet: Location first (place field, then a Distance dropdown), then native dropdowns for Category, Subcategory, Service type, Pricing, Availability, Language (only languages students have) and Rating (3.5+/4.0+/4.5+). Pages never scroll sideways (`overflow-x: clip` on html/body).
- URLs: profiles at `/@username` (rewritten to `app/u/[username]`; `/u/x` redirects there). Services at `/username/category/service-name` (`app/[username]/[category]/[slug]`, slug unique per student, set by the database from the title). `/service/[id]` still works and moves to the pretty URL. Build links with `profileHref()` and `serviceHref()` from `lib/services-api.ts`. Usernames that match app folders are reserved (`RESERVED_USERNAMES`).
- Services have no photos. Service page starts with category line and title, then About this service.
- Public profile: no bio under the name; tabs Services / Gallery / About. Services are bordered rows without images: title, "Category · Subcategory" in black, "price · City, ST · Remote" muted. Gallery: 3-column square grid (4 on desktop, 12px corners); the owner gets an "Add photo" tile, then a sheet with the photo and an optional caption (300 chars, up to 60 photos). Tapping a photo opens it with its caption and date; owners can edit the caption or delete. About opens with a Bio section, then School, About you, Links.
- Service page (`/service/[id]`): category line, title, cover photo or the student's gradient portrait, About, facts (Price, Where, Availability), Reviews, student card; desktop right column with price and "Request to book"; phones get a bottom bar. Booking sheet: date, time, hours chips, in person/remote, where, details, total box, 18+ and rules checkbox.
- Bookings (`/bookings`): Upcoming/Past tabs, bordered booking cards with status line and amount (students see what they earn), actions Accept/Decline, Pay, Mark complete, Leave a review, Cancel, Cancel and refund.
- Menu: Students, Bookings, Messages | Dashboard (only for students with a live service), Settings | About, FAQs. Header nav on desktop: Students, Bookings, Messages, plus Dashboard for those students.
- Bookings (`/bookings`) shows only what you booked as a customer. A link to a booking of your own service moves to Dashboard.
- Dashboard (`/dashboard`): three stat boxes (This month earned, Upcoming with "N to answer", Rating), then tabs Bookings (bookings of your services, Upcoming/Past) / Services (same list as Settings › Services) / Customers (everyone who booked you: avatar, bookings count, amount, last date, Message) / Reviews / Profile (your card, jobs done and earnings, links to public profile, Edit profile, Payouts, Add a service).
- Profile photos everywhere use the profile shape: 22% rounded corners, tilted -4° (`Avatar`). Public profiles show no follower or following counts.

- Fees: no booking or platform fee; students keep the full booking amount. Students pay a one-time application fee to offer services (amount and flow TBD).

- Location: `components/location.tsx` (LocationInput: pill field with place suggestions + round "Use my location" button; useMyLocation) backed by `/api/geo` (Geoapify when GEOAPIFY_API_KEY is set, Nominatim otherwise). Services store a point rounded to 2 decimals; `browse_services_near` (PostGIS) adds distance. Explore filter: location + Within 5/10/25/50 mi; cards show "X mi away" or city, plus Remote. Service page shows `AreaMap` (MapLibre, circle of the travel radius, never a pin; Geoapify tiles with NEXT_PUBLIC_GEOAPIFY_KEY, OSM tiles otherwise).

- Catalog (`lib/services.ts`): 20 main categories in alphabetical order, 146 listed subcategories (also in the `service_subcategories` table). Students can pick "Add your own…" as the last subcategory option; those services go to review before they're live. Some subcategories are `certifiable` and ask "Are you certified for this service?" (Yes/No, then the certification name); the service page shows it as reported by the student.
- Service editor (`/dashboard/services/edit`) order: Category, Subcategory (+ Add your own), Title, Description, Delivery method (In person / Remote / Both), Pricing (Hourly / Fixed + price), Availability (a switch per day with from/to times in half hours; a new day copies the day before), Location (city and state, service radius) when in person, Certification where it applies.
- Students page: a category icon button sits before the filter button. It opens a Categories sheet listing the 20 categories alphabetically; tapping one shows "All X" plus its subcategories as chips, and picking applies right away. The chosen category shows as a removable pill under the search bar. The filter sheet no longer has category or subcategory.
- Settings tabs: Account, Password, Notifications, Privacy, Settings. Account has no profile card; "Edit profile" opens the Edit profile sheet (also opened from your profile page and Dashboard). Interests are gone. Privacy holds "Receive message requests", "Private profile" and blocked people. A private profile keeps name, photo, bio and services public; school, details, links and gallery show only to people you've messaged or booked with.
- Dashboard is for every verified student and holds everything about services (list, editor, payouts at `/dashboard/payouts`) and the profile.

## Companionship model (Dec 13)
- racs is companionship-based. No service listings. Each verified student has one companion profile (`/dashboard/companion`): activities picked from a fixed catalog (12 categories, 74 activities in `lib/companions-catalog.ts` and the `activities` table, no custom ones), meeting methods (In person, Video call, Audio call) each with its own hourly rate, "Take weekly bookings", per-day hours, and city/state plus meeting radius when in person. Status: draft, live, paused.
- Flagged activities (Everyday Assistance, Cooking & baking together, Nightlife outings, Appointment accompaniment) are allowed with a safety note: shown in the editor when picked, and in the booking sheet with an "I understand" checkbox that must be ticked.
- Students page lists companions: name, activities (first four), "From $X/hr · City, ST · Online". Category sheet lists the 12 categories with their activities. Filters: Location, Meeting method, Booking (weekly), Availability, Language, Rating.
- Profile tabs: Activities (grouped activity chips, Rates per method, When and where, Book button, Reviews), Gallery, About (Bio, School, About you, Interests, Links). Header buttons: Book (filled), Follow, Message, More.
- Booking sheet: activity (grouped select), how to meet (tabs, shows rate), date and time, how long (1–6 hours), how often (One time / Every week, only if the student takes weekly), where to meet (in person), note, safety note when flagged, total, "Request to book".
- Weekly series: the first session is paid by Checkout and saves the card; a daily job (`/api/cron/series`, Vercel Cron, needs CRON_SECRET) creates the next week's sessions and charges the saved card about a day before. A failed charge notifies the client to pay by hand. Either side can "Stop weekly".
- Interests (up to 25) are picked from the same activity catalog; languages (up to 10) from a fixed list. Both in Edit profile as expandable chip pickers.
- Dashboard tabs: Bookings, Companion (summary, Edit, Pause/Go live, View profile), Customers, Reviews, Profile.

## Rent a Fitness Partner (Dec 17)
- The platform is now Rent a Fitness Partner (wordmark "rafp"): book an ID-verified partner as a fitness partner. Partners are training buddies, not personal trainers; they give no medical, injury or diet advice.
- Catalog: 5 categories, 31 workouts and sports (Cardio & Endurance, Classes & Mobility, Gym Training, Motivation & Accountability, Sports & Outdoors). Flagged with an injury safety note: Olympic lifting, Powerlifting, Spotting, Boxing & kickboxing, Climbing & bouldering, Swimming laps.
- The directory is /partners (heading "Partners"; /students redirects). Profile tab "Training" (section "Workouts and sports"); booking sheet asks for a Workout, and Where to meet suggests "Your gym, or a park or track". Dashboard tab "Partner"; editor title "Partner profile".
- Landing hero photos: Pexels 6456303 (gym) and 6551076 (rowing), free to use.

## Become a partner
Non-partners see "Become a partner" in the menu (/dashboard). Two bordered 20px cards: 1) Verify your ID (Stripe Identity), 2) Pay $49 (locked until ID passes). Check mark when done.

## Rent a Fitness Partner (Dec 17)
- Renamed from Rent a Gym Partner; wordmark "rafp". 11 categories, 64 activities (lib/companions-catalog.ts). Partners exercise together, never coach.
- Partner profile editor has an "About you" group of chip pickers: Experience, Usual intensity, Where you like to work out (multi), Goals (multi, optional), Gender (optional).
- Partners filter sheet adds Session type (In person / Virtual), Time of day, Experience, Fitness goal, Intensity, Environment, Gender ("No preference"), and an Hourly rate min/max pair side by side.
- In person only (Dec 17): no video/audio. Editor shows one "Hourly rate" row; booking sheet shows "In person · $X/hr" instead of a method picker; no Session type filter.

## Feed (Dec 17)
- /feed (first menu item): Instagram-style list, max-width 560. Tabs For you / Saved. Approved partners get a 46px round + button next to the title to post.
- Post card: avatar 36 + name + time; full-bleed 4:5 photo strip (swipe, scroll-snap, 1/N badge, dots); action row Like (heart, red #E5484D filled when liked), Comment, Share (send icon, Web Share or copy link), Bookmark on the right; then likes count, caption (truncated at 140 with "more"), "View all N comments". Double-tap a photo to like.
- /p/[id]: the post plus comments, with a fixed comment bar at the bottom (pill input + round dark send button).
- Profile "Gallery" tab is now "Feed": 3-column 4:5 grid, 2px gaps; multi-photo posts show a count badge.
- Composer sheet: horizontal row of 140px 4:5 photo tiles plus a dashed "Add photos" tile (up to 10), caption textarea (2,200 chars), Share button.

## fitttt (Dec 17, evening)
- Platform name is "fitttt" (lowercase, Sunshiney). The logo wordmark is 20px everywhere (header, welcome, landing, footer).
- Menu order: Partners (UserMultiple02Icon), Posts (ImagesIcon), Bookings, Messages… "Feed" is now "Posts" at /posts (/feed redirects); profile tab "Posts".
- Post card is a bordered 20px-radius card with 12px padding; photos inside have 14px corners.
- Partners: no category button. The filter sheet opens with "Category": a horizontal row of 132×92 tiles (selected = dark fill), then the chosen category's activities as a bordered checklist ("All <category>" first, check marks on the right, multi-select).
- Partner cards list main categories only. Partners can pick activities from up to 3 categories (other categories dim once 3 are used).

## Menu, Categories, profiles (Dec 17, late)
- Menu: Partners, Categories, Posts | Bookings, Messages | Dashboard, Settings | About (chevron; opens its own sheet: About us, Contact us, Help Center, Legal, Trust & safety) | separator | Sign in / Sign out.
- /categories: A–Z bordered list; each row = 48px round outlined icon, bold name, one-line description, "N activities · Find partners", chevron; links to /partners?c=slug.
- Profiles: Posts tab uses the same post cards as /posts. Follow/Unfollow moved into the ··· sheet; profile buttons are Book, Message, ···.
- Edit profile: no School section. About you = City, State, Fitness goals, Favorite activities, Languages. Links = Instagram, Strava, Website.
- Catalog (Dec 17, night): 12 categories, 76 activities. /categories is one card per row on mobile, 2 columns from 640px, 3 on desktop of bordered cards: 48px round outlined icon on top, then bold name, then a one-line description. No counts or "Find partners" text.

## fitttt (Dec 18)
- Name is "fitttt". Logo wordmark uses Vampiro One (Google Fonts), 20px.
- Sign in / create account opens as a modal sheet (header button, menu row, requireAccount, page links). /sign-in still works as a full page. No "I already have a code" link.
- About sheet has a back chevron top-left (returns to the menu) and a centered "About" title; links are plain rows with no chevrons.
- Text tabs are centered: each tab label is centered within its slot.
- Posts (Dec 18): no photo count badge; round prev/next arrows (32px, white icon on black/35, same as the indicator capsule) on multi-photo posts; pill indicator at the bottom of the photo (active dot stretches to a bar) on a dark translucent capsule. Header shows name, then "@username · time". Caption has no name in front. /posts has a one-line description under the title.
- Menu: no sign-in row (it is in the header); the last separator shows only when signed in.
- Partners filter category tiles show the name only (76px tall).
- Name is now "fitttt" (Dec 18). Loading states are skeletons (pulsing bg-cream-200 blocks), never "Loading…" text. Partner card meta line ("$22/hr · Orlando, FL") is text-footnote charcoal-60, like "@username · time" on posts. Landing features: Partners, Posts, Messages.
