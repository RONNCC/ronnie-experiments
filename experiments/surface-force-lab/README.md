# Surface Force Lab

What can sit on the surface of still water, and how hard can it push back?

This is an interactive model of the two forces that hold an object on the surface of
still water, and of how many **maple leaves** (or how much **ice**) it takes to hold a
monk, a cat, a duck — or a spaceship — and whether a monk could jump off a single leaf.

## The two forces

1. **Surface tension** — `F = σ·P`, with `σ ≈ 0.0728 N/m` (water, 20 °C) and `P` the
   wetted perimeter. Scales with *perimeter*, not area. This is the mechanism that lets a
   water strider walk on water and a dry maple leaf "sit" on the surface instead of
   piercing it.
2. **Buoyancy reserve** — `F = (ρ_water/ρ_eff − 1)·W`. `ρ_eff` is the object's *effective*
   density. A real maple leaf floats because it traps air, so `ρ_eff` is well below water;
   we expose that as the "floatiness" slider.

Total support the water can push back through the platform:
`F_total = W + F_surface + F_buoy_reserve`. The extra load it can carry is the
**cargo reserve** = `F_surface + F_buoy_reserve`.

**Jumping off:** by Newton's third law the water can only react with the force it holds
the platform with. If that is less than the jumper's weight, the platform yields instantly
and the reaction collapses to ~0 — the jumper just sinks. If it is more, the spare force
accelerates the jumper.

**Clustered vs independent leaves:** surface tension only acts on the *outer* perimeter of
a contact patch. Spread leaves each keep their own rim (linear support); packed into a raft
they share rims, so only the outer edge supplies surface tension while buoyancy still adds
with the count — so a raft needs *more* leaves than the same leaves spread out.

## What the defaults show

- One maple leaf carries ≈ **1.6 g** of extra cargo (cargo reserve ≈ 0.016 N).
- A monk (70 kg, ≈687 N) on **one leaf** → the leaf's total support is ~0.019 N, ratio
  ≈ 1/36,000 → it **sinks; no launch**.
- Holding a monk needs ≈ **44,000 leaves spread independently**, or ≈ **360,000 as a raft**.
- Thin ice (2 mm) needs ≈ **418 m²** to hold a monk; deep ice (0.2 m) only ≈ **4.2 m²**.
- A water strider (15 mg) is trivially held by a single leaf.

## Files

- `logic.mjs` — pure, DOM-free physics (constants, platform factories, force model,
  leaf/ice counting, jump analysis). Imported by the page and by the tests.
- `logic.test.mjs` — `node logic.test.mjs` (23 assertions; no framework needed).
- `index.html` — the interactive lab (dark theme, SVG charts, no external dependencies).

## Run it

```bash
node logic.test.mjs            # verify the physics
# then serve the folder over http (ES modules need a JS MIME type):
python3 -m http.server 8080   # or any static server from this directory
# open http://localhost:8080
```

Notes: still, clean water at ~20 °C; ignores contact-angle/meniscus detail, ice flexural
strength (thin ice cracks under point loads long before buoyancy says it should), wind,
and the extra air pockets a real leaf raft traps. First-order intuition, not engineering.
