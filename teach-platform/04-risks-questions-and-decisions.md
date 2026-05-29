# ⚠️ Risks, Open Questions & Decisions to Make

## 1. Open Questions (Need Your Input)

### Q1: Individual Students vs Groups
> You mentioned you teach groups and sometimes individually. Should individual students exist **outside** of groups? Or should an individual student just be a "group of 1"?
>
> **My suggestion:** treat individual students as a group of one. Simplifies the data model and teacher workflow.

### Q2: One Teacher or Multiple Teachers?
> Is this platform only for you? Or could other teachers use it in the future?
>
> **Impact:** If only you → simpler auth, no "teacher management". If multiple → need teacher-to-group assignment, possibly teacher-to-course ownership.
>
> **My suggestion for v1:** Build for one teacher (you), but keep data model flexible enough to add more teachers without major refactoring.

### Q3: Course Content — One Language or Bilingual?
> Your UI is bilingual (UA/RU). But what about course **content** (explanations, tasks)? Should AI generate content in both languages? Or only in one language that students read?
>
> **Options:**
> - A) Content in one language (likely Ukrainian), UI in both
> - B) Content generated in both languages, student sees their preferred one
> - C) Content in one language, with a "translate" button that calls AI on-the-fly
>
> **My suggestion:** Option A for v1 (content in Ukrainian, UI bilingual). Option C as v2 feature. Option B is too expensive on AI calls.

### Q4: How Many Students Concurrently?
> What's your typical group size? And maximum? This affects:
> - WebSocket capacity
> - Code execution load
> - Real-time dashboard design
>
> **Assumption:** 5-15 per group, max 1-2 groups active simultaneously. ~30 max concurrent students.

### Q5: Should Themes Be Reusable Across Groups?
> If you teach Python to Group A and Group B, do they use the same course content? Or do you want to customize per group?
>
> **My suggestion:** Same course content, but per-group progress tracking. If you need to adjust difficulty — add/skip parts per group, not duplicate the whole course.

### Q6: Competition — Within Group Only?
> Are competitions only during live lessons within a group? Or could there be cross-group or async competitions?
>
> **My suggestion for v1:** Within-group, live only. Simple and fun. Cross-group is a v2 feature.

### Q7: Student Code — How Long to Store?
> Should every code submission be stored forever? Or just the latest successful one?
>
> **Impact:** Storage costs, ability to review student history, debugging student issues.
>
> **My suggestion:** Store all submissions for at least the current school year. Cheap storage, very useful for analytics and debugging.

### Q8: Tkinter/Pygame — How to Show Output?
> Text-based Python is easy (show stdout). But Tkinter and Pygame create **visual windows**. How to handle this?
>
> **Options:**
> - A) Don't run in browser — students install Python locally for those topics, platform just hosts the task description and code
> - B) Screenshot-based — run on server, capture window screenshot, send to student
> - C) Use a web-based Python runtime that supports graphics (complex, limited)
>
> **My suggestion:** Option A for v1 (Tkinter/Pygame are local). Option B as a stretch goal. For platform practice — use text-based Python tasks.

---

## 2. Potential Risks

### Risk 1: AI Content Quality
**What could go wrong:** AI generates explanations that are incorrect, too complex for teenagers, or culturally inappropriate.

**Mitigation:** Teacher ALWAYS reviews and approves. Never auto-publish AI content. Add a "report problem" button for students to flag confusing content.

### Risk 2: Code Sandbox Security
**What could go wrong:** Student submits malicious code that breaks out of sandbox, accesses server resources, or attacks other users.

**Mitigation:**
- Use proper isolation (containers, sandboxed processes)
- No network access from sandbox
- Strict time and memory limits
- Never run student code in the main application process
- Regular security audits

### Risk 3: Real-time Scalability
**What could go wrong:** WebSocket connections drop, teacher dashboard lags, help requests are delayed during a live lesson.

**Mitigation:**
- Start simple, test with real load early
- Fallback to polling if WebSockets fail
- Dashboard should work even with degraded real-time (refresh button)
- Don't rely solely on real-time for critical data (progress saved immediately to DB)

### Risk 4: AI API Cost Overruns
**What could go wrong:** Many regeneration requests or help hint requests cause high AI API bills.

**Mitigation:**
- Cache identical prompts
- Rate limit AI calls per user per hour
- Use a cost-effective model tier (as planned with Gemini Flash)
- Show teacher a "you've used X regenerations today" counter
- For help hints: try template-based hints first, AI only if template doesn't match

### Risk 5: Scope Creep
**What could go wrong:** Trying to build everything at once, never launching.

**Mitigation:**
- Strict v1 scope (defined in brainstorm doc)
- Launch with ONE programming language (Python) and ONE group
- Add web track after Python works well
- Add gamification/competitions after core learning flow is solid

### Risk 6: Internet Connectivity (Ukraine Context)
**What could go wrong:** Power outages, network instability, students dropping mid-lesson.

**Mitigation:**
- Auto-save student code every N seconds to server
- Progress saved at each step completion (not just part completion)
- Reconnect logic for WebSocket (auto-retry with backoff)
- Student can continue from where they left off after reconnection
- Lesson dashboard shows "last seen" for offline students

---

## 3. Key Decisions to Make Before Coding

| # | Decision | Options | Impact |
|---|---|---|---|
| 1 | Start with which track? | Python first / Web first / Both | Development speed, testing quality |
| 2 | Code execution approach | Server sandbox / Client-only for web / Hybrid | Architecture complexity, security |
| 3 | Database choice | Relational (Postgres) / Document (Mongo) / SQLite for start | Data model, scaling, simplicity |
| 4 | Deployment target | Your own server / Cloud hosting / Both | Cost, maintenance, reliability |
| 5 | AI model for content gen | Gemini Flash / Other / Multiple | Cost, quality, latency |
| 6 | How detailed should progress tracking be? | Per-part / Per-step / Per-keystroke | Storage, privacy, usefulness |
| 7 | What's v1 launch timeline? | 1 month / 3 months / "when ready" | Scope decisions, priority |

---

## 4. Things to Avoid

1. **Don't build a full IDE** — a simple code editor with syntax highlighting is enough
2. **Don't build real-time collaborative editing** — students edit their own code, teacher can view (read-only)
3. **Don't build video conferencing** — use Zoom/Meet for that, platform is for structured practice
4. **Don't build a CMS** — course content is generated by AI and edited inline, not a generic content management system
5. **Don't build user analytics dashboards** (Google Analytics-style) — simple progress charts are enough
6. **Don't over-normalize the database** — some denormalization is fine for speed and simplicity
7. **Don't add social features** — no chat between students, no forums, no profiles. This is a focused learning tool
