# 离线编译

输入 C 表达式并运行，检查数值、语法行号与超时。

## Sub-features
- code · 输入 C 表达式并运行，检查数值、语法行号与超时。

## How to get to it (user POV)
- 打开应用，选择「编程工坊」。

## Driving it with Playwright
Preconditions: 空档案已启动，doctor 通过。

- **操作与核对** 运行 `node tests/drive.cjs code`，输入 C 表达式并运行，检查数值、语法行号与超时。核对 ../Proof 下同名运行的日志与截图。

## Gotchas
- 只接受受限的纯计算 C。