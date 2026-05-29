# 🛡️ Anti-Cheating & Honest Learning Strategy

## The Problem

Teenagers are smart and motivated to finish quickly — not always to learn. Common cheating patterns in coding education platforms:

1. **Copy-paste from solution** — student views solution, copies it, pretends they solved it
2. **Copy from classmate** — during live lesson, student copies code from a friend via chat/screen share
3. **AI-generated answers** — student uses ChatGPT/Gemini in another tab to solve the task
4. **Pattern matching** — student notices that all tasks follow the same template and guesses the answer shape without understanding
5. **Tab-switching** — student opens the solution/answer page in another tab and copies
6. **Minimal effort skip** — student clicks through explanations without reading, fails practice, views solution, moves on

The platform should **not** try to prevent all cheating through surveillance. That creates an adversarial relationship. Instead, it should make **honest learning easier and more rewarding than cheating**, and make cheating **detectable** so the teacher can intervene.

---

## Core Philosophy

> **Make understanding visible, not just output correct.**

A student who copied the right answer has correct output but can't explain why it works. The platform should regularly check *understanding*, not just *code correctness*.

---

## Strategy 1: Multi-Layer Verification

Don't rely on a single "write code → check output" loop. Mix task types so that copying one answer doesn't mean the student passes.

### For each Part, include at least:

| Layer | What it checks | Hard to cheat? |
|---|---|---|
| **Practice task** | Can write code | Easy to cheat (copy) |
| **Predict output** | Understands what code does | Medium (must think) |
| **Explain the result** | Can verbalize reasoning | Hard to fake |
| **Modify existing code** | Can adapt, not just copy | Medium-hard |
| **Debug task** | Understands *why* things break | Hard to copy |

If a student completes the practice task in 10 seconds but fails "predict output" — that's a signal.

### The Checkpoint Gate

At the end of each Part, a **checkpoint** step that is *different* from the practice:
- A short quiz ("what does this code print?")
- A "predict and explain" question
- A small modification of the concept applied to new context

This can't be solved by copying the practice solution.

---

## Strategy 2: Behavioral Signals (Not Surveillance)

The platform should **not** track mouse movements, keystrokes, or tab switches aggressively. That's creepy for minors and creates false positives.

Instead, track **natural learning signals** that indicate honesty or cheating:

### Signals That Suggest Real Understanding

| Signal | Meaning |
|---|---|
| Gradual improvement across attempts | Student is learning from errors |
| Time spent reading explanation before practice | Student engages with material |
| Uses hints progressively (not jumping to solution) | Student tries before giving up |
| Passes checkpoint after practice | Knowledge transferred |
| Different code style than solution | Student wrote their own version |
| Makes "creative" mistakes (not just typos) | Student is thinking, not copying |

### Signals That Suggest Cheating/Shallow Learning

| Signal | Meaning |
|---|---|
| Practice solved instantly but explanation step skipped | Possibly copied |
| Solution viewed → immediately passed with identical code | Definitely copied |
| Time on explanation: 3 seconds, time on practice: 5 seconds | Didn't read or think |
| Code is character-for-character identical to solution | Copied solution |
| Always passes practice but fails checkpoints | Doesn't understand, just copied |
| Inconsistent speed: some parts instant, some very slow | Copied fast ones, struggled on ones they couldn't find answers for |

### What to Do With Signals

**Don't auto-punish.** Instead:
1. Flag the student's part as **"fragile success"** (from doc 05's student state model)
2. Show the teacher a summary: *"Masha completed Part 3 in 40 seconds, code matches solution exactly, but failed checkpoint question"*
3. Let teacher decide: assign review task, talk to student, or let it go
4. Automatically schedule a **review task** on that concept later

---

## Strategy 3: Task Variants (Anti-Copy-From-Friend)

The simplest anti-cheating technique for live lessons: **give different variants to different students.**

### How It Works

For each practice task, have 2-4 variants:
- Same concept, different numbers/values
- Same concept, different variable names
- Same concept, different story context
- Same structure, slightly different requirements

Example — "Write a loop" task:

| Variant A | Variant B | Variant C |
|---|---|---|
| Print numbers 1 to 10 | Print numbers 5 to 20 | Print even numbers 2 to 16 |

All test the same skill (for loop), but copying from a neighbor doesn't work because the expected output is different.

### Implementation

- AI generates variants during content authoring (teacher reviews)
- During a lesson, each student gets a randomly assigned variant
- Teacher sees "Variant A/B/C" next to each student in dashboard
- All variants count the same for progress
- **Competition mode**: everyone gets the SAME variant (fair comparison)

---

## Strategy 4: Code Similarity Detection (Lightweight)

For submitted code, run a **simple** similarity check:

1. **Against the stored solution**: if student code is >95% identical to the built-in solution → flag as "possibly copied from solution"
2. **Against other students in the same group/session**: if two students submit nearly identical code (same variable names, same structure, same comments) → flag as "possibly copied from each other"

### How to Implement (Simple)

- Normalize code: strip comments, normalize whitespace, standardize variable names
- Compare using basic text similarity (not complex plagiarism detection)
- Threshold: >90% similarity → flag
- Teacher sees the flag, not the student
- Teacher decides what to do

### What NOT to Build

- Full plagiarism detection system (like MOSS/JPlag) — overkill for v1
- Real-time keystroke comparison — too invasive
- IP/device tracking to detect "same device" — privacy concern with minors

---

## Strategy 5: Make Solution Viewing Productive, Not Shameful

Since students WILL look at solutions, make it a learning moment rather than a defeat:

### The "Solution Study" Flow

When student clicks "View Solution" after 3 failed attempts:

```
1. Show solution with step-by-step explanation (not just raw code)
2. Ask: "Which part did you not know?"
   - Student selects: syntax / logic / concept / all of it
3. Hide the solution
4. Give a MODIFIED version of the same task (variant)
   - "Now try a similar task without looking"
5. If student passes the variant → mark as "learned with help"
   If student fails → mark as "needs review"
```

This means viewing the solution doesn't give free progress. The student must demonstrate understanding with a follow-up task.

### Teacher Visibility

Teacher sees:
- "Masha viewed solution on Part 3.2, then passed variant B on second attempt"
- This is MUCH more useful than just "Masha completed Part 3.2"

---

## Strategy 6: Progressive Trust Model

Not all students cheat. Don't punish honest students with excessive checks.

### Trust Levels (Invisible to Student)

| Level | Criteria | Platform Behavior |
|---|---|---|
| **New** | Just started | Full learning path (all steps required) |
| **Building** | Some parts completed honestly | Can skip explanation steps if passes practice |
| **Trusted** | Consistently passes checkpoints, no flags | More freedom, fewer mandatory steps |
| **Flagged** | Multiple cheating signals | Extra checkpoints, teacher notified, variants enforced |

The system adjusts automatically. A "trusted" student who suddenly starts showing cheating signals gets quietly downgraded.

### Teacher Override

Teacher can manually:
- Mark any student as "needs attention" (forces full path + variants)
- Clear flags ("I talked to them, it's fine")
- Exempt specific students from variant randomization (e.g., students with learning difficulties who benefit from seeing the same task)

---

## Strategy 7: The "Explain" Requirement

The hardest-to-cheat practice type: **make the student explain in their own words.**

After completing a key concept part, occasionally ask:

> *"Explain in 1-2 sentences: why does a `while` loop need a condition that eventually becomes false?"*

This can be:
- Free text (teacher reviews manually, or AI checks for key ideas)
- Multiple choice (easier to auto-check but slightly gameable)
- "Choose which explanation is correct" (good middle ground)

Don't overuse this — once per theme is enough. It's a periodic understanding check, not an essay assignment.

---

## Strategy 8: Competitions as Anti-Cheat

Competitions naturally fight cheating because:
- Everyone gets the **same** task at the **same** time
- Time pressure makes looking things up harder
- Teacher is watching the leaderboard live
- Results are visible to the group (social accountability)
- It's the one place where speed actually matters

Use competitions as **diagnostic moments**: if a student who "completed everything" performs poorly in competition, it reveals shallow learning.

---

## Summary: What to Build for V1

### Must Have (v1)
1. ✅ Checkpoints at end of each Part (predict/explain, not just code)
2. ✅ "Fragile success" tagging (solution viewed, many attempts, checkpoint failed)
3. ✅ Teacher visibility of cheating signals in dashboard
4. ✅ "View solution" followed by a variant task (not free pass)
5. ✅ Simple code similarity check against stored solution

### Nice to Have (v2)
6. Task variant randomization per student
7. Code similarity check between students
8. Progressive trust model
9. "Explain in own words" steps
10. AI-powered explanation quality checking

### Do NOT Build
- Keystroke/mouse tracking
- Tab-switch detection
- Device fingerprinting
- Automated cheating accusations shown to students
- Public shaming (leaderboard of "who cheated")

---

## The Right Mindset

The platform should feel like a **coach**, not a **prison guard**. 

The goal is:
- Students **want** to learn honestly because the experience is engaging
- Cheating is **detectable** but not **punished automatically**
- Teacher has **information** to help, not to blame
- The system **adapts** to make cheating less effective (variants, checkpoints, review tasks)
- Viewing solutions is **part of learning**, not a failure

Most teenage "cheating" is actually "I don't understand and I'm embarrassed to ask for help." The best anti-cheat feature is a great help request system.
