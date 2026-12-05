# Pandama: Night Watch

A single-player arcade survival game inspired by rural Sri Lankan night-watch traditions. Protect the crops from elephants through the night using your pandama torch and a collection of special tools.

## Gameplay

Survive five escalating waves on each of three maps: Village Chena, Lakeside Paddy, and Deep Jungle Grove. Keep the crops healthy until dawn by scaring elephants away before they can eat or trample them. Watch your torch fuel, and return to the pela campfire to refill it.

Use Ali Wedi firecrackers and Ali Mantharaya scrolls to defend the farm. Collect USB drives and take them to the party speaker by the watch hut to use its directional sound pulse.

## Controls

| Action | Keyboard / Mouse | Touch |
| --- | --- | --- |
| Move | `W` `A` `S` `D` or arrow keys | Left floating stick |
| Aim | Mouse pointer | Direction of movement |
| Wave torch / speaker pulse | Left click or `Space` | Wave button |
| Throw Ali Wedi | Right click or `E` | Ali Wedi button |
| Use Ali Mantharaya | `Q` or `F` | Mantra button |
| Toggle audio | `M` | HUD audio button |

## Run locally

**Requirements:** Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite to play. To create and preview a production build:

```bash
npm run build
npm run preview
```

Run the TypeScript check with:

```bash
npm run typecheck
```

## Built with

- React and TypeScript
- Vite
- Canvas 2D rendering and Web Audio API
- Lucide React icons

## Project structure

- `App.tsx` — game interface, rendering, and gameplay loop
- `constants.ts` — level and gameplay configuration
- `TouchControls.tsx` — touch input controls
- `utils/` — audio, rendering helpers, assets, and playground integration
- `assets/` — game art and other bundled assets
