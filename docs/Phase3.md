> 本文保留当时的本地验收结论。当前公开版本与下载入口见 [项目首页](../README.md)。测试日志已隐去本机用户路径。

# 光轨 · 第三阶段实施与验收记录

2026 年 12 月 27 日　Windows x64　版本 0.3.0　源码本地提交 7346998

**结论为部分通过。** 可以开始零基础自学和离线练习。不能据此签署 52 张任务的最终验收，也不能认定用户已掌握毕业设计。未向 GitHub 推送代码或修改 Issue 状态。

[首次使用与两小时计划](../README.md)　·　[固件说明](../firmware/README.md)　·　[课程来源](../Sources.md)　·　[原批准规格](Spec.md)

## 交付检查

- 第三阶段 Windows 便携包（历史版本，当前请下载 [0.4.0](https://github.com/LYU0726/stm32-spwm-lab/releases/tag/v0.4.0)） 包含本地运行环境和源码。SHA-256 为 `8ac3c697775800bdc3d55d3b8de06234f98467323b7d4bcb793f3504961965fd`。
- [独立解压复验](verification/package-final.txt) 在中文和空格路径逐文件比对，使用 CMD 启动，隔离端口、数据目录，确认空库并实际编译周期程序。为避免打开用户的日常窗口，测试模式跳过自动打开默认浏览器，改用 Chrome 的独立测试上下文。没有重装系统或更换 Windows 账号。
- [完整浏览器记录](verification/release-1798374545913-all/run.txt) 包含 21 组场景。Chrome 159.0.8154.113，Playwright 1.62.1，主窗口 1440 像素，平板 820 像素、手机 390 像素。保留 55 张截图、对应可访问树、[Excel](verification/release-1798374545913-all/matrix.xlsx)、[研究档案](verification/release-1798374545913-all/archive.json) 和合成测试备份。已检查工作簿内部文件与记录编号。无未处理脚本异常或控制台错误。测试生成的文字和数据均为测试输入，未写入个人主档。
- [回归套件](verification/suite.txt) 9 项通过。执行 `runtime\node.exe --test tests/math.mjs tests/serial.mjs tests/boundary.mjs tests/services.cjs`。测试使用本机模拟 AI 服务，未提供私人材料或请求外部付费模型。
- [专属验证技能](../.cursor/skills/verify-spwm-lab/SKILL.md) 和 [功能地图](Governance/Phase3-FeatureIndex.md) 可用于复验。先从 Lab 运行 `node tests/drive.cjs doctor`，再运行 `node tests/drive.cjs all`。开发验证需要装有 Playwright 的 Node 环境，普通学习仅需便携包。临时实例按进程标识关闭，档案清理后证据保留在 Proof 目录。

## 六类验收

|范围|状态|输入、观察及边界|
|---|---|---|
|数学|已验证|8、10、12 kHz 和 m=0.9 下最窄宽度分别为 6.25、5、约 4.167 μs。四档调制比与已知谐波核验见 [计算测试](../tests/math.mjs)。|
|仿真|仿真已验证|核对三相起始点、计数往返、死区、缺样、回绕、过捕获及风险标记。[临界案例](verification/release-1798374545913-all/critical.png) 不直接判定引脚漏脉冲。|
|程序|已验证|[72 个 ARM 映像](verification/binaries.txt) 核对架构、复位向量及大小。另编译固件的比较函数，在 WebAssembly 中逐点核对 7200 个输入，最大偏差 0.580575 拍以内，见 [对照结果](verification/firmware-model.txt)。未执行整机外设仿真。|
|硬件|待硬件验证|没有板卡或独立仪器。对照 [实板步骤](../firmware/README.md) 补录板型、接线、时钟、分辨率、允差、采集完整性和断电复测。|
|产品|部分通过|[桌面](verification/release-1798374545913-all/screen1440.png)、[平板](verification/release-1798374545913-all/screen820.png)、[手机](verification/release-1798374545913-all/screen390.png) 的实际浏览器检查含触控模拟、键盘、低画质、离线和配对。局域网仅在回环地址验证两套浏览器会话。未做全新系统、物理移动端或外部网络验收。|
|教学效果|未测试|没有真人独立完成六项任务。请在档案与设置的真实新手验收中逐项记录介入次数、误解、失败和重试。|

## 先失败、再修复

|回归|修复前的可复现结果|修复后|
|---|---|---|
|[resume](verification/1798372468546-resume/run.txt)|空目录缺少服务，不能启动|[更换服务进程和浏览器后恢复预测与电平](verification/release-1798374545913-all/resume.png)|
|[layout](verification/1798372680165-layout/run.txt)|390 像素横向溢出|[单列布局和键盘操作](verification/release-1798374545913-all/screen390.png)|
|[detail](verification/1798373337093-detail/run.txt)|地图第二排文字裁切|[逐标签边界断言](verification/release-1798374545913-all/plan.png)|
|[boundary](verification/boundary-red.txt)|错误表项仍判完整，且未输出整周期最小值|[索引异常改为未定，禁止报告极值](verification/boundary-green.txt)|
|[pairing](verification/1798374049545-pairing/run.txt)|同一设备两次输入出现两份中间草稿|[每个会话仅保留最新副本，主档手动合并](verification/1798374062773-pairing/run.txt)|
|[files](verification/1798374248977-files/run.txt)|缺少 V1 导入入口|[外部输入另标示例，附图进入备份](verification/release-1798374545913-all/attached.png)|

基础编译方案用相同的整数输入比较独立算式和真实 C 调用。前者适合作为判据，无法反映 C 截断、语法和越界。后者限制外部导入、运行时间及内存。WebGL 和低画质示意均保留键盘找脚入口。此处未做不同显卡的性能排名。

## 逐项核对

部分通过 29 项，已验证 4 项，仿真已验证 5 项，待硬件验证 13 项，未测试 1 项。任务名称链接到相关界面，截图只说明该路径存在。实物、学习效果和未覆盖分支以右栏为准。完整的验收原文见第二阶段规格与任务清单。

|任务与入口|状态|复查说明|
|---|---|---|
|[T01 离线启动并续学开关课](verification/release-1798374545913-all/resume.png)|部分通过|开关预测、服务重启、空浏览器复现。启动脚本走隔离档案，未新建 Windows 账号。|
|[T02 选定实训板并生成采购检查单](verification/release-1798374545913-all/budget.png)|部分通过|器材、额度、借用和价差可填。到货版次、厂商原理图和实际报价待补。|
|[T03 从实物照片定位 3D 板上接口](verification/release-1798374545913-all/board3d.png)|部分通过|照片定位、WebGL 模型、旋转分解及低画质入口。模型的芯片和路径为示意，非实板布线图。|
|[T04 自由接线并在虚拟上电前排错](verification/release-1798374545913-all/pins.png)|部分通过|缺地、电平、复用和供电冲突四项已测试。端点受教学清单限制，未覆盖任意电路网络与完整三级引导。|
|[T05 把开关时间变成可拖动的 PWM](verification/release-1798374545913-all/pwm.png)|已验证|75%、63%、12.5 kHz、0 Hz 和占空比两端已测。键盘和三档布局可用。|
|[T06 逐拍追踪中心对齐的比较值生效](verification/release-1798374545913-all/counter.png)|仿真已验证|逐事件查看计数、预装载与频率减半。更新相位仍需板端核准。|
|[T07 离线编译第一个周期换算程序](verification/release-1798374545913-all/code.png)|已验证|编译执行、算式变化、语法行号、时间上限和越界陷阱已测。仅纯计算 C 子集。|
|[T08 单步调试占空比函数](verification/release-1798374545913-all/function.png)|部分通过|四组真实比较函数编译检查、预置程序单步。自由代码没有指令级调试。|
|[T09 补习术语后回到原实验](verification/release-1798374545913-all/pwm.png)|部分通过|术语递归和退出后参数保留。未逐项验证滚动位置或错题前置推荐。|
|[T10 记录独立完成 PWM 挑战的证据](verification/release-1798374545913-all/challenge.png)|部分通过|有独立计算、提示记录、变式和去重计分。讲解、研究能力需要人工复核。|
|[T11 排查频率减半并接受离线追问](verification/release-1798374545913-all/fixed.png)|部分通过|故障注入、修复和文字追问可走通。引导步骤和更复杂的回答分支待丰富。|
|[T12 贯通 PWM 示范课并验收学习档案](verification/release-1798374545913-all/fixed.png)|部分通过|可查 18 环节、重启恢复与导出。实物演示、课程质量评审未签署。|
|[T13 用虚拟电路补齐首次通电知识](verification/release-1798374545913-all/electric.png)|仿真已验证|虚拟短路拦截、330 Ω 时电流 10 mA 和断路压降 0 V 已测。|
|[T14 从单位圆推到三相线电压](verification/release-1798374545913-all/sin.png)|仿真已验证|单位圆、三相占空比、相减和线性区公式。已交互核对 10、01、00 对应的三种线量。|
|[T15 用数组和指针调试循环查表](verification/release-1798374545913-all/function.png)|部分通过|数组回绕与移除后越界已测，结构体、标志位和地址为教学模型。|
|[T16 安装开发工具并完成首次点灯](verification/release-1798374545913-all/firmware.png)|待硬件验证|首次点灯有引导及错误分支，ARM 构建通过。真实驱动安装和点灯缺证据。|
|[T17 让 LED 按定时中断闪烁并发串口心跳](verification/release-1798374545913-all/firmware.png)|待硬件验证|02～04 编译通过。LED 节拍和串口时间戳未测。|
|[T18 在真板验证固定、可调和中心对齐 PWM](verification/release-1798374545913-all/counter.png)|待硬件验证|05～07 编译通过。真实 PA8 波形与独立仪器允差待核。|
|[T19 把 2400 点表接入单路 SPWM](verification/release-1798374545913-all/lookup.png)|待硬件验证|08～09 编译和查表计算通过。上板更新延迟待测。|
|[T20 验证三相相序与同步更新](verification/release-1798374545913-all/sin.png)|待硬件验证|10 编译通过，软件核对三相起始点和相序。更新同时性待测。|
|[T21 配置三对互补输出和 2～5 μs 死区](verification/release-1798374545913-all/critical.png)|待硬件验证|11～12 编译通过，DTG 编码已测。互补引脚双向间隔待测。|
|[T22 回接一对输出测量双向死区](verification/release-1798374545913-all/serial.png)|待硬件验证|13～14 编译通过，回绕与过捕获反例通过。真实 TIM3 漏采率待测。|
|[T23 缓存整周期并传输带来源的数据批次](verification/release-1798374545913-all/serial.png)|待硬件验证|15 编译通过。缓存容量核算完成，完整上传和吞吐待实测。|
|[T24 上位机确认调参、断线和重连](verification/release-1798374545913-all/serial.png)|待硬件验证|16 编译、离线接收帧回放通过。设备选择、调参回读、断开和重连待硬件。|
|[T25 在示波器定位同一脉冲并保存截图](verification/release-1798374545913-all/cursor.png)|仿真已验证|20 ms 至 1 μs 五档均定位到表项 600，保存后复现 2 μs 游标差。真机边沿另列。|
|[T26 对照系统模型和真机定位缺脉冲](verification/release-1798374545913-all/critical.png)|部分通过|异常时阻断时序结论，可发起复测。真板故障对照和完整挑战链待补。|
|[T27 从采样与叠加走到手算 DFT](verification/release-1798374545913-all/dft.png)|仿真已验证|已知幅相、单边峰值、缺样检查。199 点非整周期触发提示，200 点恢复正常。|
|[T28 建立实验档案并保护原始数据](verification/release-1798374545913-all/research.png)|部分通过|五类来源分开，记录、重放、V1 导入及截图已测。实测录入路径未接设备。|
|[T29 研究调制比与归一化基波](verification/release-1798374545913-all/replay.png)|待硬件验证|四档调制比与理论线峰值独立比较通过，无真板比较值记录。|
|[T30 研究四档死区与最小有效脉宽](verification/release-1798374545913-all/critical.png)|待硬件验证|有双向死区和最短有效宽度计算，异常时禁用。缺四档仪器复测。|
|[T31 比较三种载波下的缺脉冲风险](verification/release-1798374545913-all/critical.png)|待硬件验证|三档最窄脉宽与临界判据已测。缺实测缺脉冲数与相位证据。|
|[T32 核对实验矩阵并导出研究报告](verification/release-1798374545913-all/research.png)|部分通过|11 个条件位与 9 种组合已核对。Excel 已生成，未用桌面 Excel 完整复核每个导出格式。|
|[T33 让系统脱离电脑运行并演示复测](verification/release-1798374545913-all/firmware.png)|待硬件验证|18 编译通过。有断通信和重新上电两处记录表，未实测独立运行。|
|[T34 在六条学习路线间无损切换](verification/release-1798374545913-all/plan.png)|部分通过|六条路线依次切换通过，同一份学习记录共享。未穷举跨活动跳转。|
|[T35 按可用时间重排今天的学习与复习](verification/release-1798374545913-all/plan.png)|部分通过|可调预算和错题复习优先，30 分钟上限已测。排程按半小时分块，未完整模拟跨周延期。|
|[T36 用真实成就建设科研基地](verification/release-1798374545913-all/plan.png)|部分通过|可点击基地、成长点数和可跳过引导。地图为等距图，未实现完整三维基地和设备成长体系。|
|[T37 在教材与仪器间无损切换工作区](verification/release-1798374545913-all/screen1440.png)|已验证|三档尺寸、明暗、主面板比例和 Alt + F 专注进出已测，保留 36% 的输入。|
|[T38 调节场景画质与声音并保留教学操作](verification/release-1798374545913-all/low.png)|部分通过|减动、低画质、音效和背景音乐开关。未做硬件性能分档基准对比。|
|[T39 追溯工程版本并恢复误删记录](verification/release-1798374545913-all/paired.png)|部分通过|本机版本历史、差异、回收站恢复原文已测。未逐条复核代码版本恢复。|
|[T40 从备份在另一台电脑恢复学习档案](verification/release-1798374545913-all/restored.png)|部分通过|完整备份导入、校验失败保护及快照预览已测。未实现自选快照目录和自动更新前备份。|
|[T41 在手机和平板复习并手动合并笔记](verification/release-1798374545913-all/paired.png)|部分通过|小屏阅读和笔记合并已测。未实测物理手机、平板与跨电脑双向迁移。|
|[T42 通过授权局域网跨端续学](verification/release-1798374545913-all/services.png)|部分通过|隔离回环地址配对、拒绝未配对和撤销已测。真实局域网未测，仅笔记回传。|
|[T43 自配 AI 服务并在失败时离线继续](verification/release-1798374545913-all/services.png)|已验证|本地模拟接口验证授权、正常返回、鉴权失败、超时和删除。真实付费接口未调用。|
|[T44 授权选区提问并获得分级提示](verification/release-1798374545913-all/services.png)|部分通过|选区、参数、角色、提示等级和逐次授权，支持清空对话。未做完整对话管理及真实模型质量核查。|
|[T45 核验文献并组织论文提纲](verification/release-1798374545913-all/references.png)|部分通过|去重、总数和外文门槛已测。出版信息靠本人核验，无自动查证。|
|[T46 从论文章节追溯实验结论](verification/release-1798374545913-all/paper-review.png)|部分通过|正文边界、图表格式、无效实验号及不存在的文献反例通过。目前每章支持单个实验关联和单个图表标签。|
|[T47 离线模拟答辩并复练薄弱知识](verification/release-1798374545913-all/defense.png)|部分通过|五类评委、七模式、两种不同追问已测。文字评价基于规则，不能代替专业评分。|
|[T48 语音或文字开展个性化连续答辩](verification/release-1798374545913-all/defense.png)|部分通过|可选记录和朗读，文字离线可用。听写依赖系统，未验证麦克风权限和在线连续评审。|
|[T49 导出可移交的毕业研究档案](verification/release-1798374545913-all/attached.png)|部分通过|按类别导出 JSON，包括关联截图。未打包个人原始任务书或外部论文附件，无法代替最终送审材料。|
|[T50 逐课核对 18 项工程与教学证据](verification/release-1798374545913-all/course.png)|部分通过|18 项工程的四种配置已构建，有逐课 20 项核对入口。未独立审查全部教学项或效果。|
|[T51 让零基础学习者独立完成实操验证](verification/release-1798374545913-all/restored.png)|未测试|提供真人验收登记。没有新手参与，无实物条件，不计为通过。|
|[T52 从干净安装复核最终交付](verification/release-1798374545913-all/start.png)|部分通过|已从压缩包隔离解压复验。仍缺全新 Windows 账号、真机、真实移动设备和真人学习结果。|
