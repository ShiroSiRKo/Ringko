![Ringko · Green Hell — Nürburgring circuit and timing gates](docs/ringko.png)

**[Download for Windows ↗](https://github.com/ShiroSiRKo/Ringko/releases/latest)** · [简体中文](README.md) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/ShiroSiRKo/Ringko/issues/new/choose)

# Ringko · Green Hell

**v0.56** / Windows x64 / Offline time trial / Keyboard or standard gamepad / English & Chinese

Pick a GT3 and take on the **25.378 km** lap linking the Nürburgring GP circuit and the Nordschleife. If a friend beats you by two seconds, trade lap codes, put their time on your HUD and find out which of the nine sectors made the difference.

**New in v0.56**　The yellow kerb at the first left of Veedol is larger. You can still ride the red and white kerb, but cutting deeper puts a wheel on the raised section. Look for brake marks and fan paint around the lap. The HUD updates only what changes. We also fixed key rebinding, pause controls and launcher recovery. Existing saves are retained, with separate lap records for v0.56.

## Gameplay screenshots

[![Schumacher S](docs/screenshots/v056-s2.jpg)](docs/screenshots/v056-s2.jpg)

| Garage | Pit lane |
| --- | --- |
| [![Garage](docs/screenshots/v056-garage.jpg)](docs/screenshots/v056-garage.jpg) | [![Pit lane](docs/screenshots/v056-pit.jpg)](docs/screenshots/v056-pit.jpg) |

**[View all screenshots →](docs/screenshots.md)**

## Your first lap

1. Open the [latest release](https://github.com/ShiroSiRKo/Ringko/releases/latest). Under **Assets**, choose the ZIP with `Windows-x64` in its name. The automatic source archives lack the game assets.
2. Extract the entire ZIP into a fresh folder. Keep `Ringko.exe` beside the `game` folder and double-click it. The Windows launcher requires [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/#download-section). No game account or internet connection is needed to drive.
3. Start with **Flying start** and the automatic gearbox. Cross the line in the race direction to start the clock. From the **Pit lane**, observe the 60 km/h limit and pass the checkpoints in order on your out lap.

The v0.56 download is about 237 MiB. Extracted files use about 343 MiB, plus space for saves and cache. On the banner map, the orange square marks the start/finish line. Eight green timing gates divide the lap into nine sectors.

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

Press **F1** for controls or **F3** for performance data. You can rebind keyboard controls in Settings.

## Challenge a friend

If all four wheels touch grass or gravel at once, or you use rewind or recovery, your current timed lap becomes a practice lap. You can still finish, check the splits and share the result. Only your own valid laps count toward a personal best.

Go to **Settings → Laps → Lap codes**, select a completed lap and choose **Copy my code**. Your friend can choose **Import lap code**, expand the nine sector times and select that lap as the **HUD reference**. Purple marks a new sector best within the comparison set, green means you matched or beat the reference, and yellow means you were slower.

Codes carry the car number, lap status, total time and splits. Imported results are unverified and never count as personal bests.

If the launcher fails or the window stays blank, open `game/index.html` in Chrome. Browser and desktop profiles are separate.

<details>
<summary><strong>Troubleshooting and saves</strong></summary>

- If the launcher cannot find the game, check that `game/index.html` is present and install WebView2 if needed.
- For low cockpit frame rates, set **Rear video** to **Timer only**, then check F3 before lowering graphics quality.
- The launcher stores your profile under `%LOCALAPPDATA%\Ringko\Profile`. Up to 500 local laps are kept. Close the game before switching builds.
- [Report issues](https://github.com/ShiroSiRKo/Ringko/issues) with the version, GPU, car, camera, steps to reproduce and F3 figures where relevant.

</details>

<details>
<summary><strong>Source and credits</strong></summary>

This repository contains selected [JavaScript and Three.js game code](src/game) and the [C# WebView2 launcher](src/launcher/Launcher.cs). Full assets and SDK binaries are omitted. No separate open-source license has been granted for original project code. See [third-party notices](src/NOTICE.md) and the asset credits in `资源来源与署名.md` in the Windows ZIP.

The banner uses the in-game centreline and timing gates. Map data by [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), resampled and smoothed for the game, under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

</details>

Ringko is an independent project inspired by the 2026 Nürburgring 24 Hours layout. It is unaffiliated with event organisers, manufacturers, teams and drivers.
