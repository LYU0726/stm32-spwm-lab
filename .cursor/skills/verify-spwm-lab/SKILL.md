---
name: verify-spwm-lab
description: 在光轨 LAB 验证学习流程与发布证据。
---

| 判断 | 执行依据 |
|---|---|
| 跳过或拼错的流程不能算通过 | tests/runner.cjs、drive.cjs 的 list |
| 交付前复核写回和恢复对象 | branch、crossPreview、shortNote |
| 辅助作答不能算独立掌握 | assisted |
| 合成数据只能验证软件 | tests/timing.mjs、serial.mjs |

在 Lab 用 node tests/drive.cjs list 选流程。失败先查 ../Proof 同次动作、截图和可访问树。中断后只清理经 PID 与目录双重确认的测试实例。禁止连接学习者主档、真机、付费接口或保存凭证。修改数据后要重读结果。实体设备、真人教学效果须另附独立观察。
