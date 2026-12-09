import episodeSampler from "../labs/d-sampling.mjs";

export default {
  id: "D",
  slug: "sampling",
  title: "A pile of captures becomes training data only when a sampler builds episodes from it",
  topic: "Sampling",
  intro:
    "Chapters A to C gave you geometry, lineage and data: posed captures of many places, co-registered across years. A model does not train on a pile of captures. It trains on episodes: a map of posed images and a query whose pose it must predict. This chapter is the sampler that turns captures into episodes. It sits before architecture because it fixes the task the architecture must solve: which overlaps, which time gaps, which map sizes, which unanswerable queries, in which proportions. Niantic's robustness claims about night, seasons and years apart are statements about what this layer shows the model. Each lesson names a knob, the evidence, and the trade-off.",
  lessons: [
    {
      id: "d-episodes",
      title: "Training happens in episodes: a posed map, then a query from the same place",
      concept: "Episodic training",
      predict: {
        q: "FastForward trains with a fixed number of mapping images in each episode. Which number?",
        choices: ["1", "5", "500"],
        answer: 1,
        why: "Its paper fixes five mapping images during training and varies only how many features it samples from them, between 250 and 1,000. At test time it uses 10 to 20 images. The one-image case belongs to the Map-free task, a different setting.",
      },
      definition:
        "An **episode** is one training example for a model that must localize without training on the place. It holds a **map set**, the mapping images of one place with known poses and intrinsics, and a **query set**, one or more images of the same place whose poses the model must predict. The loss is computed on the query poses, never on the map. The idea comes from **meta-learning**. Matching Networks and Prototypical Networks train on sampled mini-batches called episodes, each built to mimic the few-shot task faced at test time, because training that matches the test condition improves generalization. MAML goes further: it trains parameters so that a few gradient steps on a new task generalize well. Per-scene methods such as ACE take the opposite path and train a new network for every scene. A foundation localizer has to accept a new map and a new query with no per-scene training, so its training batches must look like that job. An episode needs four decisions: which place, which images become the map, which become the query, and what counts as the label. Chapter C produced the captures. This chapter decides how to slice them.",
      why:
        "The sampler defines the task the model learns. If every episode draws map and query from one capture, the model learns to match neighboring video frames and fails on a return visit a year later. If episodes mix captures, times and viewpoints, the model is forced to learn what stays the same about a place. A rebuild therefore treats the episode sampler as a core component with its own tests and dashboards, not as a data-loader detail.",
      example:
        "Illustrative. One place has 3 captures of 300 frames each, so 900 posed images. A single training episode picks 5 map frames from capture A, taken by day, and 1 query frame from capture C, taken at night two years later. Capture A alone offers 300 choose 5 different five-frame maps, about 2 x 10^10, and each can pair with 300 query frames in capture C. One place therefore offers trillions of distinct episodes. The limit is never data volume. The limit is which episodes the sampler chooses to show. Published reference points: the Map-free dataset gives each of its 460 training scenes two sequences from two different scans, and FastForward fixes 5 mapping images per training episode.",
      vega: [
        ["Niantic says", "Vega was trained on hundreds of thousands of places and hundreds of millions of images, with places recorded multiple times in independent captures, in some cases years apart."],
        ["Published research", "FastForward, a Niantic Spatial feed-forward localizer, trains on episodes of 5 mapping images plus a query, while ACE trains one network per scene. Whether Vega uses this exact episode shape is not published."],
        ["Inferred", "A rebuild would likely draw map and query from different captures of one place, because the product promise is to build a map once and localize images taken later."],
      ],
      insider:
        "Store a manifest per place: capture ids, capture times, image paths, poses in one shared frame, intrinsics, a day or night flag and a precomputed co-visibility matrix. The sampler reads only the manifest and a seed, and returns indices, so it stays cheap and repeatable. Seed it per worker and per epoch. Log every episode's place, capture ids, map size, overlap band and time gap, so a bad batch can be replayed. Put a difficulty histogram per epoch on the training dashboard. Unit test the invariants: no image is both map and query, every map image respects the time gap, and the same seed gives the same episodes.",
      code: {
        lang: "python",
        text: `def sample_episode(manifest, rng, k_map, band=(0.2, 0.85), min_gap_days=30):
    place = rng.choice(manifest.places)               # place first, then images
    q_cap = rng.choice(place.captures)                # query comes from one capture
    q_img = rng.choice(q_cap.images)
    pool = [im
            for cap in place.captures
            if abs(cap.day - q_cap.day) >= min_gap_days   # independent capture
            for im in cap.images]
    ok = [im for im in pool
          if band[0] <= place.covis[q_img.id, im.id] <= band[1]]
    if not ok:
        return None                                   # caller redraws a place
    map_imgs = rng.sample(ok, min(k_map, len(ok)))
    return Episode(
        place=place.id,
        map=[(im.pixels, im.pose, im.K) for im in map_imgs],
        query=(q_img.pixels, q_img.K),                # the query pose is the label only
        label=q_img.pose,
    )`,
      },
      fact: "FastForward trains with a fixed five mapping images per episode and samples 250 to 1,000 features from them. At test time it uses 20 mapping images outdoors and 10 indoors, sampling 20 percent of each image's features.",
      trap:
        "Training on random image pairs from the same scene is not episodic training. Pairs from one video are near duplicates, and a pair has no map, no abstention case and no map-size variation. Interviewers probe whether you see that the unit of sampling is the whole task: a map plus a query, drawn across captures, matching how the product is used.",
      deeper:
        "Prototypical Networks report a design lesson that transfers: it can be extremely beneficial to train with a higher 'way' than will be used at test time. The analogue here is to train on harder or larger episodes than the median deployment, and to vary the map size instead of fixing it. MAML differs in a way that matters. It adapts parameters with gradient steps on each task. A localizer that compiles a map in seconds can take either shape: ACE-style per-place optimization of a head on a shared backbone, or a single forward pass as in FastForward. Niantic says Vega compiles a map in seconds but does not say how, so a rebuild should keep both open and let the training recipe follow from the choice. Episode cost is the second trade-off. Every episode pays to encode its map images and its query, so a query set of several frames per map amortizes the encoding over more supervised targets, at the price of correlated queries. The third point is leakage. Episodes from one place must stay in one data split, or the model is graded on places it trained on; chapter C covers splits. Finally, store the episode's difficulty with the episode, so training curves can be cut by difficulty bucket later.",
      jots: ["Episode = posed map plus query", "Query comes from another capture", "Train the way you deploy"],
      terms: [
        ["Episode", "One training example: a posed map set plus a query set from one place."],
        ["Meta-learning", "Training on many small tasks so that a new task needs little or no adaptation."],
        ["Query set", "The images whose poses the model must predict."],
      ],
      refs: ["d-protonets", "d-maml", "d-ace", "d-fastforward", "d-vega-loc", "d-mapfree"],
      check: {
        q: "Why should an episode's map and query come from different captures?",
        choices: [
          "The product localizes images taken after the map was built, so training must match that",
          "Images from one capture cannot be given poses",
          "A query must never overlap a map image",
        ],
        answer: 0,
        why: "Returning at another time is the deployment case. Neighboring frames from one capture are near duplicates. Overlap is wanted, inside a band: the next lesson covers it.",
      },
      ask: [
        "Define a training episode for a localization foundation model, and say why you would not just train on image pairs.",
        "A strong answer defines the episode as a posed map set plus a query set from one place, with the loss on query poses. It links the idea to meta-learning: episodes mimic the test task, as in Prototypical Networks. It contrasts per-scene training, as in ACE, with a model that must accept a new map with no scene-specific training. It says pairs lack a map-size dimension and an abstention case, and that pairs within one capture are near duplicates. It names the sampler decisions: place, capture, map images, query, label. It mentions drawing map and query from different captures so the task matches the product, and it names leakage between data splits.",
      ],
    },
    {
      id: "d-covisibility",
      title: "Co-visibility scores decide which images may share an episode",
      concept: "Co-visibility graphs",
      definition:
        "**Co-visibility** measures how much of the scene two images both see. An **overlap score** turns it into a number from 0 to 1. There are three common ways to compute it. First, count shared 3D points from an SfM reconstruction. The Map-free dataset ships an overlap score for every training pair, computed from SfM co-visibility, and MegaLoc treats two images as overlapping when at least 1 percent of 3D points are shared. Second, project points or depth maps from one camera into the other and test for visibility and depth agreement. Third, gate on pose alone: MegaLoc also calls two ScanNet views overlapping when they are less than 10 meters and 30 degrees apart. When a dataset gives no pairs, DUSt3R finds them with off-the-shelf retrieval and point matching, then verifies them. The scores for all pairs of a place form a **co-visibility graph**: images are nodes and scores are edge weights. A sampler selects positives by asking the graph for images whose edge to the query lies inside a band, for example 0.2 to 0.85.",
      why:
        "Overlap is the dial that sets how hard the geometry is. Too high and the task is near-duplicate matching. Too low and the label is noise, since nothing is shared to anchor on. Niantic says Vega is trained on places recorded in independent captures, so a rebuild needs overlap scores that work across captures years apart. That is why co-registration in chapter C comes first.",
      example:
        "Published numbers: FastForward draws mapping images whose overlap with the query lies between 0.2 and 0.85, using the overlap scores released with the DUSt3R training pairs, and for datasets without overlap information it samples mapping images at random. The Map-free repository's dataset config discards training pairs outside 0.2 to 0.7 by default, and its 3d3d regression config overrides that to 0.4 to 0.8. Illustrative arithmetic: a place has 1,200 SfM points and 100 images. Image A sees 400 points, image B sees 300, and 200 are shared. Intersection over union is 200 divided by 500, so 0.40, which makes B a valid positive for A under the 0.2 to 0.85 and 0.2 to 0.7 bands.",
      vega: [
        ["Niantic says", "Vega saw places recorded multiple times in independent captures, in some cases years apart."],
        ["Published research", "Map-free releases per-pair overlap scores for its training scenes. FastForward trains with a band of 0.2 to 0.85, taken from the DUSt3R and MASt3R pair scores. Vega's own band is not published."],
        ["Inferred", "Cross-capture overlap needs all captures of a place in one coordinate frame, so a rebuild would compute scores from the co-registered reconstruction, not from per-capture tracking poses."],
      ],
      insider:
        "Do the heavy work once, offline, per place. Reconstruct or co-register all captures, keep the 3D points with per-image visibility, and compute the image-by-image score matrix with one boolean matrix product. Store it sparse: Map-free ships only pairs with non-zero overlap. Build it from depth or points that were occlusion-checked, because frustum overlap alone says 'inside the view cone' and not 'visible'. Spot check by plotting score against ground-truth pose distance. Scores that do not fall with distance mean bad poses or bad visibility. Version the matrix next to the manifest.",
      code: {
        lang: "python",
        text: `import numpy as np

def visible(points, K, T_cw, W, H, depth=None, tol=0.05):
    """points: [P,3] world; T_cw: 4x4 world-to-camera. Returns bool [P]."""
    pc = points @ T_cw[:3, :3].T + T_cw[:3, 3]        # camera frame
    z = pc[:, 2]
    uv = pc @ K.T
    uv = uv[:, :2] / np.maximum(uv[:, 2:3], 1e-6)
    ok = (z > 0.1) & (uv[:, 0] >= 0) & (uv[:, 0] < W) & (uv[:, 1] >= 0) & (uv[:, 1] < H)
    if depth is not None:                              # occlusion test
        u, v = uv[ok].astype(int).T
        ok[ok] = np.abs(depth[v, u] - z[ok]) < tol * z[ok]
    return ok

def covis_matrix(vis):
    """vis: bool [N_images, P] -> intersection over union [N, N]."""
    V = vis.astype(np.float32)
    inter = V @ V.T
    cnt = V.sum(1)
    union = cnt[:, None] + cnt[None, :] - inter
    return inter / np.maximum(union, 1)

def positives(covis, q, lo=0.2, hi=0.85):
    s = covis[q]
    return np.flatnonzero((s >= lo) & (s <= hi) & (np.arange(len(s)) != q))`,
      },
      fact: "Map-free ships an overlap score for every pair of training frames with non-zero overlap, computed from SfM co-visibility, so that training pairs can be sampled by view overlap.",
      trap:
        "Frustum overlap is not co-visibility. Two cameras whose view cones intersect can see different surfaces, because a wall or a building sits between them. A frustum test without depth or a point-visibility check overstates overlap, and the sampler quietly hands out pairs with nothing in common. Interviewers want you to ask what the score measures and how occlusion is handled.",
      deeper:
        "The normalization matters. Intersection over union is symmetric and punishes a wide query against a narrow map image. Dividing by the query's visible points asks how much of the query the map image explains, which is closer to what a localizer needs, and it is asymmetric. For a map of K images, set-level coverage, the share of the query's points seen by at least one map image, is a better target than any single pair, so a sampler can bin on coverage and on best single overlap separately. The band is the second choice. Capping overlap near 0.85 removes near duplicates. FastForward says that sampling inside the band, instead of using retrieval, ensures larger scene coverage and encourages the network to read mapping features from diverse locations. A floor above zero keeps labels defined. Low and zero overlap pairs are not useless: they are the abstention and behind-the-object cases of the next lessons. They must be labelled as such, not mixed into positives. Third, scores are only as good as poses. SfM co-visibility inherits pose and scale error, and the Map-free paper calls such poses pseudo ground truth. Finally, cost is local: a place with 1,000 images needs a million scores, which is trivial, and a whole city never needs the full matrix.",
      jots: ["Overlap score runs 0 to 1", "A band excludes duplicates and noise", "Frustum alone ignores occlusion"],
      terms: [
        ["Co-visibility", "How much of the scene two images both see."],
        ["Overlap score", "A 0 to 1 number for co-visibility, often shared points over all points."],
        ["Co-visibility graph", "Images as nodes, overlap scores as edge weights."],
      ],
      refs: ["d-mapfree-repo", "d-mapfree", "d-megaloc", "d-fastforward", "d-dust3r", "d-vega-loc"],
      check: {
        q: "Two cameras have intersecting view cones. What else must you check before calling them co-visible?",
        choices: [
          "That the shared region is not hidden behind a surface, using depth or point visibility",
          "That both images were taken in the same minute",
          "That the two cameras have equal intrinsics",
        ],
        answer: 0,
        why: "A cone intersection says only that the same space lies in both views. A wall can block one camera from the surfaces the other sees, so visibility needs depth or per-point checks.",
      },
      ask: [
        "How would you compute overlap scores and use them to select positives for a localization episode sampler?",
        "A strong answer starts from a co-registered reconstruction of each place, with 3D points and per-image visibility, ideally occlusion-checked with depth. It computes a pairwise score such as shared points over points either image sees, with one matrix product per place, and stores it sparse and versioned. It selects positives inside a band, naming a published example such as FastForward's 0.2 to 0.85, and explains why: a ceiling removes near duplicates, a floor keeps the label defined. It mentions set-level coverage for multi-image maps, handles low-overlap pairs as separate hard or abstention cases, and checks scores against pose distance.",
      ],
    },
    {
      id: "d-hard-cases",
      title: "Hard cases are mined on purpose, in buckets, or the model learns only easy returns",
      concept: "Difficulty buckets",
      definition:
        "A **hard case** is an episode where the query differs from the map in a way a naive matcher fails on. Four axes cover most of them. **Appearance**: time of day, season, weather, years of change, construction. **Viewpoint**: a large baseline, a different height, or a query from **behind the object**, with little or no overlap with any map image. **Ambiguity**: repeated structure such as identical windows or arcades, and symmetric scenes that look alike from opposite sides. **Scale and optics**: zoom, wide lenses and unknown intrinsics. Random sampling over-represents easy cases, because most image pairs in a capture are close in time and place. A **difficulty bucket** is a named slice of the episode space, defined by cheap metadata: the capture time gap, the sun elevation computed from timestamp and location, the overlap with the best map image, and whether the query lies outside the map's viewing arc. The sampler holds a quota per bucket, so each hard slice appears at a known rate instead of waiting to show up by chance.",
      why:
        "Everything in Niantic's localization post is a hard case: after sunset, after a snowstorm, decades later, from behind a structure. A model meets those cases at the rate users create them, but it learns them at the rate the sampler shows them. Without buckets the rare but important cases drown in easy returns, and one average metric will not tell you they are failing.",
      example:
        "Illustrative quotas for a mixed training stream, summing to 100 percent: same day with overlap above 0.5, 25; same season with a gap under one month, 20; day to night, 15; across seasons, 12; gap over two years, 13; overlap below 0.2 or behind the object, 10; repeated or symmetric structure, 5. Published context: the Map-free dataset was built to include changing conditions, stark viewpoint changes and queries with low to no overlap with the reference, and the FastForward project page highlights opposing shots and symmetric scenes as extreme scenarios.",
      vega: [
        ["Niantic says", "Vega localizes images after the sun has gone down, after a snowstorm, years or decades later, and from drastically different viewpoints. Classical matching struggles behind a structure that was mapped only from the front, because no points are co-visible."],
        ["Published research", "The Map-free dataset and FastForward's extreme scenarios (opposing shots, symmetric scenes) define two of these hard slices. How Vega's sampler weights them is not published."],
        ["Inferred", "A rebuild would likely tag every capture with time, sun elevation and season at ingest, because buckets need metadata that is cheaper than running a model on every pair."],
      ],
      insider:
        "Compute bucket tags at ingest, not at sampling time. Sun elevation comes from the capture timestamp and location, and beats a brightness heuristic, because a dark indoor scan is not a night scan. Season needs the hemisphere. The time gap needs trustworthy timestamps, so keep clock errors out of the manifest. For viewpoint, use the pose arc: the angle between the query's viewing direction and the nearest map image. Repeated structure is harder to tag; mine it with retrieval, as the negatives lesson describes, and with matcher failures. Then audit: look at 50 episodes per bucket by eye, because a bucket tagged night that is really dusk wastes its quota.",
      trap:
        "Do not simply sample the hardest episodes. The hardest pairs are often unsolvable or mislabeled: no shared points, a wrong pose, a scene that was demolished. Training on them teaches noise, not robustness. Hard cases should be hard but answerable, with a label you trust. The unanswerable ones belong in the abstention class, labelled as such.",
      deeper:
        "There are two ways to find hard cases. The first uses metadata and geometry, as above. It is cheap, predictable and independent of any model. The second is online hard example mining: score candidate episodes with the current model and oversample the high-loss ones. It finds failures nobody tagged, but it chases label noise and costs inference on candidates, and nothing Niantic has published says Vega uses it. NetVLAD and MegaLoc do mine hard negatives for retrieval, with the same caveats. A sensible rebuild mixes both: fixed bucket quotas for the known axes, plus a small online-mined fraction. Difficulty is also not a single scalar. A night query at overlap 0.8 and a day query at overlap 0.1 are hard for different reasons, so report loss per bucket rather than one histogram. The lab's difficulty score combines best overlap, night and gap with made-up weights, only to show the shape. A real system would fit difficulty to the model's measured error. Bucket definitions also change what years apart means. A two-year gap in a stable plaza is easy, and the same gap at a building site is hard. Appearance change is a property of the place, not only of the clock, which is why mining from observed error stays valuable.",
      jots: ["Tag buckets at ingest", "Quotas beat chance", "Hard but answerable"],
      terms: [
        ["Difficulty bucket", "A named slice of episodes, defined by cheap metadata and sampled at a set rate."],
        ["Sun elevation", "The sun's angle above the horizon, computed from time and place; a robust night tag."],
        ["Hard example mining", "Oversampling items on which the current model has high loss."],
      ],
      refs: ["d-vega-loc", "d-mapfree", "d-fastforward", "d-netvlad", "d-megaloc"],
      check: {
        q: "Why tag night from sun elevation rather than from image brightness?",
        choices: [
          "A dark indoor scan is not a night scan, and timestamp metadata is cheap and stable",
          "Brightness cannot be computed from pixels",
          "Sun elevation needs no timestamp",
        ],
        answer: 0,
        why: "Brightness confuses dark rooms, tunnels and underexposure with night. Sun elevation uses the capture time and place, which are already in the manifest, so the tag is cheap and consistent.",
      },
      ask: [
        "Your localizer scores well on average but fails at night and from behind objects. How do you change the sampler?",
        "A strong answer says to stop trusting the average and report loss per difficulty bucket. It then adds buckets with fixed quotas: day to night using sun elevation computed from timestamps, season, long time gaps, low overlap and behind-the-object viewpoints, and repeated or symmetric structure mined with retrieval. It warns against sampling only the hardest pairs, since those include unsolvable or mislabeled cases, and routes unanswerable ones to an abstention class. It proposes a small online-mined share on top of fixed quotas, audits each bucket by eye, and validates the change on frozen per-bucket evaluation episodes.",
      ],
    },
    {
      id: "d-map-budget",
      title: "Map size is a sampled variable: one image to hundreds, and a burst of query frames",
      concept: "Map-budget sampling",
      definition:
        "A **map budget** is how much evidence an episode's map holds: the number of mapping images, and how many features or tokens are kept from them. A product sees a very wide range. Map-free relocalization uses one reference image. A phone scan can give hundreds. Niantic reports maps from thousands of images. A model trained at one budget fails at others, so the budget is sampled per episode. FastForward shows one concrete scheme: it fixes 5 mapping images in training but samples between 250 and 1,000 features from them, then at test time it keeps the map size constant whatever the number of views. **Multi-frame queries** are the other axis: a short burst of query frames with known relative motion. The Map-free benchmark offers a 9-frame track, and bursts help pin down metric scale. A **level-of-detail** episode changes the question again: the map covers a larger area at lower precision, so the target is a coarse pose with a looser threshold.",
      why:
        "Vega's map is built from one image or thousands, and Niantic says maps of the same storage size can cover different area sizes. A model that only ever saw five-image maps has no reason to handle either end. Budget sampling is how the training set teaches the range, and it is the cheapest lever for compute: episode cost grows with map size, so the size distribution sets your training bill.",
      example:
        "Arithmetic from published numbers. FastForward says a map of 768 features equals 100 percent of the features of one mapping image, so one image gives 768 features. A training episode with 5 mapping images holds 3,840 candidate features and keeps between 250 and 1,000 of them, which is 7 to 26 percent. At test time, 20 outdoor images give 15,360 features, and sampling 20 percent gives about 3,000, which matches its stated N of 3,000. Illustrative: drawing map size log-uniformly from 1 to 64 images puts as many episodes between 1 and 8 images as between 8 and 64.",
      vega: [
        ["Niantic says", "Neural maps build in seconds from thousands of mapping images or from one. Maps of the same storage size can cover areas of different size by relaxing precision. A single reference image forces Vega to infer metric scale, and multiple query images with known distances between them make the scale estimate more precise. Its embedded Map-free chart (a draft page) shows a median position error of 0.29 m for a single image and 0.23 m for a 9-frame burst. A second chart reports 95.3 percent localization success for coarse-to-fine localization against 88.9 percent when MegaLoc retrieval picks the fine map area, on 21 internal test scenes."],
        ["Published research", "FastForward trains with 5 mapping images and 250 to 1,000 sampled features. The Map-free benchmark has a single-frame track and a multi-frame track of up to 9 query frames with device poses."],
        ["Inferred", "Episodes with thousands of images cost too much for most training steps, so a rebuild would likely train on tens of images and rely on a fixed map budget to generalize upward. Niantic has not said how Vega is trained at that scale."],
      ],
      insider:
        "Treat map size, feature budget and burst length as three independent samplers. Draw map size from a heavy-tailed distribution with a floor of 1, and keep a fixed share of exact one-image episodes, so the Map-free case is trained, not hoped for. Choose which images fill the map by policy: random inside the overlap band, farthest-point spread over camera positions, or retrieval top-K as deployment would do. FastForward compares such strategies at test time. VGGT makes a related trade for its batches: 2 to 24 frames from one scene, with a constant total of 48 frames per batch. For bursts, add noise to the known relative poses at the level of real tracking drift, or the model learns to trust poses production will not supply.",
      trap:
        "More mapping images do not always mean a better map. A fixed-size map compresses everything into the same budget, so extra images improve coverage but not the token count. And training on large maps does not teach one-image behavior: the model never learns to infer metric scale from priors. Interviewers expect you to name both ends of the range and to say each needs its own training share.",
      deeper:
        "Consider what each budget teaches. At one image the model must lean on world knowledge: object size priors, typical camera heights, symmetry. Scale error dominates, which is why Niantic's post singles it out and why multi-frame queries help. At five to twenty images the map has coverage and baseline, and the task is closer to multi-view matching. At hundreds or thousands the problem is compression and anchoring, which is what the map compiler in chapter E handles, and not something one forward pass can hold in memory as raw episodes. That tension suggests a staged recipe: small, dense episodes for most steps, rare large ones with a subsampled map, and held-out evaluation at sizes never trained. Level-of-detail episodes add area as a sampled variable: pick a sub-region radius, keep storage fixed, and relax the pose threshold with the radius, so the label becomes localize within r meters at coarse levels. Niantic reports that Vega's coarse localization was more likely to return a correct approximate position than MegaLoc retrieval. Multi-frame bursts bring a leakage trap: frames in one burst are near duplicates, so split data by place and capture, never by frame.",
      jots: ["Sample map size per episode", "Train exact one-image cases", "Bursts pin down metric scale"],
      terms: [
        ["Map budget", "The images in the map and the features kept from them."],
        ["Multi-frame query", "A short burst of query frames with known relative motion."],
        ["Level of detail", "A map that covers a larger area at lower precision."],
      ],
      refs: ["d-fastforward", "d-mapfree-repo", "d-mapfree", "d-vega-loc", "d-vega-chart", "d-vggt"],
      check: {
        q: "FastForward's map stays the same size at test time whether it uses 1 or 30 mapping images. How?",
        choices: [
          "It samples a fixed number of features from the mapping images",
          "It discards all but one image",
          "It retrains for each map size",
        ],
        answer: 0,
        why: "FastForward represents the map as a random set of features with a fixed count N, so adding images changes which features are available but not how many the network reads.",
      },
      ask: [
        "How would you vary map size and query type across training episodes, and why?",
        "A strong answer samples map size per episode from a heavy-tailed distribution with a floor of 1, and keeps a fixed share of exact one-image episodes so the map-free case is trained. It cites FastForward's scheme of a fixed image count with a varied feature budget and a constant test-time map size. It adds multi-frame query bursts with known relative poses and realistic noise to teach metric scale, and level-of-detail episodes with looser thresholds at larger areas. It names cost: episode cost grows with map size, so the size distribution sets the compute bill. It says to evaluate at map sizes never trained and to split by place and capture.",
      ],
    },
    {
      id: "d-negatives",
      title: "Training must include queries the map cannot answer, or the model never learns to abstain",
      concept: "Negatives and abstention",
      predict: {
        q: "NetVLAD treats images within 10 meters of a query as potential positives. How far away must an image be to count as a negative?",
        choices: ["Anything beyond 10 meters", "Beyond 25 meters", "Beyond 500 meters"],
        answer: 1,
        why: "NetVLAD's supplement mines negatives from images further than 25 meters. GPS alone cannot say whether images between the two distances show the same place, so a gap is left between positives and negatives.",
      },
      definition:
        "A **negative episode** is one whose correct output is a refusal: the query cannot be localized in the map. There are three kinds. A **wrong-place** query comes from a different place, and is hard when the places look alike. An **out-of-map** query comes from the same place but sees nothing the map saw, such as the far side of a building mapped only from the front. A third kind, a degenerate query showing no place at all, such as blur or sky, is a design option. Without negatives, a model trained only on answerable episodes always returns a pose, because that was always right in training. The negative label feeds an abstention head, covered in chapter F. Retrieval has a long record with wrong-place negatives. NetVLAD treats images within 10 m as potential positives and images further than 25 m as negatives, keeping the 10 hardest from 1,000 random ones plus the 10 hardest from the previous epoch. MegaLoc uses CliqueMining so each batch holds visually similar but geographically different places. Map-free scores methods by precision at each confidence threshold, because a query may share no overlap with the reference.",
      why:
        "Niantic says Vega reports a localization failure when it cannot determine the pose, and calls that an important property of a reliable localization system. A failure signal has to be trained. Negative episodes are where its label comes from, and where the sampler sets the class balance that decides how often the model says no.",
      example:
        "Illustrative: a stream with 10 percent negatives, half wrong-place and half out-of-map. A model that always answers returns a correct pose on at most 90 percent of episodes and is wrong on every negative, so judge it by precision at each confidence threshold, as Map-free does, not by its answer rate. At 50 percent negatives the model risks abstaining on hard but answerable night queries. The lab's negative-fraction slider shows the cost: every negative displaces a positive episode, so the positive histogram thins. Published reference: NetVLAD uses 10 m and 25 m as its positive and negative distances, with a gap between them.",
      vega: [
        ["Niantic says", "In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure."],
        ["Published research", "Map-free evaluates precision against the share of queries a method accepts at each confidence threshold, because a query may share no overlap with the reference. NetVLAD and MegaLoc mine hard negatives from distinct but similar-looking places."],
        ["Inferred", "A rebuild would likely sample the negative types at set rates and train a confidence output on them. Niantic has not said how Vega's failure signal is trained."],
      ],
      insider:
        "Mine wrong-place negatives with a retrieval model: embed one image per place, then for each place list the nearest places beyond a safe distance. Mine out-of-map negatives inside a place by choosing queries whose overlap with every map image is near zero, as the lab does at 0.02 or less. Always leave a margin. MegaLoc's authors found incorrect GPS labels even in Mapillary and Street View data, and found useful predictions just outside the 25 m threshold counted as failures. Audit negatives by sampling: a wrong place that is really the same plaza under another place id teaches the model to abstain on valid queries. Report the abstain rate by negative type.",
      trap:
        "Abstention is not a threshold you tune after training. If the model never saw an unanswerable query, its confidence carries little reliable information about them, and a threshold on it may not separate answerable from unanswerable cases. Interviewers probe whether you plan negatives in the data, a loss for them, and an evaluation that reports precision against coverage.",
      deeper:
        "Class balance is a product decision. The negative fraction sets the prior the model learns: at 10 percent it expects most queries to be answerable. Real traffic may differ, for instance a user pointing at a place that was never mapped, so compare the training prior with the deployment prior and calibrate the abstention threshold on held-out data with deployment-like balance. Two interactions matter. First, negatives dilute positives: at a fixed batch size each negative displaces a positive episode, so raise batch size or total steps. Second, hard negatives and hard positives compete. A query from the back of a building is a negative if no map image sees it and a positive if some map image does, and the overlap threshold decides which. Choose the thresholds with a margin, such as the lab's ceiling of 0.02 for negatives against a floor of 0.2 for positives, so the in-between zone is left out of both classes. DUSt3R shows a softer route to the same end: its confidence-weighted loss lets the model flag pixels it cannot predict without explicit labels. Whether Vega uses labelled negatives, a confidence loss or both is not published.",
      jots: ["Failure must be trained", "Three negative types", "Leave a margin"],
      terms: [
        ["Negative episode", "An episode whose right answer is to refuse."],
        ["Out-of-map query", "A query from the same place that sees nothing the map saw."],
        ["Hard negative", "A wrong answer that looks right, such as a similar-looking place."],
      ],
      refs: ["d-vega-loc", "d-mapfree", "d-netvlad", "d-megaloc", "d-dust3r"],
      check: {
        q: "Why leave a gap between the positive overlap floor and the negative overlap ceiling?",
        choices: [
          "Pairs in between are ambiguous, and labelling them either way adds noise",
          "Pairs in between always show identical images",
          "Negatives must always overlap more than positives",
        ],
        answer: 0,
        why: "A pair with 0.1 overlap is neither clearly answerable nor clearly not. A margin keeps the labels clean, as NetVLAD does with its 10 m and 25 m distances.",
      },
      ask: [
        "How do you train a localizer to say no, and how do you decide the share of negatives?",
        "A strong answer builds negatives into the sampler: wrong-place queries, mined with a retrieval model so some look similar, and out-of-map queries from the same place with near-zero overlap. It leaves a margin between positive and negative definitions because labels such as GPS are noisy near thresholds. It trains a confidence or abstention output on them, covered in the loss chapter. It sets the negative share as a product choice, compares training and deployment priors, and calibrates on held-out data with deployment-like balance. It evaluates with precision against coverage, as Map-free does, reports the abstain rate by negative type, and audits negatives for mislabeled same-place pairs.",
      ],
    },
    {
      id: "d-curriculum",
      title: "A sampling schedule balances places, datasets and difficulty over training",
      concept: "Curriculum and balance",
      definition:
        "**Curriculum learning** presents examples in a meaningful order, from simpler to more complex, which Bengio and colleagues showed can speed convergence and improve the quality of the minimum reached. A sampler has three separate dials. **Place balance**: draw a place first, then images within it, so a landmark with ten thousand captures does not outweigh a street corner with two. The Map-free repository's regression configs use a scene-balanced sampler with 700 samples per scene, drawn with replacement. **Dataset mixing**: DUSt3R takes an equal number of pairs from each dataset every epoch, MASt3R does the same with 650 thousand pairs across 14 datasets, and VGGT picks a dataset first with similar weights, then a scene uniformly. FastForward balances indoor and outdoor examples. **Difficulty schedule**: the bucket mix changes with training progress, for example easy episodes first. DUSt3R also trains at 224 pixels before 512, a resolution curriculum, and ACE applies its curriculum to the loss rather than the data.",
      why:
        "Niantic reports hundreds of thousands of places in Vega's training data, and, for its VPS, about a million fresh scans a week with hundreds of images each. Such data has a long tail: a few popular places and many seen once or twice. Plain image-level sampling would train on the head. Balance and schedule decide what the model learns from the data you paid to collect.",
      example:
        "Illustrative: 100,000 places, with 1,000 places holding 40 percent of all images. Sampling images uniformly gives that 1 percent of places 40 percent of the training signal. Sampling a place first gives every place an equal 1 in 100,000. A compromise samples places with probability proportional to image count raised to a power such as 0.5, which shrinks the head's share without giving a rarely seen place a full vote. Published reference: MASt3R draws 650 thousand pairs per epoch equally from 14 datasets, so a small dataset counts as much as a large one.",
      vega: [
        ["Niantic says", "Vega was trained on hundreds of thousands of places and hundreds of millions of images. The current version is a beginning, and Niantic plans to scale the data and the model."],
        ["Published research", "DUSt3R and MASt3R equalize datasets per epoch, VGGT picks datasets then scenes uniformly, FastForward balances indoor and outdoor, and ACE uses a loss curriculum. None of these is stated to be Vega's recipe."],
        ["Inferred", "A rebuild would likely balance by place before image, and bring in hard buckets and negatives after a short easy warm-up. That order is a hypothesis to test by ablation."],
      ],
      insider:
        "Make every schedule a config the sampler reads each step: bucket quotas, map-size distribution, negative fraction, dataset weights, place temperature. Log the realized mix, not the configured one, because rejection sampling changes it. Run schedules as ablations on a small model first: uniform mix, easy first, hard first, and constant mix. Metric flags matter when mixing datasets: MASt3R drops scale normalization only when ground truth is metric, and 10 of its 14 datasets are. Keep a per-dataset loss curve so one dataset's noise does not hide behind an average. Freeze evaluation episodes with fixed seeds so curves are comparable across schedules.",
      trap:
        "Curriculum is not guaranteed to help. Bengio's results are on specific tasks, and a schedule that starts easy can leave the model unready for hard cases it sees rarely later. Large-scale recipes in the papers above mix datasets from the start with balanced weights. Interviewers want you to propose a schedule as a hypothesis, with a constant-mix baseline, and not present curriculum as a free win.",
      deeper:
        "Dataset mixing has a metric dimension. Public posed datasets such as ScanNet++ or ARKitScenes are small next to hundreds of millions of geolocated images, but their ground truth is cleaner, and some are metric while others are not. Equal weighting per dataset, as DUSt3R and MASt3R do, protects clean small sources from being swamped. It also repeats them many times, so overfitting to small sources is a risk to watch. The long tail has a second form: place types such as plazas, forests, indoor corridors and rooftops. Balance across types, using a cheap tag from a scene classifier or map metadata, not only across places. Scheduling is also a systems matter. Reordering by difficulty makes batches less random, and sharded loaders (chapter F) can often supply only approximate ordering. Schedules also age with the data: when a new source arrives, rerun the baseline comparison, because a quota tuned for one mix may no longer hold. Niantic says it will scale data and model, and each doubling is a reason to re-examine the schedule, not to carry it over.",
      jots: ["Balance places before images", "Mix datasets with set weights", "Test curriculum against constant mix"],
      terms: [
        ["Curriculum learning", "Ordering training examples from easier to harder."],
        ["Place-balanced sampling", "Choosing a place first, then images inside it."],
        ["Temperature sampling", "Drawing items with probability proportional to count raised to a power below 1."],
      ],
      refs: ["d-curriculum", "d-mapfree-repo", "d-dust3r", "d-mast3r", "d-vggt", "d-fastforward", "d-ace", "d-vega-loc", "d-lgm"],
      check: {
        q: "Why sample a place first and then images, rather than images uniformly?",
        choices: [
          "A few places hold most images and would dominate the training signal",
          "Images cannot be indexed directly",
          "It makes every episode smaller",
        ],
        answer: 0,
        why: "Image-level uniform sampling gives each place weight proportional to its image count, so popular landmarks crowd out the long tail of rarely scanned places.",
      },
      ask: [
        "Design the sampling schedule for the first full training run of a localization foundation model.",
        "A strong answer starts with place-balanced sampling, perhaps with a temperature below 1, then sets dataset weights explicitly, as DUSt3R and MASt3R do with equal draws per dataset, and balances place types and indoor against outdoor. It lists the dials: bucket quotas, map-size distribution, negative fraction, time gap. It proposes a constant-mix baseline against easy-first and hard-first schedules, run as ablations on a small model, logs realized mixes and per-dataset losses, and freezes evaluation episodes. It treats curriculum as a hypothesis, and notes metric against non-metric data and that schedules must be re-tested when data grows.",
      ],
    },
  ],
  labs: [episodeSampler],
  sources: {
    "d-vega-loc": ["Niantic Spatial · Vega for Localization", "Vega's training data description, robustness to night, snow and decades, single-image maps, multi-frame queries, level-of-detail maps and failure reporting.", "https://www.nianticspatial.com/blog/vega-localization"],
    "d-vega-chart": ["Niantic Vega localization post, embedded charts (draft page)", "Map-free single-image 0.29 m and 9-frame burst 0.23 m median position error, and coarse-to-fine 95.3 percent against MegaLoc plus Vega 88.9 percent on 21 internal scenes.", "https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html"],
    "d-lgm": ["Niantic Spatial · Large Geospatial Model", "About a million fresh scans a week in VPS, hundreds of images each, ACE-style per-place neural maps, and local-model limits.", "https://www.nianticspatial.com/blog/largegeospatialmodel"],
    "d-mapfree": ["Arnold et al. · Map-free Visual Relocalization (ECCV 2022)", "655 places, two scans per training scene, overlap scores for pair sampling, low-overlap queries, and confidence-based evaluation.", "https://arxiv.org/abs/2210.05494"],
    "d-mapfree-repo": ["Niantic Labs · map-free-reloc repository", "overlaps.npz for training scenes, dataset-config overlap bounds 0.2 to 0.7 (the 3d3d regression config uses 0.4 to 0.8), a scene-balanced sampler, and the 9-frame multi-frame track.", "https://github.com/nianticlabs/map-free-reloc"],
    "d-dust3r": ["Wang et al. · DUSt3R: Geometric 3D Vision Made Easy", "8.5M training pairs from retrieval and matching, equal pairs per dataset per epoch, 224 then 512 pixel training, confidence-weighted loss.", "https://arxiv.org/abs/2312.14132"],
    "d-mast3r": ["Leroy et al. · Grounding Image Matching in 3D with MASt3R", "14 training datasets, 650k pairs per epoch equally distributed, metric loss when ground truth is metric.", "https://arxiv.org/abs/2406.09756"],
    "d-vggt": ["Wang et al. · VGGT: Visual Geometry Grounded Transformer", "Dataset-then-scene sampling and 2 to 24 frames per scene with 48 frames per batch.", "https://arxiv.org/abs/2503.11651"],
    "d-fastforward": ["Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)", "Five mapping images per training episode, 250 to 1,000 sampled features, overlap band 0.2 to 0.85, indoor and outdoor balancing.", "https://arxiv.org/abs/2510.00978"],
    "d-ace": ["Brachmann et al. · Accelerated Coordinate Encoding (ACE)", "Scene-agnostic backbone with a per-scene head, and a curriculum over a reprojection loss.", "https://arxiv.org/abs/2305.14059"],
    "d-megaloc": ["Berton and Masone · MegaLoc: One Retrieval to Place Them All", "Quadruplet sampling, CliqueMining hard negatives, overlap definitions of 1 percent shared points and 10 m with 30 degrees, and failure analysis.", "https://arxiv.org/abs/2502.17237"],
    "d-netvlad": ["Arandjelovic et al. · NetVLAD (CVPR 2016)", "Potential positives within 10 m, randomized hard negative mining beyond 25 m, and GPS as weak supervision.", "https://arxiv.org/abs/1511.07247"],
    "d-protonets": ["Snell et al. · Prototypical Networks for Few-shot Learning", "Episodes that mimic the test task, and the benefit of training with a higher way than test time.", "https://arxiv.org/abs/1703.05175"],
    "d-maml": ["Finn et al. · Model-Agnostic Meta-Learning", "Training parameters so a few gradient steps on a new task generalize well.", "https://arxiv.org/abs/1703.03400"],
    "d-curriculum": ["Bengio et al. · Curriculum Learning (ICML 2009)", "Ordering examples from simple to complex can speed convergence and improve the minima found.", "https://ronan.collobert.com/pub/matos/2009_curriculum_icml.pdf"],
  },
};
