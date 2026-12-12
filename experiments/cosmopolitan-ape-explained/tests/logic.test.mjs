import test from "node:test";
import assert from "node:assert/strict";
import { identifyFormat, polyglotView, syscallFor, buildFlagExplain, assimilationStep, zipScan, APE_HEADER } from "../logic.mjs";

test("identifyFormat: APE magic wins, others named, junk errors", () => {
  assert.equal(identifyFormat("MZqFpD").format, "APE polyglot (all)");
  assert.match(identifyFormat("MZ").format, /PE/);
  assert.equal(identifyFormat("ELF").format, "ELF");
  assert.equal(identifyFormat("MACHO").format, "Mach-O");
  assert.equal(identifyFormat("PK").format.includes("ZIP"), true);
  assert.ok(identifyFormat("ZZZ").error);
  assert.ok(identifyFormat("").error);
});

test("polyglotView: three readings at offset 0, bounds-checked", () => {
  const r = polyglotView(0);
  assert.equal(r.char, "M");
  assert.match(r.dosInstr, /DOS/);
  assert.match(r.shellText, /shell/);
  assert.match(r.elfField, /ELF loader/);
  assert.ok(polyglotView(-1).error);
  assert.ok(polyglotView(APE_HEADER.length).error);
  assert.ok(polyglotView(1.5).error);
  const elf = polyglotView(APE_HEADER.length - 4);
  assert.match(elf.elfField, /ELF/);
});

test("syscallFor: linux numbers, macOS BSD class, Windows API names", () => {
  assert.equal(syscallFor("write", "linux").numberOrApi, "1");
  assert.equal(syscallFor("read", "linux").numberOrApi, "0");
  assert.equal(syscallFor("open", "linux").numberOrApi, "2");
  assert.equal(syscallFor("exit", "linux").numberOrApi, "60");
  assert.equal(syscallFor("write", "macos").numberOrApi, "0x2000004 (BSD class)");
  assert.equal(syscallFor("write", "windows").numberOrApi, "WriteFile");
  assert.equal(syscallFor("open", "windows").numberOrApi, "CreateFileW");
  assert.ok(syscallFor("write", "plan9").error);
  assert.ok(syscallFor("delete", "linux").error);
});

test("buildFlagExplain: known flags explained, unknown errors", () => {
  assert.match(buildFlagExplain("-static").explanation, /Include everything/);
  assert.match(buildFlagExplain("-Wl,-T,ape.lds").explanation, /linker script/);
  assert.match(buildFlagExplain("objcopy -O binary").explanation, /raw APE/);
  assert.ok(buildFlagExplain("-mystery").error);
});

test("assimilationStep: 0..4 in order, out-of-range errors", () => {
  assert.equal(assimilationStep(0).step, 0);
  assert.match(assimilationStep(2).title, /Rewrite/);
  assert.equal(assimilationStep(4).step, 4);
  assert.ok(assimilationStep(5).error);
  assert.ok(assimilationStep(-1).error);
});

test("zipScan: search start = size - eocdFromEnd, validated", () => {
  const r = zipScan(16384, 200);
  assert.equal(r.directorySearchStart, 16184);
  assert.ok(zipScan(100, 200).error);
  assert.ok(zipScan(0, 10).error);
  assert.ok(zipScan("x", 10).error);
});
