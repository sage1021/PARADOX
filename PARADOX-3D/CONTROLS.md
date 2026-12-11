# Controls and camera (PARADOX 3D)

This document describes the current input and camera behaviour. It was updated
after removing the automatic free-look mouse-follow.

## Movement

- `W`, `A`, `S`, `D`: move the character. Movement is relative to the camera
  facing.
- `Shift`: run.
- `Space`: dodge.
- `J` or left mouse button: attack.
- `Q`: ability.
- `E`: talk, touch the rift, enter a door, or open a locked gate.
- `1`, `2`, `3`: switch character (Jon, Vivian, Yu).
- `R`: use tonic.
- `I`: inventory and shop.
- `K`: quests.
- `C`: character.
- `M`: world map.
- `Esc`: pause or resume.

## Camera

- Click the canvas during gameplay: capture the mouse (pointer lock). While
  captured, moving the mouse orbits the camera and looks up and down.
- Right mouse button drag: orbit the camera without pointer lock.
- Mouse wheel: zoom in and out.
- Zoom range: 3.5 to 12 units.
- Pitch range: -0.7 to 1.2 radians.
- Yaw is unbounded.
- The camera follows the character and smooths yaw, pitch and position.
- The character turns smoothly toward the direction of travel.
- The camera checks walls, rocks and terrain and pulls in to avoid clipping.

## Mouse capture and release

- Pointer lock releases on pause, panels and dialogue.
- Menus stay usable while the pointer is free.
- Click the canvas or press Resume to capture the mouse again.

## Removed behaviour

Automatic free-look mouse-follow is disabled. The camera no longer rotates from
passive cursor movement while no button is held. This change removes unwanted
spinning. Use pointer lock or right-drag to orbit.

## Sensitivity

- `window.__slice.setSensitivity(n)` sets mouse sensitivity.
- Value is clamped to 0.1 to 5.0. Default is 1.0.

## Notes

- No lock-on or targeting system exists in this build.
- Combat, interaction and character-switch bindings are unchanged by the
  camera work.
