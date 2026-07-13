# App Store Review Prep — PulseVerse 1.0.1 (Build 41)

**Phase 17 / 17.5 — complete ASC fields; do not click Submit for Review until Marco explicitly approves.**

## Phase 17.5 completion tracker (Marco fills in ASC)

| Item | Done? | Notes |
|------|-------|-------|
| Build 41 selected on 1.0.1 | ☐ | |
| App description pasted | ☐ | § Step 2 |
| Promotional text pasted | ☐ | |
| Keywords pasted | ☐ | |
| Support / Marketing / Privacy URLs | ☐ | |
| What’s New pasted | ☐ | |
| Demo account created + login verified | ☐ | § Step 3 |
| App Review notes pasted (with credentials) | ☐ | |
| iPhone 6.7" screenshots | ☐ | § Step 4 |
| iPhone 6.5" screenshots (if prompted) | ☐ | |
| iPad screenshots | ☐ | |
| IAP products Ready/Approved | ☐ | § Step 5 |
| Build 41 Shop smoke PASS | ☐ | |
| App Privacy questionnaire | ☐ | § Step 6 |
| Age rating | ☐ | |
| Export compliance | ☐ | |
| **Submit for Review clicked** | ☐ **NO** | Hold until Marco approves |

| Field | Value |
|-------|--------|
| App | PulseVerse |
| Bundle ID | `com.pulseverse.app` |
| ASC App ID | `6765962116` |
| Version | `1.0.1` |
| Build | **41** |
| Git | `main` @ `2afd83131e1f64fb4def909a1da87af1489686d6` |
| Release tag | `rc-onboarding-circles-pulse-2026-prod` |
| EAS build | `94e30179-9578-43e8-9717-0eca643089b9` |
| TestFlight | https://appstoreconnect.apple.com/apps/6765962116/testflight/ios |
| Supabase (production) | `sakrlbmzmfvdywqgyqxh` |
| Sponsored delivery | **OFF** (app flags + DB) |

---

## Step 1 — Select build (Phase 17.5)

1. Open [App Store Connect](https://appstoreconnect.apple.com) → **Apps** → **PulseVerse**.
2. Left sidebar → **iOS App** → click version **1.0.1** (create under **+ Version or Platform** if missing).
3. Scroll to **Build** → click **+** (or **Select a build before you submit your app**).
4. Choose **1.0.1 (41)** — build uploaded 2026-06-18 from EAS `94e30179-9578-43e8-9717-0eca643089b9`.
5. Confirm the build chip shows **41** and is not greyed out / “Processing”.

If Build 41 is still processing, wait for Apple’s email (~5–30 minutes after upload). TestFlight tab: [6765962116/testflight/ios](https://appstoreconnect.apple.com/apps/6765962116/testflight/ios).

---

## Step 2 — Paste metadata (Phase 17.5)

**Where in ASC:** version **1.0.1** → scroll to **App Store** localization (English U.S.) → paste each field below.

| ASC field | Paste from |
|-----------|------------|
| **Description** | App description block below |
| **Promotional Text** | Promotional text block |
| **Keywords** | Keywords line |
| **Support URL** | `https://pulseverse.app/support` |
| **Marketing URL** | `https://pulseverse.app` |
| **Privacy Policy URL** | `https://pulseverse.app/privacy` |
| **What’s New in This Version** | What’s New block |
| **App Review Information → Notes** | App Review notes (after Step 3 credentials) |

URLs verified live 2026-06-18 (`/support`, `/privacy`, `/terms`).

### App description

```
PulseVerse is the social platform where healthcare workers, students, caregivers, and curious minds connect — through video, Circles, My Pulse, and live conversations built for healthcare culture, not chaos.

• Feed — Discover creators and stories tuned to your interests.
• Circles — Join topic communities, start discussions, reply, and mark helpful answers.
• My Pulse — Share today’s status, your Pulse Board, weekly recap, and photos.
• Pulse Shop — Sparks and profile borders to support creators you follow.
• Live — Host or watch healthcare conversations (where enabled).

Built with privacy, safety, and moderation in mind. PulseVerse is not for storing or sharing protected health information (PHI). Users can report content, block others, and delete their account in Settings.
```

### Promotional text (170 characters max)

```
Healthcare stories, creators, and Circles — connect, share My Pulse, join conversations, and support creators. Built for healthcare life.
```

### Keywords (100 characters max — no spaces after commas)

```
healthcare,social,nursing,caregiver,medical,community,creator,circles,nurse,health,PulseVerse
```

### URLs

| Field | URL |
|-------|-----|
| **Support URL** | `https://pulseverse.app/support` |
| **Marketing URL** | `https://pulseverse.app` |
| **Privacy Policy URL** | `https://pulseverse.app/privacy` |

Terms (for review reference; also linked in-app via Settings): `https://pulseverse.app/terms`

Community guidelines: `https://pulseverse.app/community-guidelines`

### What’s New (version 1.0.1)

```
• New onboarding with audience preferences and safety acknowledgement
• Circles: public discovery, helpful replies, flairs, weekly prompts, and guardrails
• My Pulse: status, Pulse Board, weekly recap, and photo viewer
• Feed v4: interest-aware ranking and smoother refresh
• Pulse Shop: improved in-app purchase stability and restore purchases
• Settings: delete account and account management improvements
```

### App Review notes (Notes field)

```
PulseVerse is a healthcare-social app. Sign-in is required (email/password or Apple Sign In).

DEMO ACCOUNT
Email: [FILL BEFORE SUBMIT — see Step 6]
Password: [FILL BEFORE SUBMIT]

IMPORTANT FOR REVIEWERS
• This app is NOT for protected health information (PHI). Onboarding includes a safety acknowledgement for education/caregiver paths.
• User-generated content can be reported (⋯ menu on posts, comments, profiles, Circles, Live) and users can block others.
• Delete Account: Settings → Delete Account (permanent; uses server-side delete-account Edge Function).
• Pulse Shop IAP: Sparks (consumable) and profile borders (non-consumable). Reviewers should use Apple Sandbox IAP — sign in under Settings → App Store → Sandbox Account on the test device before purchasing.
• Live streaming: camera and microphone are used only when the user chooses to host a live stream.
• No sponsored feed placements in this release.

Contact for review questions: marcosfontanez@gmail.com
```

---

## Step 3 — Demo review account (Phase 17.5)

Create on **production** TestFlight **build 41** only — not staging (`lcekwexncswbswvzbcfh`).

1. Delete any old review test signup if reusing an email.
2. **Sign up** with a dedicated address (e.g. `appreview+pulseverse@gmail.com`).
3. Complete **onboarding** (audience → interests → optional circles → profile → **safety ack** if shown).
4. Join **one public Circle**; post one generic thread (no PHI, no patient details).
5. **Log out → log in** once to confirm credentials.
6. Copy credentials into **App Review notes** (Step 2 block) and the table below.

| Field | Value |
|-------|--------|
| Email | `[MARCO — fill after signup]` |
| Password | `[MARCO — fill after signup]` |
| Login on build 41 | ☐ PASS |
| No PHI / real user data | ☐ confirmed |

**Updated App Review notes template** (replace bracketed lines):

```
PulseVerse is a healthcare-social app. Sign-in is required (email/password or Apple Sign In).

DEMO ACCOUNT
Email: [YOUR REVIEW EMAIL]
Password: [YOUR REVIEW PASSWORD]

IMPORTANT FOR REVIEWERS
• Review account is for App Review only — no PHI or real patient data.
• This app is NOT for protected health information (PHI). Onboarding includes a safety acknowledgement for education/caregiver paths.
• Report content: ⋯ menu on posts, comments, profiles, Circles threads/replies, Live streams, and Pulse Board shoutouts.
• Block users: from profile ⋯ menu.
• Delete Account: Settings → Delete Account (permanent).
• Pulse Shop IAP: Sparks (consumable) and profile borders (non-consumable). Use Apple Sandbox IAP — Settings → App Store → Sandbox Account on the test device before purchasing.
• Live streaming: camera and microphone only when the user chooses to host a live stream.
• No sponsored feed placements in this release.

Contact: marcosfontanez@gmail.com
```

---

## Step 4 — Screenshots (Phase 17.5)

**Device sizes required**

| Device | ASC slot | Required? |
|--------|----------|-----------|
| iPhone 6.7" | 1290 × 2796 px (portrait) | **Yes** |
| iPhone 6.5" | 1242 × 2688 px (portrait) | **Yes** if ASC prompts |
| iPad Pro 12.9" | 2048 × 2732 px (portrait) | **Yes** — `supportsTablet: true` |

**Capture rules:** TestFlight **build 41** only. No PHI. No staging URLs. No dev banners / Metro / debug overlays. Status bar clean (full battery or hide in simulator).

**How to capture (simulator):** Xcode → Open Simulator → iPhone 15 Pro Max / iPad Pro 12.9 → install build 41 from TestFlight → **Cmd+S** to save screenshot.

**Recommended set (8 screens)**

1. **Feed** — scroll showing creator posts, no sponsored cards
2. **Circles** — discovery / joined circles tab
3. **Circle detail** — thread list with weekly prompt card visible
4. **My Pulse** — today’s status + section header
5. **Pulse Board** — owner or visitor view with shoutouts
6. **Pulse Shop** — Sparks tab with products loaded
7. **Live or Creator** — live viewer or creator profile (if enabled in build)
8. **Onboarding** — audience or circle selection step

Store exported PNGs in a local folder (not committed): e.g. `marketing/app-store-screenshots/1.0.1/`

---

## Step 5 — IAP check (Phase 17.5)

**Where in ASC:** **PulseVerse** → **Monetization** → **In-App Purchases** (and link to version **1.0.1** if prompted under the version page).

Product IDs in code (`lib/shop/appStoreProducts.ts`) must match **App Store Connect → Monetization → In-App Purchases** exactly.

### Spark packs (Consumable)

| Product ID | Catalog slug |
|------------|--------------|
| `com.pulseverse.sparks.100.ios` | sparks-100 |
| `com.pulseverse.sparks.500.ios` | sparks-500 |
| `com.pulseverse.sparks.1200.ios` | sparks-1200 |
| `com.pulseverse.sparks.2500.ios` | sparks-2500 |
| `com.pulseverse.sparks.6500.ios` | sparks-6500 |

### Borders (Non-Consumable)

| Product ID | Catalog slug |
|------------|--------------|
| `com.pulseverse.border.pride_month_2026.ios` | border-pride-month-2026 |
| `com.pulseverse.border.juneteenth_2026.ios` | border-juneteenth-2026-charity |
| `com.pulseverse.border.class_of_2026.ios` | border-class-of-2026 |
| `com.pulseverse.border.shark_week_2026.ios` | border-shark-week-2026 |
| `com.pulseverse.border.world_chocolate_day_2026.ios` | border-world-chocolate-day-2026-charity |

**ASC checks**

- [ ] Each product status is **Ready to Submit** or **Approved**
- [ ] Paid Apps Agreement is **Active** (Business → Agreements)
- [ ] IAPs appear under version **1.0.1** if ASC requires attachment
- [ ] Sandbox purchase on **build 41** PASS (Sparks grant + Restore purchases)
- [ ] `APPLE_IAP_SHARED_SECRET` set on production Supabase (already configured Phase 14)

Prior signoff: `docs/release/IAP_DEVICE_SIGNOFF.md` (RC build). Re-run Shop smoke on **build 41** before submit.

---

## Step 6 — Privacy & compliance (Phase 17.5)

**Where in ASC:** **App Information** → **App Privacy** / **Age Rating** / **Content Rights**; version **1.0.1** → **App Review Information** → **Sign-in required**.

### Privacy nutrition labels (App Privacy in ASC)

Align answers with `https://pulseverse.app/privacy`. Typical disclosures for PulseVerse:

| Data type | Likely collected | Linked to user | Used for |
|-----------|------------------|----------------|----------|
| Contact info (email) | Yes | Yes | Account, support |
| User content (posts, comments, photos, video) | Yes | Yes | App functionality |
| Photos / videos | Yes (user-provided) | Yes | App functionality |
| Purchase history | Yes | Yes | IAP / Sparks |
| Identifiers (user ID) | Yes | Yes | App functionality |
| Diagnostics (if Sentry enabled) | Optional | Review EAS env | Crash reporting |
| Usage data (in-app analytics events) | Yes | Yes | Product improvement |

Tracking: declare **No** third-party advertising / cross-app tracking for this release (no sponsored feed delivery; analytics are first-party product improvement).

**Quick App Privacy answers (align with `/privacy`):**

| Question | Answer |
|----------|--------|
| Do you collect data? | **Yes** |
| Data linked to user | Email, user ID, profile, UGC, photos/video, purchases, identifiers, usage/analytics |
| Data used for tracking | **No** (no ad network tracking in this release) |
| Purposes | App functionality, analytics, product personalization, fraud prevention, customer support |
| Sign-in required? | **Yes** — provide demo account in Review notes |
| UGC | **Yes** — moderation via reports + human review; Community Guidelines URL |
| Delete account | **Yes** — in-app Settings |

### Other compliance (ASC → App Information)

| Item | PulseVerse status |
|------|-------------------|
| **Export compliance** | `ITSAppUsesNonExemptEncryption: false` — standard HTTPS only |
| **Age rating** | Complete questionnaire; expect **12+** or **17+** due to UGC — answer honestly for medical/social content |
| **Sign-in required** | Yes — email or Apple Sign In |
| **UGC moderation** | Report flows (`ReportModal`); admin moderation pipeline; community guidelines |
| **Blocking** | `blocked_users` table; block from profile |
| **Delete account** | Settings → Delete Account → `delete-account` Edge Function |
| **Terms URL** | `https://pulseverse.app/terms` |
| **Privacy URL** | `https://pulseverse.app/privacy` |
| **Sponsored ads in feed** | **None** in this release |

### EAS production env (verify unchanged)

- `EXPO_PUBLIC_SUPABASE_URL` = `https://sakrlbmzmfvdywqgyqxh.supabase.co`
- Not staging (`lcekwexncswbswvzbcfh`)

Optional but recommended before public launch: set `EXPO_PUBLIC_TERMS_URL` and `EXPO_PUBLIC_PRIVACY_POLICY_URL` in EAS production env so Settings opens browser URLs (currently falls back to in-app `/legal/*` if unset).

---

## Step 7 — Final pre-submit hold (Phase 17.5)

- [ ] Build **41** selected on version **1.0.1**
- [ ] Description, promotional text, keywords, URLs pasted
- [ ] What’s New pasted
- [ ] App Review notes pasted (with demo credentials filled)
- [ ] Screenshots uploaded (6.7", 6.5" if required, iPad)
- [ ] App Privacy questionnaire complete and matches `/privacy`
- [ ] Age rating complete
- [ ] Export compliance answered
- [ ] IAP products ready + build 41 sandbox smoke PASS
- [ ] Demo account login verified on build 41
- [ ] Production device smoke PASS (Phase 14.5 — recorded PASS)
- [ ] Sponsored delivery OFF
- [ ] **Stop — do not click Submit for Review**

When every box is checked, reply **“approve submit”** for Phase 18.

---

## Phase 17.5 Final ASC Tracker

Fill in **YES** / **NO** as you complete App Store Connect. Reply with this block when done (or say **“approve submit”** if all YES except Submit).

```
Build 41 selected on version 1.0.1: YES / NO

Metadata pasted:
• Description: YES / NO
• Promotional text: YES / NO
• Keywords: YES / NO
• Support URL: YES / NO
• Marketing URL: YES / NO
• Privacy URL: YES / NO
• What’s New: YES / NO
• Review notes: YES / NO

Demo account:
• Created: YES / NO
• Login tested on Build 41: YES / NO
• Credentials added to Review notes: YES / NO

Screenshots:
• iPhone 6.7": YES / NO
• iPhone 6.5" if requested: YES / NO
• iPad 12.9": YES / NO

IAP:
• Sparks products Ready to Submit / Approved: YES / NO
• Border products Ready to Submit / Approved: YES / NO
• Product IDs match app: YES / NO
• Shop smoke on Build 41: YES / NO

Privacy / compliance:
• Privacy labels complete: YES / NO
• Age rating complete: YES / NO
• Export compliance complete: YES / NO
• Content rights complete: YES / NO
• UGC moderation/report/block/delete account represented: YES / NO

Final:
• Sponsored delivery OFF: YES
• Submit for Review clicked: NO
• Ready for Phase 18 submission: YES / NO
```

### Agent-verified (repo / EAS — no ASC login required)

| Item | Status |
|------|--------|
| Sponsored delivery OFF | **YES** |
| Submit for Review clicked | **NO** |
| Product IDs in code (`lib/shop/appStoreProducts.ts`) | 5 Sparks + 3 borders documented |
| Legal URLs live | `/support`, `/privacy`, `/terms` |
| Production Supabase in EAS build 41 | `sakrlbmzmfvdywqgyqxh` |
| UGC report/block/delete in app code | **YES** (Review notes should describe for Apple) |

**Ready for Phase 18** = every tracker line **YES** except Submit clicked stays **NO** until you explicitly approve.

---

## Step 8 — When Marco approves submission (Phase 18)

Only after every box above is checked:

1. App Store Connect → version **1.0.1** → **Add for Review** / **Submit for Review**.
2. Monitor **Resolution Center** for Apple questions.
3. Do **not** enable sponsored delivery until a separate approved rollout.

---

## Related docs

- `docs/APP_STORE_IAP_SETUP.md` — IAP product IDs and sandbox troubleshooting
- `docs/release/IAP_DEVICE_SIGNOFF.md` — prior Shop smoke signoff
- `docs/PHASE_1_RELEASE_VALIDATION.md` — edge functions and EAS env reference
- `docs/LAUNCH_RUNBOOK.md` — full launch order
