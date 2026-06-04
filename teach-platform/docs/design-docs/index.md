# Design Docs Index

The HTML files in `../../pages/` are the design source of truth. This index
routes future agents to the correct design without loading every screen.

| Area | Design source | Notes |
|---|---|---|
| Auth | `../../pages/login.html` | Login/register visual behavior. |
| Student home | `../../pages/student-home.html` | Assigned courses, progress, homework, student dashboard. |
| Course view | `../../pages/course-view.html` | Course structure, part locks, unlock requests. |
| Learning screen | `../../pages/learning-screen.html` | Split learning workspace and student practice flow. |
| Teacher dashboard | `../../pages/teacher-dashboard.html` | Dense operational dashboard. |
| Live lesson | `../../pages/live-lesson.html` | Group live state and teacher intervention surface. |
| Homework | `../../pages/homework.html` | Student homework workflow. |
| Watch student | `../../pages/watch-student.html` | Lower-priority live student view reference. |
| AI analytics | `../../pages/ai-analytics.html` | Lower-priority analytics reference. |
| Course editor | `../../pages/course-editor.html` | Current course editor target design. |
| AI generator | `../../pages/ai-generator-v2-split.html` | Selected AI generator target design. |
| AI generator tags only | `../../pages/ai-generator-v1-wizard.html` | Not the chosen flow; only concept tag idea/styling can be borrowed. |
| Shared styles | `../../pages/styles.css` | Theme variables, glass UI, cards, controls. |

When implementing a page, inspect both the relevant HTML file and
`../../pages/styles.css`, then verify in browser after code changes.
