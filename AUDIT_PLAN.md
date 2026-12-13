# PolitMicro audit plan

## Audit snapshot

- The copied `main` branch is a single-page prototype in `index.html`; there is no package manifest, test suite, or build configuration.
- The course data describes 66 micro-lessons, while 10 lessons are currently implemented and reachable. The interface labels the prototype and marks unfinished content.
- Lesson progress, quiz answers, review scheduling, and tutor messages are held in memory. Only the selected language is stored in `localStorage`.
- The tutor is a canned demo, not a connected AI service. The teacher dashboard also identifies its numbers as sample data.

## Prioritized work

### P0 — Render user-provided tutor text safely

**Finding:** Free-form input is stored as chat text in `reply()` and later interpolated into an HTML string assigned to `#app.innerHTML`. The `esc()` helper currently returns its input unchanged and is not used. This creates an unsafe HTML rendering path for text entered by the user.

**Work:** Render chat text as text (for example, with text nodes/`textContent`) or consistently encode it at the HTML boundary. Remove or replace the no-op helper, and review every dynamic value that reaches the HTML renderer.

**Done when:** Entered markup is displayed literally and cannot create elements or run event handlers; ordinary Russian/Kazakh chat and canned responses still render correctly; a regression test covers the input case.

### P1 — Define and implement progress persistence

**Finding:** A reload resets completion, answers, review intervals, and chat; only the language preference survives.

**Work:** Decide which learning state should persist, define a versioned storage shape and reset/migration behavior, then persist and restore that state. Keep demo state clearly distinguished from real learner records.

**Done when:** The agreed state survives reloads, invalid or outdated saved data is handled safely, and users can reset progress without losing unrelated preferences.

### P1 — Add focused behavior tests and smoke checks

**Finding:** There is no automated test or build setup, despite interactive navigation, lesson steps, scoring, and review scheduling.

**Work:** Establish a lightweight test setup and cover the highest-risk behaviors: safe tutor rendering, lesson answer gating/completion, quiz scoring, review interval updates, and language selection. Add a browser smoke check for direct section links and mobile layout.

**Done when:** Tests run from a documented command and the core flows pass in both languages.

### P2 — Separate application code and curriculum data

**Finding:** Styling, UI, state transitions, and a large bilingual curriculum dataset are all embedded in one 636-line HTML file.

**Work:** After the safety and behavior baselines are in place, split styles, application logic, and lesson data into focused files without changing the prototype’s behavior.

**Done when:** The page remains runnable as a static app, all 10 current lesson flows work, and the test suite passes after the move.

### P2 — Improve navigation and operational polish

**Finding:** Section changes use `history.replaceState`, so normal browser Back/Forward navigation does not step through prior sections. The page also relies on Google Fonts for its preferred typeface.

**Work:** Choose intended Back/Forward behavior and use history entries or explicit navigation accordingly. Confirm the system-font fallback is acceptable offline, or provide a privacy/offline-friendly font option.

**Done when:** Section navigation behaves consistently with the chosen history model, direct hash links continue to work, and the UI remains legible offline.

### P3 — Expand beyond the prototype

**Finding:** Only 10 of the 66 planned lessons are interactive; tutor responses and teacher metrics are demo data.

**Work:** Prioritize and add the remaining curriculum content. Treat a real AI tutor or teacher analytics as separate product work requiring service, privacy, and data requirements; do not present canned responses or sample metrics as live functionality.

**Done when:** Published lesson coverage is explicit and any live service-backed feature is clearly distinguished from demo behavior.

## Suggested order

1. Make dynamic tutor rendering safe and add its regression test.
2. Add focused tests for current behavior.
3. Decide and implement progress persistence.
4. Split the single file while preserving the tested behavior.
5. Improve navigation/offline behavior, then expand the prototype based on product priorities.
