import test from "node:test";
import assert from "node:assert/strict";
import tokenBudget, {
  attentionLab, mapBytes, tokensPerM2, cellSizeM, areaAtCell, tokensToCover, tokensForBytes, lodLevels,
  fewMbVerdict, formatBytes, FEW_MB_BAND, fullAttentionFlops, crossAttentionFlops, scoreMatrixBytes,
  attentionCosts, crossoverImages, costSeries,
} from "../labs/e-architecture.mjs";

test("labs import without a DOM and carry e- lab ids", () => {
  assert.equal(tokenBudget.id, "e-token-budget");
  assert.equal(attentionLab.id, "e-attention-cost");
  assert.equal(typeof tokenBudget.mount, "function");
  assert.equal(typeof attentionLab.mount, "function");
});

test("map size is tokens x dim x bytes", () => {
  assert.equal(mapBytes({ tokens: 4096, dim: 512, bytesPerValue: 2 }), 4194304);
  assert.equal(mapBytes({ tokens: 4096, dim: 512, bytesPerValue: 1 }), 2097152);
  assert.throws(() => mapBytes({ tokens: 0, dim: 512, bytesPerValue: 2 }), RangeError);
  assert.throws(() => mapBytes({ tokens: 4096, dim: -1, bytesPerValue: 2 }), RangeError);
  assert.throws(() => mapBytes({ tokens: NaN, dim: 512, bytesPerValue: 2 }), RangeError);
});

test("tokens per m2, cell size and area at cell are consistent", () => {
  assert.ok(Math.abs(tokensPerM2({ tokens: 4096, areaM2: 4096 }) - 1) < 1e-12);
  assert.ok(Math.abs(cellSizeM({ tokens: 4096, areaM2: 4096 }) - 1) < 1e-12);
  const cell = cellSizeM({ tokens: 1000, areaM2: 25000 });
  assert.ok(Math.abs(cell - 5) < 1e-9);
  assert.ok(Math.abs(areaAtCell({ tokens: 1000, cellM: cell }) - 25000) < 1e-6);
  assert.equal(tokensToCover({ areaM2: 100000, cellM: 4 }), 6250);
  assert.equal(tokensToCover({ areaM2: 10, cellM: 3 }), 2);
});

test("tokensForBytes inverts mapBytes without exceeding the budget", () => {
  const n = tokensForBytes({ bytes: 4e6, dim: 512, bytesPerValue: 2 });
  assert.equal(n, 3906);
  assert.ok(mapBytes({ tokens: n, dim: 512, bytesPerValue: 2 }) <= 4e6);
  assert.ok(mapBytes({ tokens: n + 1, dim: 512, bytesPerValue: 2 }) > 4e6);
});

test("LOD levels double the cell and quadruple the area at fixed tokens", () => {
  const lods = lodLevels({ tokens: 4096, areaM2: 4096, levels: 4 });
  assert.equal(lods.length, 4);
  assert.deepEqual(lods.map((l) => l.cellM), [1, 2, 4, 8]);
  assert.deepEqual(lods.map((l) => l.areaM2), [4096, 16384, 65536, 262144]);
  for (const l of lods) assert.ok(Math.abs(areaAtCell({ tokens: 4096, cellM: l.cellM }) - l.areaM2) < 1e-6);
  assert.throws(() => lodLevels({ tokens: 4096, areaM2: 4096, levels: 0 }), RangeError);
});

test("few-MB verdict uses the band edges inclusively", () => {
  assert.equal(fewMbVerdict(1.99e6), "below");
  assert.equal(fewMbVerdict(FEW_MB_BAND[0]), "within");
  assert.equal(fewMbVerdict(FEW_MB_BAND[1]), "within");
  assert.equal(fewMbVerdict(5.01e6), "above");
  assert.throws(() => fewMbVerdict(0), RangeError);
});

test("formatBytes picks a sensible unit", () => {
  assert.equal(formatBytes(4194304), "4.19 MB");
  assert.equal(formatBytes(2500), "2.5 KB");
  assert.equal(formatBytes(12), "12 B");
  assert.equal(formatBytes(1.5e9), "1.50 GB");
});

test("full attention grows with the square, cross attention linearly", () => {
  const a = fullAttentionFlops({ tokens: 1000, dim: 64 });
  assert.equal(fullAttentionFlops({ tokens: 2000, dim: 64 }), 4 * a);
  const c = crossAttentionFlops({ latents: 100, tokens: 1000, dim: 64 });
  assert.equal(crossAttentionFlops({ latents: 100, tokens: 2000, dim: 64 }), 2 * c);
  assert.equal(scoreMatrixBytes({ rows: 10, cols: 20 }), 400);
});

test("attention costs: 1,000 images of 768 tokens", () => {
  const c = attentionCosts({ images: 1000, tokensPerImage: 768, dim: 1024, latents: 4096 });
  assert.equal(c.tokens, 768000);
  assert.ok(Math.abs(c.fullFlops / 2.4e15 - 1) < 0.01);
  assert.ok(c.crossFlops / c.fullFlops < 0.01);
  assert.ok(c.ratio > 100);
  assert.equal(c.compiledFlops, c.crossFlops + c.latentSelfFlops);
});

test("few images: the latent path is not cheaper, many images: it is", () => {
  const params = { tokensPerImage: 768, dim: 512, latents: 4096 };
  assert.ok(attentionCosts({ images: 1, ...params }).ratio < 1);
  assert.ok(attentionCosts({ images: 100000, ...params }).ratio > 1000);
  assert.ok(Math.abs(crossoverImages({ latents: 4096, tokensPerImage: 768 }) - 4096 / 768) < 1e-12);
});

test("cost series is monotonic in images and the ratio widens", () => {
  const s = costSeries([1, 10, 100, 1000], { tokensPerImage: 768, dim: 512, latents: 4096 });
  for (let i = 1; i < s.length; i++) {
    assert.ok(s[i].fullFlops > s[i - 1].fullFlops);
    assert.ok(s[i].compiledFlops > s[i - 1].compiledFlops);
    assert.ok(s[i].ratio > s[i - 1].ratio);
  }
  assert.throws(() => attentionCosts({ images: 0, tokensPerImage: 768, dim: 512, latents: 4096 }), RangeError);
});
