# Housing for the Tapo D230

Printed parts for the electronics of a D230. The original lid with the battery tray stays.
Version 2, 27 December 2026: printed completely in PLA, everything fits.

## Parts

| File | Part | Colour |
|---|---|---|
| `housing.stl` | body | grey |
| `button-base.stl` | base of the button | grey |
| `button.stl` | button | grey or light |
| `pins.stl` | five pins, one spare | grey |
| `front-plate.stl` | front around the camera | black |
| `letters.stl`, `bell.stl` | name and bell | contrasting |
| `light-plate.stl` | light, infrared, light sensor | clear |

## Your own name

The STL files say "Muster". Render `housing` **and** `letters` again with your name:

```sh
openscad -D 'name="Doe"' -D 'teil="gehaeuse"' -o housing.stl housing.scad
openscad -D 'name="Doe"' -D 'teil="schrift"' -D 'lage="druck"' -o letters.stl housing.scad
```

The font is Liberation Sans Bold. Without it the letters look different, but still match the housing.

## Printing

0.2 mm layers, 3 walls, 15 % infill, no supports. Do not rotate or mirror: the front lies on the bed and the
letters are mirrored on purpose. Outdoors use ASA, not PLA and nothing with carbon fibre, which can shield the Wi-Fi.

## Assembly

1. Put the clear plate into its pocket, the front plate over it.
2. Light board onto the two pins, a drop of hot glue on each. Ribbon cable perfectly straight into both connectors.
3. Main board onto its two posts, two of the original screws.
4. Button: switch board onto its pins, silicone cap, springs, button, then the four pins from behind. Check that it clicks.
5. Set the button unit into the front. The pins cannot be reached afterwards.
6. Microphone into its tube, speaker to the slots at the bottom.
7. Press the lid on straight until its connector is seated, then the six original screws.

Take the battery out before touching any connector.
