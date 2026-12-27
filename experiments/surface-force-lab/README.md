# Surface Force Lab

What can sit on the surface of still water, and how hard can it push back?

This is an interactive model of the two forces that hold an object on the surface of
still water, and of how many **maple leaves** (or how much **ice**) it takes to hold a
monk, a cat, a duck, or a spaceship, and whether a monk could jump off a single leaf.

## The two forces

1. **Surface tension**: `F = τ·σ·P`, with `σ ≈ 0.0728 N/m` (water, 20 °C), `P` the
   wetted perimeter, and `τ` the **surface-tension effectiveness** (a slider, 10–100%).
   `τ = 100%` is the ideal case where the water film pulls straight up at the rim, which
   is an **upper bound**. Real waxy leaves transmit less because of contact angle, so the
   leaf results are optimistic at `τ = 100%`. Surface tension scales with *perimeter*,
   not area.
2. **Buoyancy reserve**: `F = (ρ_water/ρ_eff − 1)·W`. `ρ_eff` is the object's *effective*
   density. A real maple leaf floats because it traps air, so `ρ_eff` is well below
   water; that is the "floatiness" slider.

Two derived quantities:

- **Cargo reserve** = surface tension + buoyancy reserve. This is the extra load the
  platform can hold before it sinks. It is the number that decides whether something
  floats or sinks.
- **Total support** = the platform's own weight + cargo reserve. It is the most upward
  force the water can give the platform. The platform's own weight is already using part
  of that force, so it cannot hold the jumper.

## Jumping off

By Newton's third law, the water can only push back up through the platform with as much
force as it can hold the platform with. The most the jumper can push on the water is
therefore the **cargo reserve**. The jumper's legs can push harder, but the platform gives
way once that limit is exceeded, so the push collapses.

- If the cargo reserve is less than the jumper's weight, the jumper sinks and gets no
  launch.
- Otherwise the peak push is `min(legs, cargo reserve)`. Legs are an **assumption**
  (peak leg push ≈ 2.5 × body weight by default, adjustable). The rise is `H = d·F/W`,
  where `F` is the peak push and `d` is leg extension, ≈ 0.35 m. The result is capped at
  0.6 m, the realistic limit of a standing jump.

## Clustered vs independent leaves

Surface tension only acts on the *outer* perimeter of a contact patch. Spread leaves each
keep their own rim (linear support). Packed into a raft they share rims, so only the outer
edge supplies surface tension, while buoyancy still adds with the count. So a raft needs
*more* leaves than the same leaves spread out. The raft model uses the smallest possible
outer perimeter (a circle), which is the most favourable case for the raft, so the
conclusion holds even under generous assumptions.

## What the defaults show

- One maple leaf has a cargo reserve of ≈ **0.0157 N** (≈ **1.6 g** of extra load).
- A monk (70 kg, ≈ 687 N) on **one leaf**: the most they can push on the water is
  0.0157 N, about 1/44,000 of their weight. It **sinks; no launch**.
- Holding a monk needs ≈ **43,700 leaves spread independently**, or ≈ **359,000 as a
  raft**. A frog needs 13 (independent) or 53 (raft); a cat about 2,800 or 22,300; a
  1-tonne lander about 625,000; a 120-tonne starship about 75 million. A housefly or a
  water strider is held by a single leaf.
- Thin ice (2 mm) needs ≈ **418 m²** to hold a monk; deep ice (0.2 m) only ≈ **4.2 m²**.
- Lowering surface-tension effectiveness to 50% raises the monk's independent leaf count
  from ≈ 43,700 to ≈ 78,000. The leaf results depend on this assumption, so try it.

## Files

- `logic.mjs`: pure, DOM-free physics (constants, platform factories, force model,
  leaf/ice counting, jump analysis). Imported by the page and by the tests.
- `logic.test.mjs`: `node logic.test.mjs` (36 assertions; no framework needed).
- `index.html`: the interactive lab (dark theme, SVG charts, no external dependencies).

## Run it

```bash
node logic.test.mjs            # verify the physics
# then serve the folder over http (ES modules need a JS MIME type):
python3 -m http.server 8080    # or any static server from this directory
# open http://localhost:8080
```

## Assumptions and limits

Still, clean water at about 20 °C. Not modeled: contact angle and meniscus detail (the
`τ` slider stands in for this), the flexural strength of ice (thin ice cracks under a
point load long before buoyancy says it should), wind, waves, and the air pockets a real
leaf raft traps. The jumper's leg force is an assumption. These are first-order estimates
for intuition, not engineering.
