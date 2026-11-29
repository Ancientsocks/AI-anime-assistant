# Saara Anime Assistant

A Windows voice or text assistant that can open apps and websites and trigger VTube Studio hotkeys.

## Setup

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## Run

Text mode, without microphone or VTube Studio:

```powershell
python saara.py --text --no-speech --no-vtube
```

Run one command:

```powershell
python saara.py --command "open google" --no-speech --no-vtube
python saara.py --command "the time" --no-speech --no-vtube
```

Voice mode with VTube Studio:

```powershell
python saara.py
```

Start VTube Studio first and enable its Public API on `ws://localhost:8001`. The first connection requests an authentication token; approve it in VTube Studio. The token is saved locally and ignored by Git.

Available voice or text commands include `hello`, `how are you`, `who are you`, `the time`, `the date`, `open google`, `open youtube`, `open notepad`, `open paint`, `open calculator`, `close notepad`, `close paint`, `close browser`, `smile`, `wink`, `help`, and `exit`.

## TypeScript character creator

`characterCreator.ts` exports typed mode presets, `createCharacter(gender, mode)`, three `SAMPLE_CHARACTERS`, and `renderCharacterCard(character)`. Miku mode adds gender-specific styling, accessories, and a teal/cyan palette:

```typescript
import { createCharacter, mountCharacterCreator, renderCharacterCard } from "./characterCreator";

const character = createCharacter("non-binary", "miku");
document.body.insertAdjacentHTML("beforeend", renderCharacterCard(character));

// Mounts a checkbox that switches modes and regenerates all three cards.
mountCharacterCreator(document.querySelector("#creator")!);
```

The character creator is a standalone module and does not require the Python assistant dependencies. Add modes by extending `Mode` and registering another `ModePreset` in `MODE_PRESETS`.
