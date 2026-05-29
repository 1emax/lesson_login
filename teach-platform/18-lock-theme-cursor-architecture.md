# 18 — Lock/Unlock, Light Theme, Live Cursor Sharing — Architecture

## Feature 1: Lock/Unlock Lessons

### Problem
Without locks, a fast or curious student opens all lessons after first login and either:
- Skips foundations → breaks later
- Has "nothing new" in the next real lesson
- Copies answers from ahead

### Design

**Lock granularity:** Per Part (not per step, not per theme).
- Theme = group of parts. Theme unlocks when teacher publishes it.
- Part = individual lesson unit. Parts within a theme unlock sequentially.
- Steps within a part are always accessible once part is unlocked.

**Lock rules:**
1. Part 1 of each published theme → always unlocked
2. Part N → unlocks when Part N-1 is completed (all required steps passed)
3. Teacher can manually unlock any part for any student or whole group
4. Student can request unlock → teacher approves or rejects
5. Teacher can lock a previously unlocked part (rare, but possible — e.g. content not ready)

**Data model:**
```
PartProgress:
  student_id: uuid
  part_id: uuid
  status: locked | unlocked | in_progress | completed
  unlocked_by: auto | teacher | request_approved
  unlocked_at: datetime
  completed_at: datetime | null

UnlockRequest:
  id: uuid
  student_id: uuid
  part_id: uuid
  message: string | null ("I already know this" or empty)
  status: pending | approved | rejected
  teacher_response: string | null
  created_at: datetime
  resolved_at: datetime | null
  resolved_by: user_id | null
```

**Auto-unlock logic (backend):**
```
When student completes Part N:
  → Check if Part N+1 exists and is published
  → If yes → set Part N+1 status = unlocked, unlocked_by = auto
  → Emit WebSocket event to student: "new_part_unlocked"
```

**Student UI:**
- Locked part shows 🔒 icon + "Завершіть попередню частину"
- If locked but student thinks they can skip: "🔓 Запросити розблокування" button
- Request form: optional message field + submit
- After request: shows "⏳ Очікує підтвердження вчителя"
- After approval: part unlocks with animation

**Teacher UI (in Group Management / Live Lesson):**
- Unlock requests appear as notifications
- Quick action: approve/reject with optional message
- Bulk unlock: "Розблокувати для всієї групи" button
- Manual unlock: click lock icon on any part in student's progress view

**Edge cases:**
- Student completes Part 3 but Part 2 was skipped (teacher unlocked Part 3 manually) → Part 2 stays whatever state it was
- Teacher locks a part student is currently on → student sees "Вчитель тимчасово заблокував цю частину" and is sent back to course view
- Multiple unlock requests from same student for same part → only one active at a time

---

## Feature 2: Light Theme

### Approach: CSS custom properties with `data-theme` attribute

All color values are already CSS variables. Adding light theme = defining override values when `html[data-theme="light"]`.

**Toggle mechanism:**
1. Button in topbar: 🌙/☀️ icon
2. Click toggles `data-theme` attribute on `<html>`
3. Preference saved in `localStorage` (key: `theme`)
4. On page load: check localStorage → apply before first paint (in `<head>` script to prevent flash)
5. Later (when auth exists): save to user profile in DB, sync across devices

**Light theme color mapping:**

| Variable | Dark value | Light value |
|---|---|---|
| --bg-primary | #06090f | #f8fafc |
| --bg-secondary | #0c1220 | #f1f5f9 |
| --bg-tertiary | #111827 | #e2e8f0 |
| --bg-card | rgba(17,24,39,0.65) | rgba(255,255,255,0.8) |
| --bg-card-hover | rgba(23,33,54,0.8) | rgba(255,255,255,0.95) |
| --bg-card-solid | #131c2e | #ffffff |
| --bg-input | rgba(6,9,15,0.6) | rgba(0,0,0,0.04) |
| --bg-code | #0d1117 | #1e293b |
| --accent | #818cf8 | #6366f1 |
| --accent-bright | #a5b4fc | #4f46e5 |
| --accent-dim | rgba(129,140,248,0.12) | rgba(99,102,241,0.08) |
| --text | #e2e8f0 | #1e293b |
| --text-bright | #f8fafc | #0f172a |
| --text-secondary | #94a3b8 | #64748b |
| --text-muted | #64748b | #94a3b8 |
| --text-dim | #475569 | #cbd5e1 |
| --border | rgba(148,163,184,0.08) | rgba(15,23,42,0.08) |
| --border-hover | rgba(148,163,184,0.16) | rgba(15,23,42,0.15) |
| --shadow-md | 0 4px 12px rgba(0,0,0,0.3) | 0 4px 12px rgba(0,0,0,0.08) |

**Important:** Code blocks stay dark in both themes (like VS Code — code is always dark). Only `--bg-code` stays `#1e293b` in light, which is still dark but slightly lighter.

**Implementation:**
- Add `[data-theme="light"]` block at the end of styles.css
- Add `<script>` in `<head>` of every page (before CSS loads) to apply saved theme
- Add toggle button to topbar

---

## Feature 3: Live Cursor Sharing (Teacher ↔ Student)

### What it does

During a live lesson, when a student is stuck, teacher can:
1. Open the student's learning screen view
2. See what the student sees (current step, code, answers, scroll position)
3. Move their cursor on the student's screen — student sees a colored pointer with teacher's name
4. Select text/code — student sees the highlight
5. Student sees a small indicator: "👁 Вчитель дивиться"

This replaces the need for screen sharing tools. It works only on the learning-screen page.

### Architecture: WebSocket Rooms

**Technology:** Socket.IO on NestJS backend (`@nestjs/websockets` + `@nestjs/platform-socket.io`)

**Why WebSocket (not SSE, not WebRTC):**
- Bi-directional: both teacher and student send cursor data
- Low latency: cursor needs ~60-100ms updates to feel smooth
- Room-based: easy to pair teacher-student
- NestJS has native support
- Simpler than WebRTC (no STUN/TURN servers needed)
- More reliable than SSE for bi-directional

### Connection Flow

```
Teacher clicks "Переглянути" on student card in live lesson
  → Frontend opens WebSocket connection
  → Joins room: "watch:{lessonSessionId}:{studentId}"
  → Server notifies student's browser: "teacher_watching_start"

Student's browser receives "teacher_watching_start"
  → Shows indicator: "👁 Вчитель дивиться"
  → Starts sending state updates to the room
  → Starts rendering teacher's cursor

Teacher clicks "Закрити перегляд"
  → Sends "teacher_watching_stop"
  → Student hides indicator, stops sending detailed state
  → Room closed
```

### Data Channels

**Channel 1: Student → Teacher (state sync)**
Sent when teacher is watching. Throttled.

```
student:state (every 500ms, debounced)
{
  currentStepIndex: 3,
  codeEditorContent: "const dog = {\n  name: ...",
  codeEditorCursorPos: { line: 2, ch: 8 },
  selectedRadioOptions: { checkpoint1: "рудий" },
  scrollPosition: { x: 0, y: 340 },
  hintsRevealed: [0],
  lastError: "SyntaxError: Unexpected token",
  attemptCount: 3
}
```

```
student:cursor (every 50-100ms, throttled)
{
  x: 0.45,  // relative to viewport width (0-1)
  y: 0.62,  // relative to viewport height (0-1)
  elementId: "codeInput",  // closest interactive element
  timestamp: 1716900000000
}
```

**Channel 2: Teacher → Student (cursor + selections)**

```
teacher:cursor (every 50-100ms, throttled)
{
  x: 0.32,
  y: 0.48,
  visible: true,
  teacherName: "Інна"
}
```

```
teacher:selection (on change, debounced 200ms)
{
  type: "text" | "code",
  elementId: "codeInput" | null,
  startOffset: 12,
  endOffset: 25,
  // or for text content:
  xpath: "/html/body/div[3]/p[2]",
  text: "const dog"
}
```

```
teacher:annotation (optional, future)
{
  type: "arrow" | "highlight" | "comment",
  position: { x: 0.5, y: 0.3 },
  text: "Тут потрібна кома!"
}
```

### Teacher's View (what teacher sees)

**NOT an iframe of student's browser.** Instead:

Teacher's "watching" view is a **reconstructed read-only version** of the learning screen:
- Server sends student's current state (step, code, answers, errors)
- Teacher's browser renders the learning screen with that data
- Read-only: teacher can't edit student's code
- Teacher moves cursor → position sent to student
- Teacher selects text → selection sent to student

**Why reconstruction, not iframe/screen share:**
- Security: no access to student's full browser
- Performance: only relevant data transmitted, not pixels
- Control: we control exactly what teacher sees
- Works across different screen sizes
- No browser extension needed

**UI Layout (teacher watching mode):**
```
┌──────────────────────────────────────────────────┐
│ 👁 Перегляд: Петро │ Крок 3/7 │ 5 спроб │ ✕ │
├──────────────────────────────────────────────────┤
│                                                  │
│  [Reconstructed student learning screen]         │
│                                                  │
│  - Student's cursor shown as blue dot            │
│  - Teacher moves their own cursor (orange)       │
│  - Teacher can click to select/highlight         │
│  - Student's code editor content shown           │
│  - Student's errors shown                        │
│  - Real-time updates                             │
│                                                  │
├──────────────────────────────────────────────────┤
│ 💬 Швидке повідомлення: [input] [Надіслати]      │
└──────────────────────────────────────────────────┘
```

### Student's View (what student sees when teacher watches)

On student's learning screen, when teacher is watching:
- Top banner: "👁 Інна переглядає вашу сторінку" (dismissible? No, always visible while watching)
- Teacher's cursor: colored circle (orange/purple) with label "Інна", moves smoothly
- Teacher's selection: highlighted text in a teacher-color (orange background, semi-transparent)
- Student can still work normally — teacher's cursor doesn't interfere

### Performance Considerations

- **Cursor throttling:** 15 FPS (every ~66ms) is enough for smooth cursor — no need for 60fps
- **State sync:** debounced to 500ms for code, 200ms for scroll, instant for step changes
- **Connection:** only when teacher explicitly opens "watch" mode
- **Cleanup:** disconnect after 10 minutes of inactivity, or when teacher closes view
- **Bandwidth:** cursor = ~50 bytes per message × 15/sec = ~750 bytes/sec per direction. Negligible.
- **Scale:** one teacher watches one student at a time (could extend to multiple later)

### Backend Architecture

```
WebSocketGateway:
  @SubscribeMessage('join_watch_room')
  handleJoinRoom(client, { lessonSessionId, studentId, role })
    → Verify JWT, verify teacher owns this lesson
    → Join room "watch:{lessonSessionId}:{studentId}"
    → If role=teacher: notify student in room "teacher_watching_start"
    → If role=student: send initial state to teacher

  @SubscribeMessage('student:state')
  handleStudentState(client, data)
    → Broadcast to teacher in same room

  @SubscribeMessage('student:cursor')
  handleStudentCursor(client, data)
    → Broadcast to teacher in same room (throttled server-side)

  @SubscribeMessage('teacher:cursor')
  handleTeacherCursor(client, data)
    → Broadcast to student in same room

  @SubscribeMessage('teacher:selection')
  handleTeacherSelection(client, data)
    → Broadcast to student in same room

  @SubscribeMessage('leave_watch_room')
  handleLeaveRoom(client)
    → Notify student: "teacher_watching_stop"
    → Leave room
```

### NestJS Module Structure

```
apps/api/src/
  watch/
    watch.gateway.ts       # WebSocket gateway
    watch.module.ts
    watch.service.ts       # Room management, auth verification
    dto/
      cursor.dto.ts
      state.dto.ts
      selection.dto.ts
```

### Frontend (Vue) Implementation Notes

```
composables/
  useWatchSession.ts       # Teacher side: manage watch connection
  useBeingWatched.ts       # Student side: detect teacher, render cursor
  useCursorSync.ts         # Shared: throttled cursor position sending
  useStateSync.ts          # Student: debounced state broadcasting

components/
  TeacherCursor.vue        # Rendered on student screen: colored dot + name
  StudentMirrorView.vue    # Rendered on teacher screen: reconstructed page
  WatchingIndicator.vue    # "👁 Вчитель дивиться" banner
  TeacherSelection.vue     # Highlight overlay for teacher's selection
```

### When NOT to use cursor sharing

- Not for homework (asynchronous, no live session)
- Not for diagnostics (student should do alone)
- Not for competitions (unfair advantage)
- Only during live lessons, only when teacher explicitly opens it
- Teacher can only watch one student at a time (focus, not surveillance)

---

## How These Features Interact

### Lock/Unlock + Live Lesson
During live lesson, teacher sees which parts are locked/unlocked per student. Can bulk-unlock for the group. Unlock requests appear as notifications in live dashboard.

### Light Theme + All Pages
Theme toggle is global. Preference persists. Code blocks stay dark in both themes. All existing pages and new pages must support both themes.

### Cursor Sharing + Live Lesson Dashboard
Teacher clicks "Переглянути" on a student card → opens watch view in a new panel or modal. When watching, student card shows "👁 Переглядається" badge. Teacher can still see other students in the dashboard.

### Lock/Unlock + Homework
Completing homework does NOT auto-unlock parts (that would let students skip lessons). But homework completion IS visible in unlock request review — teacher can see "this student did their homework, probably ready to proceed."

---

## Implementation Priority

1. **Light theme** — pure CSS, no backend, add to all pages now
2. **Lock/unlock** — needs backend but simple data model, add UI mockup now
3. **Cursor sharing** — most complex, needs WebSocket infrastructure, create UI mockup now, build after core platform works

---

## Pages to Add/Update

| Page | Changes |
|---|---|
| styles.css | Add `[data-theme="light"]` variables block |
| All .html pages | Add theme toggle button in topbar + `<script>` for theme persistence |
| student-home.html | Show locked parts with 🔒 and unlock request button |
| learning-screen.html | Add "👁 Вчитель дивиться" indicator + teacher cursor rendering |
| live-lesson.html | Add "Переглянути" button on student cards → opens watch panel |
| New: course-view.html | Student's course/theme view showing locked/unlocked parts |
| New: watch-student.html | Teacher's view when watching a student (reconstructed learning screen) |
