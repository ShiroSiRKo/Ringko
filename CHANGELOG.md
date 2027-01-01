# Ringko · Green Hell 更新记录 / Changelog

[首页 / Home](README.md) · [下载 / Download](https://github.com/ShiroSiRKo/Ringko/releases/latest) · [全部版本 / All releases](https://github.com/ShiroSiRKo/Ringko/releases)

## v0.68

### 从 v0.67 升级

- **新增 `#111` 美浦波旁 · Audi R8 LMS GT3 Evo II**　R6W 涂装采用粉、蓝、银配色和白色轮毂。5.2 L 自然吸气 V10 的进气声随转速爬升，松油、降挡补油和重新开油各有变化。升挡冲击声调低了，换挡前后的引擎声更连贯。
- **重制 `#88` 草上飞 · Aston Martin Vantage GT3**　保留 R4 涂装，为 4.0 L 双涡轮 V8 重新制作声浪。中低转能听到更清晰的排气脉动，出弯加速与收油滑行有不同的音色。按 **V** 切换座舱和后追，比较两辆车在车内外的声音。
- **五辆车的座舱 Delta**　每过一个计时点，仪表更新从起点到这里的累计差值，保留三位小数，直到下一个计时点。领先或持平为绿色，落后为黄色。左上角仍比较单段，用更新后的绿色标出快段，紫色只用于分段最佳。
- **跨车比较**　「与最佳差」以相同物理模式、相同时段下自己所有车辆的最快有效圈为基准。经典与 PRO、白天与黑夜分别计算，未标注时段的旧记录单列。练习圈和导入圈不会成为基准。手选 HUD 比较圈仍可跨模式。

### 从 v0.57 直接升级

- **车库与声浪**　车库共五辆 GT3，初始可选三辆。新增美浦波旁 `#111` Audi R8 LMS GT3 Evo II，草上飞 `#88` Aston Martin Vantage GT3 的声音也已重制。自然吸气 V10 和双涡轮 V8 分别采入实车录音，座舱和后追各有独立的混音。
- **经典与 PRO**　经典保留原有操控和圈速。PRO 加入四轮独立悬挂响应、胎压、温度与磨耗。左下角轮胎图显示轮胎状态，速度表上方四个方框显示电控介入程度。两种模式分开记录个人最佳。
- **每辆车单独调校**　在 PRO 大厅按 **F4**，从「灵活」或「贴地」开始，调整胎压、悬挂、外倾角和束角，选择冷胎或正常胎温起步。可新建、另存、改名和分享调校，导入同车型的调校码会生成新方案。
- **夜赛与进站**　大厅可选黑夜，前灯自动亮起，维修区和观众区有独立照明，夜间路温更低。过 60 km/h 限速线后游戏接管车辆，进站动画中即可确认设置。出站换上冷胎，越过出口限速线后交还控制。
- **圈速和仪表**　两种模式共用圈速列表，可以互选 HUD 比较圈和分段比较范围。「与最佳差」在同一物理模式和时段内跨车比较。座舱显示截至最近计时点的累计差，绿快黄慢，左上角单独比较每一段。
- **操控与设置**　手柄按键、扳机和摇杆均可重新分配。设置可按页或全部恢复默认，保留车辆调校和历史成绩。删除圈速和自建调校前会先确认。

### 安装与存档

退出旧版，把 `Ringko-v0.68-Windows-x64.zip` 完整解压到新文件夹，运行 `Ringko.exe`。两个版本都可直接升级，无需补装中间版本。桌面版沿用原存档，浏览器版另存。旧的 v0.57 圈速码仍可导入，分享新码建议双方都用 v0.68。

### From v0.67

- **New `#111` Mihono Bourbon Audi R8 LMS GT3 Evo II.** The pink, blue and silver R6W livery pairs with white wheels. Listen for the rising intake note of the naturally aspirated 5.2 L V10, the blip on downshifts and the quieter upshift.
- **Rebuilt `#88` Grass Wonder Aston Martin Vantage GT3 audio.** The 4.0 L twin-turbo V8 has a more distinct low and mid-range exhaust pulse, with different textures on power and overrun. Press **V** to compare cockpit and chase mixes.
- **Cockpit delta on all five cars.** Each timing line updates the cumulative gap from the start to three decimal places. It holds until the next line. Green means level or ahead, yellow means behind. The upper-left HUD still shows individual sectors, including purple for sector bests.
- **Gap to best across cars.** Your fastest valid local lap sets the benchmark for each physics mode and time of day. Untagged laps form a separate group. Practice laps and imports never set the benchmark. You can still choose a HUD reference across modes.

### Directly from v0.57

- **Five GT3 cars, three available at first launch.** Meet the new `#111` Mihono Bourbon Audi R8 LMS GT3 Evo II and hear the revised `#88` Grass Wonder Aston Martin Vantage GT3. Both the V10 and the twin-turbo V8 use real recordings with distinct cockpit and chase mixes.
- **Classic and PRO.** Keep your existing handling and laps in Classic. PRO adds individual wheel response, tyre pressures, temperature and wear. The tyre display shows condition and the four assist boxes show intervention. Personal bests stay separate.
- **Setups.** Press **F4** in the PRO garage to tune pressures, suspension, camber, toe and starting tyre temperature. Save and share setups by car. Importing a matching code creates a new setup.
- **Night and pit service.** Drive with headlights, lit spectator areas and cooler track temperatures. Automatic control starts at the 60 km/h line. Confirm settings on the way to your stall, then take over on cold tyres at the exit line.
- **Timing.** Pick references across modes from the shared lap list. Gap to best compares cars within the same physics and time of day. The cockpit holds the cumulative split, while the HUD compares individual sectors.
- **Controls.** Remap gamepad buttons, triggers and sticks. Reset a page or all settings while keeping setups and laps. Deleting a lap or custom setup requires confirmation.

### Installation and saves

Close the old version, extract the entire `Ringko-v0.68-Windows-x64.zip` to a fresh folder and run `Ringko.exe`. Both upgrades are direct. The Windows launcher reuses your save. Browser saves are separate. You can import v0.57 lap codes. Use v0.68 on both sides when exchanging new ones.

## v0.67

### 从 v0.57 升级

从 v0.57 升级时，请先退出旧版，再将完整压缩包解压到新文件夹。桌面版会沿用原存档。经典模式保留 v0.57 的圈速，PRO 单独统计个人最佳。可导入 v0.57 圈速码，分享带昼夜信息的新码时请双方都使用 v0.67。

- **两种驾驶物理**　在大厅选「经典」可以继续用 v0.57 的操控和圈速。选择 **PRO** 后，四轮悬挂分别响应路面和路肩，胎温、胎压和磨耗会改变抓地力。左下角轮胎图用颜色表示温度，填充高度表示剩余状态。电控方框显示各项辅助的介入程度。
- **按车调校**　在 PRO 大厅按 **F4**，从「灵活」或「贴地」开始，调整胎压、悬挂、外倾角和束角。可选冷胎或正常胎温起步。支持新建、另存、改名和分享，导入同车型调校码会创建新方案。
- **夜间驾驶**　在大厅选择白天或黑夜。夜间车灯自动开启，维修区和观众区有独立照明，扬尘会被灯光照亮。夜间气温和路温更低，轮胎散热也会变化。
- **手柄改键**　在「设置 → 控制」自定义 10 项驾驶操作。可用按键、扳机和摇杆方向，支持冲突交换、实时输入显示及键盘和手柄分别重置。按 **F1** 查看当前键位。
- **进站服务**　自行驶过入口引导段。越过 60 km/h 限速线后，车辆自动调整至 59 km/h 并驶向车位。进站途中即可按 Enter 或手柄 A 确认，换上四条 20°C 冷胎。驶过出口限速线后恢复驾驶。
- **圈速与对照**　经典和 PRO 共用圈速页，支持按车和模式筛选、跨模式选择 HUD 比较圈和分段范围。个人最佳按模式分别统计。太阳和月牙表示昼夜，灰白路肩表示出界，双箭头和扫描线表示回溯。旧记录没有时段时显示横线。
- **设置与存档**　可以恢复当前页或全部设置，保留车辆调校、圈速、选车和解锁进度。删除调校和圈速前需确认。「清空列表」只删除当前筛选出的记录。
- **镜头、音效与赛道**　调整后追镜头的距离和动态视野，减弱 BMW M4 GT3 的高频气流噪声，突出加速时的引擎声。修正维修区入口附近观众站入行车通道的问题。

### Upgrading from v0.57

Close v0.57 and extract the full ZIP into a new folder. The desktop build reuses your profile. Classic keeps your v0.57 laps, and PRO tracks its own personal bests. You can import v0.57 lap codes. Both players need v0.67 to exchange the new codes with day or night information.

- **Two handling modes**　Choose Classic to keep v0.57 handling and lap history. In **PRO**, each wheel responds to bumps and kerbs. Tyre temperature, pressure and wear affect grip. On the lower-left display, colour indicates temperature and fill height shows remaining tyre life. The assist indicators show how much each system intervenes.
- **Per-car setups**　Press **F4** in the PRO garage to start with Agile or Stable. Adjust tyre pressures, suspension, camber and toe, then choose warm or cold tyres. Create, duplicate, rename and share setups. Import a code for the same car to create a new setup.
- **Night driving**　Choose Day or Night in the garage. Headlights come on automatically at night. Trackside lighting picks out the pits, spectator areas and airborne dust. Cooler air and asphalt change how tyres lose heat.
- **Gamepad bindings**　Remap ten driving actions in **Settings → Controls** using buttons, triggers or stick directions. Preview inputs, swap conflicting bindings and reset the keyboard or gamepad independently. **F1** shows your current controls.
- **Pit service**　Drive the approach yourself. After the 60 km/h line the car targets 59 km/h and heads to its stall. Confirm with Enter or gamepad A while rolling or after stopping. Leave on four fresh 20°C tyres and take over at the exit speed limit line.
- **Lap comparisons**　Filter a shared list by car or mode, then pick a HUD reference and sector comparison set across Classic and PRO. Personal bests stay separate. A sun or crescent shows the session, grey stripes mark track limits and double arrows with scan lines mark rewinds. Older laps without a session show a dash.
- **Settings and saves**　Reset a page or all settings while keeping setups, lap history, selected car and unlocks. Deleting setups or laps requires confirmation. Clear list affects only the filtered rows.
- **Camera, sound and circuit**　Revised chase distance and dynamic field of view. Reduced high-frequency airflow noise on the BMW M4 GT3 to bring out the engine under load. Moved spectators clear of the pit entrance.

## v0.57

- 追尾镜头在左右换向和甩尾时平滑跟随车身。高速时视野略微变宽，加速稍微拉远镜头，制动时靠近。在「设置 → 视角」把「追尾动态视野」调到 0 可以固定广角和跟车距离。
- 细尘、草屑和砂砾随轮胎接触的地面、速度和滑移变化。修复连续扬尘时车尾灯透过浓尘显示的问题。
- 车辆物理沿用 v0.56。保留正式版进度和解锁条件，v0.57 圈速及分享码独立。桌面 Preview 存档仍然独立。

- The chase camera follows steering reversals and slides more smoothly. The view widens slightly at speed. The camera pulls back under acceleration and moves closer under braking. Set Chase speed effect to 0 under View to lock the field of view and distance.
- Dust, grass and gravel respond to surface contact, speed and wheel slip. Fixed tail lights showing through dense dust after repeated trips off the track.
- Vehicle physics are unchanged from v0.56. Existing release progress and unlock requirements carry over. Lap records and codes are specific to v0.57. The desktop Preview keeps its own profile.

## v0.56

- 放大 Veedol 左弯黄色防切弯路肩，保留红白路肩的可用宽度。增加局部胎胶、擦痕和北环车迷涂鸦。
- 仪表复用图形，修复改键残留、暂停操作、单独开启 MSAA 或挡风玻璃效果时的显示问题，以及渲染中断后备用入口被遮挡的问题。保留旧存档，v0.56 单独计时。
- Enlarged the yellow kerb at Veedol and added rubber, scuffs and fan paint. The HUD reuses its graphics. Fixed key rebinding, pause controls, standalone MSAA and windscreen effects, and the hidden fallback button after a renderer failure. Existing saves are retained. Lap times are separate for v0.56.

## v0.53 – v0.55

- 调整 GP 通往北环的连接段、入口 BMW 墙和路肩外侧的高度衔接。补回 Schumacher S 右侧路肩和绿带。更新奔驰和宝马声浪，调整驾驶舱与内场设施，增加观众、座舱和设施的独立画质选项。
- Revised the GP link to the Nordschleife, the BMW wall and the height of surfaces beside kerbs. Restored the right kerb and green apron at Schumacher S. Updated the AMG and BMW engine audio, cockpit and infield. Added separate controls for spectators, cockpit and trackside detail.

## v0.52

- 连通 Schumacher S 左侧路肩。调整 Hohenrain 制动区左侧护栏、通道和碰撞，恢复右侧红白路肩与网格铺装。
- 增加 22 处马修值守点、8 座岗亭和 16 段微小起伏，补充路面泥砂、橡胶碎屑与车迷喷字。旧存档保留，新圈速单独记录。
- Restored the continuous left kerb at Schumacher S and the right kerb and pavers at Hohenrain. Revised the left guardrail and service access. Added 22 marshal locations, eight new shelters and 16 short patches of uneven pavement, plus dirt and worn paint. Lap records are separate for this version.

## v0.51

- 修订 GP 连弯、Schwedenkreuz、Wippermann、Galgenkopf 和末段的路宽、路肩及护栏。调整 Döttinger Höhe 广告架和跨线设施。
- Revised road edges, kerbs, barriers and overhead landmarks on the GP loop and Nordschleife.

## v0.50

- 更新大小 Karussell 的横坡与板缝、看台、维修楼、树木和日间光照。
- Revised banking and expansion joints at both carousels, grandstands, pit buildings, woodland and daylight.

## v0.49

- **驾驶与反馈**　调整转向建立和回中、草地起步与后轮打滑。支持手柄震动，改善碰撞、刮底声和追尾视角的跟随。
- **车辆平衡**　加强 BMW 的加速响应和前轮抓地，调整 911 和 AMG 的表现，保留各车齿比、动力与转向差异。
- **赛道与维修区**　调整 Goodyear、Veedol、Aremberg、Breidscheid 和 Brünnchen 的路宽、路肩或防护设施。车库与暂停菜单可选飞驰起步或维修区出站，维修区限速 60 km/h。
- **计时**　更新起终点和分段位置，圈速列表可查看九段用时和八处过线速度。旧存档保留，v0.49 的圈速单独记录。

### English

- Revised steering response, return to centre, wheelspin on grass, chase camera, impact and underbody sounds. Added vibration for compatible controllers.
- Improved BMW acceleration and front grip. Rebalanced the 911 and AMG while retaining distinct gearing and handling.
- Revised track edges, kerbs or barriers at Goodyear, Veedol, Aremberg, Breidscheid and Brünnchen. Choose a flying start or leave the pits. The pit limit is 60 km/h.
- Updated the start line and timing gates. Expand a lap to see nine splits and eight crossing speeds. Previous saves are retained. The v0.49 lap history is separate.

## v0.41

**Windows x64 · 纽博格林单人计时 / Nürburgring time trial**

- 新增离线圈速码。可以分享有效圈或练习圈的车号、圈速和九段成绩。导入后可设为 HUD 比较圈，导入成绩不计入个人最佳。<br>Share valid or practice laps offline using lap codes. Each code includes a car number, total time and nine splits. Imported laps can be HUD references but never count as personal bests.
- 提供三辆初始 GT3 赛车和一辆隐藏赛车，更新车身涂装、轮胎侧壁、座舱细节与车型专属声浪。<br>Three GT3 cars are available from the start, with a fourth hidden in the garage. This release updates liveries, tyre sidewalls, interiors and engine sounds.
- 更新 #911 的模型和座舱显示。可将座舱后视影像切为「仅计时」以减少渲染负担。<br>Updated the #911 model and cockpit displays. Select **Timer only** for the rear display to reduce rendering load.
- 对六张场景贴图进行同分辨率压缩。玩家包内包含游戏运行素材，启动器依赖 WebView2。<br>Compressed six environment textures at their original resolution. The Windows ZIP includes the game assets. The launcher requires WebView2.

## 早期开发记录 · Earlier development

下列条目概括开发过程。可供下载的构建以 Releases 列表为准。

These milestones summarise development. See Releases for available downloads.

| 阶段 / Version | 主要变化 / Highlights |
| --- | --- |
| v0.37–v0.40 | 调整引擎声、路面声和车内反射，加入动态后处理、级联阴影和独立画质设置，更新 BMW 和 Porsche 赛车。<br>Revised engine and road sounds, cockpit reflections, BMW and Porsche cars. Added dynamic post-processing, cascaded shadows and separate graphics controls. |
| v0.33–v0.36 | 引入车型声库及历史分段比较，调整日光、车漆反射和座舱照明。<br>Added car-specific audio and historical sector comparisons. Adjusted sunlight, paint reflections and cockpit lighting. |
| v0.29–v0.32 | 启用 Ringko · Green Hell 界面、双语设置和双地图，调整赛道、路肩和九段计时。<br>Introduced the Ringko · Green Hell interface, bilingual settings and two maps. Refined the track, kerbs and nine-sector timing. |
| Eifel24 – v0.28 | 完成 GP 赛道与北环单人计时原型，迭代车辆操控、齿比、草地阻力和护栏。<br>Built the GP circuit and Nordschleife time trial prototype. Refined handling, gearing, grass resistance and barriers. |
