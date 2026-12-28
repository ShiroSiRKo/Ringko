# Ringko · Green Hell 更新记录 / Changelog

[首页 / Home](README.md) · [下载 / Download](https://github.com/ShiroSiRKo/Ringko/releases/latest) · [全部版本 / All releases](https://github.com/ShiroSiRKo/Ringko/releases)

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
