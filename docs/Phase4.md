> 本文保留当时的本地验收结论。当前公开版本与下载入口见 [项目首页](../README.md)。测试日志已隐去本机用户路径。

# 光轨 LAB 0.4.0 · 第四阶段交付

2026 年 12 月 27 日　Windows x64　源码 b0551b0　对照版本 7346998

**可用于离线自学与仿真实验。** 三项约定的架构改造已落地。本地提交 11 次，原 52 项验收仍为部分通过。没有推送仓库、触发远端 CI 或关闭 GitHub Issue。

[Windows 离线包](https://github.com/LYU0726/stm32-spwm-lab/releases/download/v0.4.0/LightTrace-0.4-Windows.zip)　·　[双击启动](../启动实验室.cmd)　·　[学习与升级说明](../README.md)　·　[52 项验收表](Coverage4.md)

首次使用先解压整个目录，双击「启动实验室.cmd」。旧用户先导出原档案，关闭旧版窗口，用新目录启动。新版沿用本机主档。旧版源码见 [0.3.0 提交](https://github.com/LYU0726/stm32-spwm-lab/tree/7346998)。切换程序不会自动回滚档案。

## 审查与效率

以用户选定的空树为基线。两名独立审查者在修改前分别核对项目要求与规格，第三名独立审查者复查架构。详细定位及工具调用统计见 [双轴报告](Review4.md)。前三阶段主记录共 320 次顶层调用，其中实现期 122 次。历史 9 次整套浏览器运行中的 3 次失败均发生在测试脚本。现可一次点名多个流程，并为每个流程使用独立档案，避免串行继承视口、触控或旧课程状态。增加隔离有启动成本，未宣称总耗时下降。

### Standards

15 项中有 9 项明确问题与 6 项判断性建议。问题 1～8 分别处理预览错配、分支快照、笔记回传、慢放焦点、键盘移动、配对实例隔离、凭证遮盖与未知流程误报。第 9 项增加重读与日志，仍有直接操作没有逐次记录。判断性建议中已统一导航和独立通过计数、提取三个 module。章节字段、固件和网页参数表仍有重复，app.js 仍承担多处显示与交互。

### Spec

|编号|本次结果|
|---|---|
|S1、S2|软件回归通过。校验跨行计数，允许合法的跨周期互补边沿。采用同源时钟逐拍一致的保守条件，真实抖动可能导致待核查。|
|S3|工程 15 补 V1 头，四版已重编。合成协议往返通过，实际串口发送待核。|
|S4|部分处理。明确标明 V1 比较值是固件推算，无法证明寄存器实际生效。缺少真板写入与生效对照证据。|
|S5|调参、读取一致性、批次来源和异常留档有软件检查，真实断开和接入待测。|
|S6～S8|回环笔记文件与合并、提示后重复提交、恢复分支快照已复验。|
|S9、S10|仍有缺口。代码与计数器尚未共用完整单步时间轴。清单入口可定位，缺少逐课完整能力证据。|
|S11|补充设备、截止日、错题和延期顺序的测试，未覆盖长期自适应排程。|
|S12|仍缺 Windows 安装、建工程和烧录的完整分步模拟。|
|S13|同来源、同载波、同调制比和同表项方可关联缩短死区的复测。已验证 2 μs 下限，板端仍待复测。|

## 纠错如何固化

以下依据审查及历史失败分类，未将审查发现归为用户曾反复纠正。优先让一个 module 管理一项决定。需要浏览器、异步提交、动态 JSON 或设备输入才能判断的结果，用实际行为测试补齐。各项可在 Lab 运行 node tests/drive.cjs 加上表中流程名，按顺序传多个名称即可。时间检查使用 node --test tests/timing.mjs。

|错误类别与证据|采用的机制与原因|复验|
|---|---|---|
|同名按钮、隐藏文本、跨场景视口各出现两次。拼错流程曾[空跑通过](Governance/01-red.txt)。|执行清单统一分派，隔离档案和环境。动态页面可见性无法只靠类型判断。|[拒绝无效名称](Governance/01-green.txt) · [历史组合重跑](Governance/01-replay.txt)|
|[提示重交与慢放焦点](Governance/02-red.txt)|分开处理提示归属与局部刷新，实测键盘、计分和重启状态。|[assisted](Governance/02a-green.txt) · [keyboard](Governance/02b-green.txt)|
|[计数重置、跨周期、工程 15、异常边沿](Governance/03-red.txt)|解析器和数值判据处理动态输入。首版测试样本的换行转义有误，纠正后用同一测试对照 7346998 的原始文件和新版。|[timing](Governance/03-green.txt)|
|[预览串档](Governance/04-red.txt)、[快照冲突和笔记缩短](Governance/04b-red.txt)|预览按入口隔离，快照按保存版本区分，笔记精确去重。第一轮快照断言早于弹窗显示，增加等待后确认实际缺少第三份快照。|[shortNote](Governance/04a-green.txt) · [branch、crossPreview](Governance/04b-green.txt)|
|[版本冲突与校验](Governance/05-red.txt)|恢复先校验，再等待写入结果。冲突保留当前输入及另一窗口主档。|[conflict、malformed](Governance/05-green.txt) · [旧版样本逐字段比较](Governance/legacy.txt)|
|[复测条件及损坏原帧](Governance/06-red.txt)|研究记录集中处理去重、来源和复测。异常保留原文，解析成功才有波形。|[retest、brokenFrame](Governance/06-green.txt)|
|[旧子页干扰](Governance/07-red.txt)|页面、子页和清单目的地由同一目录决定，保留存档编号。|[navigation](Governance/07-green.txt) · [38 项落点检查](../tests/navigation.mjs)|
|[平板刻度过小](Governance/08-red.txt)|根据图表容器缩放文字，用实际渲染边界、按键和鼠标拖动检查。|[layout、pwm](Governance/08-green.txt)|

## 文档与架构

[Agent 文档清单](AgentAudit.md)记录 6 份文件 5,247 字节缩至 1 份 758 字节。保留操作和安全判断，未进行异厂商盲评。主技能均已读取。未找到独立的 principle-encode-lessons-in-structure、poteto-mode、codebase-design、domain-modeling 文件，按主技能内的可执行指引和已确认的约定推进。

[双栏架构图](Architecture.html)展示实施前的三个选择，在线用 Mermaid，断网可读本地图形。以下三个 module 均已实施，术语见 [项目词表](../GLOSSARY.md)。

- [档案恢复](../public/archive.mjs)统一文件、历史与快照的校验和提交。三种 adapter 共享同一恢复 interface。重放坏帧和旧档核验均不需要接触主档。
- [研究记录](../public/evidence.mjs)把串口和文件的输入 seam 分开标识。矩阵与论文共享实测判据。旧版无回读凭据的实测留作复盘，不参加有效结论。
- [学习导航](../public/navigation.mjs)把菜单标题、页码和目标子页收拢到一处。侧栏续学，地图与清单定向打开。删除原平行下标后，落点变更集中在目录，清单和计划复用同一定位逻辑。

## 发布核验

- [本地 npm test](Governance/suite-final.txt) 已通过。Node 26.15.1，19 项自动测试，另有 [72 次 ARM 构建](Governance/build.txt)、72 份 ELF 和向量检查、7,200 个固件比较值与独立正弦计算对照，最大偏差小于 0.581 拍。未运行整机外设仿真。
- [独立解压](Governance/package.txt) 在中文和空格目录比对 265 个文件，CMD 启动，确认空数据库，实际编译返回 100。归档 SHA-256 为 b6c34b30fb42f9b70a1c9ce9fa648f762bc3c5180614f08b26e524a05770d5a2。
- [解压后浏览器日志](Governance/release-1798376121997-all/run.txt) 与工作树各通过 31 组流程。Chrome 159.0.8154.113，Playwright 1.62.1。解压复验保留 58 张截图及对应可访问树，31 个独立临时目录均清理。冲突用例预期出现一次 HTTP 409，已断言两个窗口分别保留正确内容，未见其他未处理错误。
- [桌面 1440](Governance/release-1798376121997-all/screen1440.png) · [平板 820](Governance/release-1798376121997-all/screen820.png) · [手机 390](Governance/release-1798376121997-all/screen390.png) · [恢复冲突](Governance/release-1798376121997-all/conflict-safe.png) · [键盘接线](Governance/release-1798376121997-all/keyboard.png) · [定位设备接入](Governance/release-1798376121997-all/destination.png)
- [手动 CI 配置](../.github/workflows/verify.yml)与本地共用 npm test。远端需要预装工具链的 Windows 测试机。没有进行远端 CI、全新 Windows 账号、真实移动设备或跨机局域网验证。AI 只使用本地模拟接口。
- 原 52 项中 4 项已验证、5 项仿真已验证、29 项部分通过、13 项待硬件验证、1 项未测试。硬件范围限 3.3 V 空载逻辑。没有连接实板、功率级或电机，没有组织真人学习试验。教学效果和实测数据均不能据此签署通过。
