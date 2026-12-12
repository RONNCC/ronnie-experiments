# One File, Seven Loaders — How Cosmopolitan APE Works

A standalone, static visual textbook explaining Cosmopolitan Libc / APE (Actually Portable Executable) from the ground up, anchored on release 0.1 (29 Jan 2021). Written for a programmer who knows Python (can write Tetris) with zero systems knowledge: every systems term (kernel, loader, syscall, libc, linker, header, segment, polyglot, BIOS, emulator) is defined in plain words on first use, with Python analogies throughout.

No build step is required to read it. The page works without JavaScript; JavaScript enhances chapter navigation and the six labs.

## Contents

Ten chapters: (1) one file, seven loaders — the Python/native problem; (2) what running a program means; (3) ELF and machine code; (4) Windows PE and the DOS MZ stub; (5) the APE polyglot header (centerpiece); (6) assimilation; (7) syscalls and libc; (8) the ZIP container; (9) the 0.1 build recipe flag by flag; (10) 0.1 retrospective and limits. Each chapter has an original inline SVG figure with caption, plus a linked glossary and primary sources.

## Labs (`logic.mjs`, pure functions, error fields never silent)

1. `identifyFormat(magic)` — MZ/ELF/Mach-O/PK/MZqFpD-APE → reader + runs-on.
2. `polyglotView(offset)` — one byte of a simplified documented APE header read three ways; bounds-checked.
3. `syscallFor(op, os)` — write/read/open/exit × linux/macos/windows (macOS numbers labelled BSD-class).
4. `buildFlagExplain(flag)` — every 0.1 build flag in plain English.
5. `assimilationStep(step)` — steps 0–4 of the self-rewrite lifecycle.
6. `zipScan(fileSize, eocdFromEnd)` — directory search start from EOF, validated.

## Local checks

From the repository root:

```sh
python3 -m unittest discover -s experiments/cosmopolitan-ape-explained/tests -v
bun test experiments/cosmopolitan-ape-explained/tests/logic.test.mjs
node scripts/build-pagefind.mjs   # or: bun scripts/build-pagefind.mjs
```

Serve the repository root over HTTP to test the experiment route. Test a direct chapter hash, search, keyboard operation of all lab controls, narrow viewport, and print preview. `TEXTBOOK.md` is the printable text companion; keep it consistent with `index.html` when editing chapters.
