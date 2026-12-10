# Functions & Relations — The Blockbound Adventure

An offline classroom presentation and story game for Discrete Structures. Ivo travels through an original voxel valley whose routes are governed by relations and functions.

## Launch

Open [index.html](./index.html) in a current desktop version of Chrome, Edge, or Firefox. **No installation, build, account, server, or internet connection is required.** Keep the entire project folder together when copying it to the classroom computer. Press **F** or use the fullscreen control before projecting.

The same files can be served by any ordinary static web server. Progress is local to the current browser and site; opening a different copy of the folder or changing from a file URL to a server can give you a separate save. If storage is unavailable, the game still works for the current session.

## Running the report

1. Choose **Start Presentation** for the story introduction and 23 manually controlled slides across nine chapters. Use **← / →** or the navigation buttons. Slides never advance automatically.
2. Select a source in a mapping diagram to highlight its outgoing arrows. The five representation tabs in Chapter 2 all show the **same** relation. Worked examples advance only when **Reveal next step** is selected.
3. Use **Notes** for speaker guidance, **Pause** to freeze lesson animations, or **Chapters → Presentation** to jump to any lesson. Speaker notes appear on the projected screen, not in a private presenter window.
4. The final slide enters the adventure. **Start Adventure** on the main menu is a separate entry point for a class that has already completed the report.

## Playing the adventure

- Read the scene briefing and select **Investigate** to make a decision. Select an answer with a mouse, touch, or **1 / 2 / 3**.
- Seven encounters contain thirteen decisions, including the three vault seals and five guardian wards. The character and environment react before the explanation appears.
- Start with five hearts. A correct answer earns 100 points; a mistake costs one heart and up to 20 points. Score never falls below zero. Accuracy is correct attempts divided by all attempts, including retries and timeouts.
- Progress saves immediately after a choice, before its animation finishes. Returning to the campaign resumes the committed result without awarding points again.
- After losing all hearts, **Restore checkpoint** refills health at the same question. Attempt totals are retained. Replaying an already cleared encounter does not alter campaign results.
- **Esc** opens the journey menu, or closes the current dialog. The decision timer is off by default, and does not run while a dialog is open or the browser tab is hidden.
- Settings include master/music/effects volume, mute, fullscreen, graphics quality, reduced motion, and a 20-, 40-, or 60-second timer. Resetting progress requires confirmation and does not reset settings.

## Modify the experience

| File | Contents |
| --- | --- |
| [content/lessons.js](./content/lessons.js) | Group members, credits, course information, slide text, equations, reveals, presenter notes, and diagram data |
| [content/adventure.js](./content/adventure.js) | Story dialogue, encounter titles, questions, answer choices, correct answers, and per-choice explanations |
| [scripts/world.js](./scripts/world.js) | Seeded terrain and textures, original characters, cameras, lighting, and GSAP consequence animations |
| [scripts/fieldwork.js](./scripts/fieldwork.js) | Mapping diagrams, matrix/table/graph views, and worked examples |
| [scripts/game.js](./scripts/game.js) | Navigation, settings, accessibility controls, checkpoints, scoring, and results |
| [scripts/audio.js](./scripts/audio.js) | Original Web Audio ambience, melodic score, and sound effects |
| [styles/world.css](./styles/world.css) | Responsive projection, desktop, and mobile layouts |

**Reporting group:** populate `groupMembers` with an array of names in [content/lessons.js](./content/lessons.js). Credits and the final thank-you screen use that same list.

**Mappings:** each edge `[i,j]` connects the zero-based index `i` in the left set to index `j` in the right set. Change the sets and edges together; the different representations are derived from these data, not separately drawn. Use numeric labels for the coordinate-graph example.

**Questions:** in `q(prompt, choices, answer, why, visual)`, `answer` is the zero-based index of the correct choice. Supply one explanation per choice in the same order. The vault's three rounds and the seven encounter positions correspond to their physical scenes. If replacing a question, update its scene inscriptions or mapping diagrams where applicable.

## Rendering and audio

### Cinematic encounters

From the Broken Bridge through the Ancient Vault, the arrival plays before **Investigate** becomes available. Questions and explanations wait for the presenter. Use **Skip scene** or **S** to go directly to a sequence’s end pose without answering or advancing. The pause button or **Esc** holds the film while a menu is open. Reduced motion uses the end pose instead of fast-forwarding.

These encounters commit an answer immediately for checkpoint safety, then update the on-screen hearts and score when its consequence finishes or is skipped. Reloading restores the result without scoring it again. Vault seals stay activated as the class progresses. Without WebGL, the game uses local stills for each approach and outcome.

- [scripts/acting.js](./scripts/acting.js) defines Ivo’s articulated rig, expressions, pose blending, and distance-driven foot placement.
- [scripts/cinematography.js](./scripts/cinematography.js) provides subject-relative and fixed framing, cuts, blends, and a seekable GSAP playback clock.
- [scripts/bridge-film.js](./scripts/bridge-film.js) holds the original bridge choreography. The [encounter staging](./scripts/encounter-film.js) and [individual films](./scripts/films/) use the same actor, camera director and playback clock for the village, temple, portal, machine and vault. The Guardian retains its original battle.
- [Development status](./DEVELOPMENT_STATUS.md) records completed encounters, tests and remaining limitations.

Three.js builds the environments from geometry and locally generated pixel textures; the live scenes are not reference-image backdrops. Static geometry is batched, the render pixel ratio is capped, and Low quality disables shadows. The chapter illustrations and no-WebGL fallback in [assets/scenes](./assets/scenes) are renders of the project's own 3D sets. The educational diagrams, controls, choices, and checkpoint system do not require WebGL.

Audio begins only after an interaction. The music, wind, portal, damage, and victory sounds are synthesized locally, with no external audio files.

Bundled dependencies: Three.js r160 ([MIT license](./assets/vendor/three-LICENSE.txt)); GSAP 3.13 ([standard license](https://gsap.com/standard-license/)). Fonts: [Jersey 10](./assets/fonts/Jersey10-OFL.txt) and [Barlow](./assets/fonts/Barlow-OFL.txt), SIL Open Font License. No Minecraft art, music, screenshots, or character models are used.
