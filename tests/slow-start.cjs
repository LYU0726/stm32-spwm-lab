// This preload delays the worker, before it is ready to run the student's code.
const { isMainThread } = require("node:worker_threads");
if (!isMainThread) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 925);
}
