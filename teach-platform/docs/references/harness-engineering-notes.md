# Harness Engineering Notes

Source: OpenAI, "Harness engineering: leveraging Codex in an agent-first world"
published February 11, 2026.

URL: https://openai.com/index/harness-engineering/

## Local Takeaways For TeachPlatform

- Use `AGENTS.md` as a table of contents and safety handoff, not as the only
  encyclopedia.
- Keep repository knowledge local, versioned, discoverable, and cross-linked.
- Prefer progressive disclosure: small first read, then targeted deeper docs.
- Treat plans as first-class artifacts with active and completed locations.
- Keep generated references for schema, routes, and matrices when useful.
- Capture human decisions and taste in docs or checks so future agent runs do
  not depend on chat memory.
- Avoid stale mega-docs by using indexes, source links, and verification notes.

This cleanup applies those principles additively: existing root docs stay
unchanged, while `../docs/` becomes the structured navigation layer.
