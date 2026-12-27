# 脉宽计算

调整占空比到 75%，读取 75 μs，再换非预设参数。

## Sub-features
- pwm · 调整占空比到 75%，读取 75 μs，再换非预设参数。

## How to get to it (user POV)
- 打开应用，选择「波形实验室」。

## Driving it with Playwright
Preconditions: 空档案已启动，doctor 通过。

- **操作与核对** 运行 `node tests/drive.cjs pwm`，调整占空比到 75%，读取 75 μs，再换非预设参数。核对 ../Proof 下同名运行的日志与截图。

## Gotchas
- 0 Hz 不得出现波形。