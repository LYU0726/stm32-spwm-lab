ENTRY(reset)
MEMORY {
 FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 64K
 RAM (rw) : ORIGIN = 0x20000000, LENGTH = 20K
}
SECTIONS {
 .text : { KEEP(*(.vectors)) *(.text*) *(.rodata*) } > FLASH
 .bss (NOLOAD) : { __begin = .; *(.bss*) *(COMMON) . = ALIGN(4); __end = .; } > RAM
 /DISCARD/ : { *(.ARM.exidx*) *(.ARM.extab*) *(.comment*) }
}
ASSERT(SIZEOF(.bss) < 17408, "reserve stack")
