# 实验留档

先写预测，再记录仿真，重开后检查来源和编号。

## Sub-features
- research · 先写预测，再记录仿真，重开后检查来源和编号。

## How to get to it (user POV)
- 打开应用，选择「研究档案」。

## Driving it with Playwright
Preconditions: 空档案已启动，doctor 通过。

- **操作与核对** 运行 `node tests/drive.cjs research`，先写预测，再记录仿真，重开后检查来源和编号。核对 ../Proof 下同名运行的日志与截图。

## Gotchas
- 未连接开发板时实测必须为空。