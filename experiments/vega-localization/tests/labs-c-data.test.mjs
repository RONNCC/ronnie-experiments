import test from "node:test";
import assert from "node:assert/strict";
import lab, { dataBudget, DEFAULTS, fmtBytes, fmtCount, fmtHours } from "../labs/c-data.mjs";

test("lab imports without a DOM and carries a c- id", () => {
  assert.equal(lab.id, "c-data-budget");
  assert.equal(typeof lab.mount, "function");
  assert.ok(lab.title.trim() && lab.blurb.trim());
});

test("defaults sit inside Niantic's words: hundreds of thousands of places, hundreds of millions of images", () => {
  const b = dataBudget();
  assert.ok(DEFAULTS.places >= 100_000 && DEFAULTS.places < 1_000_000);
  assert.ok(b.totalImages >= 100_000_000 && b.totalImages < 1_000_000_000);
});

test("totals follow places x captures x images and bytes per image", () => {
  const b = dataBudget({ places: 1000, capturesPerPlace: 3, imagesPerCapture: 100, kbPerImage: 500 });
  assert.equal(b.totalImages, 300_000);
  assert.equal(b.imagesPerPlace, 300);
  assert.equal(b.storageBytes, 300_000 * 500 * 1000);
});

test("episodes and images per epoch", () => {
  const b = dataBudget({ places: 1000, episodesPerPlace: 5, imagesPerEpisode: 64 });
  assert.equal(b.episodesPerEpoch, 5000);
  assert.equal(b.imagesPerEpoch, 320_000);
  assert.ok(b.passesPerEpoch > 0);
});

test("GPU-hours equal epochs x images per epoch / (images per second per GPU x 3600)", () => {
  const b = dataBudget({ places: 1000, episodesPerPlace: 10, imagesPerEpisode: 100, epochs: 4, imagesPerSecPerGpu: 100, gpus: 8 });
  assert.equal(b.imagesPerEpoch, 1_000_000);
  assert.ok(Math.abs(b.gpuHours - (4 * 1_000_000) / (100 * 3600)) < 1e-9);
  assert.ok(Math.abs(b.wallClockHours * 8 - b.gpuHours) < 1e-9, "wall-clock x GPUs = GPU-hours");
});

test("doubling GPU throughput halves GPU-hours; doubling GPUs halves wall-clock but not GPU-hours", () => {
  const base = dataBudget();
  assert.ok(Math.abs(dataBudget({ imagesPerSecPerGpu: DEFAULTS.imagesPerSecPerGpu * 2 }).gpuHours * 2 - base.gpuHours) < 1e-6);
  const more = dataBudget({ gpus: DEFAULTS.gpus * 2 });
  assert.ok(Math.abs(more.gpuHours - base.gpuHours) < 1e-6);
  assert.ok(Math.abs(more.wallClockHours * 2 - base.wallClockHours) < 1e-6);
});

test("decode cores round up and scale with cluster throughput; read bandwidth uses bytes per image", () => {
  const b = dataBudget({ gpus: 10, imagesPerSecPerGpu: 100, decodeImagesPerSecPerCore: 150, kbPerImage: 200 });
  assert.equal(b.clusterImagesPerSec, 1000);
  assert.equal(b.decodeCores, 7); // ceil(1000 / 150)
  assert.equal(b.readBytesPerSec, 1000 * 200 * 1000);
});

test("invalid inputs throw", () => {
  for (const bad of [0, -1, NaN, Infinity, "5", null]) {
    assert.throws(() => dataBudget({ places: bad }), RangeError, String(bad));
  }
  assert.throws(() => dataBudget({ gpus: 0 }), RangeError);
});

test("overrides do not mutate the defaults", () => {
  const before = { ...DEFAULTS };
  dataBudget({ places: 5 });
  assert.deepEqual({ ...DEFAULTS }, before);
  assert.throws(() => { DEFAULTS.places = 1; }, TypeError);
});

test("formatters", () => {
  assert.equal(fmtCount(300_000_000), "300.0 M");
  assert.equal(fmtCount(950), "950");
  assert.equal(fmtBytes(120e12), "120.0 TB");
  assert.equal(fmtBytes(512), "512 B");
  assert.equal(fmtHours(5), "5.0 h");
  assert.equal(fmtHours(96), "4.0 days");
});
