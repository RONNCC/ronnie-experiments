// Pure helpers for the APE labs. Every helper returns an `error` field on bad input; never silent.

export function identifyFormat(magic) {
  const m = String(magic ?? "").trim();
  if (m === "MZqFpD" || m.startsWith("MZqFpD")) return { format: "APE polyglot (all)", reader: "DOS/Windows CPU, UNIX shell, and ELF loader — all three", runsOn: "Linux, macOS, Windows, FreeBSD, OpenBSD, BIOS (0.1 claim)" };
  const up = m.toUpperCase();
  if (up === "MZ") return { format: "Windows PE / DOS (MZ)", reader: "Windows loader; DOS stub prints 'cannot run in DOS mode'", runsOn: "Windows (DOS stub only refuses on old DOS)" };
  if (up === "ELF" || up === "\x7fELF" || up === "\\177ELF") return { format: "ELF", reader: "Linux/BSD kernel loader", runsOn: "Linux and most BSDs" };
  if (up === "MACHO" || up === "MACH-O" || up === "MH") return { format: "Mach-O", reader: "macOS kernel loader (dyld)", runsOn: "macOS" };
  if (up === "PK") return { format: "ZIP archive (PK)", reader: "unzip / Explorer — data container, not a program by itself", runsOn: "Anywhere unzip exists; needs an executable host to run code" };
  return { error: `Unknown magic '${m}'. Try MZ, MZqFpD, ELF, MACHO, or PK.` };
}

// Simplified, documented subset of the real APE header (see Chapter 5).
// Real headers interleave binary fields; this text subset keeps the three readings visible.
export const APE_HEADER_TEXT =
  "MZqFpD=' BIOS BOOT SECTOR'\n" +
  "exec 7<> \"$0\"\n" +
  "# printf ELF header >&7 (schematic)\n" +
  "exec \"$0\" \"$@\"\n" +
  "\x7fELF"; // \177ELF in the shell printf spelling
export const APE_HEADER = [...new TextEncoder().encode(APE_HEADER_TEXT)];
const ELF_IDX = APE_HEADER_TEXT.indexOf("\x7fELF");

export function polyglotView(offset) {
  const o = Number(offset);
  if (!Number.isInteger(o) || o < 0 || o >= APE_HEADER.length) {
    return { error: `Offset ${offset} is out of bounds. Valid range: 0 to ${APE_HEADER.length - 1}.` };
  }
  const byte = APE_HEADER[o];
  const ch = byte >= 32 && byte < 127 ? String.fromCharCode(byte) : `\\x${byte.toString(16).padStart(2, "0")}`;
  const dosInstr = o < 6 ? "DOS/CPU: instruction bytes (pop/jump) hop over the text" : o < ELF_IDX ? "DOS/CPU: skipped — jumped over, never executed as code here" : "DOS/CPU: this far byte lives past the jump target";
  const shellText = byte === 10 ? "shell: newline — end of one command line" : byte >= 32 && byte < 127 ? `shell: text '${ch}' in a command line` : "shell: not a printable command character (binary/ELF region)";
  const elfField = o === ELF_IDX ? "ELF: 0x7f — first magic byte of \\177ELF" : o > ELF_IDX && o < ELF_IDX + 4 ? `ELF: magic '${ch}'` : o < ELF_IDX ? "ELF loader: ignores this region; its magic sits later in the file" : "ELF: past the magic — header fields follow in the real file";
  return { offset: o, byte, hex: `0x${byte.toString(16).padStart(2, "0")}`, char: ch, dosInstr, shellText, elfField };
}

const SYSCALLS = {
  linux: { read: ["0", "syscall instruction"], write: ["1", "syscall instruction"], open: ["2", "syscall instruction"], exit: ["60", "syscall instruction"] },
  macos: { read: ["0x2000003 (BSD class)", "syscall instruction, BSD class"], write: ["0x2000004 (BSD class)", "syscall instruction, BSD class"], open: ["0x2000005 (BSD class)", "syscall instruction, BSD class"], exit: ["0x2000001 (BSD class)", "syscall instruction, BSD class"] },
  windows: { read: ["ReadFile", "Win32 API call (no syscall number in your code)"], write: ["WriteFile", "Win32 API call"], open: ["CreateFileW", "Win32 API call"], exit: ["ExitProcess", "Win32 API call"] },
};
export function syscallFor(op, os) {
  const o = String(op ?? "").trim().toLowerCase();
  const s = String(os ?? "").trim().toLowerCase();
  if (!Object.hasOwn(SYSCALLS, s)) return { error: `Unknown OS '${os}'. Try linux, macos, or windows.` };
  if (!Object.hasOwn(SYSCALLS[s], o)) return { error: `Unknown operation '${op}'. Try read, write, open, or exit.` };
  const [numberOrApi, mechanism] = SYSCALLS[s][o];
  return { op: o, os: s, numberOrApi, mechanism, note: s === "macos" ? "macOS numbers shown are BSD-class (0x2000000 + BSD number)." : s === "windows" ? "Your code calls an API name, not a number." : "Your code uses the number; the CPU traps to the kernel." };
}

const FLAGS = {
  "-static": "Include everything (libc included). The file carries its own library, so no shared .so must exist on the target machine. Python analogy: ship the interpreter inside the zipapp.",
  "-nostdlib": "Do not link the system's default standard library (glibc). Use Cosmopolitan's own instead.",
  "-nostdinc": "Do not use the system's default include files. Use cosmopolitan.h, which declares everything Cosmopolitan provides.",
  "-fno-pie": "Position-dependent code: build for fixed load addresses. Simpler APE headers; the compiler must not assume it can be relocated anywhere.",
  "-no-pie": "Link as a non-PIE executable (partner of -fno-pie). Fixed addresses again — the polyglot layout depends on known offsets.",
  "-mno-red-zone": "No red zone: do not scribble in the 128 bytes below the stack pointer. Required because signals/interrupts and the APE trampolines assume a clean stack.",
  "-Wl,--gc-sections": "Linker garbage-collects unused sections, so hello stays small instead of dragging in the whole library.",
  "-Wl,-z,max-page-size=0x1000": "Cap page alignment at 0x1000 (4 KiB). Keeps the polyglot header layout identical across loaders with different page rules.",
  "-fuse-ld=bfd": "Use the GNU BFD linker (the 0.1 release's choice) — it honored the APE linker script layout.",
  "-Wl,-T,ape.lds": "Use ape.lds, the APE linker script: a layout plan that places the MZ/shell/ELF/Mach-O headers and sections where each loader expects them.",
  "-include cosmopolitan.h": "Force-include the one header that declares the whole Cosmopolitan libc surface, so hello.c needs no system headers.",
  "-g": "Keep debug symbols in hello.com.dbg (the pre-strip file). You read the debug file; objcopy makes the shippable copy.",
  "-O": "Optimize (level 1 in 0.1). Smaller/faster code; symbolic only — it does not change portability.",
  "crt.o": "Startup object: runtime setup before main — sets up the stack, arguments, and the OS-detection ('support vector') that Cosmopolitan relies on.",
  "ape.o": "The polyglot header object: the actual MZqFpD/shell/ELF bytes and trampoline code placed at the front of the file.",
  "cosmopolitan.a": "The Cosmopolitan library archive: libc functions (printf, malloc, …) implemented once, speaking every OS dialect at runtime.",
  "objcopy -O binary": "Strip the ELF wrapper: emit the raw APE image (hello.com) from the linked hello.com.dbg. What remains is bytes, not an ELF file with debug tables.",
};
export function buildFlagExplain(flag) {
  const f = String(flag ?? "").trim();
  if (Object.hasOwn(FLAGS, f)) return { flag: f, explanation: FLAGS[f] };
  return { error: `Unknown flag '${f}'. Try -static, -nostdlib, -fno-pie, -Wl,-T,ape.lds, crt.o, or objcopy -O binary.` };
}

const ASSIMILATION = [
  { title: "0 · Copy the file first", text: "Copy hello.com to a fresh name before the first run. The first run rewrites the file in place — if you run your only copy, you cannot compare before/after.", fileState: "Untouched APE polyglot (.com)" },
  { title: "1 · First run: the shell wakes up", text: "On UNIX the shell reads the script lines: it opens the file as fd 7, writes a real ELF header over the stub region, then execs \"$0\" — itself — with the original arguments.", fileState: "Script region consumed; ELF header being written" },
  { title: "2 · Rewrite: become native", text: "The file on disk now starts life as a host-native ELF (or PE/Mach-O on other systems). The polyglot disguise is spent; the code inside is unchanged.", fileState: "Host-native executable (rewritten)" },
  { title: "3 · Later runs: straight in", text: "The kernel loader recognizes the native header immediately. No shell detour, no rewrite — this is the fast path assimilation bought.", fileState: "Native executable — loader goes straight to code" },
  { title: "4 · If rewriting fails", text: "Read-only file or odd filesystem? The loader/binfmt fallback (or running via sh) still starts the program. An emulator is optional, never required.", fileState: "Still polyglot — fallback path taken" },
];
export function assimilationStep(step) {
  const n = Number(step);
  if (!Number.isInteger(n) || n < 0 || n >= ASSIMILATION.length) return { error: `Step ${step} is out of bounds. Valid range: 0 to ${ASSIMILATION.length - 1}.` };
  return { step: n, ...ASSIMILATION[n] };
}

export function zipScan(fileSize, eocdFromEnd) {
  const size = Number(fileSize);
  const fromEnd = Number(eocdFromEnd);
  if (!Number.isFinite(size) || !Number.isFinite(fromEnd) || size <= 0 || fromEnd <= 0) return { error: `fileSize and eocdFromEnd must be positive numbers. Got ${fileSize} and ${eocdFromEnd}.` };
  if (fromEnd > size) return { error: `eocdFromEnd (${fromEnd}) exceeds fileSize (${size}); the search start would be negative.` };
  const directorySearchStart = size - fromEnd;
  return { fileSize: size, eocdFromEnd: fromEnd, directorySearchStart, verdict: `Start searching ${fromEnd} bytes before EOF (at offset ${directorySearchStart}) to find the End of Central Directory — that is why code at the front and a ZIP at the back coexist.` };
}
