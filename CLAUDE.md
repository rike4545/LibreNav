# LibreNav — instructions for AI assistants

1. Read `CONTEXT.md` before starting. It holds the current focus, locked decisions and the
   build/test commands.
2. Standing rules:
   - Never describe the app as free (app copy, README, store text, PR descriptions, code comments).
   - Do not request or trigger Codex reviews (e.g. "@codex review") on pull requests.
   - Prefer complete, compiling file replacements over fragments; no placeholder or "coming soon" screens.
   - Nothing is done until the checks in `CONTEXT.md` pass. Report plainly when UI tests, device-only or network-dependent checks could not run.
3. Session handoff: when asked to "wrap up" / "session handoff", or before clearing a long session:
   - Update `CONTEXT.md` (focus, decisions, open questions, "Pick up here", date). Keep it short — this repo is public.
   - Then reply in chat with a handoff summary: where it started; what shipped (PRs/commits); key files;
     running state (simulators, servers) with how to stop them; verification commands and results;
     deferred items; one-line "pick up here".
