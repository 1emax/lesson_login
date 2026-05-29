# 📱 PWA & Offline Strategy

## Why PWA Makes Sense for This Platform

Given the Ukrainian context (power outages, unstable internet, teens on phones), a Progressive Web App approach is genuinely valuable — not a nice-to-have.

### What PWA gives us for free (or nearly free):
1. **Installable** — student taps "Add to Home Screen" on phone, looks like a real app
2. **Works offline** — at least reading/reviewing cached content
3. **Fast on slow connections** — service worker caches assets and API responses
4. **Push notifications** — teacher reply on help request, competition started, etc.
5. **No App Store** — no review process, no separate builds for iOS/Android
6. **Auto-updates** — new version deploys, service worker picks it up

### What PWA does NOT give us:
- Heavy native features (background sync is limited on iOS)
- Full offline code execution (Python sandbox needs a server)
- Guaranteed push notification delivery on iOS (limited)

---

## What Should Work Offline

### Tier 1: Always Available Offline (cache aggressively)

| Content | How |
|---|---|
| App shell (UI, navigation, styles) | Pre-cached on install |
| Completed lessons (explanations, examples) | Cached after first view |
| Student's own notes/cheat sheet | Cached locally + synced when online |
| Current progress state | Stored in local storage/IndexedDB |
| Last viewed part (including unfinished) | Cached after first load |

### Tier 2: Available Offline After Prefetch (teacher can trigger)

| Content | How |
|---|---|
| Next 1-2 parts (upcoming lesson content) | Teacher clicks "prepare for offline" or auto-prefetch |
| Quiz/checkpoint questions | Cached with the part content |
| Images and visuals for cached parts | Cached alongside content |

### Tier 3: Online Only (requires server)

| Content | How |
|---|---|
| Python code execution | Needs server sandbox |
| AI content generation | Needs AI API |
| Live lesson dashboard | Needs WebSocket |
| Help request submission & responses | Needs server (but can queue) |
| New registration/login | Needs server |
| Code submission & checking | Needs server for Python, partially works for web (HTML/CSS/JS preview in browser) |

---

## Offline Learning Flow

### What a student can do offline:

```
1. Open the app (cached shell loads instantly)
2. See their progress dashboard (cached state)
3. Read explanations and examples for cached parts
4. Study code examples (read-only, interactive highlighting still works)
5. Take quizzes/checkpoints (answers stored locally, submitted when online)
6. Write code in editor (saved locally, NOT executed until online)
7. Review their notes/cheat sheet
8. Browse completed parts for review
```

### What happens when student comes back online:

```
1. Service worker detects connection
2. Queued quiz answers are submitted → results shown
3. Queued code submissions are sent to sandbox → results shown
4. Progress state synced to server
5. Any new content from teacher is downloaded
6. Help request responses (if any) are received
7. Notification: "You're back online! 3 items synced."
```

### Visual Indicator

The app should show a clear but non-intrusive connection status:

```
🟢 Online          — full functionality
🟡 Slow connection  — some features delayed
🔴 Offline          — reading mode, work saved locally
```

This should be a small indicator in the header, not a blocking modal.

---

## Caching Strategy

### Service Worker Approach

```
Install Phase:
  → Cache app shell (HTML, CSS, JS, fonts, icons)
  → Cache static assets (logos, UI images)
  → Cache translation files (UA/RU)

Activate Phase:
  → Clean old caches
  → Claim all clients

Fetch Strategy per resource type:
  ┌─────────────────────────┬──────────────────────────┐
  │ Resource Type           │ Strategy                  │
  ├─────────────────────────┼──────────────────────────┤
  │ App shell/static assets │ Cache First               │
  │ API: course content     │ Network First, Cache Fallback │
  │ API: progress data      │ Network First, Cache Fallback │
  │ API: submissions        │ Network Only + Queue      │
  │ API: real-time (WS)     │ Network Only              │
  │ API: AI generation      │ Network Only              │
  │ Images/visuals          │ Cache First after first load │
  │ User-generated (notes)  │ Local-first, sync on connect │
  └─────────────────────────┴──────────────────────────┘
```

### Local Storage Structure (IndexedDB)

```
teach-platform-db/
├── progress/          — student's completion state per part/step
├── submissions/       — queued code submissions (not yet sent to server)
├── quiz-answers/      — queued checkpoint answers
├── notes/             — student's personal notes
├── cached-content/    — lesson content (explanations, examples, tasks)
├── user-preferences/  — language, theme, last position
└── sync-queue/        — items waiting to be sent when online
```

---

## Web Preview Offline (HTML/CSS/JS)

For **web coding** students, there's a unique opportunity: HTML/CSS/JS can render **entirely in the browser** without a server.

### What works offline for web students:

1. **Write HTML/CSS/JS** in the editor ✅
2. **Live preview** in sandboxed iframe ✅ (no server needed!)
3. **Console output** for JavaScript ✅
4. **Basic structural checks** (does the page have an `<h1>`? does it use flexbox?) ✅ — can run DOM queries on the preview iframe

### What still needs server:

1. Complex test cases (if they involve comparison with reference screenshots)
2. Saving submission to server progress
3. Help requests

This means **web coding students get a much richer offline experience** than Python students. This is worth highlighting in the UI: "You can practice HTML/CSS/JS offline!"

---

## Sync Conflict Resolution

What happens if student works offline AND somehow progress changes on server (teacher resets, admin edits)?

### Simple rules:

1. **Student progress always moves forward** — if student completed something offline, it stays completed even if server state was "not started" (because student did the work)
2. **Server content wins** — if teacher updated the lesson content, student gets the new version on next sync (old cached version replaced)
3. **Queued submissions are always sent** — even if the part was modified, the submission is recorded with its timestamp
4. **Last-write-wins for notes** — student notes: if edited both offline and online somehow, most recent timestamp wins
5. **No complex merge** — this is a learning platform, not a collaborative document editor

---

## Push Notifications

### What to notify about (if student opted in):

| Event | Value |
|---|---|
| Teacher replied to your help request | High — student is waiting |
| Competition started in your group | High — time-sensitive |
| Your lesson starts in 10 minutes | Medium — reminder |
| New content available in your course | Low — can wait |
| Your streak is about to break! | Low — motivational, optional |

### Implementation Notes

- Use Web Push API (standard, works on most browsers)
- **iOS Safari**: supports Web Push since iOS 16.4, but only for installed PWAs. Student must "Add to Home Screen" first
- **Android Chrome**: full support, works great
- **Desktop browsers**: full support
- Notification permission request: ask **after** first successful lesson, not on first visit (otherwise students dismiss it)
- Teacher should be able to send a custom push to their group: "Lesson in 5 minutes, open the app!"

---

## PWA Install Prompt

### When to show it:

**Don't** show "Install our app!" immediately on first visit. Instead:

1. Student registers and completes first part
2. After first part completion, show a friendly prompt:
   > "Tip: You can install this as an app on your phone for faster access and offline reading. [Install] [Later]"
3. If dismissed, don't show again for 7 days
4. If installed, never show again

### What the installed PWA should feel like:

- Full-screen (no browser chrome)
- Custom splash screen with app logo
- Themed status bar
- App icon on home screen
- Feels native, loads instantly

---

## Manifest Configuration (Conceptual)

```
App Name: TeachPlatform (or your chosen name)
Short Name: Teach
Start URL: /student (or role-based redirect)
Display: standalone
Orientation: portrait (mobile) + landscape (desktop)
Theme Color: dark theme primary color
Background Color: dark background
Icons: multiple sizes (192, 512, maskable)
Categories: education
Language: uk
```

---

## What to Build for V1

### Must Have
1. ✅ **Service worker** with app shell caching (instant load on repeat visits)
2. ✅ **Web app manifest** (installable on home screen)
3. ✅ **Offline indicator** (student knows when they're offline)
4. ✅ **Auto-save student code to local storage** (survive page refresh/connection loss)
5. ✅ **Cache completed lesson content** (student can review past parts offline)
6. ✅ **Offline queue for submissions** (code/quiz answers sent when back online)

### Nice to Have (v2)
7. Content prefetch for next lesson (teacher-triggered)
8. Push notifications for help responses and lesson reminders
9. Full offline web coding playground (HTML/CSS/JS with iframe preview)
10. Offline quiz/checkpoint taking with deferred scoring
11. Student notes stored locally with sync

### Defer
12. Full offline Python coding (would need WASM Python — heavy, complex)
13. Offline AI features (not feasible)
14. Offline real-time dashboard (contradictory)

---

## The Key Principle

> **Offline should feel like a graceful degradation, not a broken state.**

The student should never see a blank screen or an error page when offline. They should see their cached content, a clear "offline" indicator, and know that their work is being saved locally.

The teacher should know which students are offline during a live lesson (dashboard shows "last seen: 2 min ago") and trust that progress will sync when they reconnect.

---

## Technical Complexity Estimate

PWA basics (service worker, manifest, install prompt, offline indicator):
- **Low complexity** — can be added to any web app with a few files
- Should be implemented **early** (Milestone 0-1), not as an afterthought
- The service worker gets more sophisticated over time as we add more caching

The biggest effort is the **sync queue** (queueing submissions offline and replaying when online). This needs careful handling of order, failures, and conflicts. But for a teaching platform with simple data flows, it's manageable.

### Why Not a Native App?

- Two separate codebases (iOS + Android) for a solo/small team = unsustainable
- App Store review process delays iterations
- Students may not have permission to install apps from stores
- PWA covers 95% of the needs for this use case
- The 5% it doesn't cover (full background sync, perfect iOS push) is not critical for a learning platform
