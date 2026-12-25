# Türspion

A door page for the phone: someone rings, the phone gets a message, one tap shows the live picture,
lets you talk and opens the door. Self-hosted, for Tapo doorbells behind an H200 hub, with Home
Assistant.

> **Early days.** The page runs as a demo with a simulated door. It refuses to start without the demo
> until there is a sign-in, because anyone in the network could open the door.

| Part | State |
|---|---|
| Page for the phone: talk button, slide to open, lock and unlock, recent events | works in the demo |
| Talk through the doorbell's speaker (`src/adapters/tapo`) | written, tested against a simulated hub |
| Ring signal and door lock through Home Assistant (`src/adapters/home-assistant`) | written, tested against a simulated server |
| Sign-in with passkeys, message on the phone, live picture through go2rtc | next |

## Development

```sh
bun install
bun run demo    # http://localhost:8095
bun run build   # also writes src/routeTree.gen.ts
bun run check   # types, Biome, tests
```

License: AGPL-3.0, see [NOTICE](NOTICE) for the work this builds on.
