![Ringko · Green Hell — 纽博格林赛道与计时点 / Nürburgring circuit and timing gates](docs/ringko.png)

**[下载 Windows 版 · Download for Windows ↗](https://github.com/ShiroSiRKo/Ringko/releases/latest)**  ·  [English only](README.en.md)  ·  [更新记录 · Changelog](CHANGELOG.md)  ·  [反馈 · Issues](https://github.com/ShiroSiRKo/Ringko/issues/new/choose)

# Ringko · Green Hell

**v0.68**　·　Windows x64　·　单人离线计时 / Offline time trial　·　中文 / English

选一辆 GT3，从维修区驶出，或飞驰过线直接计时。沿着纽博格林 GP 赛道驶入北环，在 **25.378 km** 的一圈里追逐个人最佳。朋友比你快了两秒？交换圈速码，把对方的成绩放到驾驶界面上，看看差距出在九段中的哪一段。

Pick a GT3 and head out of the pits, or take a flying start. Chase your personal best over **25.378 km** from the Nürburgring GP circuit to the Nordschleife. A friend beat you by two seconds? Trade lap codes and put their time on your HUD to see which of the nine sectors made the difference.

**从 v0.67 升级**　新增美浦波旁 `#111` Audi R8 LMS GT3 Evo II，重制草上飞 `#88` Aston Martin Vantage GT3 的声浪。座舱显示累计差值，圈速表支持同模式、同时段跨车比较。

**从 v0.57 直接升级**　除两辆主题车和计时更新外，还可体验 PRO 四轮悬挂与轮胎调校、夜赛、自动进站和手柄改键。经典保留原有操控和圈速。[查看两条升级说明](CHANGELOG.md#v068)

**New since v0.67**　Meet the `#111` Mihono Bourbon Audi R8 LMS GT3 Evo II and hear the revised `#88` Grass Wonder Aston Martin Vantage GT3. The cockpit now shows cumulative splits. Gap to best compares cars within the same mode and time of day.

**Directly from v0.57**　Get both featured cars and the timing updates, plus PRO suspension and tyre setups, night racing, automatic pit service and gamepad remapping. Classic keeps your handling and lap history. [Compare upgrades](CHANGELOG.md#v068)

## 实机截图 · Screenshots

[![夜间主直道 · Main straight at night](docs/screenshots/v067-paddock.jpg)](docs/screenshots/v067-paddock.jpg)

| **`#88`** Grass Wonder · Aston Martin Vantage GT3 | **`#111`** Mihono Bourbon · Audi R8 LMS GT3 Evo II |
| --- | --- |
| [![Vantage GT3 · GW88 R4](docs/screenshots/v068-88.jpg)](docs/screenshots/v068-88.jpg) | [![R8 LMS GT3 Evo II · MB111 R6W](docs/screenshots/v068-111.jpg)](docs/screenshots/v068-111.jpg) |

**[查看全部截图 · View all screenshots →](docs/screenshots.md)**

## 驾驶与调校 · Driving in v0.68

- 在 PRO 大厅按 **F4**，可从「灵活」或「贴地」开始调校。可调整胎压、悬挂、外倾角和束角，选择起步胎温。新建以「灵活」为起点，导入同车型调校码会生成独立方案。<br>Press **F4** in the PRO garage. Try Agile or Stable, then adjust pressures, suspension, camber, toe and starting tyre temperature. New setups start from Agile. Importing a code for the same car creates a separate setup.
- PRO 左下角显示四条轮胎的胎压、温度和状态，颜色表示温度，填充高度表示剩余寿命。夜间气温和路温较低，轮胎散热会随之变化。<br>In PRO, the lower-left panel shows pressure, temperature and condition for each tyre. Colour shows temperature and fill height shows remaining life. Night air and asphalt are cooler, affecting tyre cooling.
- 自己驾驶通过进站引导段。越过 60 km/h 限速线后自动接管。途中即可按 Enter 或手柄 A 确认，换上四条 20°C 冷胎。过出口限速线后恢复驾驶。<br>Drive the pit approach. The car takes over at the 60 km/h line. Confirm with Enter or gamepad A on the way to the stall to skip the stop animation. Leave on four fresh 20°C tyres and take control at the exit speed limit line.
- 圈速页的灰白路肩表示四轮出界，扫描线和双箭头表示回溯，两者可同时出现。太阳和月牙表示昼夜，横线表示时段未知。删除记录前需确认。<br>Grey kerbs mark track limits. Scan lines and double arrows mark rewinds. Both can appear on one lap. The sun and crescent indicate day and night. A dash means the session is unknown. Deleting records requires confirmation.
- 可以恢复本页或全部设置。车辆调校、圈速、选车和解锁进度保留。暂停时重置全部设置，物理模式和比赛时段会在返回大厅后切换。<br>Reset a page or all settings while keeping setups, lap records, selected car and unlocks. If you reset all settings while paused, physics and time of day change on return to the garage.

## 第一次出发 · Your first lap

1. 打开 **[最新版本](https://github.com/ShiroSiRKo/Ringko/releases/latest)**，展开 **Assets**，下载文件名含 `Windows-x64` 的 ZIP。GitHub 的 `Source code` 压缩包和绿色 **Code** 菜单里的 ZIP 都不能直接游玩。<br>Open the [latest release](https://github.com/ShiroSiRKo/Ringko/releases/latest). Under **Assets**, choose the ZIP with `Windows-x64` in its name. The `Source code` archives and the ZIP under **Code** lack the game assets.
2. 右键压缩包，选择「全部解压」。让 `Ringko.exe` 和 `game` 文件夹留在一起，双击 `Ringko.exe`。<br>Right-click the ZIP and choose **Extract All**. Keep `Ringko.exe` next to the `game` folder and double-click it.
3. 第一次建议选 **飞驰起步 + 自动换挡**。正向通过起终点线就开始计时。想从维修区出发，可以选择「维修区出站」，限速 60 km/h，按顺序通过检查点，完成出站圈再计时。<br>Try **Flying start** with the automatic gearbox. Cross the line in the race direction to start timing. If you start from the **Pit lane**, observe the 60 km/h limit and pass the checkpoints in order on your out lap.

| 运行条件 / Requirements | v0.68 玩家包 / Windows build |
| --- | --- |
| 系统 / System | Windows x64 · [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/#download-section) |
| 空间 / Storage | 下载约 268 MiB，解压后约 389 MiB，另需存档和缓存空间。<br>About 268 MiB to download and 389 MiB extracted, plus space for saves and cache. |
| 连接 / Connectivity | 运行环境就绪后无需账号，可离线游玩。<br>Once WebView2 is installed, you can drive offline without an account. |

横幅地图上的橙色方块是起终点，八个绿色圆点把一圈分成九段。

On the map above, the orange square marks the start/finish line. Eight green timing gates divide the lap into nine sectors.

## 车库 · Garage

| 车号 / No. | 赛车 / Car | 游戏内发动机 / In-game engine |
| --- | --- | --- |
| **#3** | Mercedes-AMG GT3 | 6.2 L V8 |
| **#911** | Porsche 911 GT3 R | 4.2 L 水平对置六缸 / Flat-six |
| **#1** | [BMW M4 GT3 EVO](docs/screenshots.md) | 3.0 L 双涡轮增压直列六缸 / Twin-turbo inline-six |
| **#88** | Aston Martin Vantage GT3 · 草上飞 / Grass Wonder | 4.0 L 双涡轮增压 V8 / Twin-turbo V8 |
| **#111** | Audi R8 LMS GT3 Evo II · 美浦波旁 / Mihono Bourbon | 5.2 L 自然吸气 V10 / Naturally aspirated V10 |

初始可选三辆车，剩余两辆需要满足特定条件才能解锁。五辆车各有自己的齿比、换挡时机和发动机声浪。按 **V** 切入驾驶舱，试着听转速换挡。

Three cars are available at first launch, the remaining two vehicles require meeting specific conditions to unlock. Each car has its own gearing, shift points and engine sound. Press **V** to switch to the cockpit and try shifting by ear.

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

上表为默认键位。按 **F1** 查看当前分配，**F3** 显示性能信息。<br>The table shows the defaults. **F1** shows your current bindings and **F3** shows performance data.

**手柄改键**　打开「设置 → 控制」，点击手柄栏，按新按钮、扣动扳机、推动摇杆或直接点选。若手柄未显示，先按一个按钮唤醒，再松开并让摇杆回中。右键清空，Esc 取消。键位冲突时可确认交换。键盘和手柄可以分别重置。进站调校菜单固定使用十字键和 A 键。

**Remap a gamepad**　Open **Settings → Controls** and select a gamepad binding. Press a button, squeeze a trigger, move a stick or choose from the list. If the pad is missing, wake it with a button, then release all controls and centre both sticks. Right-click to clear or press Esc to cancel. Confirm a swap if the control is in use. Reset keyboard and gamepad bindings separately. The pit menu always uses the D-pad and A.

[查看手柄键位界面 / View gamepad controls](docs/screenshots/v067-capture.jpg)

## 和朋友比一圈 · Challenge a friend

切换物理模式会保留比较圈和已勾选的分段范围。按车辆或模式筛选后，「清空列表」只删除筛选出的记录。调校码在 PRO 的 F4 页面导入。<br>Switching modes keeps your HUD reference and selected laps. If you filter by car or mode, **Clear list** removes only the listed laps. Import setup codes through F4 in PRO.

1. **分享**　跑完一圈，打开「设置 → 圈速 → 圈速码 · 分享与导入」，选中要分享的完整圈，点击「复制我的码」。<br>**Share** · Open **Settings → Laps → Share / import codes**, select a completed lap and choose **Copy my code**.
2. **导入**　让朋友在同一页面粘贴并点击「导入圈速码」。展开成绩条，可以逐段查看用时。<br>**Import** · Your friend can paste the code on the same screen and choose **Import lap code**. Expand the result to see all nine sector times.
3. **挑战**　把导入的圈设为「HUD 比较圈」，再跑一圈。紫色表示刷新比较范围内的最快分段，绿色表示快于或追平比较圈，黄色表示慢于比较圈。<br>**Race** · Select the imported lap as the **HUD reference** and drive again. Purple marks a new sector best in the comparison set. Green means you matched or beat the reference, and yellow means you were slower.

**座舱 Delta** 显示从起点到最近计时点的累计差值，领先或持平为绿，落后为黄。比如前两段合计落后 0.300 秒，第三段追回 0.211 秒，过线后仍显示黄色 **+0.089**。左上角继续显示单段表现。

**与最佳差** 取同物理模式、同时段下所有车辆中你自己的最快有效圈。时段未知的记录单独比较，导入圈和练习圈不参与基准计算。

支持导入 v0.57 圈速码。新码请用 v0.68 交换，包含物理模式、车号、昼夜、圈的状态、总用时和九段成绩，不包含账号信息。导入成绩仅供比较，不计入个人最佳，游戏也不验证成绩真实性。

**Cockpit delta** holds the cumulative gap at the last timing line. If you were 0.300 s behind and gained 0.211 s in sector three, the dash stays yellow at **+0.089**. It turns green when level or ahead. The HUD still reports individual sectors.

**Gap to best** uses your fastest valid lap across all cars in the same mode and time of day. Untagged laps form their own group. Imports and practice laps never set the benchmark.

Import v0.57 lap codes or use v0.68 to exchange new codes. Codes carry the physics mode, car number, session, lap status, total time and nine splits. They contain no account information. Imported times are unverified and never count as personal bests.

若桌面启动失败或黑屏，可双击「用浏览器启动.cmd」，也可以用 Chrome 打开 `game/index.html`。浏览器和桌面版分别存档。<br>If the launcher fails or the window stays blank, open `game/index.html` in Chrome. Browser and desktop profiles are separate.

<details>
<summary><strong>常见问题 · Troubleshooting and saves</strong></summary>

- **启动时找不到文件**　确认已经完整解压，并检查同一目录下是否有 `game/index.html`。如果提示缺少 WebView2，请先安装上面的微软运行环境。<br>**Missing files** · Extract the entire archive and check for `game/index.html`. If WebView2 is missing, install the Microsoft runtime linked above.
- **驾驶舱掉帧**　在「设置 → 画面」把「座舱后视影像」改为「仅计时」，再按 F3 比较帧率。仍然偏低时，调低画质。<br>**Low cockpit frame rate** · Go to **Settings → Graphics → Rear video**, select **Timer only** and check F3 again. Lower the graphics preset if needed.
- **换版本能保留圈速吗？**　Windows 启动器使用本机的 `%LOCALAPPDATA%\Ringko\Profile`，每种物理模式最多保留 500 条本机历史圈。更新前退出游戏，不要同时运行两个共用存档的版本。<br>**Keeping lap history** · The Windows launcher stores your profile in `%LOCALAPPDATA%\Ringko\Profile` and keeps up to 500 local laps per physics mode. Close the game before switching builds.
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
