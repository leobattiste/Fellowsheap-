# Fellowsheap native iOS app (SwiftUI)

Goal: rebuild the web app as a native SwiftUI app. The backend does not change.
Work happens on the Mac with Claude Code + Xcode, in `ios-native/`. There is no web wrapper: the app is fully native.

## Backend (reuse as is)
- Supabase project, same Auth (email + password, password reset), Storage (photos), RLS.
- Use `supabase-swift` (Swift Package). URL + publishable anon key are the same values as `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel. Keep them in an untracked `Secrets.xcconfig`.
- RPCs: `my_account`, `fellow_directory`, `fellow_reviews`, `my_bookings`, `my_conversations`, `respond_booking`, `cancel_booking`, `complete_booking`, `send_message`, `mark_read`, `upsert_my_listing`, `set_listing_hidden`, `start_test_membership`, `cancel_test_membership`, `complete_test_verification`, `admin_listings`, `admin_set_approval`.
- Tables read/written directly: `bookings`, `messages`, `profiles`, `reviews`, `reports`, `blocks`, `saved_fellows`.
- Read `lib/store.tsx`, `lib/types.ts` and `supabase/migrations/*.sql` for exact shapes. The web app is the reference for behaviour.

## Setup
- XcodeGen: `project.yml` generates the Xcode project (`brew install xcodegen`, `xcodegen`).
- Bundle id `com.fellowsheap.app`, iOS 17+, SwiftUI, Swift Concurrency, `@Observable`.
- Dependencies: supabase-swift only for now.

## Design (match the web app exactly)
Monotone. White background `#FFFFFF`, near-black `#161616` (primary, selected), grays: line `#DCDCDC`, secondary text charcoal at 60%.
Font: Apple SF Pro (system font, `.font(.system(...))`), no bundled font files. Regular weight for controls, bold for titles/names/prices.
Flat: no blur, no shadows. Borders instead of fills. Primary/selected = black fill, white text.
Pills for every control and anything 46pt high. Cards: 20pt radius, 16pt padding on all sides. List rows are separate bordered cards (28pt radius).
Icons: Hugeicons at 24pt, 1.7 stroke (export SVGs to the asset catalog as template images).
Fellow photos are rounded squares (22% radius). Buttons, tabs, chips: body size, regular weight. Titles, names, prices: bold.
Top header: "Fellowsheap" left (body, regular); right: user (my public profile), bell (notifications), menu. Menu is a sheet: Fellows, Messages, Bookings, Bookmarks (separators after Fellows and after Bookmarks), Settings, red Sign out.
Sheet close = X icon. No bottom tab bar.

## Milestone 1: core loop
1. Project, design system (colors, fonts, Pill buttons, chips, cards, rows, Sheet, Avatar).
2. Auth: welcome, sign in / sign up, forgot password, session persistence.
3. Fellows: search, filter sheet (sort, meeting type, activity, distance, availability, rate, age, languages, trust), "Near me" row, grid.
4. Fellow profile: photo, about, activities, rates, availability, reviews, bookmark, Book button (opens the booking sheet UI only, wiring in milestone 2).
5. Bookmarks.
6. Header + menu sheet + Settings stub.
Run on an iPhone via Xcode.

## Later milestones
2: bookings + booking sheet, chat, reviews, safety/report/block.
3: Settings (account, notifications, membership), Fellow dashboard + listing editor, photo upload, admin.
4: push notifications (APNs), voice messages, Daily calls, Stripe / StoreKit, ID verification, Resend emails.

## Apple review notes
Membership subscription likely needs In-App Purchase (3.1.1). In-person/1:1 services may use Stripe (3.1.3(d)); confirm before building.
Required: in-app account deletion, report/block/moderation for user content, privacy policy URL, no placeholder legal text.
