# 设计依据与素材说明

资料核对日为 2026 年 12 月 27 日。个人任务书与开题报告仅作为课程设计依据，不随应用分发。以学校正式要求为准。

- [ST 的 STM32F103C8 文档页](https://www.st.com/en/microcontrollers-microprocessors/stm32f103c8.html) 可查 STM32F103x8/xB 的引脚与复用表、工作电压、封装和存储容量。核对 LQFP48 版与自己的板卡。
- [RM0008](https://www.st.com/resource/en/reference_manual/cd00171190-stm32f101xx-stm32f102xx-stm32f103xx-stm32f105xx-and-stm32f107xx-advanced-armbased-32bit-mcus-stmicroelectronics.pdf) 对照 RCC、GPIO、AFIO、TIM1、TIM3、USART2。重点检查 CR1.CMS、CCMRx、CCER、RCR、BDTR.DTG 及状态寄存器。
- [Blue Pill 接口及示意图](https://stm32-base.org/boards/STM32F103C8T6-Blue-Pill.html) 仅作候选版参考。板卡存在差异，收到后向供货方核对原理图。预算数字是可编辑的规划额度，并非市场报价。
- [Blue Pill.jpg 原图](https://commons.wikimedia.org/wiki/File:Blue_Pill.jpg) · Avandalen，自摄，2019-12-24 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。原始 JPEG 保持不变。叠加定位圈及基于该照片的示意视图按同一许可提供。三维器件仅示意，不作为尺寸或网络走线图。
- [STM32CubeProgrammer](https://www.st.com/en/development-tools/stm32cubeprog.html) 和 [ST-LINK 驱动](https://www.st.com/en/development-tools/stsw-link009.html) 仅供自行选定硬件后核对。应用不安装驱动，不自动烧录。
- 本地依赖包含 Three.js 0.188.0、Lucide 1.96.0、SheetJS 0.18.5，许可见相应 LICENSE 文件。Windows 运行环境使用 Node 26.15.1、Zig 0.13.0 及 LLVM，声明见 runtime 目录。无外部在线字体或背景音乐，提示音和可选音乐由本地 Web Audio 生成。