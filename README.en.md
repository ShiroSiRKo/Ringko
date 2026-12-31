![Ringko · Green Hell — Nürburgring circuit and timing gates](docs/ringko.png)

**[Download for Windows ↗](https://github.com/ShiroSiRKo/Ringko/releases/latest)** · [简体中文](README.md) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/ShiroSiRKo/Ringko/issues/new/choose)

# Ringko · Green Hell

**v0.67** / Windows x64 / Offline time trial / Keyboard or standard gamepad / English & Chinese

Pick a GT3 and take on the **25.378 km** lap linking the Nürburgring GP circuit and the Nordschleife. If a friend beats you by two seconds, trade lap codes, put their time on your HUD and find out which of the nine sectors made the difference.

**New since v0.57**　Keep your handling and lap history in Classic, or tune the suspension and tyres in **PRO**. Both modes support night driving, automatic pit service, custom gamepad bindings and shared lap references. Personal bests stay separate.

## Gameplay screenshots

[![Main straight at night](docs/screenshots/v067-paddock.jpg)](docs/screenshots/v067-paddock.jpg)

| Garage | Pit service |
| --- | --- |
| [![Garage](docs/screenshots/v067-lobby.jpg)](docs/screenshots/v067-lobby.jpg) | [![Pit service](docs/screenshots/v067-entry.jpg)](docs/screenshots/v067-entry.jpg) |

**[View all screenshots →](docs/screenshots.md)**

## Driving in v0.67

- Press **F4** in the PRO garage. Try Agile or Stable, then adjust pressures, suspension, camber, toe and starting tyre temperature. New setups start from Agile. Importing a code for the same car creates a separate setup.
- In PRO, the lower-left panel shows pressure, temperature and condition for each tyre. Colour shows temperature and fill height shows remaining life. Night air and asphalt are cooler, affecting tyre cooling.
- Drive the pit approach. The car takes over at the 60 km/h line. Confirm with Enter or gamepad A on the way to the stall to skip the stop animation. Leave on four fresh 20°C tyres and take control at the exit speed limit line.
- Grey kerbs mark track limits. Scan lines and double arrows mark rewinds. Both can appear on one lap. The sun and crescent indicate day and night. A dash means the session is unknown. Deleting records requires confirmation.
- Reset a page or all settings while keeping setups, lap records, selected car and unlocks. If you reset all settings while paused, physics and time of day change on return to the garage.

## Your first lap

1. Open the [latest release](https://github.com/ShiroSiRKo/Ringko/releases/latest). Under **Assets**, choose the ZIP with `Windows-x64` in its name. The automatic source archives lack the game assets.
2. Extract the entire ZIP into a fresh folder. Keep `Ringko.exe` beside the `game` folder and double-click it. The Windows launcher requires [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/#download-section). No game account or internet connection is needed to drive.
3. Start with **Flying start** and the automatic gearbox. Cross the line in the race direction to start the clock. From the **Pit lane**, observe the 60 km/h limit and pass the checkpoints in order on your out lap.

The v0.67 download is about 237 MiB. Extracted files use about 343 MiB, plus space for saves and cache. On the banner map, the orange square marks the start/finish line. Eight green timing gates divide the lap into nine sectors.

## Garage

| No. | Car | In-game engine |
| --- | --- | --- |
| #3 | Mercedes-AMG GT3 | 6.2 L V8 |
| #911 | Porsche 911 GT3 R | 4.2 L flat-six |
| #1 | [BMW M4 GT3 EVO](docs/screenshots.md) | 3.0 L twin-turbo inline-six |

Each car has its own gearing, shift points and engine sound.

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Throttle / brake | W / S · ↑ / ↓ | RT / LT |
| Steer | A / D · ← / → | Left stick |
| Shift up / down | E / Q | RB / LB |
| Gearbox | M | D-pad up |
| Camera | V | Y |
| Rewind (hold) | R | X |
| Pause | Esc / P | Menu |

The table shows the defaults. **F1** shows your current bindings and **F3** shows performance data.

**Remap a gamepad**　Open **Settings → Controls** and select a gamepad binding. Press a button, squeeze a trigger, move a stick or choose from the list. If the pad is missing, wake it with a button, then release all controls and centre both sticks. Right-click to clear or press Esc to cancel. Confirm a swap if the control is in use. Reset keyboard and gamepad bindings separately. The pit menu always uses the D-pad and A.

[View gamepad controls](docs/screenshots/v067-capture.jpg)

## Challenge a friend

Switching modes keeps your HUD reference and selected laps. If you filter by car or mode, **Clear list** removes only the listed laps. Import setup codes through F4 in PRO.

If all four wheels touch grass or gravel at once, or you use rewind or recovery, your current timed lap becomes a practice lap. You can still finish, check the splits and share the result. Only your own valid laps count toward a personal best.

Go to **Settings → Laps → Share / import codes**, select a completed lap and choose **Copy my code**. Your friend can choose **Import lap code**, expand the nine sector times and select that lap as the **HUD reference**. Purple marks a new sector best within the comparison set, green means you matched or beat the reference, and yellow means you were slower.

Import v0.57 lap codes or use v0.67 to exchange new codes. Codes carry the physics mode, car number, session, lap status, total time and splits. Imported results are unverified and never count as personal bests.

If the launcher fails or the window stays blank, open `game/index.html` in Chrome. Browser and desktop profiles are separate.

<details>
<summary><strong>Troubleshooting and saves</strong></summary>

- If the launcher cannot find the game, check that `game/index.html` is present and install WebView2 if needed.
- For low cockpit frame rates, set **Rear video** to **Timer only**, then check F3 before lowering graphics quality.
- The launcher stores your profile under `%LOCALAPPDATA%\Ringko\Profile`. Up to 500 local laps per physics mode are kept. Close the game before switching builds.
- [Report issues](https://github.com/ShiroSiRKo/Ringko/issues) with the version, GPU, car, camera, steps to reproduce and F3 figures where relevant.

</details>

<details>
<summary><strong>Source and credits</strong></summary>

This repository contains selected [JavaScript and Three.js game code](src/game) and the [C# WebView2 launcher](src/launcher/Launcher.cs). Full assets and SDK binaries are omitted. No separate open-source license has been granted for original project code. See [third-party notices](src/NOTICE.md) and the asset credits in `资源来源与署名.md` in the Windows ZIP.

The banner uses the in-game centreline and timing gates. Map data by [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), resampled and smoothed for the game, under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

</details>

Ringko is an independent project inspired by the 2026 Nürburgring 24 Hours layout. It is unaffiliated with event organisers, manufacturers, teams and drivers.
