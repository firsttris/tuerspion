# Türspion

A door page for the phone: someone rings, the phone gets a message, one tap shows the live picture,
lets you talk and opens the door. Self-hosted, for Tapo doorbells behind an H200 hub, with Home
Assistant.

> **Early days.** Sign-in, settings and the page work. Live picture, talking and the lock are written
> and tested against stand-ins, but not yet proven on a real door.

## Setup

One container, on the host's network (WebRTC needs port 8555 in the LAN), behind a proxy with HTTPS:
browsers only hand out the microphone on a secure page. See [docker/Dockerfile](docker/Dockerfile).

| Variable | Meaning |
|---|---|
| `TUERSPION_URL` | where the phones open the app |
| `HOME_ASSISTANT_URL` | default `http://localhost:8123` |
| `RING_ENTITY`, `LOCK_ENTITY` | the doorbell's binary sensor and the lock |
| `LIGHT_ENTITY` | the doorbell's lamp, optional |
| `NOTIFY_SERVICES` | phones to tell, comma-separated: `mobile_app_my_phone` |
| `TAPO_HUB`, `TAPO_DEVICE_ID` | the hub's address and the doorbell's id behind it |
| `HOST`, `PORT`, `WEBRTC_PORT`, `DATA_DIR` | `0.0.0.0`, `8095`, `8555`, `/data` |
| `TUERSPION_DEMO` | `1`: a simulated door without sign-in |

The first visit asks for the setup code from the log. The Home Assistant token and the Tapo password
are entered on the settings page and never leave the server again.

## Development

```sh
bun install
bun run demo    # http://localhost:8095
bun run build   # also writes src/routeTree.gen.ts
bun run check   # types, Biome, tests
```

License: AGPL-3.0, see [NOTICE](NOTICE) for the work this builds on.
