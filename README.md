# Wait, Did I?

A cozy 2D top-down pixel-art story & memory game about leaving home for a trip—and the everyday paranoia of wondering whether you forgot something behind.

**Chapter 1 is complete** with **6 connected, sequentially unlocked levels**, persistent house/vehicle story state, procedural Web Audio sound effects, and a **Chapter 2** teaser ending.

---

## Chapter 1 Storyline (6 Levels)

1. **Level 1 – Leaving Home**  
   Explore a connected 5-room house (*Bedroom, Bathroom, Kitchen, Living Room, Entrance*) with hinged physical doors. Inspect the **gas stove, window, water tap, iron, light switch, and main entrance**, lock up, hop on your scooter, and survive the interrogation—or make a panic U-turn to fix anything left behind.
2. **Level 2 – The Hotel Checkout**  
   After a short vacation montage, wake up before the **1:00 PM checkout deadline**. Pack all **7 personal belongings** into your suitcase, check all **6 room safety items**, carry your luggage down the corridor to Reception, and head out for home.
3. **Level 3 – The Scooty Breakdown**  
   Your scooty sputters and breaks down on the roadside! **Physically push the scooty** to the nearby **Two-Wheeler Repair Shop**, talk to the mechanic, park it in the repair bay, grab your travel pouch, check the route board, and board **Bus #42 – Hometown Express**.
4. **Level 4 – The Bus Journey**  
   Explore the moving bus interior, verify your ticket with the conductor, keep your luggage, phone, and wallet safe, answer journey questions, and get off at **your hometown stop**.
5. **Level 5 – Finally Back Home**  
   Return to the exact **Level 1 house** with your **real saved departure states** preserved. Unpack your vacation belongings, close your suitcase, and relax on the sofa—while remembering your scooty is still at the repair shop.
6. **Level 6 – Getting the Scooty Back**  
   Head back to the **same repair workshop from Level 3**. Verify the repaired scooty (**engine, lights, brakes, tyres, mirrors**), settle the bill with the mechanic, collect the key, and **ride your scooty home**.
7. **Chapter 1 Complete & Ending**  
   Park safely at home, answer an unexpected phone call from an unknown caller, view the Chapter 1 recap, and unlock the **Chapter 2 – Coming Soon...** teaser.

---

## Controls

- **`WASD` / `Arrow Keys`** — Move freely (supports diagonal movement) / ride scooty home in Level 6
- **`E`** — Open/close physical doors, inspect/interact with objects, talk to NPCs, collect belongings
- **`B`** — Open/close Suitcase Inventory (Level 2 & Level 5)
- **`J`** — Open/close Discovery Journal (Level 1)
- **`1` / `2`** — Answer questions during `INTERROGATE`
- **`P` / `Esc`** — Pause / Resume
- **`R`** — Restart current level
- **`M`** — Mute / Unmute audio

---

## Key Features

- **Crisp 2× Supersampled Pixel Art:** `480×270` virtual world rendered at `960×540` with nearest-neighbour scaling, wood-grain floors, glazed ceramic tiles, grounded shadows, and dynamic room lighting.
- **Persistent Story State (`localStorage`):**
  - Strict sequential level unlocking (`L1 → L2 → L3 → L4 → L5 → L6 → Chapter 1 Ending`).
  - Household object states saved at the end of Level 1 persist into Level 5.
  - Scooty workshop location saved in Level 3 persists into Levels 5 and 6.
- **Procedural Web Audio SFX:** Footsteps, hinged doors, locks, switches, distance-attenuated water drip & stove crackle clues, idling scooter engine, U-turn screech, and victory cues—with zero external audio files.
- **Discovery-First Gameplay:** No floating `"E"` indicators or constant answer highlights; rely on animations, lighting, and subtle sound clues.

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **HTML5 Canvas 2D** + **Web Audio API**
- **Fonts:** `Press Start 2P` & `VT323`

---

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Project Structure

```text
src/
  topdown/
    TopDownGame.tsx         # Level 1: Leaving Home
    HotelCheckoutGame.tsx   # Level 2: Hotel Checkout
    ScootyBreakdownGame.tsx # Level 3: Scooty Breakdown
    BusJourneyGame.tsx      # Level 4: Bus Journey
    HomeAgainGame.tsx       # Level 5: Finally Back Home
    ScootyPickupGame.tsx    # Level 6: Getting the Scooty Back
    Chapter1Ending.tsx      # Chapter 1 Complete ending & Chapter 2 teaser
    drawTopDown.ts          # 2x pixel-art house, character & scooter renderer
    drawHotel.ts            # Hotel suite, bathroom, reception & montage renderer
    drawLevel3.ts           # Roadside, repair workshop & bus stop renderer
    drawLevel4.ts           # Moving bus interior & hometown arrival renderer
    houseMap.ts             # Level 1/5 connected 5-room map & objects
    hotelMap.ts             # Level 2 hotel map, belongings & safety objects
    collision.ts            # Separate-axis AABB collisions & dynamic doors
    storyState.ts           # Persistent homeStates & scootyAtWorkshop helper
    audio.ts                # Procedural Web Audio API sound engine
    types.ts                # Core TypeScript interfaces
  App.tsx                   # Guarded Journey Map & sequential unlock manager
```

---

## Coming Soon

**Chapter 2 – A New Adventure**  
*Where will the road take him next?*
