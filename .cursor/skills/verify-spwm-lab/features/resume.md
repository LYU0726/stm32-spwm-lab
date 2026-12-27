# 开关续学

填写开关预测，断开进程后换全新浏览器上下文仍显示 3.3 V 和原文。

## Sub-features
- resume · 填写开关预测，断开进程后换全新浏览器上下文仍显示 3.3 V 和原文。

## How to get to it (user POV)
- 打开应用，选择「切换开关」。

## Driving it with Playwright
Preconditions: 空档案已启动，doctor 通过。

- **操作与核对** 运行 `node tests/drive.cjs resume`，填写开关预测，断开进程后换全新浏览器上下文仍显示 3.3 V 和原文。核对 ../Proof 下同名运行的日志与截图。

## Gotchas
- 必须重启服务，刷新不够。