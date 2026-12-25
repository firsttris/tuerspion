# Türspion

A door page for the phone: someone rings, the phone gets a message, one tap shows the live picture,
lets you talk and opens the door. Self-hosted, for Tapo doorbells behind an H200 hub, with Home
Assistant.

> **Early days.** So far the repository holds the talk module; the app around it is being built.

| Part | State |
|---|---|
| Talk through the doorbell's speaker (`src/adapters/tapo`) | written, tested against a simulated hub |
| Ring signal, message and door lock through Home Assistant | next |
| Live picture through go2rtc | next |
| Page for the phone, sign-in with passkeys | next |

## Development

```sh
bun install
bun run check   # types, Biome, tests
```

License: AGPL-3.0, see [NOTICE](NOTICE) for the work this builds on.
