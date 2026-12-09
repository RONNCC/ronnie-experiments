import lab1 from "../labs/g-systems.mjs";

export default {
  id: "G",
  slug: "systems",
  title: "A localization model becomes a product when it meets budgets for throughput, latency, storage and freshness",
  topic: "Systems",
  intro:
    "Chapters A to F explained the model: the geometry, the lineage, the data, the sampling, the architecture and the training. This chapter turns it into something that runs. How fast must a map be built, how do you place images that come with no poses, how is a city tiled, what does a 100 ms query cost, what happens to a photo with no camera data, and how do maps stay true over time? It sits after training because every number here is a constraint a rebuild must meet, and before evaluation because Chapter H measures this system. Niantic published rates and timings, not architecture, so each lesson derives the arithmetic and labels the rest.",
  lessons: [
    {
      id: "g-map-build",
      title: "Mapping a district in under five minutes means ingesting at least 1,667 images per second",
      concept: "Map-build throughput",
      predict: {
        q: "Niantic mapped half a million images in under 5 minutes. What is the minimum average rate?",
        choices: ["About 167 images per second", "About 1,667 images per second", "About 16,667 images per second"],
        answer: 1,
        why: "500,000 images divided by 300 seconds is 1,666.7 per second, so at least 1,667 per second on average.",
      },
      definition:
        "A **neural map** is built once from the mapping images, and Niantic says the images are not needed afterwards. Building it is therefore a batch job with a simple cost model: total time is roughly the number of images times the cost per image, divided by how many you process in parallel, plus fixed start-up. The published example sets the target. Half a million images covering more than 100,000 m² were mapped in under 5 minutes. That is 500,000 divided by 300 seconds, which is 1,666.7, so at least **1,667 images per second** on average. It is about 5 images per square meter and about 333 m² of map per second. Niantic also says the time grows with the area, so a few hundred square meters should take a second or two (our arithmetic, assuming linear scaling). The per-image budget is small. One device handling the whole stream has 0.6 ms per image. Spread over eight devices, each has 4.8 ms. Those numbers rule out training a network per scene, which is what ACE did in minutes. They point to a **feed-forward** pass: encode each image once, then pool the encodings into the map. The budget covers more than the model. **Decoding** files, reading them from storage, resizing and copying tensors to the GPU all count, and often dominate.",
      why: "The throughput number is the first requirement you can derive from Niantic's claims, and it constrains everything after it: encoder size, input resolution, how many tokens each image may emit, and how data reaches the GPU. If your model needs 50 ms per image on one GPU, the district takes about 7 hours. A rebuild must choose an architecture whose per-image cost, not only its accuracy, fits the budget.",
      example:
        "Illustrative cluster: eight GPUs, each encoding 210 images per second after batching. Together that is 1,680 images per second, just above the 1,667 floor, so the district finishes in about 298 seconds. Now the input side. If each JPEG is 0.5 MB, 500,000 images are 250 GB, and reading them in 300 seconds needs about 0.83 GB per second of storage bandwidth. If one CPU core decodes 100 images per second, decoding alone needs 17 cores. At the same rate of 3 ms per square meter, a 500 m² site takes about 1.5 seconds, which matches Niantic's 'seconds' for hundreds of square meters. All hardware figures here are Illustrative.",
      vega: [
        ["Niantic says", "Half a million images over more than 100,000 square meters were mapped in less than 5 minutes. Creating a neural map takes seconds for thousands of mapping images over hundreds of square meters, and the time scales with the area size."],
        ["Niantic says", "ACE, Niantic's 2023 method, created neural maps in minutes. Vega needs seconds. In Niantic's benchmark chart, Vega's mapping time is 'seconds' while ACE, GLACE and ACE-G are 'minutes' and MASt3R plus Kapture is 'hours'."],
        ["Inferred", "A budget of about 0.6 ms of device time per image fits a forward-pass compiler, not a per-scene optimizer. The posts do not state the hardware, batch size or GPU count behind the 5 minute run."],
      ],
      insider:
        "Treat map building as a data pipeline first. Shard images into fixed-size chunks per tile, store them in a format the GPU loader reads without a Python loop, and decode on dedicated CPU workers or on the GPU. Use large batches, mixed precision and a fixed input resolution so kernels stay hot. Overlap reading, compute and writing so the GPU never waits. Measure images per second for each stage (read, decode, encode, pool, write), because the slowest stage sets the ceiling. Log time per tile and per image. A district build is a distributed job, so plan for retries when a worker dies, and make tile builds idempotent so a retry cannot corrupt a map.",
      fact: "ACE0 stores its whole scene map in a 9-layer MLP with 512 channels, about 4 MB of weights in 16-bit precision. That is the older per-scene ancestor of the neural map.",
      trap: "'Seconds to build a map' means the model is small. It does not. The claim covers the whole job: 500,000 images in 300 seconds needs at least 1,667 images per second, so the model must be fast per image and the pipeline around it must keep up. Also, 'seconds' is a statement about hundreds of square meters. A city is not seconds.",
      deeper:
        "Three levers set the rate. Per-image compute: encoder size, resolution and tokens per image. Parallelism: batch size per GPU, number of GPUs and how well work splits across tiles. Overheads: input and output, and start-up. Niantic's reconstruction post says compute cost scales with the size and detail of a place, not with the number of images, because more photos of the same wall do not make the scene larger. For mapping, one design option is to cap tokens per area instead of per image, and to merge redundant frames before the expensive layers. The same post notes that short runs are dominated by start-up time, so a fixed overhead matters when maps are small. Two cautions. First, reconstruction and localization mapping are different jobs, and the posts report different numbers for each, so do not mix them. Second, we do not know the cluster. If the 5 minute run used 64 GPUs, the per-GPU rate is about 26 images per second, a far easier target than 1,667 (our arithmetic). A fair interview answer states the floor, shows the cost per image under two or three cluster sizes, and says which assumption would change the design.",
      jots: ["500,000 ÷ 300 s ≈ 1,667/s", "Time scales with area", "Decode and storage count too"],
      terms: [
        ["Throughput", "Images, or area, processed per second."],
        ["Feed-forward", "One pass through the network with no per-scene training."],
        ["Idempotent job", "A job that can be rerun without changing the result."],
      ],
      refs: ["g-vega-loc", "g-vega-intro", "g-vega-charts", "g-ace0"],
      check: {
        q: "A rebuild's encoder takes 20 ms per image on one GPU with perfect batching. How many such GPUs map Niantic's 500,000 images in 300 seconds?",
        choices: ["About 17", "About 34", "About 167"],
        answer: 1,
        why: "500,000 images times 0.02 s is 10,000 GPU-seconds. Divided by 300 seconds that is 33.3, so 34 GPUs, before input and output or start-up costs.",
      },
      ask: [
        "Niantic maps 500,000 images in under 5 minutes. What does that tell you about the design?",
        "It gives a floor of about 1,667 images per second, so about 0.6 ms of device time per image, or 4.8 ms on eight devices. That rules out per-scene training and favors a feed-forward encoder with a fixed budget per image, plus a pipeline that decodes and loads images fast enough. I would then say what I do not know: the GPU count, resolution, and whether frames are subsampled. I would size my encoder so its cost per image fits a stated cluster, measure each pipeline stage, and report cost per square meter as well as per image, since Niantic says time scales with area.",
      ],
    },
    {
      id: "g-unposed",
      title: "Without known poses, Vega registers thousands of images in under a minute where classic tools take hours",
      concept: "Pose-free mapping",
      definition:
        "In **pose-free mapping** the mapping images arrive without camera poses. The system must first work out where each image was taken, then build the map. This is the **structure from motion** (SfM) problem. Classic **incremental SfM**, as in COLMAP, seeds a reconstruction from two views and registers one image at a time, repeating triangulation and bundle adjustment. It is accurate and slow. **Global SfM**, as in GLOMAP, matches image pairs into a view graph, recovers all rotations, then all camera and point positions together, then runs one global bundle adjustment. Its authors report accuracy on par with or better than COLMAP while being orders of magnitude faster. A third family is Niantic's ACE0, which treats incremental SfM as a loop around a **relocalizer**: start from one image with an identity pose and a depth estimate, train a scene coordinate network, register every image it can, retrain, and repeat until under 1% more images register. Vega's post describes a different shape: build the neural map in seconds, then register hundreds or thousands of images to it in well under a minute. How is not published.",
      why: "Real capture rarely comes with trusted poses. Phone scans drift, 360 cameras may not report poses, and archives are unordered photos. Pose-free mode makes any capture usable, and it is a data-engine tool: the same system can pose tens of thousands of images that become training data. A rebuild needs a registration step, a confidence rule that rejects bad poses, and a plan for images that fall into disconnected pieces.",
      example:
        "Published ACE0 numbers: 10,000 images of one 7-Scenes room were posed in about one hour on a single GPU, and its relocalization step costs about 20 to 30 ms per image. Its worst case grows with the square of the image count and its best case linearly. Niantic's Vega post says registering thousands of images takes under a minute. Take 2,000 images in 60 seconds: 33 images per second. ACE0's 10,000 in 3,600 seconds is 2.8 images per second. That is roughly 12 times faster, though the hardware differs and Niantic gives no exact image count, so treat it as an order of magnitude (our arithmetic).",
      vega: [
        ["Niantic says", "Vega can build neural maps from mapping images without poses. The map still takes seconds, then hundreds or thousands of images register to it in well under a minute. Vega can estimate camera poses for thousands of images in under a minute, a step that can take off-the-shelf reconstruction tools hours or days."],
        ["Published research", "ACE0 (Niantic, ECCV 2024) poses unordered images with no pose priors by looping between training a scene coordinate regressor and relocalizing more images. GLOMAP (ETH Zurich and Microsoft, 2024) is a global SfM system reported on par with COLMAP and orders of magnitude faster. Neither is stated to be inside Vega."],
        ["Inferred", "A foundation-model version would likely replace the retrain-and-register loop with a forward pass, then use the map for a registration pass over the images. The post's wording suggests registration against the map, but does not confirm it."],
      ],
      insider:
        "Plan the pose-free path as a pipeline with a quality gate. Choose seed images by covisibility, not blindly: ACE0 tries 5 random seeds and keeps the one that registers best on 1,000 other images. Keep a confidence per image. ACE0 uses inlier counts, 500 at a 10 pixel threshold to accept an image during the loop and 1,000 at the end. Log how many images end up registered and how many disconnected components appear, because disconnected pieces are the typical failure. Compare against a classic tool on a few scenes before you trust the speed, and keep one slow, careful reference reconstruction to use as labels.",
      code: {
        lang: "python",
        text: `def pose_free_map(images, relocalizer, solver, min_inliers=500):
    seed = pick_seed(images)                    # ACE0 tries 5 random seeds
    registered = {seed: IDENTITY}               # one image, identity pose
    model = relocalizer.fit_from_depth(seed)    # a depth estimate gives first 3D coordinates
    while True:
        poses = {}
        for img in images:                      # re-estimate every image each round
            coords = model.predict(img)         # 2D pixels -> 3D scene coordinates
            pose, inliers = solver.pnp_ransac(img, coords)
            if inliers >= min_inliers:          # confidence = inlier count
                poses[img] = pose
        if len(poses) <= 1.01 * len(registered):
            break                               # under 1% new images: stop
        registered = poses
        model = relocalizer.fit(registered)     # retrain on poses found so far
        # ACE0 also refines poses and a shared focal length during this fit
    return registered, model`,
      },
      fact: "ACE0 stops its loop when fewer than 1% additional images register compared with the last round. Its worst case grows with the square of the image count, a long trajectory with no loops, and its best case linearly.",
      trap: "'Without poses' means the model guesses from nothing. A frame built from image content alone has no GPS, no north and no guaranteed scale until you tie it to something such as GPS, gravity or known distances. And images that share no content cannot be connected, whatever the model. Pose-free mapping is only as good as its overlap and its anchoring.",
      deeper:
        "The families trade differently. Incremental SfM is robust because each added image is checked against a growing model, but repeated bundle adjustment limits scale. Global SfM solves rotations and positions in one pass and is fast, but it is sensitive to bad pairs and to nearly collinear motion, and many older global systems needed known intrinsics. GLOMAP addresses both by estimating camera and point positions jointly instead of averaging translations. ACE0 skips image-to-image matching entirely: no feature tracks, and the scene lives in a small network. Its documented limits are repetitive structure, large areas, extreme viewpoint or lighting change such as day versus night, and a pinhole model with shared intrinsics and no distortion. Those are limits a foundation model has to remove. Vega's method is unpublished. Two design options: pose and map in one pass over a set of images, or build a cheap map first and register each image against it, which matches Niantic's phrase about images being registered to the neural map. The second makes registration the same operation as localization, so one model serves mapping, queries and data-engine posing. The cost is a registration pass after the map, and a choice of which images build the map and which are registered afterwards.",
      jots: ["Map first, register after", "ACE0: 10k images per hour", "GLOMAP: global SfM, far faster"],
      terms: [
        ["Structure from motion (SfM)", "Recovering camera poses and 3D structure from unposed images."],
        ["Bundle adjustment", "Jointly refining poses and points to minimize reprojection error."],
        ["Relocalizer", "A model that registers a new image to an existing map."],
      ],
      refs: ["g-vega-loc", "g-vega-intro", "g-ace0", "g-glomap"],
      check: {
        q: "Which step makes classic incremental SfM slow on large image sets?",
        choices: [
          "Repeating triangulation and bundle adjustment as images are added",
          "Reading each image from disk once",
          "Estimating a single global rotation",
        ],
        answer: 0,
        why: "The GLOMAP authors say incremental methods interleave pose estimation, triangulation and bundle adjustment, and the costly repeated bundle adjustments limit scalability.",
      },
      ask: [
        "You must pose 20,000 phone photos that have no metadata. How do you approach it, and what could fail?",
        "I would pick a pose-free method and name the options: incremental SfM for accuracy, global SfM such as GLOMAP for speed, or a learned relocalizer loop such as ACE0. I would run a classic tool on a small subset as reference, then gate every registered image by inlier count and reject low-confidence poses. I would check how many images register and how many disconnected components appear. Failures: repeated structure, too little overlap, wrong focal length, and a frame with no scale or north until anchored by GPS or a known distance. I would report registered fraction and pose error against the reference.",
      ],
    },
    {
      id: "g-hierarchy",
      title: "City scale needs a coarse-to-fine hierarchy: a small coarse map narrows the search and a fine map gives the pose",
      concept: "Hierarchical localization",
      predict: {
        q: "A GPS fix has a 30 m error radius. Map tiles are hexagons with edges of about 76 m. About how many tiles must a query consider on average?",
        choices: ["Exactly 1", "About 2", "About 20"],
        answer: 1,
        why: "For a disc of radius r over tiles of area A and perimeter P, the expected number of tiles touched is 1 + (P·r + πr²) / A. Here that is 1 + (6·76·30 + π·900) / 15,048, about 2.1.",
      },
      definition:
        "**Hierarchical localization** splits one hard search into two cheaper ones. A coarse stage narrows where the query could be, and a fine stage computes the exact pose inside that region. The classic version, in HF-Net and the hloc toolbox, first retrieves candidate mapping images with a global descriptor and only then matches local features inside those candidates. Niantic describes a neural-map version built on **level-of-detail (LOD) maps**: maps of the same storage size cover areas of different size, because larger areas fit by gradually relaxing precision. A coarse neural map quickly narrows a query's location in a large area, then a fine map estimates the position within those bounds. To run this over a planet you also need a tiling scheme. **S2** splits the sphere into a hierarchy where each cell has 4 children and a 64-bit id. **H3** uses hexagons with 7 children each. A tile id then names one map at one level. A GPS fix, even a poor one, gives a **prior** that decides which tiles to load.",
      why: "Without a hierarchy, a city map is either enormous or imprecise, and every query pays for all of it. With one, query cost depends on the size of the search region, not the size of the world. It is also where an important product behavior lives: the coarse stage answers 'which district', and just as important, 'is this place mapped at all', which is the first abstain decision.",
      example:
        "H3's published sizes: a resolution 9 hexagon averages 105,333 m², close to Niantic's 100,000 m² district, and a resolution 10 hexagon averages 15,048 m² with edges of about 76 m. Each step down cuts the area about 7 times. A phone with a 30 m GPS error, on resolution 10 tiles, touches about 2.1 tiles on average (our arithmetic with the formula above). At an Illustrative 150 MB per km², one resolution 10 tile is 2.26 MB, so a cold query downloads about 4.7 MB. At resolution 9, one tile is 15.8 MB, but the same 30 m error touches only about 1.4 tiles, so the two choices trade tile size against tile count.",
      vega: [
        ["Niantic says", "Vega can create neural maps at different levels of granularity. Maps of the same storage size can cover areas of different size, by gradually relaxing precision without sacrificing robustness or reliability. This enables coarse-to-fine hierarchical localization."],
        ["Niantic says", "Niantic compared Vega's coarse localization with MegaLoc, a state-of-the-art image retrieval system, and found Vega more likely to return a correct approximate position. The post's embedded chart, labeled draft, shows 95.3% success for Vega's coarse-to-fine choice of the fine map versus 88.9% with MegaLoc retrieval, on 21 internal test scenes."],
        ["Inferred", "The tile index, the shard size, the number of levels and whether S2 or H3 is used are not stated. A rebuild would likely choose a scheme with parent and child ids, so a coarse tile and its fine children are addressable together."],
      ],
      insider:
        "Store tiles as immutable blobs keyed by tile id, level and map version, in object storage behind a CDN. Keep a small manifest that lists tiles per level and their bytes, so a client can plan downloads. Choose the tile size so one tile is a few megabytes and larger than the GPS error, otherwise a cold query touches many tiles. Neighbor tiles need overlap or a stitching rule at borders, or queries near an edge fail. Measure coarse-stage recall at tile level (is the right tile in the top k) separately from fine-stage accuracy, because most end-to-end failures hide in the coarse stage. Log the tile ids and level of every query to decide what to pre-warm.",
      code: {
        lang: "python",
        text: `def localize(query, gps, tiles, model, tau):
    """tau[level] = minimum confidence needed to accept a stage."""
    top = tiles.coarsest_level()
    if gps is None:
        cells = tiles.all_cells(top)                          # no prior: search the whole region
    else:
        cells = tiles.cover(gps.lat_lon, gps.radius_m, top)   # S2/H3 ids touched by the GPS disc
    hyp = None
    for level in range(top, -1, -1):                          # coarse -> fine
        maps = [tiles.load(c, level) for c in cells]          # small blobs, usually cached
        hyp = model.localize(query, maps, prior=hyp)          # pose, sigma_m, confidence
        if hyp is None or hyp.confidence < tau[level]:
            return Abstain(stage=level, reason="low_confidence")   # report failure, do not guess
        if level > 0:
            # keep the next stage inside the bounds the coarse stage established
            cells = tiles.children_near(hyp.position, 3 * hyp.sigma_m, level - 1)
    return Pose(hyp.T_world_cam, hyp.sigma_m, hyp.confidence)`,
      },
      fact: "HF-Net, the work behind hloc, first runs global retrieval to get location hypotheses and only then matches local features within those candidate places. The authors say this brings significant runtime savings.",
      trap: "Coarse localization is just image retrieval under a new name. Retrieval returns mapping images that look alike, so it keeps the image corpus or its descriptors in memory. Niantic's coarse stage reads a compact map and, it says, returns a correct approximate position more often than MegaLoc. And a wrong coarse answer is worse than none: it sends the fine stage to the wrong place, so coarse confidence must be calibrated.",
      deeper:
        "MegaLoc pairs a DINOv2-base backbone with a SALAD aggregation layer and outputs an 8,448-number descriptor. Its paper evaluates on San Francisco XL, a 2.8 million image database spanning 150 km². One 16-bit descriptor per image is 2.8M times 16,896 bytes, about 47 GB, before any local features or images (our arithmetic). A neural map over the same 150 km² at an Illustrative 150 MB per km² is about 22.5 GB at the finest level and a quarter of that at each coarser level, so descriptor storage alone is not the main saving. The real difference is that retrieval pipelines still need the mapping images or local features for the fine stage, while Niantic says its neural map replaces them. GPS is a weak prior. A NASA and MITRE study reports pseudorange errors of tens or hundreds of meters in urban canyons, with reported positions off by about the canyon width (its Columbus street plus sidewalk is roughly 27 m wide). So the tile cover must be wide, and the coarse stage must carry several hypotheses forward. Repeated structure makes the top coarse hypothesis wrong often, so a beam of two or three candidates, each with a confidence, is a cheap fix. Finally, coarse maps trade precision for coverage by design. They should only localize to the tile, never be reported as a final pose.",
      jots: ["Coarse narrows, fine decides", "Same bytes, bigger area, less precision", "GPS prior picks tiles, not pose"],
      terms: [
        ["LOD map", "A map at a chosen granularity: coarser levels cover more area per byte with less precision."],
        ["S2 cell", "A cell of a hierarchical division of the sphere with a 64-bit id and 4 children."],
        ["H3 cell", "A hexagonal cell of a hierarchical global grid with 7 children."],
        ["Prior", "What you believe about the pose before looking at the image, such as a GPS fix."],
      ],
      refs: ["g-vega-loc", "g-vega-charts", "g-hfnet", "g-hloc", "g-megaloc", "g-s2", "g-h3", "g-gnss"],
      check: {
        q: "Why does a hierarchical scheme make query cost depend less on total map size?",
        choices: [
          "The fine stage runs only inside the region the coarse stage selected",
          "The coarse map stores every image at full resolution",
          "GPS gives the exact pose, so no search is needed",
        ],
        answer: 0,
        why: "The coarse stage shrinks the search region, so the expensive fine stage handles one or a few tiles instead of the whole map.",
      },
      ask: [
        "Design the map hierarchy for a 100 km² city. What are the tile size, the levels, and what does a query do with a noisy GPS fix?",
        "I would index tiles with S2 or H3 ids and pick a fine tile around 15,000 to 100,000 m² so a tile is a few megabytes. Coarser levels each cover about 4 to 7 times more area at the same bytes with less precision. A query computes which tiles its GPS error disc touches, loads the coarse level there, localizes to get a position and sigma, then loads fine tiles within about three sigma. Each stage has a confidence threshold, and below it the system abstains. I would carry two or three coarse hypotheses forward, measure tile-level recall separately, and cache the coarse level in memory.",
      ],
    },
    {
      id: "g-serving",
      title: "Under 100 ms on average is a budget across upload, tile fetch, model and solver, and the cache hit rate decides the tail",
      concept: "Serving a localization query",
      definition:
        "A localization query is a small pipeline. The client captures an image and sends it, or features from it, to the model. The model needs the right map tiles, runs an encoder and a decoder, and a solver turns the predictions into a pose. Niantic reports under 100 ms on average per query and does not say where the model runs or on what hardware. The decision it forces is **placement**. On a **server** you pay the network round trip and the upload, but you keep large GPUs, cached tiles and easy updates. **On device** you pay in model size and mobile compute, but upload disappears and the system works offline. Niantic says the neural map can be stored on a client's server or on the device. Placement then sets the **map delivery** problem: tiles must reach whoever runs the model, and a **cache** turns most fetches into memory reads. **Dynamic batching** groups queries on one GPU to raise throughput but adds waiting time, so you cap the wait. The metric is not only the mean. Users feel the tail, the p95 and p99, and tails come from cache misses, queueing and slow networks.",
      why: "A localization system that is right but late is not usable in AR or navigation. The latency budget decides where the model runs, how big it can be, how tiles are cached and what each query costs. It is also where a research prototype becomes a product, and a good answer to 'how would you serve this' is mostly arithmetic over a budget.",
      example:
        "Illustrative budget for a server query. Upload and round trip: 42 ms (30 ms round trip plus a 60 KB image at 40 Mbps, which is 12 ms). Encode 12 ms, map decode 10 ms, solver 25 ms, tile fetch 1 ms on a cache hit. Hit path: 90 ms. On a miss the query fetches about 4.7 MB from storage, about 27 ms, so the miss path is 116 ms. With a 90% hit rate the mean is 92.6 ms, under Niantic's 100 ms, but the p95 is the miss path, 116 ms. Raise the round trip from 30 to 45 ms and the mean becomes 107.6 ms. The lab below lets you move each number.",
      vega: [
        ["Niantic says", "Localizing a new image against a neural map takes less than 100 ms on average. The neural map can be stored on a client's server or on the device, and the mapping images are not needed for localization afterwards."],
        ["Niantic says", "In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure."],
        ["Inferred", "The hardware, batch size, network assumed in the 100 ms figure, and whether it is measured on a server or a device are not published. A rebuild should state its own assumptions with its own numbers."],
      ],
      insider:
        "Build the request path with a latency budget per stage and a trace id that follows each query. Cache tiles in RAM keyed by tile id, level and map version, pre-warm tiles around active users and evict by recency. Use dynamic batching with a short maximum wait, a few milliseconds, so the GPU stays busy without visible delay. Keep the solver on CPU threads beside the GPU so it overlaps with the next batch. The ACE0 paper reports about 20 to 30 ms per image for its RANSAC pose step, a useful reference for sizing. Export per-stage histograms and watch p95 and p99, miss rate and abstain rate. Decide early what privacy rules apply to uploaded images and to maps.",
      code: {
        lang: "python",
        text: `async def handle(req):
    t0 = now()
    img = decode_jpeg(req.image)                         # CPU
    cells = tiles.cover(req.gps, req.gps_sigma_m)        # S2/H3 ids from the GPS prior
    maps = await gather(*[cache.get(c, LEVEL) for c in cells])
    # cache.get: RAM hit in ~1 ms, else object store / CDN (the miss path)
    out = await batcher.submit(img, maps, req.K)         # GPU: encode + decode
    # batcher waits at most MAX_WAIT_MS (a few ms) to fill a batch
    pose, inliers = pnp_ransac(out.coords, out.conf, req.K or out.K)   # CPU solver
    if inliers < MIN_INLIERS or out.confidence < TAU:
        return Failure("low_confidence", map_version=maps.version)
    return Pose(pose, sigma=out.sigma, hfov=out.hfov,
                ms=now() - t0, map_version=maps.version)  # record version for debugging`,
      },
      fact: "Apple says its fifth-generation Neural Engine, 16 cores in 2021, reaches 15.8 teraflops in half precision, 26 times the 0.6 teraflops of the first generation in 2017. That is a peak, not a typical throughput.",
      trap: "Quoting a mean latency as if it were the user's experience. A 90 ms mean can hide a 300 ms tail, because one query in ten waits for a tile fetch. Another trap is timing only the model and ignoring upload, tile fetch and the solver. Niantic's number is an average, so ask what it includes: network, hardware, hit rate and map size.",
      deeper:
        "Server versus device in numbers. On device, upload goes away but the model must fit the phone. The Neural Engine's 15.8 teraflops is a ceiling for one 2021 generation; sustained use is limited by memory bandwidth, heat and the share of operations the accelerator supports, so measure rather than divide. A map is small: Niantic says a street fits in a few megabytes, and the older ACE0 scene network is about 4 MB. Fetch strategy matters more than model speed on a miss: prefetch tiles around the GPS prior, keep the coarse level resident, download fine tiles on demand and ship regional packs for offline use. On a server, batching across users raises utilization. At 22 ms of GPU time per query and no batching, one GPU serves about 45 queries per second (Illustrative), and batching can raise that at the price of waiting time. Privacy: Niantic says a neural map can be decoded into a 3D point cloud, so a rebuild should treat maps as sensitive data, not anonymous blobs. Because mapping images are not needed after compilation, a service can delete them, which shrinks the stored footprint. That is a design benefit worth stating in an interview.",
      jots: ["100 ms is an average, not p99", "Hit path versus miss path", "Placement: server or device"],
      terms: [
        ["Placement", "Where the model runs: on a server or on the device."],
        ["Cache hit rate", "Share of queries whose map tiles are already in memory."],
        ["Dynamic batching", "Grouping queries on one GPU, with a cap on how long a query waits."],
        ["Tail latency", "The slow end of the distribution, such as the p95 or p99."],
      ],
      refs: ["g-vega-loc", "g-ace0", "g-ane"],
      check: {
        q: "Hits (90% of queries) take 90 ms and misses (10%) take 116 ms. Which statement is correct?",
        choices: [
          "The p95 is about 116 ms, the miss path",
          "The p95 is about 90 ms, because most queries hit",
          "The p95 equals the mean, about 92.6 ms",
        ],
        answer: 0,
        why: "Hits cover only the fastest 90% of queries. The 95th percentile falls inside the 10% of misses, so it is the miss time.",
      },
      ask: [
        "Your localization model takes 22 ms of GPU time. How do you serve it under a 100 ms average, and what do you measure?",
        "I would write the budget by stage: upload, encode, tile fetch, decode, solver, return. Then choose placement. A server removes model-size limits but pays the round trip. A phone removes upload but needs a smaller model. For a server I would cache tiles in RAM, pre-warm around active users, batch with a few milliseconds of maximum wait, and run the solver on CPU beside the GPU. I would measure per-stage histograms, p95 and p99, cache miss rate, abstain rate and cost per query. I would also ask what Niantic's 100 ms includes.",
      ],
    },
    {
      id: "g-uncalibrated",
      title: "Localizing a 1901 postcard means estimating the camera's focal length from the picture itself",
      concept: "Unknown intrinsics",
      definition:
        "Visual localization normally assumes known **intrinsics**: focal length, principal point and lens distortion. Phones write them into image metadata. A historic photograph has none, and scanning, cropping or enlarging it changes the numbers further. The unknown that matters most is the focal length, usually reported as the horizontal **field of view (FoV)**, because the focal length in pixels is f = (W/2) / tan(FoV/2) for an image W pixels wide. A wrong value bends every viewing ray and corrupts the pose. **Single-image calibration** estimates intrinsics from one picture using cues such as lines, vanishing points and the horizon. GeoCalib combines a network with a geometric optimization and returns gravity direction and intrinsics, with uncertainties that flag failures. **Perspective Fields** predict, for every pixel, an up vector and a latitude value, which convert to camera parameters. The multi-view alternative is to estimate focal length while reconstructing: ACE0 starts from 70% of the image diagonal, shared by all cameras, and refines it, assuming a centered principal point and no distortion. Niantic says Vega estimates calibration when it is missing and reports the horizontal FoV it estimated.",
      why: "Unknown intrinsics occur in every crowd-sourced, archival or consumer photo that lost its metadata, and a system that needs metadata cannot use them. Estimating intrinsics also helps modern captures, where metadata can be wrong after a crop or digital zoom. A rebuild needs the model to take intrinsics as optional input, predict them when absent, and report how sure it is.",
      example:
        "Take a scanned postcard 1,800 px wide. If the true horizontal FoV is 60°, the focal length is 900 / tan(30°) = 1,559 px. If you guess 50°, you use 900 / tan(25°) = 1,930 px, 24% too long. The camera is then modeled as more zoomed in, and the estimated position tends to slide along the viewing direction to compensate (our reasoning, not a published result). Niantic localized postcards and photographs from 1901 to 1990 against maps built from 2026 scans, a gap of 36 to 125 years, and shows the horizontal FoV it estimated for each photo.",
      vega: [
        ["Niantic says", "When calibration parameters are unknown, as for historical photographs, Vega estimates them. Postcards and photographs from 1901 to 1990 are localized in maps built from scans of the same places made in 2026, and the post shows the estimated horizontal field of view."],
        ["Published research", "GeoCalib estimates gravity and intrinsics from one image, and its optimization yields uncertainties that flag failure cases. Perspective Fields predicts an up vector and a latitude per pixel. Neither is stated to be inside Vega."],
        ["Inferred", "One design option is to predict intrinsics together with the pose, with a flag for 'intrinsics known', so metadata is used when it is trusted. Niantic does not say how Vega does it."],
      ],
      insider:
        "Treat intrinsics as a field with a source flag: from metadata, from a calibration model, or estimated by the localizer. Keep the camera model explicit: pinhole, radial distortion, fisheye, panorama. Train with randomized focal length, crops and distortion so the model does not memorize one lens. You get calibrated ground truth for free by cropping and digitally zooming images from known cameras, so build that test set first. For old photos, collect a small hand-verified set with known landmarks and measure FoV error, not only pose error. Return the estimated FoV and its uncertainty to the caller, and abstain when the uncertainty is large.",
      fact: "GeoCalib's authors say its optimization yields uncertainties that help flag failure cases, and that when some parameters are known it can estimate the rest more accurately, covering pinhole and fisheye cameras without retraining.",
      trap: "Treating focal length as a nuisance a bigger model will absorb. A model that has never seen unusual FoV, crops or distortion fails on them quietly. The other trap is judging success by pose error alone: for historic photos there is no calibrated ground truth, so you need landmarks, consistency checks and an uncertainty estimate.",
      deeper:
        "Intrinsics are only part of the era gap. Old photos are grayscale or sepia, grainy, low resolution, vignetted and cropped, and the scene itself has changed: buildings are gone, signs differ, trees are larger. Niantic says Vega learned how places look across times of day and seasons, how things age and how to recognize the same place during or after construction, from places recorded in independent captures years apart. A 1901 postcard goes beyond that range, so evaluation on it is a stress test, not a guarantee. Single-image calibration has its own limits. Classical line-and-vanishing-point methods fail in natural scenes with no straight lines, and learned regressors can fail quietly outside their training data. GeoCalib's design choice, a network steering a geometric optimization with uncertainty, shows one way to keep a failure signal. Multi-view systems can estimate focal length from many images, but they assume things: ACE0 assumes one shared pinhole camera and does not model distortion, and GLOMAP is designed to cope with unknown intrinsics. For a rebuild the question is which assumption to relax: a single image, a single camera or no distortion. Each relaxation needs its own training data and its own test set.",
      jots: ["No metadata, so estimate FoV", "f = (W/2) / tan(FoV/2)", "Report estimated FoV and uncertainty"],
      terms: [
        ["Intrinsics", "Camera parameters that map rays to pixels: focal length, principal point, distortion."],
        ["Field of view (FoV)", "The angle the image covers, usually reported horizontally."],
        ["Principal point", "Where the optical axis meets the image, usually near the center."],
        ["Single-image calibration", "Estimating camera parameters from one picture."],
      ],
      refs: ["g-vega-loc", "g-ace0", "g-glomap", "g-geocalib", "g-perspective"],
      check: {
        q: "A scanned photo is 2,000 px wide and its true horizontal FoV is 60°. What focal length in pixels does that imply?",
        choices: ["About 1,155 px", "About 1,732 px", "About 3,464 px"],
        answer: 1,
        why: "f = (W/2) / tan(FoV/2) = 1,000 / tan(30°) = 1,000 / 0.5774, about 1,732 px.",
      },
      ask: [
        "A customer wants to localize 1960s photos in a 2026 map. What breaks, and how do you test it?",
        "Metadata is missing, so the focal length and possibly distortion must be estimated, and the appearance gap is large: grayscale, grain, changed buildings. I would make intrinsics optional input with a source flag, train with random focal lengths, crops and distortion, and have the model return estimated FoV and an uncertainty. For testing I would create calibrated crops and zooms from known cameras, and a small hand-verified set of old photos with landmarks, measuring FoV error and pose error separately. I would also report abstain rate, because a refusal is better than a confident wrong place.",
      ],
    },
    {
      id: "g-updates",
      title: "Maps age, so a system needs cheap re-mapping, versioning, change detection and fallbacks for places with no map",
      concept: "Map lifecycle",
      definition:
        "A map is a snapshot. Shops change, trees grow, construction removes landmarks, and a map built from last year's scan drifts from today's scene. Three ideas cover this. First, make the model robust to change: Niantic says Vega trained on places recorded several times, in some cases years apart, so one scan can still serve later queries, while classic maps go stale when appearance changes. Second, make re-mapping cheap. Niantic says places can be rescanned quickly and often, building a 4D picture: capture a site weekly, compare versions, see what changed. Third, add **map versions**. Each tile carries a version, each answer records which version produced it, and a **change detector** decides when a tile needs a new scan. Beyond maps built from the ground, Niantic describes **cross-view localization**, matching a street-level image against a map built entirely from aerial imagery, and positioning with no prior site scan, using the live camera view with other data to beat GPS in dense urban canyons. Early results also let you search a neural map by text, such as 'fire extinguisher'.",
      why: "Static benchmarks hide the real cost of a localization product: keeping maps true. If a refresh takes hours, you refresh rarely and accuracy decays. If it takes seconds per hundred square meters, weekly rescans are routine. A rebuild must plan versioning, refresh triggers, rollback, and what to do when no map exists.",
      example:
        "Illustrative weekly refresh for a 0.1 km² district (100,000 m²). Niantic's mapping example took under 5 minutes for that area from half a million images, so one weekly re-map is a 5-minute job on a similar cluster. A year is 52 jobs, 260 minutes or about 4.3 hours of cluster time. Store each version as a tile set. At an Illustrative 150 MB per km², the district is 15 MB per version, so 52 versions are 780 MB, and keeping only the last 4 versions needs 60 MB. The refresh is cheap, so the hard parts are the capture routine and deciding which tiles changed.",
      vega: [
        ["Niantic says", "Vega trained on places recorded multiple times in independent captures, in some cases years apart. Classic visual maps become stale when the appearance of a place changes. Places can be rescanned quickly and often, so teams can capture a site weekly, compare versions and see what changed."],
        ["Niantic says", "Vega can match a street-level image against a map built entirely from aerial imagery. Without a prior site scan it can estimate a device's position and heading more accurately than GPS from the live camera view, with the largest gains in dense urban canyons."],
        ["Niantic says", "In early results the neural map returns what is at any point of the place, so a site becomes searchable by text such as 'fire extinguisher' without labeling the scan or training a detector per object."],
        ["Inferred", "The refresh policy, change detection method and versioning scheme are not published. A rebuild would likely flag tiles where queries abstain more often or confidence drops, and compare a new map against the previous version."],
      ],
      insider:
        "Run change detection on two signals. Online: track the share of queries per tile that abstain or return low confidence, because a rising rate marks a stale tile. Offline: when a rescan arrives, localize a sample of its images against the old map and compare predicted and observed content to find what changed. Version tiles immutably and keep a manifest that points at the current version per tile, so a bad map is rolled back by changing the manifest. Keep a small replay set per tile, a handful of past query images with known poses, and run it on every new version before promoting it. For cross-view and no-scan modes, route by availability: ground map first, aerial map next, GNSS plus camera last, and tell the caller which one answered.",
      fact: "A NASA and MITRE study says multipath and non-line-of-sight reception can cause GNSS pseudorange errors of tens or even hundreds of meters in urban canyons, giving reported positions off by about the width of the canyon.",
      trap: "'A robust model means maps never need refreshing.' Vega is trained across years of change, but a map holds only what was scanned. If a building is demolished or a hall is rebuilt, a stale map eventually misleads. The second trap is trusting cross-view or no-scan positioning at ground-map accuracy: Niantic says centimeter-level accuracy is possible at scanned sites and only a more reliable fix than GPS alone where no scan exists.",
      deeper:
        "Cross-view is the least mature piece. Published research frames it as matching street-level queries against GPS-tagged aerial images. The VIGOR benchmark uses 90,618 aerial images and 238,696 street panoramas from four US cities, lets queries fall anywhere in the area, and adds an offset prediction inside the retrieved aerial image to make the localization coarse to fine. Its authors say the realistic setting is still challenging. Niantic's post names the core difficulty: a drone sees rooftops and parked cars while a street camera sees storefronts and doorways, often with few features in common. Accuracy numbers for Vega's cross-view mode are not published. For GNSS, the NASA and MITRE data show errors with heavy tails and a bias that grows with canyon depth, which breaks the zero-mean Gaussian assumption in many Kalman filters. A Sensors 2026 study of smartphones reduces urban-canyon CEP95 by about 15 m by inflating observation covariance with environment context and detecting non-line-of-sight satellites. For a rebuild, treat a visual fix as a measurement into a fusion filter with a heavy-tailed error model, and use the abstain signal to decide how much weight it gets. Text search over a neural map and 4D differencing are also unpublished, so describe them as goals, not features.",
      jots: ["Maps are snapshots, plan refreshes", "Version every tile, roll back by manifest", "Cross-view and GPS-free are fallbacks"],
      terms: [
        ["Map version", "An immutable set of tiles built from one capture, with an id."],
        ["Cross-view localization", "Locating a street-level image against an aerial map."],
        ["Change detection", "Finding which parts of a place differ between two captures."],
        ["Urban canyon", "A street between tall buildings that blocks and reflects GNSS signals."],
      ],
      refs: ["g-vega-loc", "g-vega-intro", "g-vigor", "g-gnss", "g-gnss-phone"],
      check: {
        q: "Which production signal best indicates that a tile's map has gone stale?",
        choices: [
          "A rising share of queries on that tile that abstain or return low confidence",
          "The tile's file size in storage",
          "The number of users near the tile",
        ],
        answer: 0,
        why: "Staleness shows up as the model failing to match the scene. Abstain and low-confidence rates per tile track that directly, while file size and user counts do not.",
      },
      ask: [
        "How would you keep maps fresh for 10,000 sites that are rescanned weekly?",
        "I would treat each tile as an immutable versioned build. A weekly rescan produces a new map, which must pass a replay set of old query images with known poses before the manifest promotes it, so rollback is a manifest change. For change detection I would watch per-tile abstain and low-confidence rates online, and compare the new map with the old offline. I would budget cluster time from Niantic's rate: 5 minutes for 100,000 m². Where a site has no map, I would fall back to aerial or GNSS fusion and label the answer's source and accuracy.",
      ],
    },
  ],
  labs: [lab1],
  sources: {
    "g-vega-loc": [
      "Niantic Spatial · Vega for Localization (Dec 8, 2026)",
      "Mapping speed, under-100 ms queries, level-of-detail maps, pose-free mapping, the MegaLoc comparison and the 1901 to 1990 photographs.",
      "https://www.nianticspatial.com/blog/vega-localization",
    ],
    "g-vega-intro": [
      "Niantic Spatial · Introducing Vega (Dec 8, 2026)",
      "Weekly rescans and 4D change, cross-view localization, positioning without a prior scan, semantic queries and a street in a few megabytes.",
      "https://www.nianticspatial.com/blog/vega",
    ],
    "g-vega-charts": [
      "Niantic Vega localization post, embedded charts (draft page)",
      "The embedded benchmark table with mapping-time classes and the level-of-detail chart: 95.3% versus 88.9% success on 21 internal scenes.",
      "https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html",
    ],
    "g-ace0": [
      "Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ECCV 2024)",
      "The ACE0 loop, 10,000 images in about one hour, 20 to 30 ms per RANSAC registration, the 4 MB scene network, focal length refinement and its limits.",
      "https://arxiv.org/abs/2404.14351",
    ],
    "g-glomap": [
      "Pan et al. · Global Structure-from-Motion Revisited (ECCV 2024)",
      "Global SfM reported on par with COLMAP and orders of magnitude faster, with unknown intrinsics supported.",
      "https://arxiv.org/abs/2407.20219",
    ],
    "g-hfnet": [
      "Sarlin et al. · From Coarse to Fine: Robust Hierarchical Localization at Large Scale",
      "Global retrieval first, local matching inside candidate places, with significant runtime savings.",
      "https://arxiv.org/abs/1812.03506",
    ],
    "g-hloc": [
      "cvg · hloc, the hierarchical localization toolbox",
      "An open toolbox that implements hierarchical localization with image retrieval and feature matching.",
      "https://github.com/cvg/Hierarchical-Localization",
    ],
    "g-megaloc": [
      "Berton and Masone · MegaLoc: One Retrieval to Place Them All",
      "The DINOv2 plus SALAD retrieval model, its 8,448-number descriptor and the 2.8 million image San Francisco XL database over 150 km².",
      "https://arxiv.org/abs/2502.17237",
    ],
    "g-s2": [
      "S2Geometry · S2 Cells",
      "Hierarchy of cells with 4 children each, 64-bit cell ids and leaf cells about 1 cm across.",
      "https://s2geometry.io/devguide/s2cell_hierarchy",
    ],
    "g-h3": [
      "H3 · Tables of Cell Statistics Across Resolutions",
      "Average hexagon area and edge length at each H3 resolution, for example 105,333 m² at resolution 9.",
      "https://h3geo.org/docs/core-library/restable",
    ],
    "g-gnss": [
      "Peretic et al. (MITRE and NASA) · Statistical Analysis of GNSS Multipath Errors in Urban Canyons (ION PLANS 2025)",
      "Multipath and non-line-of-sight errors of tens to hundreds of meters, heavy tails and positions off by about the canyon width.",
      "https://ntrs.nasa.gov/citations/20250000589",
    ],
    "g-gnss-phone": [
      "Park et al. · Improving Smartphone GNSS Positioning Accuracy Using Contextual Information (Sensors, 2026)",
      "Adaptive observation covariance and non-line-of-sight detection reducing urban-canyon CEP95 by about 15 m.",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC13259408/",
    ],
    "g-geocalib": [
      "Veicht et al. · GeoCalib: Learning Single-image Calibration with Geometric Optimization",
      "Single-image gravity and intrinsics estimation with uncertainties that flag failure cases.",
      "https://arxiv.org/abs/2409.06704",
    ],
    "g-perspective": [
      "Jin et al. · Perspective Fields for Single Image Camera Calibration",
      "Per-pixel up vector and latitude that convert to camera calibration parameters.",
      "https://arxiv.org/abs/2212.03239",
    ],
    "g-vigor": [
      "Zhu, Yang and Chen · VIGOR: Cross-View Image Geo-localization beyond One-to-one Retrieval",
      "Cross-view benchmark with 90,618 aerial images and 238,696 street panoramas, and a coarse-to-fine framework.",
      "https://arxiv.org/abs/2011.12172",
    ],
    "g-ane": [
      "Apple Machine Learning Research · Deploying Transformers on the Apple Neural Engine",
      "Peak half-precision throughput of the Neural Engine across generations: 0.6 teraflops in 2017, 15.8 teraflops in 2021.",
      "https://machinelearning.apple.com/research/neural-engine-transformers",
    ],
  },
};
