# MetaHub

Build a sleek, dark-mode hub-and-spoke web app shell called "MetaHub" using React, TypeScript, Tailwind CSS, and Lucide icons. Keep this first version strictly focused on the layout, theme, and navigation—no backend, no database, and no complex logic yet.

### Top Bar
- Left: "MetaHub" logo/title (clicking it always returns to the Home Hub).
- Right:
  1. A Game Switcher dropdown: Pokémon TCG (default), One Piece, Magic: The Gathering, Disney Lorcana.
  2. An Accent Color Switcher (Cyan, Purple, Amber, Emerald) that dynamically changes the glow/highlight colors across the app.

### Visual Style
- Deep dark navy background (#0b1120).
- Centered main hub circle branching out with clean connecting lines to glowing glassmorphic circular sub-nodes.
- Smooth transitions between hubs and a clear "< Back" button on every sub-hub and placeholder screen.
- Responsive on both desktop and mobile.

### Navigation Structure (Use simple "Coming Soon" placeholder pages for the final screens)
1. **Home Hub ("MetaHub")** → branches into 3 nodes:
   - Collection
   - Battle
   - MetaCard

2. **Collection Sub-Hub** → branches into 3 nodes:
   - View Collection
   - Add to Collection
   - Center Card

3. **Battle Sub-Hub** → branches into 3 nodes:
   - Battle Online
   - Battle Assistant
   - Lessons

4. **MetaCard Sub-Hub** → branches into 5 nodes:
   - Card Search
   - Trade Hub
   - Deck Builder
   - Market & Values
   - Meta & Guides

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/581a02e3-b6a5-5f59-9050-836d1346809d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
