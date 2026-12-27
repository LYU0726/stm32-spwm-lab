const fs = require("fs"),
  assert = require("assert/strict");
for (let stage = 1; stage <= 18; stage++)
  for (let mode = 0; mode < 4; mode++) {
    let path = "firmware/p" + stage + "-" + mode;
    let elf = fs.readFileSync(path + ".elf");
    assert.equal(elf.readUInt16LE(18), 40);
    let b = fs.readFileSync(path + ".bin");
    assert(b.length < 65536 && b.length >= 128);
    assert.equal(b.readUInt32LE(0), 0x20005000);
    assert(
      b.readUInt32LE(4) > 0x08000000 &&
        b.readUInt32LE(4) < 0x08000000 + b.length &&
        b[4] % 2,
    );
    console.log(path, "ARM ELF · vector OK · bytes", b.length);
  }
