<div align="center">

<h1>See who rings. Talk. Open the door.</h1>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.png">
  <img src="docs/hero-light.png" alt="Türspion: the door page on a phone with live picture, talk and slide to open, next to the 3D-printed doorbell housing" width="900">
</picture>

**A self-hosted door page for the phone, for Tapo doorbells behind an H200 hub, with Home Assistant.**

Someone rings, the phone gets a message, one tap shows the live picture, lets you talk and opens the door.
And because our doorbell was falling apart, it gets a new 3D-printed housing too.

![Status: early](https://img.shields.io/badge/Status-early-orange)
[![CI](https://github.com/firsttris/tuerspion/actions/workflows/ci.yml/badge.svg)](https://github.com/firsttris/tuerspion/actions/workflows/ci.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-41BDF5?logo=homeassistant&logoColor=white)](https://www.home-assistant.io/)

[Why?](#why-türspion) •
[Features](#features) •
[Quick start](#quick-start) •
[Housing](#a-new-housing-for-the-d230) •
[FAQ](#faq) •
[Development](#development)

<sub>Deutsch: selbst gehostete Türseite fürs Handy, für Tapo-Klingeln am Hub H200 mit Home Assistant. Die Oberfläche gibt es auf Deutsch und Englisch.</sub>

</div>

> [!WARNING]
> **Early days:** proven on one real Tapo D230: ring message, live picture, talking both ways and the lamp.
> The lock commands are written and tested against stand-ins, but **not yet tried on a real door**.

## Why Türspion?

The doorbell worked, its app did the job, but the picture, the lock and the message lived in different places.
Türspion puts them on one page, on your own server.

- **One tap from the message to the door**: picture, talk and lock on one screen
- **No new hardware**: it uses the Tapo doorbell and the Home Assistant you already have
- **The door only moves when a person says so**: no automation, no retry after an error, every command logged with a name
- **Secrets stay on the server**: the Home Assistant token and the Tapo password never go back to the browser

## Features

| Area | What it does | State |
|---|---|---|
| 🔔 Ring | Message on the phone through the Home Assistant app | proven |
| 📹 Live picture | WebRTC through go2rtc; the first picture took 1 to 5.4 seconds | proven |
| 🎙️ Talk | Hold to talk; the door's sound with equaliser and volume control | proven |
| 💡 Light | Switches the doorbell's lamp from the picture | proven |
| 🔓 Lock | Slide to open, unlock, lock, through any Home Assistant `lock` | not yet tried on a real door |
| 👥 People | One account per person, a log of rings and commands | works |
| 🧪 Demo | A simulated door, no hardware and no sign-in needed | works |

## Screenshots

<table>
  <tr>
    <td width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-door-dark.png"><img src="docs/screenshot-door-light.png" alt="Door page in demo mode: picture, hold to talk, slide to open, unlock and lock"></picture><br><sub><b>The door</b>: picture, talk, open (demo)</sub></td>
    <td width="33%"><img src="docs/screenshot-settings.png" alt="Settings with the connections to Home Assistant and the Tapo doorbell"><br><sub><b>Settings</b>: what is connected, who may sign in</sub></td>
    <td width="33%"><img src="docs/housing.png" alt="3D model of the new doorbell housing with dark front, name plate and large bell button"><br><sub><b>Housing</b>: 3D model, printed parts only</sub></td>
  </tr>
</table>

## Quick start

Just looking? The demo needs [Bun](https://bun.sh/) and nothing else:

```sh
bun install
bun run demo    # http://localhost:8095
```

For a real door you need a Tapo doorbell behind an H200 hub, Home Assistant with the `tapo_control`
integration, and a proxy with HTTPS: browsers only hand out the microphone on a secure page.
There is no ready-made image yet, so build it:

```sh
podman build -f docker/Dockerfile -t tuerspion .
```

Run it as one container on the host's network (WebRTC needs port 8555 in the LAN) with a volume at `/data`:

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

## A new housing for the D230

Sunlight had ruined the original front: the lens of the motion sensor was gone. The electronics move
into a printed front, the original back lid with the battery stays.

<img src="docs/housing-exploded.png" alt="Exploded view: front plate, light window, name plate, button and body" width="380">

- 95 × 152 × 35.7 mm, printed on a Creality K1C, sliced with Creality Print. PLA for test prints, PETG
  or ASA outdoors.
- A large rectangular button and the name plate in a second colour. The old switch sits behind the button.
- No opening for the motion sensor: without its lens it is useless. The sensor stays on the board.
- The light board moves 18.5 mm up, into the space the motion sensor leaves.
- The speaker faces down, as in the original.
- Battery power for now, a cable later.

> [!CAUTION]
> **Never put 5 V on the four battery contacts.** The cell has 3.6 to 4.2 V and the pinout is unknown.

### What the test prints taught us

1. **A flat drilling template first.** It cost 5 g and confirmed outline and lid screws.
2. **Post positions from one photo were up to 3 mm off.** Two photos of the board in the print, taken from
   different angles, gave the right ones. The caliper confirmed the distance: 54.1 against 54.2.
3. **Boards must not overlap** if only short screws are at hand. A loose spacer between them was no good.
4. **Two small supports let the light board wobble.** Now it lies on a flat area, two pins go through
   its holes, and hot glue holds it.
5. **The microphone tube needs 7.8 mm.** 6.8 was about 1 mm too tight.
6. **The camera should end flush with the front plate**, rather a little out than in, or the edge of
   the hole shows in the picture.
7. **The infrared LEDs need no visible holes.** The original black front has none there, so its plastic
   lets infrared through. Not every black filament does: hold a TV remote behind a 0.6 mm sample and
   look through a phone camera.
8. **The light sensor does need its small opening**, with a clear window in front.

<details>
<summary><b>Measurements of the original, in millimetres</b></summary>

Millimetres. x from the centre line, left is negative seen from the front. y from the top edge of the
original shell.

| Part | Value |
|---|---|
| Shell | 146 × 54.4, depth 27.8, wall 2.95 |
| Back lid | rim 4.9 thick, battery tray reaches 18.9 into the shell |
| Six lid screws | x ±21.75 / ±23.2 / ±21.75 at y 5.3 / 55.4 / 140.4, core hole 1.8 |
| Main board posts | A at −17.6 / 9.7, B at 20.5 / 48.3, 54.2 apart |
| Shell rim to top of these posts | 15 to 16; fixes where the battery contacts sit |
| Main board to front of the lens | about 14.8 |
| Microphone, camera, green LED | y 7.5, 23.2, 38.2 |
| Motion sensor, light sensor, light window | y 54.0, 73.7, 96.5 |
| Light window | 44.6 × 8.7 |
| Light board | 43.4 × 29.9, two holes 3.2 wide, 38.1 apart, 8 above the LED row |
| Infrared LEDs | 26 apart, 10.4 above the LED row |
| Light sensor | 22.8 above the LED row |
| Switch board | 14.4 × 6.3, two holes 2.0 wide, offset 11.2 × 3.0 |
| Speaker, microphone | 15.2 × 24 × 4.4; ø 5.9, with its rubber ring 6.6 |

</details>

### Still open

- [ ] Does the ribbon cable between the boards reach without a kink?
- [ ] Do the spring contacts meet the battery tray with the lid on?
- [ ] Height of the switch above its board; it only affects the button
- [ ] Solder the microphone cable (red to the printed "+") and measure the switch
- [ ] Infrared test with the black filament, and night vision without glare
- [ ] Print the full housing, then test picture, sound and rain
- [ ] Try the lock commands, standing at the door

## FAQ

<details>
<summary><b>What did we learn about the D230 and the H200?</b></summary>

Observed on one D230 (EU, hardware V1) behind an H200. Firmware updates may change it.

- **Ring:** the hub broadcasts it on UDP port 20005. The Home Assistant integration `tapo_control`
  turns that into a binary sensor, practically at once.
- **Picture:** comes through the hub with go2rtc. The doorbell sleeps on its battery, so the first
  picture took 1 to 5.4 seconds.
- **Talking:** needs `type=talk` in the URL, encrypted audio, and a silent session first that wakes the
  doorbell. Unencrypted audio is accepted but stays silent, so the speaker entity in Home
  Assistant did not work for us.
- **Sound from the door:** more gain alone gave distortion and feedback. Little gain, an equaliser and
  a volume control sounded best.
- **Lamp:** switches itself off after five minutes.
- **Ghost rings:** ours rang by itself every 30 to 45 seconds. With the yellow and white switch cable
  unplugged it stopped, so the old switch is the suspect. Not measured yet.
</details>

<details>
<summary><b>Does it work with other doorbells?</b></summary>

Not tested. Picture and talk are written for a Tapo doorbell behind an H200. Ring and lock come from Home Assistant.
</details>

<details>
<summary><b>Does it work away from home?</b></summary>

Not tested yet. The live picture needs a direct way to port 8555, so a VPN such as Tailscale is the plan.
Do not open the page to the internet.
</details>

<details>
<summary><b>Where are the CAD files?</b></summary>

Not in this repository yet. They follow once the full housing is printed and fits.
</details>

## Development

```sh
bun install
bun run demo    # http://localhost:8095
bun run build   # also writes src/routeTree.gen.ts
bun run check   # types, Biome, tests
```

License: AGPL-3.0, see [NOTICE](NOTICE) for the work this builds on.
