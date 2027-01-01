# Notes for Claude

## Working rules

- Work happens directly on `main`, in small commits; no pull requests unless asked. No force-push.
- The repository is public: no addresses, device ids, serial numbers, credentials or pictures of a
  real home, in code, tests, docs or commit messages.
- Code, comments, docs and commits in English; the interface in German and English (Paraglide).
- No E2E suite on the production server; the CI runs it.

## Reference implementations

Base details on the sources, not on memory:

- **nell96-au/tapo-hub-talk** (`tapo_hub_talk.py`): talk through an H200 hub.
- **JurajNyiri/pytapo** (`media_stream/session.py`, `crypto.py`): login and encryption on port 8800.
- **AlexxIT/go2rtc** (`pkg/tapo`, `internal/webrtc`): the live picture.

## Safety

- The door only moves on a person's action in the app. No automation, no retry after an error.
- A door command needs a signed-in person and is logged with their name. Passkeys as a second check
  before opening are planned.
- Home Assistant's token and the Tapo password stay on the server.

## Code style

Technology choices follow `tech-stack.md` in firsttris/workflows; `firsttris/funkloch` is the model
for the structure (no Nitro, `serve.ts` with `Bun.serve`).

Functional, not object-oriented: pure functions in `src/core`, side effects at the edges, no
classes. Split a file past ~400 lines, a function past ~80. Zod at every boundary.
