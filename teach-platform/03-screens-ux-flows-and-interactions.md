# 🗺️ Screens, UX Flows & Interaction Map

## Overview

This document describes every screen in the platform, what's on it, and how users navigate between them. Three user roles, three different experiences sharing one app.

---

## 1. Shared Screens (All Roles)

### 1.1 Login Screen

```
┌──────────────────────────────────┐
│                                  │
│        🎓 TeachPlatform          │
│                                  │
│   ┌────────────────────────┐     │
│   │ Email                  │     │
│   └────────────────────────┘     │
│   ┌────────────────────────┐     │
│   │ Password               │     │
│   └────────────────────────┘     │
│                                  │
│   [      Sign In       ]        │
│                                  │
│   Don't have an account?         │
│   Register →                     │
│                                  │
│   🇺🇦 UA  |  🇷🇺 RU              │
└──────────────────────────────────┘
```

- Language toggle in corner (persists to user preference after login)
- After login → redirect based on role

### 1.2 Registration Screen

```
┌──────────────────────────────────┐
│   Email                          │
│   Password                       │
│   Display Name                   │
│                                  │
│   [    Register    ]             │
│                                  │
│   Already have an account?       │
│   Sign in →                      │
└──────────────────────────────────┘
```

- After registration → student sees "Waiting for teacher to activate your account"
- No email verification (as per requirements)

---

## 2. Student Screens

### 2.1 Student Home / My Courses

What student sees after login:

```
┌──────────────────────────────────────────────────┐
│  🎓 TeachPlatform    [Profile ▼]  [🇺🇦/🇷🇺]       │
├──────────────────────────────────────────────────┤
│                                                  │
│  Welcome back, Masha! 👋                        │
│                                                  │
│  Your Courses                                    │
│  ┌────────────────────────────────────────┐      │
│  │  🐍 Python                             │      │
│  │  Progress: ████████░░ 72%              │      │
│  │  Current: Theme 5 - Tkinter            │      │
│  │  [Continue Learning →]                 │      │
│  └────────────────────────────────────────┘      │
│                                                  │
│  🔥 3-lesson streak!                             │
│  ⭐ 14 parts completed this month                │
│                                                  │
└──────────────────────────────────────────────────┘
```

- One or more assigned courses shown as cards
- Quick stats (streak, completion)
- "Continue" takes to last uncompleted part

### 2.2 Course View (Theme List)

```
┌──────────────────────────────────────────────────┐
│  ← Back    🐍 Python Course                      │
├──────────────────────────────────────────────────┤
│                                                  │
│  ✅ Theme 1: What is Python?         5/5 parts   │
│  ✅ Theme 2: Variables & Data Types  4/4 parts   │
│  ✅ Theme 3: Loops (while/for)       6/6 parts   │
│  ✅ Theme 4: Functions               5/5 parts   │
│  🔵 Theme 5: Tkinter Apps           2/5 parts   │
│  🔒 Theme 6: Telegram Bots          0/4 parts   │
│  🔒 Theme 7: Pygame                 0/6 parts   │
│  ...                                             │
│                                                  │
│  ── Progress: 22/40 parts ──                     │
│                                                  │
└──────────────────────────────────────────────────┘
```

- Completed themes → green checkmark
- Current theme → blue, expanded to show parts
- Locked themes → grey lock (linear progression) with faded UI
- Student can request manual unlocking from the teacher via an "Unlock Request" form
- Pending requests show a "⏳ Запит надіслано" status
- Teacher can override and unlock manually

### 2.3 Part View (The Main Learning Screen)

This is where the student spends most time:

```
┌──────────────────────────────────────────────────────────────┐
│  ← Back to Tkinter    Part 3: Buttons & Events    [3/5]     │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  [👁 Inna (Teacher) is watching your screen]                 │
│                                                              │
│  Step progress: ● ● ● ○ ○                                   │
│                 ↑ you are here                               │
│                                                              │
│  ═══════════════════════════════════════════════             │
│  Step 3: Try It — Add a Button Click Counter                 │
│  ═══════════════════════════════════════════════             │
│                                                              │
│  📝 Task: Modify the code below so that clicking             │
│  the button increments a counter and displays it.            │
│                                                              │
│  ┌──────────────────────────────┬──────────────────────────┐ │
│  │  Code Editor                 │  Output / Preview        │ │
│  │                              │                          │ │
│  │  import tkinter as tk        │  [Program output         │ │
│  │  root = tk.Tk()              │   appears here]          │ │
│  │  # your code here            │                          │ │
│  │                              │                          │ │
│  │                              │                          │ │
│  └──────────────────────────────┴──────────────────────────┘ │
│                                                              │
│  [▶ Run Code]    [💡 Hint (2 left)]    [🆘 I Need Help]     │
│                                                              │
│  Attempt 1/3 before solution is available                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Step types render differently:**

- **Explain step**: Rich text with code blocks, images, highlighted terms
- **Show step**: Read-only code editor with annotations/comments
- **Try step**: Pre-filled code editor with blanks/TODOs
- **Practice step**: Empty or minimal code editor with task description
- **Checkpoint step**: Multiple choice or short answer question

**Key interactions:**
- "Run Code" → sends to sandbox → shows output
- "Hint" → reveals progressive hints (first general, then more specific)
- "I Need Help" → sends notification to teacher with current code + step context
- After success → confetti/animation → "Next Step" button appears
- **Live Intervention** → if teacher starts "Watching", student sees the observation banner and an orange cursor replicating the teacher's mouse and highlights in real-time.

### 2.4 Help Request View (Student Side)

When student clicks "I Need Help":

```
┌──────────────────────────────────────┐
│  🆘 Help Request Sent!               │
│                                      │
│  Your teacher has been notified.     │
│  You can continue trying while       │
│  waiting for a response.             │
│                                      │
│  ── Teacher's Response ──            │
│  (waiting...)                        │
│                                      │
│  [Continue trying]                   │
└──────────────────────────────────────┘
```

- When teacher responds → notification appears in the learning screen
- Response shown inline, doesn't navigate away

### 2.5 Competition Screen (Student Side)

When teacher activates competition:

```
┌──────────────────────────────────────────────────────────────┐
│  🏆 COMPETITION MODE    ⏱ Time: 03:24                       │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Task: Write a function that reverses a string               │
│  without using [::-1]                                        │
│                                                              │
│  ┌──────────────────────────┐  Leaderboard:                  │
│  │  def reverse(s):         │  🥇 Artem    ✅ 01:45          │
│  │      # your code here    │  🥈 Dima     ✅ 02:30          │
│  │                          │  🔵 Masha    ... working       │
│  │                          │  🔵 Olena    ... working       │
│  └──────────────────────────┘                                │
│                                                              │
│  [▶ Submit]                                                  │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Teacher Screens

### 3.1 Teacher Home / Dashboard

```
┌──────────────────────────────────────────────────────────────┐
│  🎓 TeachPlatform    Teacher: Inna    [Profile ▼]  [🇺🇦/🇷🇺]  │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  📊 Quick Stats                                              │
│  Students: 24    Groups: 3    Active now: 8                  │
│                                                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ 📚 My       │  │ 👥 My       │  │ 📊 Analytics        │  │
│  │ Courses     │  │ Groups      │  │                     │  │
│  │             │  │             │  │                     │  │
│  │ Build &     │  │ Manage      │  │ Student progress    │  │
│  │ edit course │  │ students    │  │ over time           │  │
│  │ content     │  │ & groups    │  │                     │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
│                                                              │
│  🔔 Notifications (3)                                        │
│  • Olena requested help on "CSS Flexbox" — 2 min ago        │
│  • Petro requested unlock for Theme 6 — 1 min ago           │
│  • Dima completed Python Theme 4 — 15 min ago               │
│  • New registration: artem@mail.com — 1 hour ago            │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 Course Builder

```
┌──────────────────────────────────────────────────────────────┐
│  ← Back    📚 Course Builder: Python                         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Themes:                                                     │
│  ┌──────────────────────────────────────────────────┐       │
│  │ 1. What is Python?              ✅ Published      │       │
│  │ 2. Variables & Data Types       ✅ Published      │       │
│  │ 3. Loops                        ✅ Published      │       │
│  │ 4. Functions                    📝 Draft          │       │
│  │    └─ Parts:                                      │       │
│  │       • 4.1 What is a function    ✅ Ready         │       │
│  │       • 4.2 Parameters            ✅ Ready         │       │
│  │       • 4.3 Return values         🔄 In progress   │       │
│  │       • 4.4 Practice tasks        ⬜ Not started    │       │
│  │ 5. [+ Add Theme]                                  │       │
│  └──────────────────────────────────────────────────┘       │
│                                                              │
│  [🤖 Generate Next Theme with AI]                            │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 3.3 AI Content Generation Screen

```
┌──────────────────────────────────────────────────────────────┐
│  🤖 AI Content Generator — Theme 4: Functions                │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Your notes for AI:                                          │
│  ┌──────────────────────────────────────────────────┐       │
│  │ Cover: what is a function, why we need them,      │       │
│  │ def keyword, parameters, return, default values.  │       │
│  │ Level: beginners, age 13-16. Keep it fun.         │       │
│  └──────────────────────────────────────────────────┘       │
│                                                              │
│  [🤖 Generate Structure]    [🔄 Regenerate]                  │
│                                                              │
│  ── AI Proposed Structure ──                                 │
│  Part 1: "What is a function and why bother?"                │
│    - Explain: real-life analogy (recipe)                     │
│    - Show: simple function example                           │
│    - Try: write your first function                          │
│    - Practice: 2 tasks                                       │
│  Part 2: "Parameters — feeding data to functions"            │
│    - Explain: parameters concept                             │
│    - Show: function with parameters                          │
│    - ...                                                     │
│                                                              │
│  [✏️ Edit] [✅ Approve & Generate Content] [🔄 Regenerate]    │
│                                                              │
│  ── Additional comments for regeneration: ──                 │
│  ┌──────────────────────────────────────────────────┐       │
│  │ Add more about default parameter values           │       │
│  └──────────────────────────────────────────────────┘       │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 3.4 Part Content Editor

After AI generates content for a part:

```
┌──────────────────────────────────────────────────────────────┐
│  ← Back    Part 4.1: "What is a function?"    Status: Draft  │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  [Step 1: Explain] [Step 2: Show] [Step 3: Try] [Step 4: Practice]
│                                                              │
│  ── Step 1: Explain ──                                       │
│  ┌──────────────────────────────────────────────────┐       │
│  │  (Rich text editor with AI-generated content)     │       │
│  │                                                   │       │
│  │  Imagine you have a recipe for pancakes...        │       │
│  │  In Python, a function is like that recipe:       │       │
│  │                                                   │       │
│  │  ```python                                        │       │
│  │  def make_pancakes():                             │       │
│  │      print("Mix flour and milk")                  │       │
│  │      print("Cook on pan")                         │       │
│  │  ```                                              │       │
│  │                                                   │       │
│  └──────────────────────────────────────────────────┘       │
│                                                              │
│  [✏️ Edit Manually]  [🤖 Regenerate This Step]               │
│  [🖼️ Generate Visual]  [✅ Mark as Ready]                    │
│                                                              │
│  ── Regeneration comment: ──                                 │
│  ┌──────────────────────────────────────┐                   │
│  │ Make the analogy more fun for teens   │                   │
│  └──────────────────────────────────────┘                   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 3.5 Live Lesson Dashboard

The teacher's view during an active lesson (most important screen):

```
┌──────────────────────────────────────────────────────────────┐
│  📡 LIVE    Group: Python-2025-B    Theme: Functions         │
│  Students online: 6/7    Lesson time: 00:34:12              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Student        Part     Step    Time    Status    Actions   │
│  ─────────────────────────────────────────────────────────   │
│  Masha          4.2      Try     3m      ✅ Good    [View]   │
│  Dima           4.1      Pract.  7m      ⚠️ Slow   [View]   │
│  Artem          4.3      Expl.   1m      🚀 Fast   [View]   │
│  Olena          4.1      Pract.  5m      🔴 Help!  [Reply]  │
│  Sasha          4.2      Show    2m      ✅ Good    [View]   │
│  Vadym          4.1      Pract.  4m      ✅ Good    [View]   │
│  Katya          —        —       —       ⚫ Offline          │
│                                                              │
│  ── Help Requests ──                                         │
│  ┌────────────────────────────────────────────────┐          │
│  │  🔴 Olena — Part 4.1, Practice step            │          │
│  │  "I don't understand why my function doesn't    │          │
│  │   print anything"                               │          │
│  │  Her code:                                      │          │
│  │  ```                                            │          │
│  │  def greet(name):                               │          │
│  │      return "Hello " + name                     │          │
│  │  greet("Olena")                                 │          │
│  │  ```                                            │          │
│  │  Attempts: 3    Time on step: 5 min             │          │
│  │                                                  │          │
│  │  [Type response...]                              │          │
│  │  [🤖 AI Hint] [✅ Send] [👁 Watch student]       │          │
│  └────────────────────────────────────────────────┘          │
│                                                              │
│  ── Quick Actions ──                                         │
│  [🏆 Start Competition]  [📤 Send Code to All]               │
│  [📊 View Stats]  [⏸ Pause All]                             │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 3.6 Group Management

```
┌──────────────────────────────────────────────────────────────┐
│  ← Back    👥 Group: Python-2025-B                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Course: 🐍 Python                                          │
│  Students: 7                                                 │
│                                                              │
│  Student         Email              Overall Progress         │
│  ─────────────────────────────────────────────────────────   │
│  Masha           m@mail.com         ████████░░ 80%          │
│  Dima            d@mail.com         ██████░░░░ 60%          │
│  Artem           a@mail.com         ██████████ 100% 🌟      │
│  Olena           o@mail.com         ████░░░░░░ 40%          │
│  ...                                                         │
│                                                              │
│  [+ Add Student]  [📊 Detailed Analytics]                    │
│                                                              │
│  ── Pending Registrations ──                                 │
│  new_student@mail.com    [✅ Approve]  [❌ Reject]           │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 4. Navigation Map

```
                          ┌─────────┐
                          │  Login  │
                          └────┬────┘
                               │
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
      ┌──────────────┐ ┌─────────────┐  ┌───────────┐
      │ Student Home │ │ Teacher Home│  │Admin Panel │
      └──────┬───────┘ └──────┬──────┘  └─────┬─────┘
             │                │               │
      ┌──────┴──────┐  ┌─────┴─────┐   ┌─────┴─────┐
      ▼             │  ▼           ▼    ▼           │
  Course View       │  Course     Group  All Users   │
      │             │  Builder    Mgmt   Management  │
      ▼             │    │          │                 │
  Part View         │    ▼          ▼                 │
  (Learning)        │  AI Gen    Live                 │
      │             │  Screen    Lesson               │
      ├──── Help ───┤    │      Dashboard             │
      └─ Competition┘    ▼          ├─ Watch Student  │
                      Part Editor   ├─ Homework       │
                                    └─ AI Analytics   │
                                                      │
                      All screens share:              │
                      - Top nav with role-based items │
                      - Theme & Language toggles      │
                      - Profile dropdown              │
                      └───────────────────────────────┘
```

---

## 5. UX Principles for This Platform

### 5.1 Teenager-Friendly

- **Dark mode by default** but fully supports a one-click Light Mode toggle switch in the navigation bar.
- **Emojis and icons** throughout (not corporate/boring)
- **Micro-animations** on success (confetti, bouncing checkmark)
- **Casual language** in UI ("Awesome!" not "Submission accepted")
- **Fast, snappy** — no loading spinners longer than 1 second

### 5.2 Teacher-Efficient

- **One-click actions** wherever possible (approve student, send hint, regenerate)
- **Keyboard shortcuts** for common actions in lesson dashboard
- **Batch operations** (approve multiple students, publish entire theme)
- **Persistent state** — teacher can leave and come back, dashboard remembers

### 5.3 Simplicity Over Completeness

- **No settings pages with 50 toggles**
- **No complex navigation** — max 3 levels deep
- **Progressive disclosure** — advanced features hidden until needed
- **Empty states that guide** — when there's no data, show what to do next
