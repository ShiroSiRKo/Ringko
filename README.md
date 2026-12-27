![Ringko · Green Hell — 纽博格林赛道与计时点 / Nürburgring circuit and timing gates](docs/ringko.png)

**[下载 Windows 版 · Download for Windows ↗](https://github.com/ShiroSiRKo/Ringko/releases/latest)**  ·  [English only](README.en.md)  ·  [更新记录 · Changelog](CHANGELOG.md)  ·  [反馈 · Issues](https://github.com/ShiroSiRKo/Ringko/issues/new/choose)

# Ringko · Green Hell

**v0.56**　·　Windows x64　·　单人离线计时 / Offline time trial　·　中文 / English

选一辆 GT3，从维修区驶出，或飞驰过线直接计时。沿着纽博格林 GP 赛道驶入北环，在 **25.378 km** 的一圈里追逐个人最佳。朋友比你快了两秒？交换圈速码，把对方的成绩放到驾驶界面上，看看差距出在九段中的哪一段。

Pick a GT3 and head out of the pits, or take a flying start. Chase your personal best over **25.378 km** from the Nürburgring GP circuit to the Nordschleife. A friend beat you by two seconds? Trade lap codes and put their time on your HUD to see which of the nine sectors made the difference.

**本版更新**　Veedol 第一个左弯的黄色防切弯路肩加大了。正常走线仍能用红白路肩，切得更深会压到凸起。沿途增加了制动擦痕和车迷涂鸦。仪表现在只更新变化的部分，改键、暂停和备用启动也有修复。保留旧存档，v0.56 单独计时。

**New in v0.56**　The yellow kerb at the first left of Veedol is larger. You can still ride the red and white kerb, but cutting deeper puts a wheel on the raised section. Look for brake marks and fan paint around the lap. The HUD updates only what changes. We also fixed key rebinding, pause controls and launcher recovery. Existing saves are retained, with separate lap records for v0.56.

## 实机截图 · Screenshots

[![Schumacher S · 右弯 / Right kerb](docs/screenshots/v056-s2.jpg)](docs/screenshots/v056-s2.jpg)

| 车库 · Garage | 维修区 · Pit lane |
| --- | --- |
| [![车库 · Garage](docs/screenshots/v056-garage.jpg)](docs/screenshots/v056-garage.jpg) | [![维修区 · Pit lane](docs/screenshots/v056-pit.jpg)](docs/screenshots/v056-pit.jpg) |

**[查看全部截图 · View all screenshots →](docs/screenshots.md)**

## 第一次出发 · Your first lap

1. 打开 **[最新版本](https://github.com/ShiroSiRKo/Ringko/releases/latest)**，展开 **Assets**，下载文件名含 `Windows-x64` 的 ZIP。GitHub 的 `Source code` 压缩包和绿色 **Code** 菜单里的 ZIP 都不能直接游玩。<br>Open the [latest release](https://github.com/ShiroSiRKo/Ringko/releases/latest). Under **Assets**, choose the ZIP with `Windows-x64` in its name. The `Source code` archives and the ZIP under **Code** lack the game assets.
2. 右键压缩包，选择「全部解压」。让 `Ringko.exe` 和 `game` 文件夹留在一起，双击 `Ringko.exe`。<br>Right-click the ZIP and choose **Extract All**. Keep `Ringko.exe` next to the `game` folder and double-click it.
3. 第一次建议选 **飞驰起步 + 自动换挡**。正向通过起终点线就开始计时。想从维修区出发，可以选择「维修区出站」，限速 60 km/h，按顺序通过检查点，完成出站圈再计时。<br>Try **Flying start** with the automatic gearbox. Cross the line in the race direction to start timing. If you start from the **Pit lane**, observe the 60 km/h limit and pass the checkpoints in order on your out lap.

| 运行条件 / Requirements | v0.56 玩家包 / Windows build |
| --- | --- |
| 系统 / System | Windows x64 · [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/#download-section) |
| 空间 / Storage | 下载约 237 MiB，解压后约 343 MiB，另需存档和缓存空间。<br>About 237 MiB to download and 343 MiB extracted, plus space for saves and cache. |
| 连接 / Connectivity | 运行环境就绪后无需账号，可离线游玩。<br>Once WebView2 is installed, you can drive offline without an account. |

横幅地图上的橙色方块是起终点，八个绿色圆点把一圈分成九段。

On the map above, the orange square marks the start/finish line. Eight green timing gates divide the lap into nine sectors.

## 车库 · Garage

| 车号 / No. | 赛车 / Car | 游戏内发动机 / In-game engine |
| --- | --- | --- |
| **#3** | Mercedes-AMG GT3 | 6.2 L V8 |
| **#911** | Porsche 911 GT3 R | 4.2 L 水平对置六缸 / Flat-six |
| **#1** | [BMW M4 GT3 EVO](docs/screenshots.md) | 3.0 L 双涡轮增压直列六缸 / Twin-turbo inline-six |

三辆车各有自己的齿比、换挡时机和发动机声浪。按 **V** 切入驾驶舱，试着听转速换挡。

Each car has its own gearing, shift points and engine sound. Press **V** to switch to the cockpit and try shifting by ear.

## 跑出第一个有效圈 · Set a valid lap

四轮同时落在草地或砂石上，或使用回溯、扶正，当前计时圈会转为**练习圈**。继续跑完，仍然能看到总圈速和九段成绩，也能把这一圈发给朋友。只有自己跑出的有效圈才计入个人最佳。

If all four wheels touch grass or gravel at once, or you use rewind or recovery, your current lap becomes a **practice lap**. Finish it to see your time and all nine splits, or share it with friends. Only your own valid laps count toward your personal best.

| 操作 / Action | 键盘 / Keyboard | 手柄 / Gamepad |
| --- | --- | --- |
| 油门与制动 · Throttle / brake | W / S · ↑ / ↓ | RT / LT |
| 转向 · Steer | A / D · ← / → | 左摇杆 / Left stick |
| 升降挡 · Shift up / down | E / Q | RB / LB |
| 切换变速箱 · Gearbox | M | 十字键上 / D-pad up |
| 切换视角 · Camera | V | Y |
| 回溯（按住） · Rewind (hold) | R | X |
| 暂停 · Pause | Esc / P | Menu |

**F1** 打开操作指南，**F3** 显示性能信息。键盘按键可在设置中修改。手柄按键以标准映射为例。

Press **F1** for controls and **F3** for performance data. You can rebind keyboard controls in Settings. The table uses the standard gamepad layout.

## 和朋友比一圈 · Challenge a friend

1. **分享**　跑完一圈，打开「设置 → 圈速 → 圈速码 · 好友比较」，选中要分享的完整圈，点击「复制我的码」。<br>**Share** · Open **Settings → Laps → Lap codes**, select a completed lap and choose **Copy my code**.
2. **导入**　让朋友在同一页面粘贴并点击「导入圈速码」。展开成绩条，可以逐段查看用时。<br>**Import** · Your friend can paste the code on the same screen and choose **Import lap code**. Expand the result to see all nine sector times.
3. **挑战**　把导入的圈设为「HUD 比较圈」，再跑一圈。紫色表示刷新比较范围内的最快分段，绿色表示快于或追平比较圈，黄色表示慢于比较圈。<br>**Race** · Select the imported lap as the **HUD reference** and drive again. Purple marks a new sector best in the comparison set. Green means you matched or beat the reference, and yellow means you were slower.

圈速码包含车号、圈的状态、总用时和九段成绩，不包含账号信息。导入成绩仅供比较，不计入个人最佳，游戏也不验证成绩真实性。

Lap codes include the car number, lap status, total time and nine splits. They contain no account information. Imported times are unverified and never count as personal bests.

若桌面启动失败或黑屏，可双击「用浏览器启动.cmd」，也可以用 Chrome 打开 `game/index.html`。浏览器和桌面版分别存档。<br>If the launcher fails or the window stays blank, open `game/index.html` in Chrome. Browser and desktop profiles are separate.

<details>
<summary><strong>常见问题 · Troubleshooting and saves</strong></summary>

- **启动时找不到文件**　确认已经完整解压，并检查同一目录下是否有 `game/index.html`。如果提示缺少 WebView2，请先安装上面的微软运行环境。<br>**Missing files** · Extract the entire archive and check for `game/index.html`. If WebView2 is missing, install the Microsoft runtime linked above.
- **驾驶舱掉帧**　在「设置 → 画面」把「座舱后视影像」改为「仅计时」，再按 F3 比较帧率。仍然偏低时，调低画质。<br>**Low cockpit frame rate** · Go to **Settings → Graphics → Rear video**, select **Timer only** and check F3 again. Lower the graphics preset if needed.
- **换版本能保留圈速吗？**　Windows 启动器使用本机的 `%LOCALAPPDATA%\Ringko\Profile`，最多保留 500 条本机历史圈。更新前退出游戏，不要同时运行两个共用存档的版本。<br>**Keeping lap history** · The Windows launcher stores your profile in `%LOCALAPPDATA%\Ringko\Profile` and keeps up to 500 local laps. Close the game before switching builds.
- **如何反馈？**　请在 [Issues](https://github.com/ShiroSiRKo/Ringko/issues) 附上游戏版本、系统、显卡、车型、视角和复现步骤。性能问题可补充 F3 数据，无需上传个人存档。<br>**Feedback** · Include the version, OS, GPU, car, camera and steps to reproduce in [Issues](https://github.com/ShiroSiRKo/Ringko/issues). F3 readings help with performance reports. Keep your personal saves private.

</details>

<details>
<summary><strong>开发与资源说明 · Development and credits</strong></summary>

游戏以 2026 年纽博格林 24 小时耐力赛布局为参考。游戏逻辑使用 JavaScript，画面使用 Three.js 与 WebGL，Windows 启动器使用 C# 与 WebView2。

Ringko takes inspiration from the 2026 Nürburgring 24 Hours layout. It uses JavaScript for gameplay, Three.js and WebGL for graphics, and C# with WebView2 for the Windows launcher.

- [驾驶物理 / Physics](src/game/physics.js) · [计时与界面 / Timing & UI](src/game/app.js) · [渲染 / Rendering](src/game/world.js) · [音频 / Audio](src/game/audio.js) · [启动器 / Launcher](src/launcher/Launcher.cs)
- 仓库提供部分源码，缺少完整运行素材及 SDK 二进制。项目自有代码未另行授予开源许可，第三方组件见 [随附声明](src/NOTICE.md)。玩家包内的素材署名见 `资源来源与署名.md`。<br>This repository contains selected source code. Full assets and SDK binaries are omitted. No separate open-source license has been granted for the original code. See the [third-party notices](src/NOTICE.md) and `资源来源与署名.md` in the Windows ZIP for asset credits.
- 横幅采用游戏内赛道中心线与计时点。地图数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，经项目重采样、平滑与绘图，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。<br>The banner shows the in-game centreline and timing gates. Map data by [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), resampled, smoothed and drawn for this project.

</details>

Ringko 是独立个人项目，与赛事主办方、车队、车手和汽车厂商无隶属或赞助关系。

Ringko is an independent personal project with no affiliation with or sponsorship from event organisers, teams, drivers or car manufacturers.
