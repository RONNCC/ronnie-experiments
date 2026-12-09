# Rebuild Vega

A bottom-up field guide to Niantic Spatial's localization world model

Imagine you are interviewing to rebuild Vega from the ground up. Where would you start? This book climbs the stack in order: camera geometry, the research Vega inherits, the data engine, how training episodes are sampled, the model architecture, training, systems and serving, and finally evaluation and the whiteboard answer. Every lesson says what you would have to build, which algorithm and data it needs, which trade-off decides it, and what Niantic has actually said.

This is the full text edition of the interactive reader. It contains the blueprint, the Vega profile, every lesson with its code sketch and answer keys, the illustrative team, the glossary and the sources. The interactive labs are listed by title only. A shorter page is the [quick 10-minute explainer](explainer.html).

## How to read

**Fast route:** open the blueprint, read each chapter intro, answer the check in every lesson, and run the labs. **Full route:** go through chapters 1 to 8 in order.

**Evidence labels** on claims about Vega: **Niantic says**, **Published research**, **Reported**, **Inferred**, **Illustrative**. Niantic says = stated in a Niantic post. Published research = from a paper, not stated to be inside Vega. Reported = third-party press. Inferred = a reasoned design guess, marked so you can challenge it. Illustrative = made-up numbers for teaching, never a real figure.

## Blueprint: the whole system, bottom up

12 layers, each resting on the one below. Listed from the bottom layer up.

### How one query flows

**At map time:** Mapping images (+ poses) [Niantic says] → Image encoder [Inferred] → Map compiler [Niantic says] → Neural map (a few MB per street) [Niantic says]

**At query time:** Query image [Niantic says] → Image encoder [Inferred] → Query decoder reads the map [Inferred] → Correspondences [Inferred] → Pose solver [Inferred] → Pose, or localization failure [Niantic says]

### Layer 1. Geometry and camera physics

What a pose is, what a camera sees, and what can and cannot be measured from a single image.

**What you must build.** A tested library for camera models, SE(3) poses, projection, PnP with RANSAC, two-view geometry and the error metrics. Every later layer relies on its conventions, so they are fixed first.

**Key decisions**

- Which pose convention (world-to-camera or camera-to-world) and which camera model and distortion you support.
- Metric scale: where it comes from when a single image cannot observe it.
- Which error metrics and thresholds define success.

**What we know**

- [Niantic says] Vega outputs metric poses and estimates calibration when it is missing.
- [Inferred] A rebuild would still use classical geometry as the last step and as the reference for its labels.

**Learn it:** chapter 1; Localization means recovering a 6-DoF camera pose inside a map, and nothing vaguer; A pixel is a ray: the pinhole model reduces a camera to a focal length and a principal point; A pose is a rotation plus a translation, and the direction you store it in causes half of all bugs; PnP finds the pose from 2D-3D matches, and RANSAC makes it survive the wrong ones; Images alone cannot tell you the size of the world, so every metric system gets scale from somewhere else; Classical maps are sparse 3D point clouds built by matching local features: precise and readable, but slow to build and bulky to store

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 2. Capture and data sources

Where hundreds of millions of geolocated images come from, and how clean they are.

**What you must build.** Capture apps and ingestion for phones, 360 cameras, drones and scanners, plus quality filtering, deduplication and anonymization at scale.

**Key decisions**

- Which sources to accept, and how much consent and licence you can guarantee.
- How many independent revisits per place you require, and how far apart in time.
- What you filter out (blur, faces, plates) before the data touches a model.

**What we know**

- [Niantic says] Vega was trained on hundreds of millions of geolocated images and places recorded several times, some years apart.
- [Inferred] Niantic has not said which captures make up the training set, so a rebuild must plan its own sources.

**Learn it:** chapter 3; Where the captures come from decides what Vega can ever learn; Filtering and anonymization must happen at ingestion, and filters should tag hard images, not delete them

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 3. Ground-truth poses and co-registration

Putting every capture of a place into one shared, metric, gravity-aligned frame.

**What you must build.** A pose pipeline that fuses visual-inertial odometry, SfM and GPS, aligns captures taken months or years apart, and records an error estimate for each label.

**Key decisions**

- Which source you trust for pose when they disagree, and how you detect a bad label.
- How you co-register across seasons and years, where classical matching fails.
- How you recover metric scale and gravity direction for each scan.

**What we know**

- [Niantic says] Mapping images can come with known poses reported by visual-inertial odometry, SLAM or structure-from-motion software.
- [Inferred] Independent captures of the same place must share one frame for the model to learn how a place changes with time.

**Learn it:** chapter 3; Pseudo ground truth is an algorithm's opinion, and each source has its own error budget; Independent captures become one training place only after a similarity transform aligns them; Metric scale and gravity are data properties that must be preserved through every stage

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 4. Sampling and episodes

Turning a pile of captures into training examples: a mapping set, a query and a controlled difficulty.

**What you must build.** A sampler that builds episodes from covisibility graphs, varies map size from one image to thousands, mines hard cases and includes queries that should be rejected.

**Key decisions**

- How hard the queries are: overlap, time gap, lighting, viewpoint.
- How map size is sampled, so the same model works from one image to thousands.
- How place-balanced the sampler is, and how out-of-map queries are mixed in.

**What we know**

- [Niantic says] Vega builds maps from one image up to thousands, and it can report a failure when it cannot determine the pose.
- [Inferred] A model trained once for all map sizes and conditions needs episodic training with varied map budgets and negative queries.

**Learn it:** chapter 4; Training happens in episodes: a posed map, then a query from the same place; Co-visibility scores decide which images may share an episode; Hard cases are mined on purpose, in buckets, or the model learns only easy returns; Map size is a sampled variable: one image to hundreds, and a burst of query frames; Training must include queries the map cannot answer, or the model never learns to abstain; A sampling schedule balances places, datasets and difficulty over training

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 5. Image encoder

Turning each image into patch tokens that carry appearance and structure.

**What you must build.** A vision-transformer backbone initialized from self-supervised pretraining, with handling for resolution and aspect ratio, shared by mapping and query images.

**Key decisions**

- Which backbone and what resolution, trading accuracy against latency.
- Frozen, partly tuned or fully trained backbone.
- How non-square images and different fields of view are encoded.

**What we know**

- [Published research] FastForward uses a ViT feature extractor on both query and mapping images.
- [Inferred] Niantic has not published Vega's backbone; a rebuild would likely start from a self-supervised ViT.

**Learn it:** chapter 5; Vega is plausibly an encoder, a map compiler, a query decoder and a robust solver in a row; The encoder turns each image into a few hundred patch tokens that a map can be built from; Feed-forward 3D models replace per-scene optimization with one pass of a pretrained network

Sources: [Barroso-Laguna et al. · FastForward, ICLR 2026](https://nianticspatial.github.io/fastforward/)

### Layer 6. Pose conditioning

Telling the model where each mapping image was taken, or letting it work that out.

**What you must build.** A way to inject known poses and intrinsics (ray or Plücker embeddings, camera tokens) into mapping tokens, plus an unposed mode where the model estimates them.

**Key decisions**

- How camera information enters the tokens: per-patch rays or per-image camera tokens.
- One model for posed and unposed input, or two modes.
- How missing intrinsics are handled.

**What we know**

- [Published research] FastForward fuses each mapping feature with a ray embedding of the camera's position and viewing direction.
- [Niantic says] Vega handles known poses, unknown poses and missing calibration.

**Learn it:** chapter 5; Known poses enter as a ray per patch, so every token carries where it was seen from

Sources: [Barroso-Laguna et al. · FastForward, ICLR 2026](https://nianticspatial.github.io/fastforward/); [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 7. Map compiler and neural map

Squeezing all mapping images into a compact code, with levels of detail.

**What you must build.** A set-to-latent module that compresses many images into a fixed token budget, anchored in space, with several levels of detail and a size you can compute from the area.

**Key decisions**

- Token budget per area, and how precision falls when one map covers more space.
- What to store: place-unique information only, leaving shared world knowledge to the model.
- Whether the map can be decoded back to a point cloud for people.

**What we know**

- [Niantic says] A neural map holds information unique to a place, is built in seconds, and the mapping images are not needed afterwards.
- [Niantic says] Level-of-detail maps of the same storage size cover areas of different size; a street fits in a few megabytes.
- [Inferred] Perceiver-style cross-attention into a fixed token set is one plausible compiler.

**Learn it:** chapter 5; A fixed set of latent tokens cross-attends to all mapping tokens, and that set is the map; A mixture of experts probably means task experts reading one shared map, and maybe sparse experts inside layers; The Large Geospatial Model idea was one shared model that extrapolates locally by interpolating globally; Vega is Niantic's shipped step in that direction; Scene-agnostic localizers pretrain on many places so a new map needs no training; FastForward fixes the map budget

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega)

### Layer 8. Query decoder

Reading the map with a query image to produce correspondences instead of guessing a pose.

**What you must build.** A decoder where query tokens attend to map tokens and output dense scene coordinates with confidence, so a geometric solver can finish the job.

**Key decisions**

- Predict correspondences and solve, or regress the pose directly.
- How confidence is predicted and used downstream.
- How multi-frame queries share information to fix scale.

**What we know**

- [Published research] Scene coordinate regression (DSAC, ACE) predicts 3D points per pixel and solves pose with RANSAC; absolute pose regression behaves like image retrieval.
- [Niantic says] Vega gives metric output and can use several query frames with known distances to estimate scale.
- [Inferred] Correspondences plus a solver generalize better than direct regression, which is why a rebuild would likely use them.

**Learn it:** chapter 5; The decoder predicts a scene coordinate for every pixel, and geometry finds the pose; Scene coordinate regression makes a per-scene network the map, and ACE cut its training from hours to minutes; Absolute pose regression looks elegant, but it behaves like image retrieval and does not generalize to new views

Sources: [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (arXiv 2305.14059)](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 9. Pose solver and abstention

Turning correspondences into a pose, a field of view, and an honest decision to say no.

**What you must build.** A weighted PnP-RANSAC solver, joint focal length estimation, and an abstention rule that is calibrated against real accuracy.

**Key decisions**

- Inlier threshold and confidence weighting.
- How abstention is decided: solver agreement, confidence head or both.
- Which operating point (accuracy against abstain rate) each product uses.

**What we know**

- [Niantic says] When Vega cannot determine the position it reports a localization failure.
- [Niantic says] Vega estimates horizontal field of view for photos with unknown calibration.
- [Inferred] A confidence signal from the decoder plus solver inlier statistics is a plausible basis for the failure report.

**Learn it:** chapter 5; A weighted PnP-RANSAC turns coordinates into a pose, and the same evidence decides when to abstain; Report translation and rotation error separately, and pick thresholds that match the product; Failure modes are structural, so a localizer must be able to say no

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 10. Training objectives and scaling

What the model is trained to do, with which losses, and how it scales.

**What you must build.** Losses (scene-coordinate, reprojection, robust kernels, confidence), auxiliary heads such as depth or semantics, a teacher-bootstrapping plan and training infrastructure for a corpus of hundreds of millions of images.

**Key decisions**

- Loss mix and robust kernel, including whether to train through the solver.
- Which teachers or pseudo-labels to bootstrap from.
- What to scale first: data, places, model size.

**What we know**

- [Niantic says] Performance and capabilities are expected to scale with training and compute.
- [Inferred] Niantic has not published Vega's recipe or compute budget, so treat every training number in this book as a planning target.
- [Inferred] Auxiliary depth or pointmap decoding would explain how a map can be decoded to a point cloud.

**Learn it:** chapter 6; Train on reprojection error, and cap what a hopeless pixel can cost; Make the model say how sure it is, trained by the same loss; Extra heads give the encoder signals the pose loss never would; Bootstrap labels from stronger models, then let the student catch up; Scale data diversity first, and treat experts as capacity at fixed per-query cost; At 100 million images, the data loader decides whether GPUs stay busy

Sources: [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 11. Systems: map build, hierarchy, serving, updates

Building maps in seconds, searching a city coarse-to-fine, answering in under 100 ms, and keeping maps fresh.

**What you must build.** A map-build service with batching, tiling and hierarchical lookup, a serving path for server or device, delivery and versioning of maps, and a rescan and change-detection loop.

**Key decisions**

- Server or on-device inference, and where maps live.
- How coarse maps route to fine maps, compared with image retrieval.
- How often to rebuild, and how to version and roll back.

**What we know**

- [Niantic says] Under 100 ms average per query; a district over 100,000 m² from half a million images in under 5 minutes.
- [Inferred] Half a million images in 300 seconds is at least about 1,667 images per second, which implies heavy batching across many GPUs.
- [Niantic says] Maps can be stored separately from the model, on a client's server or on the device.

**Learn it:** chapter 7; Mapping a district in under five minutes means ingesting at least 1,667 images per second; Without known poses, Vega registers thousands of images in under a minute where classic tools take hours; City scale needs a coarse-to-fine hierarchy: a small coarse map narrows the search and a fine map gives the pose; Under 100 ms on average is a budget across upload, tile fetch, model and solver, and the cache hit rate decides the tail; Localizing a 1901 postcard means estimating the camera's focal length from the picture itself; Maps age, so a system needs cheap re-mapping, versioning, change detection and fallbacks for places with no map; Retrieval shortlists mapping images with one global descriptor per image, then matching and PnP do the precise work

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Layer 12. Evaluation and product metrics

Proving it works: benchmarks, ablations, failure analysis, and the numbers a customer cares about.

**What you must build.** A leakage-safe harness over public and internal benchmarks, per-component ablations, failure galleries and product metrics such as success rate at thresholds and p95 latency.

**Key decisions**

- Which benchmarks and splits, and how place-level leakage is prevented.
- Which thresholds define a successful localization for a product.
- How to turn the interview answer into a measurable plan.

**What we know**

- [Niantic says] Vega was compared with eight methods on five public datasets (7-Scenes, Cambridge, Indoor6, Wayspots, RIO10) and has the lowest average mean error, 17 cm.
- [Niantic says] On the map-free leaderboard Vega scores 0.29 m, ahead of 35 other entries.
- [Reported] MIT Technology Review reports about 17 cm average inside a built map, matching Niantic's own mean error.

**Learn it:** chapter 8; Five public datasets carry Niantic's claim, and each tests something different; An ablation grid proves that each component earns its place; A product is judged by success at a threshold, tail latency and cost, not a benchmark average; Rebuild Vega from scratch: a whiteboard answer in nine steps; A 30/60/90 plan starts with evaluation and a baseline, not the big model; Split by place, hash the place id, and freeze the manifest so a benchmark score means something

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [MIT Technology Review · The creator of Pokémon Go has built an AI model that mirrors the real world](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/); [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html)

## Vega: what we know, and what is not published

Vega is Niantic Spatial's foundation model for physical AI, announced on December 8, 2026. It has two halves. One reconstructs places at metric scale from ordinary imagery. The other, which this book rebuilds, localizes a camera against a place: it answers where an image was taken, to a fraction of a degree and ideally to the centimeter. Instead of a point cloud, Vega compiles mapping images into a compact neural map, in seconds, and the images are not needed afterwards. A query image is then located in under 100 ms on average. Because the model was trained on hundreds of millions of geolocated images, it knows how places change with light, season and age, so it can localize night shots, extreme viewpoints and century-old postcards. Niantic has published no Vega paper, no parameter count and no architecture. Everything below is labeled by where it comes from, and every design guess in this book is marked Inferred.

### What we know

- [Niantic says] Vega compiles all mapping images into a compact machine-readable code called a neural map. Building it from posed images takes seconds, even for thousands of images over hundreds of square meters. The mapping images are not needed afterwards. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega))
- [Niantic says] Localizing a new image against a neural map takes less than 100 ms on average. A district of more than 100,000 square meters was mapped from half a million images in under 5 minutes. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- [Niantic says] Vega was trained on hundreds of thousands of places and hundreds of millions of geolocated images. Places were recorded several times in independent captures, in some cases years apart. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- [Niantic says] Vega decided for itself what a map stores. It was not forced to look like a point cloud. A map holds only information unique to its place; world knowledge, shared across places, lives in the model. Vega can decode a map into a 3D point cloud for humans. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- [Niantic says] Vega works as a mixture of experts: learned sub-modules, each specialized for a spatial task, sharing one neural map of each place. Envisioned inputs include phone video, drone surveys, LiDAR, satellite imagery and historic maps. A neural map of an entire street takes a few megabytes. (Sources: [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega))
- [Niantic says] From a single reference image (map-free relocalization) Vega outputs metric pose, so it must infer scale from the picture. Giving it several query frames with known distances between them improves the scale estimate. When it cannot determine a pose, it reports a localization failure. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- [Niantic says] Level-of-detail maps: neural maps of the same storage size can cover areas of different size by relaxing precision. That enables coarse-to-fine hierarchical localization. Niantic compared coarse localization with the image-retrieval system MegaLoc and says Vega more often returns a correct approximate position. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- [Niantic says] Vega can map without camera poses: the map is built in seconds, then hundreds or thousands of images register to it in well under a minute. It estimates camera poses for thousands of images in under a minute. It also estimates calibration when intrinsics are missing, and localized postcards and photos from 1901 to 1990 against maps built from 2026 scans. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega))
- [Niantic says] Across five public datasets Vega was compared with eight relocalization methods. It ranks first on average with the lowest mean error, with the largest margin on the hard datasets (limited mapping coverage, lighting change, moved objects). The datasets in Niantic's embedded chart are 7-Scenes and Cambridge (easy), Indoor6 (medium), Wayspots and RIO10 (hard). Position error is taken over all frames, and failures fall back to image retrieval. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html))
- [Niantic says] Benchmark average: Vega 17 cm mean position error (11 cm median) against 27 cm for MASt3R + Kapture, which needs hours to map, and 36 cm for FastForward, which maps in seconds. On the five datasets Vega's mean error is 3 cm (7-Scenes), 31 cm (Cambridge), 5 cm (Indoor6), 15 cm (Wayspots) and 31 cm (RIO10). (Sources: [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html))
- [Niantic says] On 21 internal test scenes a coarse-to-fine Vega pipeline reached 95.3% success, against 88.9% when MegaLoc retrieval chose the fine map area. On the map-free benchmark a single reference image gives 0.29 m median position error and a 9-frame query burst gives 0.23 m, with precision at (25 cm, 5°) of 62.9% and 70.2% and AUC(VCRE) of 0.916 and 0.944. (Sources: [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html))
- [Niantic says] ACE (2023) is the conceptual ancestor: a per-scene neural map that took minutes to build and struggled with large viewpoint change. Vega is a foundation model that builds maps in seconds and handles extreme viewpoints. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- [Niantic says] Cross-view localization matches a street-level image against a map built only from aerial imagery. Without any prior site scan, Vega can estimate position and heading more accurately than GPS in dense urban canyons. Early semantic queries ("fire extinguisher") run on the neural map. (Sources: [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega))
- [Niantic says] On the reconstruction side Vega is feed-forward, its compute cost scales with the size and detail of a place rather than the image count, and it runs 15 times faster on average than the previous pipeline. A 15-billion-Gaussian splat of San Francisco was built in a weekend. (Sources: [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega))
- [Reported] MIT Technology Review reports that, inside a built map, Vega locates a photo to within 17 cm on average. This matches the 17 cm mean position error in Niantic's own benchmark table, averaged over five datasets. The article also reports early-access use through an API and wider rollout in January. (Sources: [MIT Technology Review · The creator of Pokémon Go has built an AI model that mirrors the real world](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/))
- [Niantic says] Before Vega, Niantic described a Large Geospatial Model as a global model that lets local neural maps share knowledge ("extrapolates locally by interpolating globally"). At that time it reported more than 50 million trained neural networks, more than 150 trillion parameters in total, and about 1 million fresh scans per week. (Sources: [Niantic Spatial · Large Geospatial Model (Nov 12, 2024)](https://www.nianticspatial.com/blog/largegeospatialmodel))
- [Inferred] The numbers fit a feed-forward design. Mapping half a million images in under 5 minutes implies at least about 1,667 images per second across the whole system, which per-scene optimization (ACE-style training per map) could not reach without very large parallelism. (Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))

### Timeline

- **2022:** Map-free relocalization benchmark (ECCV 2022): 655 places, a single reference image per place, metric pose. It becomes the benchmark where Vega later ranks first. [Published research] (Sources: [Niantic Spatial · Map-free Visual Relocalization (ECCV 2022)](https://nianticspatial.com/research/map-free))
- **2023:** ACE (arXiv, May 2023): relocalize in under 5 minutes by training a scene-specific head on a scene-agnostic backbone, up to 300 times faster mapping than earlier scene coordinate regression. [Published research] (Sources: [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (arXiv 2305.14059)](https://arxiv.org/abs/2305.14059))
- **2024:** ACE Zero, also called ACE0 (arXiv, April 2024): builds implicit neural scene representations from unposed images by incremental relocalization, optimizing over thousands of images. [Published research] (Sources: [Brachmann et al. · Scene Coordinate Reconstruction (arXiv 2404.14351)](https://arxiv.org/abs/2404.14351))
- **Nov 2024:** Large Geospatial Model post (12 November): neural maps from ACE and ACE0 are described as running inside Niantic's VPS, and the LGM is proposed as the shared model across them. [Niantic says] (Sources: [Niantic Spatial · Large Geospatial Model (Nov 12, 2024)](https://www.nianticspatial.com/blog/largegeospatialmodel))
- **2025:** Niantic Spatial launches as its own company on 29 May 2025 after Niantic's games business is sold to Scopely, with $250 million in funding and the goal of building a Large Geospatial Model. [Niantic says] (Sources: [Niantic Spatial · Day One for Niantic Spatial (May 29, 2025)](https://www.nianticspatial.com/en/blog/niantic-spatial-day-one))
- **2026:** FastForward (ICLR 2026): builds a map from a fixed budget of anchored image features and relocalizes a query in one feed-forward pass. It is a published ancestor of a compile-then-query design. [Published research] (Sources: [Barroso-Laguna et al. · FastForward, ICLR 2026](https://nianticspatial.github.io/fastforward/))
- **Dec 8, 2026:** Niantic Spatial announces Vega and publishes "Vega for Localization". Vega is available through custom integrations. [Niantic says] (Sources: [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))
- **Jan 2027:** General availability is planned. [Niantic says] (Sources: [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization))

### Capabilities

| Capability | What it does | Numbers Niantic gives | Evidence |
|---|---|---|---|
| Neural maps | Compile mapping images into a compact code that only the model reads; images can be discarded. | Seconds for thousands of images over hundreds of m²; a street in a few MB | Niantic says |
| Fast localization | Estimate a query image's 6-DoF pose against a neural map. | < 100 ms average per query | Niantic says |
| Single-image maps | Map-free relocalization: a map built from one photo, metric output, scale inferred from learned world knowledge. | 0.29 m median error from one image (0.23 m with a 9-frame burst); rank 1 on the map-free leaderboard | Niantic says |
| Level-of-detail maps | Same storage covers a bigger area at lower precision, enabling coarse-to-fine search. | 95.3% vs 88.9% success with MegaLoc retrieval, on 21 internal scenes | Niantic says |
| Unposed mapping | Build the map from images without camera poses, then register images to it. | Thousands of poses in under a minute | Niantic says |
| Unknown intrinsics and historic photos | Estimate calibration, including horizontal field of view, when metadata is missing. | Photos from 1901 to 1990 against 2026 scans | Niantic says |
| Cross-view aerial to street | Localize a street-level image against a map built only from aerial imagery. | No numbers published | Niantic says |
| Semantic queries | Ask the neural map what is at a point, or search a site by text such as "fire extinguisher". | Early results; no numbers published | Niantic says |
| Feed-forward reconstruction | Gaussian splat and mesh reconstruction in one pass; cost scales with the place, not the image count. | 15x faster on average; HorizonGS LPIPS 0.191 in 35 min vs Spirula 0.205 in 9 h 23 min per scene | Niantic says |

### Benchmark table

| Method | Mapping time | Average | 7-Scenes (easy) | Cambridge (easy) | Indoor6 (medium) | Wayspots (hard) | RIO10 (hard) |
|---|---|---|---|---|---|---|---|
| Vega | seconds | 17 cm | 3 cm | 31 cm | 5 cm | 15 cm | 31 cm |
| FastForward | seconds | 36 cm | 5 cm | 54 cm | 7 cm | 46 cm | 65 cm |
| E5+1 (ALIKED + LightGlue) | seconds | 65 cm | 11 cm | 35 cm | 13 cm | 151 cm | 114 cm |
| Reloc3r | seconds | 87 cm | 6 cm | 126 cm | 30 cm | 190 cm | 81 cm |
| MASt3R | seconds | 132 cm | 9 cm | 484 cm | 18 cm | 39 cm | 110 cm |
| ACE | minutes | 179 cm | 1 cm | 160 cm | 110 cm | 184 cm | 441 cm |
| GLACE | minutes | 92 cm | 2 cm | 23 cm | 21 cm | 218 cm | 196 cm |
| ACE-G | minutes | 66 cm | 9 cm | 50 cm | 8 cm | 191 cm | 72 cm |
| MASt3R + Kapture | hours | 27 cm | 5 cm | 13 cm | 5 cm | 36 cm | 75 cm |

Mean position error in cm over all frames, failures use image retrieval; lower is better. Copied from the charts embedded in Niantic's localization post, which is marked as a draft in its page title. Niantic's own numbers, not independently reproduced.

### Map-free leaderboard

| Rank | Method | Error (lower is better) | Note |
|---|---|---|---|
| 1 | Vega (single image) | 0.29 m | Niantic Spatial |
| 2 | MASt3R (Ess.Mat + D.Scale) | 0.37 m | Feature matching with a scale estimate |
| 3 | DUNE ViT-Base + MASt3R | 0.39 m |  |
| 4 | DUNE ViT-Small + MASt3R | 0.41 m |  |
| 5 | RoMa-Omega | 0.44 m |  |
| 6 | LoMa-G | 0.50 m |  |

Top six of the map-free relocalization leaderboard as shown in Niantic's announcement (lower is better; Niantic's chart gives Vega's 0.29 m as a median position error). Niantic says Vega ranks first, ahead of 35 other entries.

### What is not published

- What is the architecture: how many parameters, which backbone, how does the map compiler work and how many tokens does a map have?
- Where does the training data come from? Niantic says hundreds of millions of geolocated images but does not say which captures, nor how ground-truth poses were produced.
- What is the exact map size per area, and how does precision degrade across level-of-detail maps?
- What is the failure rate, and how is the abstention signal calibrated? No success-rate-at-threshold numbers are published.
- What are the per-dataset median errors, failure rates and abstain rates behind the 17 cm mean? Failures fall back to retrieval in the table, so the table alone does not show how often Vega said no.
- Do the ranking and the 17 cm hold on data Niantic did not choose? The chart is Niantic's own.
- Is there an independent evaluation? None is published.
- How does the mixture of experts share one map between localization, reconstruction and semantics?

## Contents

- **Chapter 1. Everything in Vega starts as one question: where is this camera, in meters and degrees?**: 6-DoF pose against a map, Pinhole model and intrinsics, Rotations and SE(3), PnP and RANSAC, Scale ambiguity, Pose error metrics
- **Chapter 2. Every idea Vega inherits: from point-cloud maps to a world model**: SfM point-cloud maps, Global descriptors and retrieval, Absolute pose regression, Scene coordinate regression and ACE, Feed-forward 3D reconstruction, Map-free benchmark, Reloc3r and FastForward, Large Geospatial Model to Vega
- **Chapter 3. The data engine turns raw scans into co-registered, trustworthy, leakage-free training places**: Capture sources, Pseudo ground truth, Co-registration, Metric scale and gravity, Quality and privacy, Data splits
- **Chapter 4. A pile of captures becomes training data only when a sampler builds episodes from it**: Episodic training, Co-visibility graphs, Difficulty buckets, Map-budget sampling, Negatives and abstention, Curriculum and balance
- **Chapter 5. A plausible blueprint: encode, compile a map, decode coordinates, solve, and share the map across experts**: End-to-end pipeline, ViT patch tokens, Plücker ray embeddings, Set-to-latent map compiler, Scene coordinate decoding, Robust pose solver, Mixture of experts
- **Chapter 6. Train on reprojection, learn your own confidence, and keep the GPUs fed**: Reprojection and robust losses, Confidence and calibration, Auxiliary heads, Distillation and pseudo-labels, Scaling and mixture of experts, Training infrastructure
- **Chapter 7. A localization model becomes a product when it meets budgets for throughput, latency, storage and freshness**: Map-build throughput, Pose-free mapping, Hierarchical localization, Serving a localization query, Unknown intrinsics, Map lifecycle
- **Chapter 8. A localizer is proved by benchmarks, ablations and an honest failure rate**: Relocalization benchmarks, Ablation grid, Failure modes and calibration, Product metrics, System design answer, Roadmap and risks

## Chapter 1. Everything in Vega starts as one question: where is this camera, in meters and degrees?

Topic: Geometry

Before any neural network, a localization system has to say what it is computing. This chapter fixes the target: a 6-DoF camera pose in a map frame, produced from pixels by a camera model, represented as a rigid transform, and recovered from noisy matches with a robust solver. It also shows the one thing images alone cannot give you, which is metric scale, and how a team measures whether a pose is good. It sits first because every later chapter, from data to architecture to evaluation, is a way of producing or checking these few numbers.

### 1.1 Localization means recovering a 6-DoF camera pose inside a map, and nothing vaguer

Figure 1.1: Six numbers place the camera in the map. Illustrative. A plaza sketched from above with invented positions. The pose, matches and status are computed from what the query camera can see.

Concept: 6-DoF pose against a map

**Visual localization** answers one question: given a photo, where was the camera when it took it? Mathematically the answer is a **6-DoF pose**, six degrees of freedom: three numbers for position and three for orientation, expressed in the coordinate frame of a **map**. The map is whatever was built earlier from **mapping images**, photos whose poses are known or recoverable. The photo you want to place is the **query image**. The output is a rigid transform between the map frame and the camera, ideally with a confidence. Four neighbors get confused with it. **SLAM** builds a map while moving and tracks pose frame to frame, so every pose starts from a good prior. **Relocalization** has no prior: the pose must come from one image and a finished map, as when a robot is picked up and put down somewhere else. **VPS**, a visual positioning system, is the product name for this service, often helped by a GPS hint. **GPS** gives a coarse position from satellites, no reliable orientation, and degrades indoors and between tall buildings. **Place recognition** names the place a photo belongs to, but not the pose inside it.

**Why it matters.** Everything downstream in a Vega rebuild is a means to this output. The model, the map format and the training data are all judged by whether the pose they produce is right to centimeters and fractions of a degree, and by whether the system admits when it cannot tell. Pinning the problem down first fixes the interface: what goes in, what comes out, which frame the answer lives in, and what counts as failure. Teams that skip this step end up arguing about metrics after the model exists.

**Example.** Illustrative scenario. A phone is held up at a museum entrance. GPS says the user is somewhere inside a circle about 30 m wide. The map holds 2,000 mapping images of the plaza, each with a pose. A retrieval step finds the 10 mapping images that look most like the query. That narrows the search to a few meters but still does not say where the phone is. Localization matches the stone lion at the left edge of the query to the same lion in map image 1,204 and computes a full pose: 2.1 m left of the lion, 1.5 m above the ground, facing 20 degrees right of the steps. Now AR content can sit on the lion to within a few centimeters instead of floating somewhere inside a 30 m circle.

**What we know about Vega**

- [Niantic says] Visual localization is the task of estimating an image's camera position and orientation relative to mapping images captured earlier, ideally to the centimeter and a fraction of a degree. Vega handles known camera poses, unknown camera poses, and estimates calibration parameters if they are missing.
- [Niantic says] In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure. The announcement also pitches positioning in places where GPS is weak, such as urban canyons, and localizing street-level images against aerial-only maps.
- [Inferred] Vega's neural map replaces the stored mapping images and the point cloud, so the map in this definition is a learned object, not a set of photos. From outside, the contract still has to look the same: a pose in the map frame plus a failure signal. Niantic has not published the interface.

**How a team builds it.** A team starts by writing the contract as types, not prose. A map record holds a map id, a gravity direction if known, a metric flag, and per-image entries of pose, intrinsics and timestamp. A query record holds the image, optional intrinsics, and optional priors such as a GPS cell or a previous pose. A result holds a pose, a confidence or covariance, and a status: ok, low confidence or failed. Then build the evaluation harness before any model: a script that takes ground-truth poses and any predictor and prints errors. Split the product into three modes early, posed mapping images, unposed mapping images and a single reference image, because each one stresses a different part of the system.

**Common trap.** The trap is to treat localization as place recognition with a better dataset. Retrieving the most similar image tells you which place you are near, not where the camera is inside it, and two photos of one facade taken from 5 m and 50 m can look alike. Interviewers also probe the SLAM mix-up: SLAM tracks with a prior from the previous frame, while relocalization must work from a single image with no prior.

**Going deeper.** Counting degrees of freedom shows where the difficulty sits. Position and orientation are six continuous unknowns, but one image constrains them only through correspondences between pixels and the map, so the search is over a six dimensional space with many look-alike local optima. Knowing gravity shrinks it: if the inertial sensor says which way is down, roll and pitch are known and only yaw and three position numbers remain. The map type decides the solver. A map of posed images supports retrieval plus relative pose estimation. A 3D point map supports 2D-3D matching and a perspective-n-point solver. A learned map supports direct prediction of scene coordinates or poses. All of them must cope with appearance change: lighting, seasons, moved objects, years of aging. The hardest cases have no co-visible structure at all. Niantic's post gives the example of standing behind a structure that was mapped only from the front: there are no shared points to match, so the system needs a semantic understanding that this is the same object seen from behind. Finally there is the metric question. A pose in a map without metric scale is only defined up to a unit, which is the topic of the scale lesson in this chapter.

**Notes to keep**

- Pose: 3 position plus 3 orientation numbers
- Query image versus earlier mapping images
- Relocalization starts with no prior
- Retrieval names the place, not the pose

**Terms**

- **6-DoF pose:** Position (3 numbers) plus orientation (3 numbers) of a camera in a map frame.
- **Mapping image:** A photo, with known or recoverable pose, used to build the map.
- **Query image:** The new photo whose pose the system must estimate.
- **Relocalization:** Estimating pose from one image against an existing map, with no prior pose.
- **VPS:** Visual positioning system: a service that localizes camera images against a visual map.
- **SLAM:** Simultaneous localization and mapping: tracking pose while building the map.

**Check yourself**

**A robot is lifted and set down somewhere in a mapped building, with no idea where it is. Which task is it solving?**

A. Relocalization against the map, from the current image with no prior pose
B. SLAM tracking, using the previous frame's pose as a starting guess
C. Place recognition only, since the exact pose is not needed

**Answer:** Relocalization against the map, from the current image with no prior pose

Lifting the robot destroys the prior from the last frame, so tracking cannot be used. It must recover a full pose from the current image and the finished map. Place recognition alone would not give the pose the robot needs to navigate.

**Interview question:** Define visual localization precisely, and say how it differs from SLAM, place recognition and GPS.

**What a strong answer contains:** A strong answer gives the output as a 6-DoF pose in the map frame, from a query image against earlier mapping images. It says SLAM builds the map and tracks with a prior from the previous frame, while relocalization has no prior. It says place recognition returns a place or a similar image, not a pose, and GPS is coarse, has no good orientation and fails in canyons and indoors. Then it adds the product-level requirements: a confidence or failure signal, metric units, and a frame that is consistent across sessions.

Sources: [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega](https://www.nianticspatial.com/blog/vega)

### 1.2 A pixel is a ray: the pinhole model reduces a camera to a focal length and a principal point

Figure 1.2: A pixel is a ray through the optical center. Illustrative phone numbers: a 4032 px wide image. The sensor is drawn larger than the scene so the geometry stays readable.

Concept: Pinhole model and intrinsics

The **pinhole camera model** says a 3D point (X, Y, Z) in the camera frame lands at pixel u = fx * X / Z + cx, v = fy * Y / Z + cy. The four numbers fx, fy, cx, cy form the **intrinsic matrix** K. The **focal length** in pixels, fx, is the physical focal length divided by the pixel pitch, and it sets the **field of view**: horizontal FoV = 2 * atan(W / (2 * fx)) for an image W pixels wide. The **principal point** (cx, cy) is where the optical axis meets the image, usually near the center. Dividing by Z throws depth away: every point along one ray lands on the same pixel. That is why a pixel is a ray, and why 2D-3D matching needs K to turn pixels into directions. Real lenses add **distortion**. Radial terms k1, k2 bend straight lines into barrel or pincushion shapes, and tangential terms p1, p2 model a slightly misaligned lens. The usual model multiplies normalized coordinates by 1 + k1 r^2 + k2 r^4 before applying K. Resizing or cropping an image changes K, so scale the focal lengths and principal point with the image and leave the distortion coefficients alone.

**Why it matters.** Every geometric step after matching, PnP, triangulation, the essential matrix, assumes you can turn a pixel into a direction. Wrong intrinsics put a systematic error into all of them at once, and an optimizer can hide it by moving the camera. A rebuild must either carry K with every image or estimate it. Niantic's description of localizing photos with no metadata makes this a first-class capability, not a preprocessing detail.

**Example.** Illustrative phone numbers. A 4032 px wide photo with a 69 degree horizontal FoV has fx = 2016 / tan(34.5 degrees), about 2933 px. A point 10 m ahead and 1 m to the right lands at u = 2933 * 0.1 + 2016, about 2309. Suppose a system without metadata guesses fx = 3226, ten percent too long. The same pixel now back-projects to a ray about 0.5 degrees off, which is roughly 29 px at this point. Across many matches this looks like a consistent pull on the pose, and in a nearby scene it trades off against distance: a longer assumed focal length is partly absorbed by placing the camera farther back. This is the dolly-zoom effect, and it is why a bad focal guess shows up as a wrong position, not only a wrong angle.

**What we know about Vega**

- [Niantic says] Most modern devices include camera calibration in the image metadata. When it is unknown, as for historical photographs, Vega estimates it. Postcards and photographs from 1901 to 1990 are localized in maps built from scans made in 2026, and the page reports the horizontal field of view Vega estimated for each.
- [Published research] GeoCalib (2024) deduces focal length and gravity direction from a single image by combining a neural network with geometric optimization. It is evidence that single-image calibration is learnable. Niantic does not say how Vega estimates calibration.
- [Inferred] Niantic says Vega accepts mapping data from consumer 360 degree cameras as well as phones. A rebuild would therefore treat a pixel as a ray, with a per-camera model mapping pixels to rays, so that pinhole, fisheye and spherical cameras share every later stage. Niantic has not described its camera abstraction.

**How a team builds it.** In practice K arrives from three places: per-frame values from the device AR framework, EXIF metadata (the focal length is often a 35 mm equivalent that you must convert), or a checkerboard calibration done once per camera. Store K with every image, because zoom, crop, digital stabilization and sensor mode changes alter it between frames of one video. Decide early whether to undistort once at ingestion or to keep distortion inside the projection function. Undistorting keeps every solver pure pinhole but loses border pixels on strong wide-angle lenses. Write a round-trip test that projects random 3D points and unprojects them, with error below 0.01 px, and log estimated versus metadata focal length per dataset to catch bad metadata.

**Sketch in code**

```python
import numpy as np

def project(X_world, T_cw, K, k1=0.0, k2=0.0):
    """Nx3 world points -> Nx2 pixels. T_cw maps world to camera (4x4)."""
    R, t = T_cw[:3, :3], T_cw[:3, 3]
    X_cam = X_world @ R.T + t
    in_front = X_cam[:, 2] > 1e-6
    x = X_cam[:, 0] / X_cam[:, 2]          # normalized image plane: depth is gone
    y = X_cam[:, 1] / X_cam[:, 2]
    r2 = x * x + y * y
    d = 1 + k1 * r2 + k2 * r2 * r2         # radial distortion factor
    u = K[0, 0] * x * d + K[0, 2]
    v = K[1, 1] * y * d + K[1, 2]
    return np.stack([u, v], axis=1), in_front

def unproject(uv, K):
    """Pixel -> unit ray in the camera frame (distortion ignored)."""
    x = (uv[:, 0] - K[0, 2]) / K[0, 0]
    y = (uv[:, 1] - K[1, 2]) / K[1, 1]
    ray = np.stack([x, y, np.ones_like(x)], axis=1)
    return ray / np.linalg.norm(ray, axis=1, keepdims=True)

def fov_x_deg(K, width):
    return np.degrees(2 * np.arctan(width / (2 * K[0, 0])))
```

**Common trap.** People assume intrinsics only matter in a calibration lab and that a network can ignore them. They matter in every geometric step. A second error is to reuse K after resizing or cropping an image: K must be scaled with the image while the distortion coefficients stay the same. A third is to apply a pinhole model to a fisheye or 360 degree capture, which is wrong at the edges, so the camera type has to be a field of the data.

**Going deeper.** Field of view and focal length are one number once the sensor width is fixed. A 90 degree horizontal FoV means fx equals W / 2. A 60 degree FoV means fx = W / (2 * tan 30 degrees), about 0.87 W. Wide-angle phone lenses show strong distortion that pinhole plus two radial terms models poorly, and OpenCV carries a separate fisheye model for that reason. Principal point offsets of a few tens of pixels matter less than the focal length. Rolling shutter exposes image rows at different times, so fast motion adds a pose error that no static intrinsic matrix can express. Zoom lenses change f between frames. Single-image calibration works by reading cues such as vertical lines and the horizon, which is how methods like GeoCalib recover focal length and gravity together. For a scanned postcard the lens is unknown, the crop is arbitrary and the borders are vignetted, so the pose solver has to treat focal length as an extra unknown. One option is a minimal solver with unknown focal length, which needs more correspondences and becomes unstable at narrow fields of view, where focal length and distance are nearly interchangeable.

**Notes to keep**

- Pixel = ray, depth is lost
- K: fx, fy, cx, cy
- Resize the image, rescale K
- Unknown focal length biases position

**Terms**

- **Intrinsic matrix K:** The 3x3 matrix of focal lengths and principal point that maps camera-frame points to pixels.
- **Focal length (pixels):** Physical focal length divided by pixel pitch; sets the field of view.
- **Principal point:** The pixel where the optical axis hits the image, near the center.
- **Field of view:** The angle the image spans: 2 * atan(W / (2 * fx)) horizontally.
- **Radial distortion:** Lens effect that bends lines by a factor depending on distance from the center.
- **Normalized image coordinates:** The ratios X/Z and Y/Z, before K is applied.

**Check yourself**

**You downscale a photo to half its width and height. What must you do to K?**

A. Halve fx, fy, cx and cy; keep the distortion coefficients
B. Halve only fx and fy; the principal point stays
C. Nothing, because K does not depend on image resolution

**Answer:** Halve fx, fy, cx and cy; keep the distortion coefficients

Focal length in pixels and the principal point are measured in pixels, so they shrink with the image. The distortion coefficients act on normalized coordinates, which do not change with resolution.

**Interview question:** What are camera intrinsics, what goes wrong when they are unknown, and how would you localize a photo with no metadata?

**What a strong answer contains:** A strong answer defines K as focal lengths and principal point, plus distortion, and says a pixel is only a ray once K is known. It explains that a wrong focal length biases angles and, in nearby scenes, trades off against distance. For metadata-free photos it proposes estimating focal length or field of view, either from single-image cues such as vanishing lines and gravity, or jointly with the pose using more correspondences, and reporting the estimate. It also says to store K per image, rescale on resize, and use a ray-based camera abstraction for fisheye and 360 cameras.

Sources: [OpenCV · Camera calibration and 3D reconstruction (calib3d)](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [GeoCalib · Learning single-image calibration with geometric optimization](https://arxiv.org/abs/2409.06704); [Hartley and Zisserman · Multiple View Geometry in Computer Vision](https://www.robots.ox.ac.uk/~vgg/hzbook/)

### 1.3 A pose is a rotation plus a translation, and the direction you store it in causes half of all bugs

Figure 1.3: A pose is a rotation and a translation, and direction matters. Illustrative. Top view with y up: the camera turns about the vertical axis. The default is the lesson's example, C = (4, 0, 2) turned 90 degrees.

Concept: Rotations and SE(3)

A **rotation** can be written four ways. A 3x3 **rotation matrix** R has nine entries but three degrees of freedom: its columns are orthonormal and det(R) = +1. An **axis-angle** vector has three numbers: its direction is the axis and its length is the angle. A **unit quaternion** has four numbers of norm one, and q and -q give the same rotation. **Euler angles** are three numbers that suffer **gimbal lock**. Adding a translation t gives a rigid transform, an element of **SE(3)**, written as the 4x4 matrix [R t; 0 1]. Two directions exist. **T_cw** maps world points into the camera frame: X_c = R X_w + t. **T_wc** is its inverse, with rotation R^T and translation -R^T t, and the camera center in the world is C = -R^T t. Codebases differ on which they store and on the camera axes: OpenCV uses x right, y down, z forward, while many graphics stacks use y up and a camera looking down the negative z axis. Two more ideas matter. **Gravity**: an inertial sensor reveals which way is down, fixing roll and pitch and leaving four unknowns. **Metric frame**: if the units are meters, the pose carries real distances.

**Why it matters.** A localizer that is right but stored in the wrong convention is wrong. Mapping poses arrive from different devices and tools, each with its own direction and axes, and a rebuild trains on hundreds of millions of such images. One silent flip in a data source poisons the labels for that source. Gravity and metric units are not details either: they decide how many unknowns remain and whether the output means anything in meters.

**Example.** Illustrative numbers. A camera stands at world position C = (4, 0, 2) and is turned 90 degrees about the vertical axis. Its world-to-camera rotation is R = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], so R C = (2, 0, -4) and the stored translation is t = -R C = (-2, 0, 4). A data loader that reads t as the camera position puts the camera at (-2, 0, 4), which is sqrt(36 + 4), about 6.3 m from the real position. The images and the 3D points are perfect and the pose is still wrong. This is the standard failure, and it is invisible in aggregate statistics until the whole source is checked against a reprojection test.

**What we know about Vega**

- [Niantic says] Vega's outputs are metric: it estimates the relative position between map and query images in meters. Mapping image poses are often reported by visual-inertial odometry and SLAM systems running on the scanning device, or provided by structure-from-motion preprocessing software.
- [Inferred] A rebuild would fix one convention at the data boundary: one pose direction, one camera axis convention, meters, gravity-aligned where gravity is known. Every source is converted on ingestion and checked by projecting known 3D points. Niantic has not described its conventions.

**How a team builds it.** Write a small, tested pose library and ban raw 4x4 matrices in feature code. Name every variable with its direction, for example T_cam_from_world, and fail loudly on a mismatch. Unit tests: T times its inverse is the identity, composition order is right, and a synthetic 3D point projects to the expected pixel under both directions. For data sources, add an automatic check that reprojects a few triangulated points and flags a source whose error jumps. For learning, do not regress quaternions or Euler angles directly as network outputs; use a continuous representation such as the 6D one from Zhou et al., or predict scene coordinates and let a solver produce the pose. For interpolation use spherical interpolation, never elementwise matrix averaging.

**Common trap.** The trap is to treat the translation part of a world-to-camera matrix as the camera position, or to average or interpolate rotation matrices entry by entry. The first moves every camera to the wrong place, as the example shows. The second produces a matrix that is not a rotation. Quaternions also double-cover: q and -q are the same rotation, so a naive loss can punish a correct answer.

**Going deeper.** SE(3) is a group, not a vector space, so you cannot add poses. Optimizers such as Levenberg-Marquardt update a pose by a small step in the tangent space, a six-vector called a twist (three rotation, three translation), then map it back with the exponential map. Sola's tutorial is a compact reference. Composition chains transforms: T_a_from_c = T_a_from_b * T_b_from_c, and errors in a chain add up, which is why pose graphs exist. If scale is unknown the group grows to Sim(3), seven degrees of freedom, which is what monocular reconstruction gives you before scale is fixed. Rotation error should be measured as the angle of R_gt^T R_est, which is invariant to the frame, and not as a difference of Euler angles. For learning, Zhou et al. show that for 3D rotations every representation in four or fewer real dimensions is discontinuous, which explains why direct regression of quaternions and Euler angles is hard, while 5D and 6D representations are continuous. Gravity-aligned frames also help augmentation: if roll and pitch are known and small, a model needs to cover far less orientation variation.

**Notes to keep**

- Rotation: 3 DoF, many encodings
- T_cw and T_wc are inverses
- Camera center C = -R^T t
- Gravity removes roll and pitch

**Terms**

- **SO(3):** The group of 3D rotations: orthonormal 3x3 matrices with determinant +1.
- **SE(3):** The group of rigid transforms: a rotation plus a translation.
- **Quaternion:** A 4-number, unit-norm rotation encoding; q and -q are the same rotation.
- **Axis-angle:** A 3-vector whose direction is the rotation axis and whose length is the angle.
- **T_cw:** World-to-camera transform; its inverse T_wc places the camera in the world.
- **Gravity direction:** The down vector from an inertial sensor; fixes roll and pitch.
- **Gimbal lock:** Loss of a degree of freedom in Euler angles at certain orientations.

**Check yourself**

**You hold T_cw = [R | t], the world-to-camera transform. Where is the camera center in the world frame?**

A. C = -R^T t
B. C = t
C. C = R t

**Answer:** C = -R^T t

The camera center is the world point that maps to the camera origin: R C + t = 0, so C = -R^T t. Reading t itself as the position is the classic bug.

**Interview question:** A teammate loads mapping poses from a new device and localization accuracy collapses. What would you check?

**What a strong answer contains:** A strong answer starts with convention mismatches: world-to-camera versus camera-to-world, camera axes (y down versus y up, z forward versus backward), quaternion order, and units. It proposes a reprojection test: triangulate or project known 3D points with the new poses and look at pixel error. It mentions gravity alignment, scale and units, and checks that the rotation matrices are orthonormal. It says to fix the conversion at ingestion with named transforms such as T_cam_from_world, add a unit test per source, and report the check in the data manifest.

Sources: [OpenCV · Camera calibration and 3D reconstruction (calib3d)](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html); [Sola, Deray and Atchuthan · A micro Lie theory for state estimation in robotics](https://arxiv.org/abs/1812.01537); [Zhou et al. · On the continuity of rotation representations in neural networks](https://arxiv.org/abs/1812.07035); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization)

### 1.4 PnP finds the pose from 2D-3D matches, and RANSAC makes it survive the wrong ones

Figure 1.4: RANSAC finds the pose despite wrong matches. Illustrative. A 2D toy of PnP RANSAC with 36 matches: each sample is two matches. The iteration counts use the lesson's p = 0.99 formula.

Concept: PnP and RANSAC

**Predict first.**

**Only 20 percent of your matches are correct and each RANSAC sample uses 3 matches. About how many iterations give 99 percent confidence of one clean sample?**

A. About 35
B. About 570
C. About 46,000

**Answer:** About 570

N = log(0.01) / log(1 - 0.2^3) = log(0.01) / log(0.992), about 574. The cost grows with the inverse of w to the power s, so a low inlier ratio and a larger sample size multiply quickly.

Suppose the map gives n 3D points X_i and the query image shows their pixels u_i. **Perspective-n-Point (PnP)** finds the pose (R, t) that minimizes the **reprojection error**: the pixel distance between u_i and the projection of R X_i + t through K. The minimal case is **P3P**: three correspondences, up to four solutions, with a fourth point to choose between them. **EPnP** handles n points in O(n) time by writing every point as a weighted sum of four control points. Matches come from descriptors or a network, and some are wrong. Least squares averages everything and has no way to reject gross errors. **RANSAC**, random sample consensus, fixes that. Repeatedly draw a minimal random sample, solve for a pose, count the correspondences whose reprojection error is below a pixel **threshold** (the inliers), and keep the pose with the largest **consensus set**. With inlier ratio w and sample size s, drawing at least one all-inlier sample with probability p takes N = log(1 - p) / log(1 - w^s) iterations. A final **refinement** minimizes a robust reprojection error over all inliers with Levenberg-Marquardt, a damped Gauss-Newton method.

**Why it matters.** In a feature-matching localizer, PnP-RANSAC is the stage that turns noisy matches into one pose and an inlier count that doubles as a confidence. In a scene-coordinate localizer such as ACE, the network predicts a 3D point per pixel and the same solver finishes the job. Even if Vega's last stage is learned, a rebuild needs this solver as the baseline to test against, as the definition of an inlier, and as the source of the abstain signal: too few inliers means do not answer.

**Example.** Illustrative scenario with p = 0.99 and P3P, so s = 3. If half the matches are correct, N = log(0.01) / log(1 - 0.125) = 35 iterations. At 20 percent correct, w^3 = 0.008 and N = 574. At 10 percent, N = 4,603. A 4-point sample at 10 percent needs 46,050. Each iteration costs one minimal solve plus n reprojections, so with 2,000 matches and 4,603 iterations the loop evaluates about 9 million point reprojections for one query. That is a visible slice of a 100 ms budget. Niantic says localizing against a Vega neural map takes under 100 ms on average, and a solver loop like this one is why match quality, not solver speed, is the first lever: better matches raise w and cut N by orders of magnitude.

**What we know about Vega**

- [Published research] ACE (2023), the neural-map ancestor Niantic names, finishes with a robust pose solver: a PnP minimal solver in a RANSAC loop, then Levenberg-Marquardt refinement over the inliers. For its experiments it reuses the DSAC* estimator with 64 RANSAC hypotheses and a 10 px inlier threshold.
- [Niantic says] When Vega cannot determine the query pose, it reports a localization failure instead of returning a wrong pose.
- [Inferred] Niantic has not said what Vega's last stage is. If a rebuild predicts dense correspondences or scene coordinates, a robust solver is the natural final stage. If it regresses a pose directly, a solver would only act as a verifier. Chapter 5 treats both options.

**How a team builds it.** Use a tested library first. OpenCV exposes solvePnPRansac with P3P, EPnP and SQPnP solvers, and its USAC modes list PROSAC sampling and MAGSAC scoring. Set the threshold in pixels at the resolution you ran, and keep it a config value that you tune on validation data, never on the test set. Guard degenerate samples such as collinear points or points that are almost the same pixel. Cap iterations by a time budget and fix the random seed so tests are reproducible. Log inlier count, inlier ratio and reprojection RMSE for every query: they become confidence features and the first thing you read when debugging a failure. Build a synthetic test with random 3D points, a random pose and a chosen outlier fraction, and assert the recovered pose.

**Sketch in code**

```python
import math, random
import numpy as np

def n_iters(w, s=3, p=0.99):
    # iterations to draw one all-inlier sample of size s with probability p
    return math.ceil(math.log(1 - p) / math.log(1 - w**s))

def pnp_ransac(X, u, K, tau_px=10.0, max_iters=2000, p=0.99, min_inliers=12):
    n = len(X)
    best = np.zeros(n, dtype=bool)
    best_T, N, it = None, max_iters, 0
    while it < min(N, max_iters):
        it += 1
        idx = random.sample(range(n), 3)               # minimal sample for P3P
        for T in p3p(X[idx], u[idx], K):               # up to 4 candidate poses
            err = reproj_error(T, X, u, K)             # pixels, shape (n,)
            inl = err < tau_px
            if inl.sum() > best.sum():
                best, best_T = inl, T
        w = best.mean()
        if w > 0:                                      # shrink the budget as w improves
            N = n_iters(w, 3, p)
    if best.sum() < min_inliers:
        return None, best                              # abstain: report failure
    return refine_lm(best_T, X[best], u[best], K), best
```

**Stand-out fact.** A P3P problem can have as many as four solutions, and Fischler and Bolles showed that bound is attainable, so a fourth point is used to choose among them.

**Common trap.** The trap is believing that more iterations or a tighter threshold always improves the answer. Iterations only raise the chance that one sample is outlier-free, and a clean minimal sample of noisy points can still give a poor pose, which is why the refit on all inliers matters. A threshold that is too tight throws away true inliers under noise or distortion, and one that is too loose lets wrong matches in. RANSAC maximizes the count, not correctness, so repeated structure can win with a wrong pose.

**Going deeper.** The formula assumes independent samples and that an all-inlier minimal sample yields a good model, which noise breaks, so practical systems add local optimization: refit on the current inliers whenever a new best appears (LO-RANSAC). The inlier ratio w is unknown, so the budget is updated as the best consensus grows, as in the code above. PROSAC sorts matches by quality and samples from the best first, so early samples are cleaner. MAGSAC-style scoring avoids a fixed threshold, and MSAC scores by a truncated squared error instead of a count. The cost grows like 1 / w^s, so a smaller sample is worth a lot. If gravity is known, only yaw and three position numbers remain: four unknowns, and each 2D-3D match supplies two equations, so two matches are a minimal sample. At w = 0.1 that cuts N from 4,603 to 459. Finally, learned correspondences with confidence weights raise w and let you sample from the most confident ones, which is the main way a learned front end makes the solver cheaper. Differentiable variants, such as the DSAC family, let the loss flow through the solver during training, which chapter 6 covers.

**Notes to keep**

- PnP minimizes reprojection error
- RANSAC: sample, fit, count inliers
- N = log(1-p) / log(1-w^s)
- Refit on inliers, then abstain if few

**Terms**

- **PnP:** Perspective-n-Point: pose from n 2D-3D correspondences and known K.
- **P3P:** Minimal PnP with 3 points; up to 4 solutions.
- **EPnP:** O(n) PnP solver using four virtual control points.
- **Reprojection error:** Pixel distance between an observed point and the projection of its 3D point.
- **RANSAC:** Random sample consensus: fit minimal samples, keep the model with most inliers.
- **Consensus set:** The correspondences that agree with a candidate model within the threshold.
- **Levenberg-Marquardt:** A damped Gauss-Newton optimizer used to refine the pose on inliers.

**Check yourself**

**Why does a RANSAC localizer refit the pose on all inliers after the sampling loop?**

A. A pose from a minimal sample is exact for those points but noisy overall, so using every inlier averages the noise
B. The minimal solver only returns rotations, so translation must be added afterward
C. To raise the number of iterations so the success probability formula holds

**Answer:** A pose from a minimal sample is exact for those points but noisy overall, so using every inlier averages the noise

A minimal sample has no redundancy, so measurement noise in its few points goes straight into the pose. Fitting all inliers uses the redundancy and gives a much more accurate pose.

**Interview question:** Your localizer returns a wrong pose on 3 percent of queries. How do you tell whether PnP-RANSAC is at fault?

**What a strong answer contains:** A strong answer logs per-query inlier count, inlier ratio and reprojection error, and compares failures to successes. Few inliers or low w points to matching, not the solver. A high inlier count with a wrong pose points to repeated structure or symmetric scenes, where RANSAC maximizes the count on the wrong consensus. It checks the iteration budget against N for the observed w, the threshold against pixel noise, and degenerate samples. It proposes a synthetic outlier test of the solver alone, and an abstain rule based on inliers tuned on validation data.

Sources: [Fischler and Bolles · Random Sample Consensus (CACM 1981)](https://www.cs.ait.ac.th/~mdailey/cvreadings/Fischler-RANSAC.pdf); [Kneip, Scaramuzza and Siegwart · A novel parametrization of the P3P problem (CVPR 2011)](https://rpg.ifi.uzh.ch/docs/CVPR11_kneip.pdf); [Lepetit, Moreno-Noguer and Fua · EPnP: an accurate O(n) solution to the PnP problem](https://www.epfl.ch/labs/cvlab/software/multi-view-stereo/epnp/); [OpenCV · Camera calibration and 3D reconstruction (calib3d)](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html); [Brachmann et al. · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization)

### 1.5 Images alone cannot tell you the size of the world, so every metric system gets scale from somewhere else

Figure 1.5: The same pixels fit worlds of every size. Illustrative. Dots are the base world and rings are the same world scaled by s. Both render the same two images.

Concept: Scale ambiguity

**Predict first.**

**You double every 3D point in a scene and also double the distance the camera moved between two photos. What happens to the pixels in the two images?**

A. They are exactly the same as before
B. Everything appears twice as large in both images
C. Only the second image changes, by a factor of two

**Answer:** They are exactly the same as before

Projection divides by depth. Doubling every X, Y, Z and every camera position leaves the ratios X/Z and Y/Z unchanged, so the pixels are identical. That is the scale ambiguity.

Take two calibrated views of one scene. Corresponding normalized image points x1 and x2 satisfy x2^T E x1 = 0, where **E = [t]x R** is the **essential matrix**, R is the rotation between the cameras and [t]x is the cross-product matrix of the translation. E has five degrees of freedom: three for R and only two for the direction of t. Nistér's **five-point algorithm** solves for E from five correspondences by finding the roots of a tenth-degree polynomial, which gives up to ten candidates and is usually run inside RANSAC. An SVD of E gives four candidate (R, t) pairs, and **cheirality**, the requirement that triangulated points lie in front of both cameras, picks one. What you get is t only up to scale, with unit length. This is not a weakness of the solver. If you multiply every 3D point and every camera position by s, the projection u = f X / Z is unchanged, so the images are identical. That freedom is the **scale ambiguity**. Scale has to come from outside: metric mapping poses from VIO, LiDAR or GPS, a known distance between two views, a stereo baseline, an inertial sensor, or a learned prior such as a door is about 2 m tall.

**Why it matters.** A metric answer is the product promise: put a virtual object 2 m in front of the user, not some units away. With posed, metric mapping images the map carries the scale and PnP returns meters for free. The hard case is the single reference image, where Niantic says Vega must infer scale from image cues. Knowing where scale enters tells a rebuild which inputs to demand, which errors to expect, multiplicative and not additive, and how to evaluate scale separately from direction.

**Example.** Illustrative numbers. With fx = 2933 px, a 2 m tall statue seen from 6 m is 2933 * 2 / 6, about 977 px tall in the image. A 1 m statue seen from 3 m is 2933 * 1 / 3, also about 977 px. The pixels cannot tell them apart. Now a system that guesses 1.5 m for the 2 m statue shrinks every translation it reports by a factor of 0.75. A query that is truly 2.0 m to the side comes out as 1.5 m. That is a 0.5 m error from a perfect geometry pipeline, and it grows in proportion to the distance, which is why single-image localization is judged with metrics that treat scale errors explicitly.

**What we know about Vega**

- [Niantic says] With a single reference image the map has no information about scale: is the statue 1.5 m or 2 m tall? Vega, whose outputs are metric, has to infer the scale from image cues, such as the typical size of plants or objects in the background. Giving it multiple query images with known distances between them lets it estimate the scale more precisely.
- [Published research] The Map-free relocalization paper (ECCV 2022) notes that feature matching between two images gives relative pose with no absolute scale and calls resolving it the key problem. Its two baseline families are relative pose regression, and feature matching combined with single-image depth prediction.
- [Inferred] When mapping poses are metric, a rebuild gets its scale from the map, and the ambiguity returns only for single-image maps and unposed mapping. Niantic has not described how Vega represents scale internally.

**How a team builds it.** A classical map-free pipeline is a matcher, an essential matrix from 5-point RANSAC for rotation and translation direction, and a monocular depth network that sets the scale: choose the scale that makes the matched points' depths in the two images agree. For metric maps, none of this is needed because PnP against metric 3D points gives meters directly. For multi-frame queries, device VIO supplies the distance between frames, which fixes scale in one step. Evaluate scale separately: report the median ratio of estimated to true scale on a log axis, and the share of queries within 25 percent. Data must have metric ground truth, which means LiDAR, calibrated rigs or VIO-quality poses.

**Sketch in code**

```python
import numpy as np

def decompose_essential(E):
    """Four (R, t) candidates from E = [t]x R. t has unit length: scale is lost here."""
    U, _, Vt = np.linalg.svd(E)
    if np.linalg.det(U) < 0:  U[:, 2] *= -1
    if np.linalg.det(Vt) < 0: Vt[2, :] *= -1
    W = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1]])
    R1, R2 = U @ W @ Vt, U @ W.T @ Vt
    t = U[:, 2]
    return [(R1, t), (R1, -t), (R2, t), (R2, -t)]

def pick_by_cheirality(cands, x1, x2):
    """Keep the candidate whose triangulated points are in front of both cameras."""
    return max(cands, key=lambda c: count_in_front(c, x1, x2))

def metric_translation(t_unit, known_baseline_m):
    # scale comes from outside: a known distance, a metric map, a depth prior
    return t_unit * known_baseline_m
```

**Common trap.** The trap is to think scale is just a missing parameter that more correspondences or a better solver will find. It is a gauge freedom: no number of points in calibrated images fixes it, because all of them are consistent with every scale. A second wrong belief is that a depth network removes the ambiguity. It replaces it with a prior, and a prior that is 25 percent off gives a 25 percent translation error.

**Going deeper.** Several degenerate cases sit next to scale. With a pure rotation the baseline is zero, E is undefined and the images relate by a homography. For a planar scene the homography decomposition gives two solutions. With a small baseline, triangulation is poorly conditioned. The five-point solver needs fewer points than the eight-point algorithm, which matters inside RANSAC because N grows with the sample size. In monocular SLAM, scale is chosen at start and drifts, which is why loop closures and inertial data matter. Visual-inertial odometry gets metric scale because an accelerometer measures real acceleration, and Niantic notes that mapping poses often come from such systems. Learned metric depth effectively memorizes size priors by category, so its errors tend to be multiplicative and correlated across a scene. That is also why Niantic frames world knowledge, such as objects having a front and a back of similar size, as something the model learns from many places. Multi-frame queries help twice: they give a baseline for scale and more views for matching. A rebuild should track scale error as its own metric and not hide it inside a translation average.

**Notes to keep**

- Projection divides by depth
- E gives rotation and direction only
- Scale needs an outside signal
- Depth priors turn into scale errors

**Terms**

- **Essential matrix:** E = [t]x R: relates normalized points between two calibrated views.
- **Five-point algorithm:** Nistér's solver for E from 5 correspondences, with up to 10 candidates.
- **Cheirality:** The check that triangulated points lie in front of both cameras.
- **Scale ambiguity:** Images are unchanged if the scene and camera motion are scaled together.
- **Baseline:** The distance between two camera centers.
- **Sim(3):** Similarity transforms: rotation, translation and a scale, 7 degrees of freedom.

**Check yourself**

**Which of these actually fixes the metric scale of a two-view reconstruction?**

A. A known distance between the two camera positions
B. More correspondences between the two images
C. A more accurate essential matrix solver

**Answer:** A known distance between the two camera positions

Scale is not observable from image measurements, so extra points or a better solver change nothing. A known distance, a metric map, an inertial sensor or a learned size prior provides it from outside.

**Interview question:** Why can't a monocular system know the scale of the scene, and how would you get metric poses for a single-image map?

**What a strong answer contains:** A strong answer shows that projection divides by depth, so scaling the scene and camera translation together leaves the image unchanged, and that the essential matrix only gives translation direction. It lists the scale sources: metric mapping poses, known baselines between frames, inertial data, stereo, and learned size or depth priors. For a single-image map it says the prior is the only source, so errors are multiplicative and should be evaluated separately, and multi-frame queries with known motion can tighten the estimate. It adds a confidence output so the product can abstain when the scale is uncertain.

Sources: [Hartley and Zisserman · Multiple View Geometry in Computer Vision](https://www.robots.ox.ac.uk/~vgg/hzbook/); [Nister · An efficient solution to the five-point relative pose problem (PAMI 2004)](https://www-users.cse.umn.edu/~hspark/CSci5980/nister.pdf); [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization)

### 1.6 Report translation and rotation error separately, and pick thresholds that match the product

Figure 1.6: Recall at a threshold, not one median. Illustrative. 1,000 invented queries, each dot one query. The limits 5 cm and 5°, 25 cm and 2°, and 5 m and 10° are the published operating points.

Concept: Pose error metrics

Pose error splits into two numbers. **Translation error** is the Euclidean distance between estimated and true camera centers, in meters. **Rotation error** is the angle of the rotation that aligns the two orientations, from 2 cos(alpha) = trace(R_gt^-1 R_est) - 1, in degrees. Benchmarks then report **recall at a threshold**: the share of queries with both errors below (X m, Y degrees). Common operating points are (5 cm, 5 degrees) on the indoor 7-Scenes dataset, used by ACE, and (0.25 m, 2 degrees), (0.5 m, 5 degrees) and (5 m, 10 degrees) for outdoor changing-condition benchmarks. Aachen night queries use looser values because their ground truth is less certain. Statistics matter: the **median** error is robust and shows typical quality, while the **mean** is dragged up by catastrophic failures and shows whether any exist. Map-free relocalization adds the **Virtual Correspondence Reprojection Error (VCRE)**: project a 3D grid of virtual points, 4 by 7 by 7 at 30 cm spacing and 1.8 m in front of the camera, with the true and the estimated pose, and average the pixel distance. A pose counts as acceptable under 5 or 10 percent of the image diagonal, and a confidence lets a system abstain.

**Why it matters.** A metric you choose now steers every later decision: which model wins, which data to collect, when a map is good enough. A single median hides the failures users remember, and a single mean is dominated by a few wild outliers. A rebuild needs a small panel of metrics, recall at several thresholds, median, mean and failure rate, computed from raw per-query errors so any slice can be recomputed.

**Example.** Illustrative: 1,000 queries. 800 are off by 4 cm, 100 by 20 cm, 60 by 1.5 m and 40 by 30 m. The median is 4 cm, which sounds excellent. The mean is (32 + 20 + 90 + 1,200) / 1,000, about 1.34 m, which sounds terrible and is driven by 40 failures. Recall tells the real story: 80 percent are within 5 cm, 90 percent within 25 cm and 96 percent within 5 m. Both facts are true, and a product team needs both: typical accuracy and how often a user gets thrown 30 m away. If those 40 queries had been flagged as failures, the user would see an honest no answer instead.

**What we know about Vega**

- [Niantic says] Vega ranks first on average over five public datasets against eight relocalization methods. Niantic reports a mean position error of 17 cm and a median of 11 cm averaged over those datasets, with failures falling back to image retrieval, and says the low mean shows there are no outlier estimates with extreme errors.
- [Niantic says] On the Map-free leaderboard, Niantic reports a median position error of 0.29 m for a single reference image and 0.23 m for a 9-frame burst. In the chart, the nearest entries are MASt3R (Ess.Mat + D.Scale) at 0.37 m and DUNE (ViT-Base) + MASt3R at 0.39 m, and Niantic says Vega ranks first, ahead of 35 other entries on the public leaderboard.
- [Reported] MIT Technology Review reports an average error of about 17 cm inside a built map. The test behind that number is not specified there, so treat it as a headline and not as a benchmark.
- [Published research] The Map-free paper defines VCRE and a confidence-aware precision curve: models that cannot estimate a confidence have a flat precision curve. Niantic's chart uses the area under the VCRE curve with a 45 px threshold.

**How a team builds it.** Store the raw per-query errors, never only the aggregates. Treat a failed or abstained query as an infinite error in recall and report the abstain rate next to it, so a model cannot look good by refusing hard cases. Clamp the argument of arccos to [-1, 1] before computing rotation error, or you get NaNs from rounding. Stratify results by difficulty bucket, time gap between mapping and query, map size and place type, and add bootstrap confidence intervals so a 1 point gain is not chased. Remember the ground truth has its own error, often from SfM, so differences below that noise floor are not measurable. Unit-test the metric code with synthetic rotations of known angle.

**Sketch in code**

```python
import numpy as np

def pose_errors(R_est, c_est, R_gt, c_gt):
    """Translation error in meters, rotation error in degrees."""
    cos = (np.trace(R_gt.T @ R_est) - 1.0) / 2.0
    rot = np.degrees(np.arccos(np.clip(cos, -1.0, 1.0)))
    trans = np.linalg.norm(c_est - c_gt)
    return trans, rot

def recall(trans, rot, t_m, r_deg):
    """Share of queries with BOTH errors under the thresholds. inf marks a failure."""
    ok = (np.asarray(trans) < t_m) & (np.asarray(rot) < r_deg)
    return ok.mean()

# trans, rot: per-query arrays, np.inf where the system failed or abstained
panel = {
    "R@(5cm,5deg)":  recall(trans, rot, 0.05, 5),
    "R@(25cm,2deg)": recall(trans, rot, 0.25, 2),
    "R@(5m,10deg)":  recall(trans, rot, 5.0, 10),
    "median_m": np.median(trans), "fail_rate": np.isinf(trans).mean(),
}
```

**Common trap.** The trap is quoting one median as accuracy. A median says nothing about the worst 5 percent, and a model can improve its median while getting worse on failures. Another is comparing numbers across benchmarks as if they were the same test: 17 cm on one dataset mix, 0.29 m on Map-free and a press figure with no stated test measure different things, and each depends on its ground truth, thresholds and failure handling.

**Going deeper.** Rotation and translation errors couple in the image: a 1 degree rotation error moves a point 20 m away by about 0.35 m, so a pose that looks good by translation can misplace distant AR content. VCRE folds both into pixels at an assumed content distance, which is why it suits AR, and the 5 percent and 10 percent diagonal thresholds are deliberately generous for single-image scale guessing. Recall at a threshold is a coarse view of the error cumulative distribution, so plot the whole CDF when you can. Thresholds should come from the product: 5 cm and 5 degrees is tight AR on a desk, 25 cm is room scale, and 5 m is a navigation hint. Confidence turns a pose estimator into a decision system, and the evaluation becomes a trade-off curve of coverage versus precision, which chapter 8 builds. Be careful with averages over datasets: Niantic's headline figure is an average over five datasets of different size and difficulty, so it is not a per-frame mean. Finally, ground truth from SfM or VIO has its own centimeter-level error, so the best possible score is bounded and a method can look equal to it without being equal to the truth.

**Notes to keep**

- Translation in meters, rotation in degrees
- Recall needs both thresholds met
- Median shows typical, mean shows failures
- Failures count as misses, not as gaps

**Terms**

- **Translation error:** Distance between estimated and true camera centers.
- **Rotation error:** Angle of the rotation between estimated and true orientation.
- **Recall at threshold:** Share of queries with translation and rotation error both under the limits.
- **VCRE:** Virtual Correspondence Reprojection Error: pixel error of virtual 3D points under the true and estimated pose.
- **Precision curve:** Accuracy of accepted queries as the confidence threshold rises.

**Check yourself**

**A localizer has a median error of 3 cm and a mean error of 40 cm. What does the gap most likely mean?**

A. A small share of queries have very large errors that drag the mean up
B. The median is wrong, because the mean is always the better summary
C. The translation and rotation thresholds were set too tight

**Answer:** A small share of queries have very large errors that drag the mean up

The median ignores how bad the worst cases are, while the mean is sensitive to them. A big gap means most queries are accurate and a few are far off, which calls for recall at several thresholds and a look at the failures.

**Interview question:** How would you evaluate a Vega-like localizer, and why not just report the median error?

**What a strong answer contains:** A strong answer reports translation and rotation separately, recall at several (meters, degrees) thresholds that match product use, median and mean, and the failure and abstain rate, with failures counted as misses. It stratifies by difficulty, time gap and map size, uses bootstrap intervals, and notes the ground truth noise floor. It mentions VCRE and confidence-aware precision for the map-free setting where scale is guessed. It explains that the median hides catastrophic failures while the mean exposes them, and that cross-benchmark numbers are not comparable without the same protocol.

Sources: [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)](https://arxiv.org/abs/1707.09092); [Brachmann et al. · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059); [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/)

### Labs in chapter 1

- **RANSAC: find the pose when most matches are wrong:** A toy 2D version of PnP-RANSAC. Each dot pair is a correspondence; outliers are wrong matches. Raise the outlier ratio, then see how many iterations it takes to still find the true transform.
- **Same image, two worlds:** Multiply the whole scene and the camera motion by s. The pixels do not change. Only a known distance, a metric map or a size prior can tell the two worlds apart.

## Chapter 2. Every idea Vega inherits: from point-cloud maps to a world model

Topic: Lineage

Vega did not appear from nowhere. This chapter walks the ideas it inherits in the order they arrived: classical structure-from-motion point-cloud maps, image retrieval, direct pose regression, scene coordinate regression and Niantic's own ACE line, feed-forward 3D models, scene-agnostic localizers such as FastForward, and finally Niantic's Large Geospatial Model plan. Each lesson says what the method stores as a map, what it costs to build, where it breaks, and what Niantic has or has not said about Vega's relation to it. It follows geometry because every method here is an answer to the pose problem from Chapter 1, and it precedes data because the later chapters assume you know what Vega replaces.

### 2.1 Classical maps are sparse 3D point clouds built by matching local features: precise and readable, but slow to build and bulky to store

Figure 2.1: Adding images grows a sparse map, but a query from behind finds nothing to match. Illustrative top view. Slide the image count to see points, pairs and bytes grow, then look from behind the building.

Concept: SfM point-cloud maps

**Structure from Motion (SfM)** recovers camera poses and a sparse 3D point cloud from overlapping images. The pipeline detects **local features** (keypoints with descriptors) in every image, matches them across pairs, verifies matches with epipolar geometry and RANSAC, then grows a model incrementally. Each new image is registered with PnP against points already triangulated, new points are triangulated, and **bundle adjustment** jointly refines all poses and points by minimizing reprojection error. COLMAP is the standard open-source implementation. Features moved from hand-crafted SIFT to learned **SuperPoint**, a fully convolutional network that finds keypoints and descriptors in one pass over a full-size image and was trained self-supervised with Homographic Adaptation. Matching moved to learned matchers: **LightGlue** predicts correspondences between two feature sets and runs faster on easy pairs. The **hloc** toolbox glues the pieces together: extract features, choose covisible pairs by retrieval, match, triangulate with COLMAP to build the reference map, then for each query retrieve, match and run PnP. The map is a set of 3D points with descriptors, often plus the images. A human can look at it.

**Why it matters.** Vega's own announcement defines itself against this baseline, so you need to know exactly what it replaces. A rebuild would also likely lean on SfM for ground-truth poses when training and scoring a learned map, and would need to explain where a point-cloud map breaks: cost, size, and queries that share no visible points with the mapping images.

**Example.** The ACE paper tabulates what classical maps cost on 7-Scenes, using estimates it asks readers to treat with a grain of salt. The feature-matching group is listed at about 1.5 hours of mapping. Map sizes are about 200 MB for a SIFT-based method and about 2 GB for hLoc with SuperPoint and SuperGlue; on Cambridge Landmarks hLoc is listed at about 800 MB. ACE, the learned alternative, is listed at 5 minutes and 4 MB. Accuracy is not the problem: hLoc reaches 95.7 percent of 7-Scenes queries within 5 cm and 5 degrees against SfM ground truth. The costs are build time, bytes, and the need for shared visible points between map and query.

**What we know about Vega**

- [Niantic says] Classical visual maps are sparse 3D point clouds, interpretable by humans to some extent but expensive to compute and bulky to store, and approaches built on them struggle when the viewpoint changes too much.
- [Niantic says] Its earlier Visual Positioning System builds classical structure-from-motion maps and, alongside them, a neural map for each place (Large Geospatial Model post, 2024).
- [Inferred] A rebuild would likely still run SfM offline for ground-truth poses and as a comparison baseline, because a trusted pose source has to exist before any learned map can be trained or scored.

**How a team builds it.** Do not match all pairs. Exhaustive matching grows as N(N-1)/2: 1,000 images give 499,500 pairs, and Niantic's half-million-image district would give about 125 billion. Teams pick pairs from capture order, GPS proximity, known poses or retrieval shortlists, as hloc's pair scripts do. Check every model with numbers: fraction of images registered, mean track length, mean reprojection error, triangulation angle. Repetitive facades and symmetric buildings can fold a model onto itself with a low reprojection error, so also compare against a GPS or VIO trajectory. Bundle adjustment memory is the usual wall at scale; split big sites into submaps and merge them.

**Stand-out fact.** COLMAP's own page shows a sparse model of central Rome built from 21,000 photos by its SfM pipeline.

**Common trap.** Believing a better matcher fixes classical localization. Better features and matchers raise inlier counts when views overlap, but a point-cloud map can only localize a query that sees some of the same points. Stand behind a building that was mapped only from the front and nothing is co-visible, however good the matcher is.

**Going deeper.** Three design choices set the cost. First, incremental versus global SfM: COLMAP's incremental pipeline repeats triangulation, registration and bundle adjustment, and its page also lists a global pipeline, GLOMAP. Second, what the map stores. A localization map needs 3D points and descriptors, not necessarily the images, which is why the ACE table's hLoc sizes run from hundreds of megabytes to gigabytes depending on what is kept. Third, which ground truth you trust. In the ACE paper 7-Scenes has two sets of reference poses. Against SfM poses hLoc scores 95.7 percent and ACE 97.1 percent at 5 cm and 5 degrees. Against poses from a depth-based SLAM system the same methods fall to 76.8 and 80.8 percent. A swing of 16 to 19 points from the choice of reference means agreement with SfM labels may partly reflect shared error rather than true accuracy. For a rebuild this matters twice: training labels and test labels carry the error budget of whatever produced them, and an SfM-based system will look best on SfM-labeled benchmarks. Chapter 3 covers pseudo ground truth and Chapter 8 covers how to read benchmark tables with this in mind.

**Notes to keep**

- Features, matches, triangulation, bundle adjustment
- Map equals sparse points plus descriptors
- Cost: hours and hundreds of MB
- Fails without co-visible points

**Terms**

- **Structure from Motion:** Recovering camera poses and sparse 3D points from overlapping images.
- **Bundle adjustment:** Joint refinement of poses and points that minimizes reprojection error.
- **Local feature:** A keypoint with a descriptor that can be matched between images.
- **hloc:** A toolbox for hierarchical localization: features, retrieval, matching, SfM and PnP.

**Check yourself**

**Why can a better matcher not localize a query taken from behind a building that was mapped only from the front?**

A. Matchers only work on images from the same camera.
B. A point-cloud map has no points visible from the new side, so there is nothing to match.
C. Matchers cannot run on images larger than the mapping images.

**Answer:** A point-cloud map has no points visible from the new side, so there is nothing to match.

Localization with a point-cloud map needs 2D-3D correspondences. If the query sees none of the mapped points, no matcher can create them; the fix has to come from understanding of the scene, not sharper matching.

**Interview question:** Walk me through how a classical visual localization map is built and what it costs.

**What a strong answer contains:** A strong answer lists the stages in order: feature extraction, pair selection (retrieval or covisibility, not all pairs), matching with geometric verification, incremental or global SfM with triangulation, bundle adjustment. It then gives costs: hours of mapping and hundreds of megabytes to gigabytes of storage in the ACE paper's estimates, versus 5 minutes and 4 MB for ACE. It names the failure that matters for Vega: queries from viewpoints with no co-visible points. It adds that SfM poses also serve as ground truth, with the caveat that benchmark scores depend on which reference poses are used.

Sources: [COLMAP · Structure-from-Motion and Multi-View Stereo](https://colmap.github.io/); [DeTone et al. · SuperPoint: Self-Supervised Interest Point Detection and Description](https://arxiv.org/abs/1712.07629); [Lindenberger et al. · LightGlue: Local Feature Matching at Light Speed](https://arxiv.org/abs/2306.13643); [cvg/Hierarchical-Localization (hloc) README](https://github.com/cvg/Hierarchical-Localization); [Brachmann et al. · Accelerated Coordinate Encoding: Learning to Relocalize in Minutes using RGB and Poses](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Large Geospatial Model (Nov 2024)](https://www.nianticspatial.com/blog/largegeospatialmodel)

### 2.2 Retrieval shortlists mapping images with one global descriptor per image, then matching and PnP do the precise work

Figure 2.2: Retrieval shortlists images, and the shortlist caps everything after it. Illustrative. Each point is one image's global descriptor. Change k and the query to see when the true place makes the shortlist.

Concept: Global descriptors and retrieval

**Image retrieval**, also called visual place recognition, maps every image to one **global descriptor**, a single vector, so that images of the same place sit close together. Localization becomes a two-stage hierarchy: find the top-k mapping images by nearest-neighbor search, match local features only against those, and solve for pose. This coarse-to-fine design, known from HF-Net and hloc, avoids matching against the whole map. **NetVLAD** made the aggregation layer learnable and trained it on Street View images of the same places over time. **AnyLoc** showed that off-the-shelf self-supervised features with unsupervised aggregation work across urban, indoor, aerial and underwater scenes without retraining. **SALAD** recasts NetVLAD's soft assignment as optimal transport, with a dustbin that drops uninformative features, on a fine-tuned DINOv2 backbone. **MegaLoc** combines existing methods, training techniques and datasets into one model aimed at place recognition, landmark retrieval and visual localization alike. Retrieval answers fast, but it only finds images that look similar. It has no geometry, so it can return a wrong place that looks alike and miss a right place seen from far away.

**Why it matters.** Retrieval is what Niantic compared Vega's coarse localization against, and it is the stage FastForward-style systems still depend on. It is also the clearest place to see the cost of keeping images: the corpus must stay available for every query. A rebuild needs retrieval both as a baseline to beat and as a possible fallback.

**Example.** hloc's README lists the retrieval depth used for each result: SuperPoint with SuperGlue uses NetVLAD top 50 on Aachen and top 40 on InLoc, while the cheaper nearest-neighbor matcher uses top 30 and top 20. The shortlist length k is a knob between recall and cost, since every extra mapping image is one more matching job per query. Memory is the other bill. Illustrative: 500,000 mapping images with a 1,024-dimension float16 global descriptor each need about 1 GB for descriptors alone (500,000 x 1,024 x 2 bytes), before storing a single image or local feature.

**What we know about Vega**

- [Niantic says] The other fast mapping methods in its comparison are built on image retrieval: a shortlist is made on the fly from the complete corpus of mapping images, which must be kept in memory. Vega compiles a neural map once and the mapping images are no longer needed.
- [Niantic says] In a coarse-to-fine test it compared Vega's coarse localization with MegaLoc and found Vega more likely to return a correct approximate position.
- [Inferred] A rebuild would keep a MegaLoc-class retriever as a baseline for coarse localization and perhaps as a fallback where no neural map exists. Niantic does not say how Vega's coarse level is built.

**How a team builds it.** Build the index once per map version: encode every mapping image in GPU batches, L2-normalize, store a float16 matrix, and search by brute-force matrix multiply up to a few million vectors, with an approximate index beyond that. Measure recall@k of the correct place at k = 1, 5 and 20 on held-out time gaps such as night versus day and years apart, because the shortlist caps everything after it. Add geometric verification so a similar but wrong place is rejected for low inliers. Diversify the shortlist so ten near-duplicate frames of one wall do not crowd out a second viewpoint. Log the solver's inlier count per query: it is the cheapest failure signal.

**Sketch in code**

```python
import torch, torch.nn.functional as F, cv2

def build_index(mapping_images, encoder):
    # one L2-normalised global descriptor per mapping image: (N, D)
    return torch.stack([F.normalize(encoder(im), dim=0) for im in mapping_images])

def localize(query, index, db, encoder, extractor, matcher, K, k=20, min_inliers=12):
    q = F.normalize(encoder(query), dim=0)
    top = (index @ q).topk(k).indices                 # cosine similarity -> shortlist of k images
    kq = extractor(query)                             # query keypoints xy (M, 2) + descriptors
    pts2d, pts3d = [], []
    for i in top.tolist():
        pairs = matcher(kq, db[i].feats)              # (P, 2) indices into query / db keypoints
        pairs = pairs[db[i].has_xyz[pairs[:, 1]]]     # keep matches whose db keypoint has a 3D point
        pts2d.append(kq.xy[pairs[:, 0]])
        pts3d.append(db[i].xyz[pairs[:, 1]])          # SfM points in the map frame
    ok, rvec, tvec, inliers = cv2.solvePnPRansac(
        torch.cat(pts3d).double().numpy(), torch.cat(pts2d).double().numpy(), K, None,
        reprojectionError=8.0, iterationsCount=1000)
    if not ok or inliers is None or len(inliers) < min_inliers:
        return None                                   # report failure instead of guessing
    return rvec, tvec
```

**Common trap.** Treating retrieval as localization. Retrieval returns a similar mapping image, whose pose is only as precise as the spacing of the mapping views. Precision comes from the matching and PnP that follow, and recall is capped by retrieval: if the right mapping image is not in the top k, no matcher can recover.

**Going deeper.** Retrieval research moved along three axes. Aggregation: from NetVLAD's soft assignment to SALAD's optimal-transport assignment with a dustbin. Backbone: from CNNs to self-supervised vision transformers, where AnyLoc shows frozen general-purpose features already generalize across environments and SALAD fine-tunes DINOv2. Training data: MegaLoc's contribution is mixing datasets and objectives so one model serves several tasks, and its abstract reports a new state of the art for visual localization on the LaMAR datasets by swapping in its retrieval alone. The lesson is that coarse place recognition improved mostly through pretraining and data mixing, not new geometry. Cost structure matters too. The FastForward paper reports computing a retrieval index for the Cambridge scenes in 30 seconds, so retrieval is cheap to build, yet every query touches stored images. Retrieval-based maps therefore trade low build cost for storage and per-query cost, whereas a compiled map pays once. The same paper estimates that ACE overtakes FastForward after about 600 relocalizations of one scene. Privacy also differs: a retrieval map keeps the original photos, which Niantic says a Vega map does not need.

**Notes to keep**

- One vector per image, nearest neighbor
- Top-k shortlist caps final recall
- Keeps all mapping images in memory
- Precision still comes from geometry

**Terms**

- **Global descriptor:** One fixed-size vector that summarizes a whole image for place matching.
- **Visual place recognition:** Finding the place an image shows by retrieving similar database images.
- **Recall@k:** Share of queries whose correct place appears in the top k results.
- **Hierarchical localization:** Coarse retrieval first, fine matching and pose solving second.

**Check yourself**

**A query's correct mapping image is not in the retrieval top-k. What happens to the final pose?**

A. The matcher finds it anyway because it searches the whole map.
B. Localization fails or is wrong, because matching and PnP only see the shortlist.
C. PnP corrects the retrieval error by running more RANSAC iterations.

**Answer:** Localization fails or is wrong, because matching and PnP only see the shortlist.

In a retrieve-then-match pipeline the matcher only sees the shortlisted images. If none shows the query's surroundings there are no valid correspondences, so recall at retrieval is a ceiling on the whole system.

**Interview question:** Why is retrieval a poor fit for a very large, frequently updated map, and what does a compiled map change?

**What a strong answer contains:** A strong answer says retrieval keeps every mapping image (or its features) available at query time, so storage and memory grow with image count, and a shortlist is searched per query. It caps recall: the right image must be in the top k. It also keeps raw photos around, which raises privacy questions. A compiled map such as Niantic describes pays one build cost, stores only what is needed, and drops the images. Mention that retrieval is still the baseline to beat, and quote the Niantic comparison with MegaLoc for coarse localization.

Sources: [Arandjelovic et al. · NetVLAD: CNN architecture for weakly supervised place recognition](https://arxiv.org/abs/1511.07247); [Keetha et al. · AnyLoc: Towards Universal Visual Place Recognition](https://arxiv.org/abs/2308.00688); [Izquierdo and Civera · Optimal Transport Aggregation for Visual Place Recognition (SALAD)](https://arxiv.org/abs/2311.15937); [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237); [cvg/Hierarchical-Localization (hloc) README](https://github.com/cvg/Hierarchical-Localization); [Sarlin et al. · From Coarse to Fine: Robust Hierarchical Localization at Large Scale](https://arxiv.org/abs/1812.03506); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features: Feed-Forward Camera Localization from a Collection of Image Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization)

### 2.3 Absolute pose regression looks elegant, but it behaves like image retrieval and does not generalize to new views

Figure 2.3: Pose regression interpolates between training views. Illustrative toy regressor. Outputs stay near training poses, so error grows with the distance from them.

Concept: Absolute pose regression

**Predict first.**

**Sattler et al. (CVPR 2019) tested what pose regression networks actually learn. Which classical method do they behave most like?**

A. Triangulating 3D points from feature matches
B. Image retrieval that returns the pose of a similar training image
C. Bundle adjustment over all mapping images

**Answer:** Image retrieval that returns the pose of a similar training image

Their theoretical model and experiments show pose regression is closer to pose approximation via image retrieval than to accurate estimation from 3D structure. Current approaches did not consistently beat a handcrafted retrieval baseline.

**Absolute pose regression (APR)** trains a network to map an image directly to a camera pose: a position vector and an orientation, usually a quaternion, in the map's coordinate frame. **PoseNet** (2015) was the first widely known version: a 23-layer convolutional network, using transfer learning from large-scale classification data, trained on images with known poses. At query time there is one forward pass, with no matching and no solver, and the map is the weights. The appeal is speed and tiny storage: the PoseNet abstract reports 5 ms per frame. The catch is what the network learns. It must memorize a function from appearance to pose for one scene. In 2019 Sattler, Zhou, Pollefeys and Leal-Taixe built a theoretical model of pose regression and showed it is closer to **image retrieval**, which approximates the pose of a similar training image, than to geometric pose estimation. Later variants such as PoseNet17 and MS-Transformer improved results, but the structural issue remains: no explicit geometry links a new view to the map.

**Why it matters.** APR is the clean end-to-end baseline an interviewer has in mind when asking why a system predicts something richer than a pose. Knowing precisely why it fails, by interpolating between training views with no geometric constraint and no confidence, motivates predicting correspondences or scene coordinates and letting a solver recover the pose.

**Example.** PoseNet's abstract reports about 2 m and 6 degrees on large outdoor scenes and 0.5 m and 10 degrees indoors, at 5 ms per frame. The ACE paper's Cambridge Landmarks table lists a PoseNet variant, PoseNet17, with median errors averaging 267 cm and 3.0 degrees over five scenes, 4 to 24 hours of training and 50 MB of weights, while ACE averages 25 cm and 0.4 degrees with 5 minutes of training and 4 MB. On the Court scene PoseNet17 is at 683 cm. Averaged over the five scenes that is roughly ten times worse in position, with the training cost of a day against minutes.

**What we know about Vega**

- [Published research] Sattler et al. (CVPR 2019): pose regression is closer to pose approximation via image retrieval than to accurate estimation via 3D structure, and current approaches did not consistently outperform a handcrafted retrieval baseline.
- [Niantic says] In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure.
- [Inferred] A bare regressor always emits a pose and has no natural way to say it does not know. A design that predicts correspondences and runs a robust solver gets a confidence signal from the inlier count, which fits Niantic's failure reporting. Niantic does not say how Vega computes it.

**How a team builds it.** Teams use APR mostly as a diagnostic. Train it on one scene, then bin test queries by distance to the nearest mapping image: error grows with that distance, which exposes the interpolation behavior. Run nearest-neighbor retrieval of the best mapping image on the same bins; if the regressor barely beats it, the network has not learned geometry. Keep both as a regression test. Watch for leakage: consecutive video frames make train and test near duplicates. Log rotation and translation error separately, and report the median and a tail percentile, because APR's mean is dominated by catastrophic outliers.

**Common trap.** Believing end-to-end must beat a pipeline because it has no hand-built parts. For pose regression the evidence points the other way: networks that map pixels directly to poses learn to interpolate between training views, while explicit 2D-3D correspondences plus a robust solver impose geometry that also holds for new views.

**Going deeper.** Why does regression behave like retrieval? A network that regresses pose from a single image can only use what is in its weights. For a new view it effectively finds training images that look similar and blends their poses. Between training views the learned function is smooth, so error rises with distance from the training poses, and far away it has no constraint at all. Sattler et al. turn this into a model that predicts failure cases and confirm the predictions experimentally. Two further limits matter for Vega's design. First, per-scene training: the 4 to 24 hours for PoseNet17 in the ACE table is map-building cost, which ACE cut to minutes by changing what the network outputs. Second, there is no explicit confidence, so the network always answers. The structural alternatives keep geometry outside the weights. Relative pose regression predicts the pose between the query and a mapping image, so the network sees two images and can generalize across scenes, as Reloc3r does later in this chapter. Scene coordinate regression predicts a 3D point per pixel and leaves the pose to a solver, which is the next lesson. APR can still suit a budget of a few milliseconds where approximate position is enough, but it is not the route to centimeter accuracy under viewpoint change.

**Notes to keep**

- Image in, pose out, one pass
- Behaves like retrieval, not geometry
- No confidence, always answers
- Per-scene training, hours

**Terms**

- **Absolute pose regression:** A network that outputs a camera pose in the map frame directly from an image.
- **PoseNet:** The first widely known CNN for 6-DoF pose regression from one image.
- **Pose approximation:** Reporting the pose of a similar known image instead of computing the query's own pose.

**Check yourself**

**Why does a pose-regression network struggle with a query far from every training view?**

A. Its weights map appearance to pose with no geometry tying a new view to the map, so it can only interpolate.
B. Its input resolution is too low to see distant views.
C. It cannot run on a GPU at query time.

**Answer:** Its weights map appearance to pose with no geometry tying a new view to the map, so it can only interpolate.

Nothing in the network enforces projective geometry. Between and beyond the training views its output is a smooth guess from similar-looking training images, which is why error grows with distance from them.

**Interview question:** Why not just regress the pose end to end?

**What a strong answer contains:** A strong answer cites Sattler et al.: pose regression behaves like image retrieval and did not consistently beat a handcrafted retrieval baseline. It gives the mechanism: the network memorizes appearance-to-pose for one scene and interpolates, with no geometric constraint for new views and no confidence output. It quotes numbers from the ACE paper, such as PoseNet17 averaging 267 cm on Cambridge against ACE's 25 cm. It then names what to do instead: predict correspondences or scene coordinates and let PnP-RANSAC enforce geometry and provide an abstention signal.

Sources: [Kendall et al. · PoseNet: A Convolutional Network for Real-Time 6-DOF Camera Relocalization](https://arxiv.org/abs/1505.07427); [Sattler et al. · Understanding the Limitations of CNN-based Absolute Camera Pose Regression (CVPR 2019)](https://arxiv.org/abs/1903.07504); [Brachmann et al. · Accelerated Coordinate Encoding: Learning to Relocalize in Minutes using RGB and Poses](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization)

### 2.4 Scene coordinate regression makes a per-scene network the map, and ACE cut its training from hours to minutes

Figure 2.4: Scene coordinates turn the network into a map, and ACE trains it in minutes. Illustrative scene. Color encodes the predicted XYZ, and wrong predictions are marked with a cross as well as a color.

Concept: Scene coordinate regression and ACE

**Predict first.**

**How long does ACE take to train a map of a 7-Scenes scene on a single GPU, according to the ACE paper?**

A. About 5 seconds
B. About 5 minutes
C. About 15 hours

**Answer:** About 5 minutes

ACE's table lists 5 minutes of mapping and a 4 MB map; DSAC* needs 15 hours. The headline is up to 300 times faster mapping than state-of-the-art scene coordinate regression at similar accuracy.

**Scene coordinate regression (SCR)** trains a network to predict, for each pixel or patch of an image, its 3D coordinate in the map frame. The 2D-3D pairs go to PnP inside RANSAC to get the pose, so geometry stays outside the network. **DSAC*** trains end to end through a differentiable RANSAC, needs only RGB images and ground-truth poses in the minimal case, and takes hours. **ACE** (Accelerated Coordinate Encoding, Niantic, 2023) splits the network. A **scene-agnostic backbone**, pretrained once, turns patches into feature vectors. A **scene-specific head**, a small MLP, maps features to 3D. Because the head is tiny, ACE runs every mapping image through the frozen backbone once, fills a buffer with millions of features, and trains the head on random batches spanning thousands of viewpoints. In place of the slow end-to-end solver it uses a reprojection loss whose inlier threshold tightens during training, a curriculum. **ACE0** removes the pose requirement: start from one image, train, relocalize more images, retrain, repeat. **GLACE** adds global encodings and co-visibility so a single small network scales to large scenes.

**Why it matters.** ACE is the paper Niantic names as Vega's conceptual ancestor. It makes the same promise, a compact learned map that needs no images at query time, but trains per scene. If you can explain what ACE's head, buffer and loss do and where it breaks, you can explain what Vega had to change: amortize that per-scene training into one foundation model.

**Example.** Numbers from the ACE paper: mapping a 7-Scenes scene takes 5 minutes and yields a 4 MB map, where DSAC* full needs 15 hours and 28 MB. ACE trains in 291 s on a V100 and 327 s on a T4, only about 10 percent slower, because only a small head trains. The buffer holds 8 million features, built in 1 minute; 4 minutes of training make 16 passes at batch size 5,120. On 7-Scenes ACE reaches 97.1 percent of queries within 5 cm and 5 degrees. The ACE0 paper poses 10,000 images in roughly one hour on one GPU. FastForward's paper lists GLACE at 25 minutes of training on Wayspots against ACE's 5, with a 9 MB map.

**What we know about Vega**

- [Niantic says] ACE is the conceptual ancestor of Vega's neural map. Where ACE created neural maps in minutes, Vega needs seconds; where ACE struggled with large viewpoint changes, Vega solves even the most extreme cases.
- [Niantic says] ACE was trained for one scene using only that scene's data, so it could not handle what the mapping data did not show. If the data lacked night images, ACE would likely fail on night queries. Vega is a foundation model trained across hundreds of thousands of places.
- [Inferred] A rebuild would use ACE and ACE0 as baselines and perhaps as data tools: per-scene maps and ACE0's unposed poses could label places for a foundation model. Niantic does not say whether Vega's training does this.

**How a team builds it.** To reproduce ACE-style mapping, freeze the backbone, run all mapping images once with strong augmentation, and store features, pixel coordinates, poses and intrinsics in one flat GPU buffer; then loop on random indices. Track buffer size, batch size, the threshold schedule from 50 px down to 1 px, the learning-rate schedule and head width. Evaluate on held-out queries at (5 cm, 5 degrees) and (25 cm, 2 degrees). Expect failures in scenes with little parallax, where reprojection loss cannot fix depth, in symmetric scenes, and for queries outside the mapped views. Keep the loop short enough to rerun on every capture.

**Sketch in code**

```python
# ACE-style head training. Backbone is frozen and scene-agnostic; the head is the map.
feats, pix, pose_inv, K, dummy = fill_buffer(backbone, mapping_images, mapping_poses, n=8_000_000)  # ~1 min
head = MLP(in_dim=512, width=512, out_dim=3).cuda()
opt = torch.optim.AdamW(head.parameters(), lr=3e-3)             # paper range: 5e-4 to 5e-3
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-3, total_steps=steps)

for step in range(steps):
    t = step / steps                                            # training progress in [0, 1)
    tau = math.sqrt(1 - t * t) * TAU_MAX + TAU_MIN              # circular curriculum, loose to strict
    idx = torch.randint(len(feats), (5120,))                    # one batch spans thousands of views
    y = head(feats[idx])                                        # predicted scene coordinates (B, 3)
    cam = (pose_inv[idx] @ to_homogeneous(y)[..., None])[:, :3, 0]  # map frame -> camera frame
    uvw = (K[idx] @ cam[..., None])[..., 0]
    uv = uvw[:, :2] / uvw[:, 2:].clamp(min=1e-3)                # pinhole projection
    err = (uv - pix[idx]).norm(dim=1)                           # reprojection error in pixels
    valid = (cam[:, 2] > 0.1) & (cam[:, 2] < 1000) & (err < 1000)
    loss_ok = tau * torch.tanh(err / tau)                       # soft clamp: far outliers stop pulling
    loss_bad = (y - dummy[idx]).norm(dim=1)                     # invalid: pull toward a dummy 10 m depth
    loss = torch.where(valid, loss_ok, loss_bad).mean()
    opt.zero_grad(); loss.backward(); opt.step(); sched.step()
```

**Stand-out fact.** The ACE paper reports mapping in about 5 minutes with a 4 MB map and describes it as up to 300 times faster than state-of-the-art scene coordinate regression, at accuracy on par.

**Common trap.** Thinking the network learns the whole world. An SCR head learns one scene: it is invariant to appearance only for the views and conditions in its mapping data. Query from behind a building, or at night when mapping was by day, and the regressed coordinates are unconstrained, which is the failure Niantic says ACE had.

**Going deeper.** Four ideas to carry out of ACE. First, splitting backbone and head moves nearly all compute into a one-time pretraining, so mapping is cheap. Second, an MLP head sees individual patches rather than whole images, so one batch can cover thousands of viewpoints; that decorrelation, not network size, gives stable fast convergence. Third, the reprojection loss needs no depth or 3D model, so any posed RGB collection works, and the curriculum replaces differentiable RANSAC. Fourth, map size is set by the head: 4 MB as the standard, and a four-head ensemble called Poker at 16 MB and 20 minutes that improves Cambridge results. ACE0 shows the same relocalizer can replace SfM: seed image at the identity pose, a depth estimate to initialize, then iterate registration and retraining. It tries 5 random seed images and keeps the one that relocalizes the most of 1,000 other images. GLACE targets the large-scene problem: the network must be invariant to the same landmark across views yet separate similar-looking places, so it adds pretrained global features and co-visibility, and reports 17 percent lower median position error than Poker on Cambridge with a single model. All of these still train one network per scene, so coverage of places and conditions is bounded by that scene's data. That bound is the room a foundation model has to improve on.

**Notes to keep**

- Network predicts a 3D point per pixel
- Frozen backbone plus tiny per-scene head
- Reprojection loss, threshold tightens over time
- ACE0 builds the map without poses

**Terms**

- **Scene coordinates:** Per-pixel 3D positions in the map frame, predicted by a network.
- **ACE:** Niantic's method: frozen backbone plus a per-scene MLP head, trained in minutes.
- **ACE0:** ACE extended to build maps and camera poses from unposed images.
- **Reprojection loss:** Pixel distance between a predicted 3D point projected into the image and its true pixel.

**Check yourself**

**Why can ACE train its head in minutes when DSAC* needs hours?**

A. It freezes a pretrained backbone, trains only a small MLP head on a buffer of features, and uses a reprojection loss with a curriculum instead of end-to-end RANSAC.
B. It uses a much larger network that converges in fewer iterations.
C. It requires depth maps and a 3D model as supervision.

**Answer:** It freezes a pretrained backbone, trains only a small MLP head on a buffer of features, and uses a reprojection loss with a curriculum instead of end-to-end RANSAC.

ACE's speed comes from what trains (a small head), how batches are built (thousands of viewpoints from a feature buffer) and the loss. It needs no depth or 3D model.

**Interview question:** Explain ACE and why Niantic calls it the ancestor of Vega's neural map.

**What a strong answer contains:** A strong answer describes the split: scene-agnostic backbone, scene-specific MLP head predicting 3D scene coordinates, PnP-RANSAC at query time. It gives the numbers: 5 minutes and 4 MB per scene, versus hours for DSAC*. It explains the training trick: a feature buffer with batches across thousands of views and a reprojection loss with a tightening threshold. It then states the limit Niantic names: one scene, only that scene's data, no night or unseen viewpoints, minutes not seconds. Vega keeps the idea of a compact learned map and amortizes training into a foundation model.

Sources: [Brachmann and Rother · Visual Camera Re-Localization from RGB and RGB-D Images Using DSAC (DSAC*)](https://arxiv.org/abs/2002.12324); [Brachmann et al. · Accelerated Coordinate Encoding: Learning to Relocalize in Minutes using RGB and Poses](https://arxiv.org/abs/2305.14059); [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ACE0)](https://arxiv.org/abs/2404.14351); [Wang et al. · GLACE: Global Local Accelerated Coordinate Encoding](https://arxiv.org/abs/2406.04340); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features: Feed-Forward Camera Localization from a Collection of Image Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization)

### 2.5 Feed-forward 3D models replace per-scene optimization with one pass of a pretrained network

Figure 2.5: Feed-forward models read geometry from images in one pass. Illustrative top view. Two images give two pointmaps in the first camera's frame; confidence values are teaching numbers.

Concept: Feed-forward 3D reconstruction

A **feed-forward** model reconstructs geometry in a single network pass, with no per-scene optimization. **DUSt3R** takes two images and regresses a **pointmap** for each: a 3D point for every pixel, both maps expressed in the first camera's frame. It needs no camera calibration or poses, and intrinsics, relative pose and pixel matches can be read out of the pointmaps. For more than two images it aligns the pairwise pointmaps in a common frame with a global alignment step over a graph of image pairs. **MASt3R** adds a head that outputs dense local features trained with a matching loss, plus a fast reciprocal matching scheme, to get accurate matches while keeping DUSt3R's robustness to extreme viewpoint change. **VGGT** moves from pairs to many views: one transformer infers camera parameters, point maps, depth maps and 3D tracks from one, a few or hundreds of views, without post-processing optimization. **MapAnything** accepts images plus optional intrinsics, poses or depth and regresses metric geometry and cameras, including camera localization. The trade is a fixed pretrained model and no scene-specific training, against limits on memory and quality as the image count grows.

**Why it matters.** These models are the nearest published cousins of what Vega describes: a pretrained network that works out geometry without per-scene training. They are also plausible teachers and baselines for a rebuild. You need to know what they provide (unposed, uncalibrated, viewpoint robust) and what they do not provide: a compact, reusable map.

**Example.** The MASt3R paper reports on the Map-free test set more than 93 percent VCRE AUC, about 30 points above the second best published method, LoFTR plus KBR at 63.4 percent, and a median translation error of 36 cm against about 2 m for earlier state of the art. It also keeps at most k = 3,000 reciprocal matches, which speeds matching by a factor of 64 while improving results. VGGT's abstract says it reconstructs images in under one second. Niantic's Vega post says feed-forward models had been limited to a handful of low-resolution images, and that on its HorizonGS benchmark no other feed-forward method finished: all ran out of memory.

**What we know about Vega**

- [Niantic says] Vega's reconstruction half is feed-forward: it predicts a scene in a single pass, and its compute cost scales with the size and detail of the place, not the number of images. Its depth estimation builds on seven years of research.
- [Niantic says] Earlier feed-forward models were limited to a handful of low-resolution images; on its large-scale benchmark no other feed-forward method successfully ran, because all ran out of memory.
- [Inferred] A rebuild would likely start from or distill a DUSt3R or VGGT class model instead of learning geometry from scratch, as FastForward's authors do with DUSt3R weights. Niantic does not publish Vega's architecture or initialization.

**How a team builds it.** In practice you serve these models as a batch service: fixed input resolution (these models work with images of about 512 pixels), a cap on images per forward pass, and chunking for larger sets. For a pairwise model, N images imply up to N(N-1)/2 pairs, so choose pairs by retrieval or covisibility, as SfM does. Always check output against SfM or LiDAR on your own data: pointmaps are smooth and can be confidently wrong on glass, sky and repeated structure, so filter with the model's confidence maps. Metric scale depends on training data, so measure scale error separately from shape error.

**Common trap.** Assuming a pointmap model is a map. It reconstructs the images you give it. Without the images, or some compiled form of them, at query time there is nothing to localize against, and its memory and compute grow with the image count, which is the part Niantic says Vega changed.

**Going deeper.** Per-scene optimization, from SfM and bundle adjustment to ACE and Gaussian splatting, fits parameters to one scene at map time. Feed-forward models move that fitting into training: the weights absorb priors from many scenes, so a new scene costs one forward pass. DUSt3R's training drew on 8.5 million image pairs, which shows the data appetite. The cost shows up elsewhere. Pairwise models need a global alignment optimization to combine many views, which is why later models such as VGGT process many views in one pass. Dense matching is quadratic, which MASt3R's reciprocal scheme with subsampling addresses. Memory grows with the number of tokens, which is the limit Niantic points to when it says other feed-forward methods ran out of memory at scale. For localization specifically, DUSt3R-family models give robustness to extreme viewpoints because they reason about 3D rather than 2D appearance, and FastForward reuses DUSt3R's encoder and decoder weights for localization. The open design question for a rebuild is how to keep that robustness while storing something much smaller than the images, which is the step from these models to a neural map.

**Notes to keep**

- Pointmap: a 3D point per pixel
- No calibration or poses needed
- One pass instead of scene optimization
- Memory grows with image count

**Terms**

- **Pointmap:** A per-pixel 3D point image, in a shared coordinate frame.
- **Feed-forward:** Predicting the result in one network pass, without per-scene optimization.
- **VCRE:** Reprojection error of virtual objects, used by the Map-free benchmark.
- **Global alignment:** Optimizing pairwise predictions into one consistent frame.

**Check yourself**

**What does a DUSt3R pointmap give for each pixel?**

A. A 3D point in a shared frame, without needing calibration or poses as input.
B. A 2D keypoint descriptor only.
C. A global descriptor of the whole image.

**Answer:** A 3D point in a shared frame, without needing calibration or poses as input.

DUSt3R regresses a 3D point per pixel for both images of a pair, in the first camera's frame. Calibration, relative pose and matches can be derived from those maps.

**Interview question:** How are DUSt3R, MASt3R and VGGT relevant to rebuilding a localization world model?

**What a strong answer contains:** A strong answer says they show geometry can be predicted feed-forward with no calibration or poses, and are robust to extreme viewpoints; MASt3R topped Map-free by about 30 VCRE AUC points at the time of its paper. They are plausible initializers and teachers. But they reconstruct the images supplied, so memory and compute grow with image count and they provide no compact stored map. The step beyond them is compiling mapping images into a small representation the model can query later, which Niantic says Vega does.

Sources: [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132); [Leroy et al. · Grounding Image Matching in 3D with MASt3R](https://arxiv.org/abs/2406.09756); [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651); [Keetha et al. · MapAnything: Universal Feed-Forward Metric 3D Reconstruction](https://arxiv.org/abs/2509.13414); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features: Feed-Forward Camera Localization from a Collection of Image Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Niantic Spatial · Introducing Vega (Dec 2026)](https://www.nianticspatial.com/blog/vega)

### 2.6 Scene-agnostic localizers pretrain on many places so a new map needs no training; FastForward fixes the map budget

Figure 2.6: Scene-agnostic localizers need no per scene training, but metric scale still has to come from somewhere. Illustrative top view. Slide the scale error and the query distance to see how scale turns into meters of error.

Concept: Map-free benchmark, Reloc3r and FastForward

A **scene-agnostic** localizer is trained once on many scenes and applied to a new place with no per-scene training. The **Map-free relocalization** benchmark (Niantic, ECCV 2022) pushed this to the extreme: 655 places collected worldwide, each with one reference image and dozens of query images with metric poses, some with little or no visual overlap. Methods must output metric scale and a trustworthy confidence, and the metric is **VCRE**, the reprojection error of virtual objects. The baselines were two families: relative pose regression, and feature matching with single-image depth. **Reloc3r** (CVPR 2025) is a relative pose regression network trained on about eight million posed image pairs, plus a minimal motion-averaging step that turns relative poses to several mapping images into an absolute pose. **FastForward** (Niantic, ICLR 2026) adds a real map. It samples a fixed number N of features from the mapping images, adds to each a ray embedding encoding the position and viewing direction of its camera, and a transformer decoder with cross-attention to the query predicts the query's 3D coordinates in one forward pass; PnP gives the pose. Because N is fixed, query time and GPU memory stay roughly constant as mapping images are added.

**Why it matters.** FastForward is the closest published statement of Vega's central bet: replace per-scene training with a pretrained network that takes the map as input. It shows what such a design needs, a ray embedding, a fixed feature budget and scale normalization, and what it still lacks relative to Vega: a compact stored map that does not depend on keeping images.

**Example.** From the FastForward paper: on Wayspots, ACE needs 5 minutes and GLACE 25 minutes to train their scene networks, while FastForward prepares maps in seconds, sampling N = 3,000 mapping features, which the paper puts at 20 percent of the features in its map representation. All unseen-scene baselines share a top-20 retrieval whose index takes 3 seconds in that setup. The project page uses 20 mapping images for outdoor scenes and 10 for indoor, sampling 20 percent of each image's features. The paper estimates ACE's cheaper queries overtake FastForward after about 600 relocalizations of one scene. Storage differs too: 4 MB for ACE and 9 MB for GLACE, while unseen-scene methods store images and global descriptors.

**What we know about Vega**

- [Niantic says] Vega ranks first on the Map-free leaderboard with 0.29 m, ahead of MASt3R (Ess.Mat + D.Scale) at 0.37 m, and reports a failure when it cannot determine the pose. Its output is metric, so with a single reference image it must infer scale; multi-frame queries with known distances improve it: the embedded charts show a 9-frame burst at a median 0.23 m against 0.29 m for a single image.
- [Published research] FastForward, from Niantic Spatial authors, keeps images and global descriptors rather than a compiled map, and recovers scale from the known poses of the mapping images.
- [Inferred] Vega seems to go further than FastForward by compiling the map so that mapping images are unneeded afterwards. That suggests a compression stage between mapping images and the query decoder. Niantic gives no architecture, so treat this as a design option.

**How a team builds it.** Building this kind of system means training on episodes: mapping images plus a query from the same place. FastForward samples mapping images that overlap the query by at least 20 and at most 85 percent, so the map covers varied viewpoints. Normalize scene scale from the mapping cameras so the model sees one scale range, then multiply back to metric at the end. Fix the feature budget for constant cost and couple the model with retrieval for large areas. Track the median error and the share under 10 cm and 10 degrees per dataset, plus latency and GPU memory at the chosen N. Ablate N, the number of mapping images, and whether the encoder is frozen.

**Common trap.** Equating scene-agnostic with map-free. Scene-agnostic only means no per-scene training. FastForward still needs mapping images, their poses and a retrieval index at query time, and the Map-free task still needs one reference image. The map moved from trained weights into the inputs.

**Going deeper.** Relative versus absolute is the key split. Relative pose regression, as in Reloc3r, answers where the query is with respect to one mapping image, which generalizes well because a network sees two images and a local problem; turning that into a map-frame pose needs several mapping images and motion averaging. FastForward instead predicts query coordinates in the map frame directly from a set of mapping features, closer to scene coordinate regression, so a standard PnP solver finishes the job. Scale normalization matters: the paper normalizes by the mapping cameras and multiplies back, which lets it generalize to scene scales not seen in training. It initializes its encoder from DUSt3R, frozen, and fine-tunes decoder blocks initialized from DUSt3R, so it inherits viewpoint robustness. Failure modes are instructive: pure 2D matching plus solver does well with good coverage but fails on opposite viewpoints, and the project page highlights opposing shots and symmetric scenes. The remaining gap to Vega, as Niantic describes it, is storage and fidelity: a retrieval index plus images versus a compiled neural map, and a model trained on hundreds of millions of images.

**Notes to keep**

- Pretrained once, no per-scene training
- Fixed feature budget, constant query cost
- Ray embeddings carry known mapping poses
- Still stores images, not a compiled map

**Terms**

- **Map-free relocalization:** Metric pose relative to a single reference image, with no map.
- **Relative pose regression:** A network that predicts the pose between two images.
- **Ray embedding:** A vector encoding a feature's camera position and viewing direction.
- **Feature budget:** A fixed number of map features, which fixes cost regardless of image count.

**Check yourself**

**In FastForward, why do query time and GPU memory stay roughly constant as mapping images grow?**

A. It samples a fixed number N of mapping features into the map representation.
B. It discards the query image's features before matching.
C. It trains a new small head for each scene.

**Answer:** It samples a fixed number N of mapping features into the map representation.

The map representation is a fixed-size random sample of mapping features fused with ray embeddings, so the transformer always sees N map tokens however many mapping images contributed.

**Interview question:** What does FastForward do that ACE cannot, and what does it still not do that Vega claims?

**What a strong answer contains:** A strong answer: FastForward needs no per-scene training, so map preparation takes seconds instead of ACE's 5 minutes, and a fixed feature budget keeps query cost constant. It uses ray embeddings to inject mapping poses and recovers metric scale from them. It still depends on a retrieval stage and on keeping mapping images and global descriptors, so storage and privacy resemble retrieval systems. Vega, as Niantic describes it, compiles a neural map and discards the images, handles unknown poses and calibration, and was trained on hundreds of millions of images. Label this comparison inferred.

Sources: [Niantic Spatial · Map-free Visual Relocalization (ECCV 2022)](https://nianticspatial.com/research/map-free); [Dong et al. · Reloc3r: Large-Scale Training of Relative Camera Pose Regression (CVPR 2025)](https://arxiv.org/abs/2412.08376); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features: Feed-Forward Camera Localization from a Collection of Image Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Niantic Spatial · FastForward project page](https://nianticspatial.github.io/fastforward/); [Niantic Spatial · Introducing Vega (Dec 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Vega localization post, embedded charts (draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html)

### 2.7 The Large Geospatial Model idea was one shared model that extrapolates locally by interpolating globally; Vega is Niantic's shipped step in that direction

Figure 2.7: A million local models fold into one shared model. Illustrative layout. Counts come from Niantic's 2024 post; slide to fold the local networks and step through the timeline.

Concept: Large Geospatial Model to Vega

In November 2024 Niantic described a **Large Geospatial Model (LGM)**: a model distilled from billions of images anchored to locations on the globe, which understands how a place relates to millions of others and is bound to metric space. The starting point was the Visual Positioning System, with more than 50 million neural networks, over 150 trillion parameters in total, serving over a million locations. Each is an ACE-style local map. Their weakness is that a local model can only position views like the ones it has seen. If the nearest network saw only the front of a church, it cannot localize you behind it. The LGM idea was to distill knowledge shared across places so the model can make an intelligent guess about unseen sides, summarized as extrapolating locally by interpolating globally. MicKey, a two-view pose model trained on a tiny fraction of the data, was offered as a proof of concept. Niantic also named its data advantage: about one million fresh scans a week, each with hundreds of images, from pedestrian viewpoints. Vega, announced in December 2026, is described as trained on hundreds of millions of geolocated images across hundreds of thousands of places.

**Why it matters.** The LGM post is the clearest statement of why Vega exists, and it frames the interview: not build a better localizer, but replace a million per-scene models with one. It tells you the target failure case (unseen viewpoints and conditions), the data engine (pedestrian scans repeated over time) and the product form (metric, geo-anchored).

**Example.** Naive arithmetic on the 2024 numbers: 50 million networks over about a million activated locations is roughly 50 networks per location if spread evenly, which fits Niantic's note that several networks can contribute to one place. The post also reports 10 million scanned locations and about a million fresh scans a week, each with hundreds of images. Compare the ACE era, a 4 MB network trained for minutes per place, with the Vega post: maps for thousands of images in seconds, a street in a few megabytes, a district of more than 100,000 square meters from half a million images in under 5 minutes. The claim is that the cost moved from per-place training into one pretrained model.

**What we know about Vega**

- [Niantic says] The 2024 LGM post: 10 million scanned locations, over 1 million activated for VPS, about 1 million fresh scans a week with hundreds of images each, neural maps based on the ACE and ACE0 papers, and more than 50 million neural networks trained to date.
- [Niantic says] Vega (December 2026) is a foundation model trained on hundreds of thousands of places and hundreds of millions of images. Each map stores only information unique to its location; world knowledge shared across places lives in the model.
- [Niantic says] A January 2026 Niantic Spatial post describes Large Geospatial Models as AI-native 3D models of the real world rooted in georeferenced data, complementary to language models and world foundation models.
- [Inferred] The Vega posts do not use the name LGM in their text. Reading Vega as the first concrete step toward the LGM plan is our inference, supported by shared claims: world knowledge shared across places and a compact per-place map.

**How a team builds it.** The practical lesson of the LGM framing is to build evaluation around the failure the model should fix. Make a held-out set where query viewpoint or time differs most from the mapping data (the back of the church, night, years apart) and report error against distance and time gap. Keep the old per-scene system as a baseline and show where the foundation model wins and where it loses; a densely mapped scene may still favor a per-scene network on easy queries. Plan a migration: run both, compare on live traffic by agreement rate, and review disagreements. Treat map storage per area and rebuild time as first-class metrics.

**Common trap.** Reading large as many parameters. In Niantic's framing the large number came first from how many local networks existed, over 150 trillion parameters across 50 million of them, and the aim is a shared model that generalizes across them. More parameters without knowledge shared across places would extrapolate no better than a local model.

**Going deeper.** What changed from the LGM plan to Vega, as Niantic describes it. The unit of training: from one network per scene to one model for the world. The map: from network weights to a compiled code that the model decodes. Build time: from minutes to seconds. Viewpoint coverage: from bounded by the scene's own data to supported by world knowledge, with behind-the-object and night cases claimed. Outputs: from pose to pose plus reconstruction and early semantic queries, organized as a mixture of experts around one shared map. Failure handling: Vega reports when it cannot localize. Inputs: unknown poses and missing intrinsics are handled. What stays the same: metric output, geo-anchoring, and a data advantage from repeated pedestrian scans of the same places. What Niantic has not published: architecture, parameter count, training data origin for Vega, exact map size per area, failure rate and independent evaluation. The rest of this book fills those gaps with labeled design options: Chapter 3 for data, 4 for sampling, 5 for architecture, 6 for training, 7 for systems, 8 for evaluation and the interview answer. When an interviewer asks what you would build, you are filling exactly these blanks.

**Notes to keep**

- Million local maps, one shared model
- Extrapolate locally by interpolating globally
- Per-scene weights become compiled maps
- Architecture still unpublished

**Terms**

- **Large Geospatial Model:** Niantic's term for one large model of how places look and relate, anchored to the globe.
- **VPS:** Niantic's Visual Positioning System, which localizes a phone image against scanned maps.
- **MicKey:** A Niantic two-view relative pose network cited as an LGM proof of concept.

**Check yourself**

**Which limit of per-location neural maps did the Large Geospatial Model aim to fix?**

A. A local model can only position views similar to those it saw, such as failing behind a church mapped only from the front.
B. Local models need GPS at query time.
C. Local models cannot output metric poses.

**Answer:** A local model can only position views similar to those it saw, such as failing behind a church mapped only from the front.

Niantic's post says the main failure mode of a local model is inability to extrapolate beyond what it has seen and from where. A global model shares knowledge across places so it can guess unseen sides.

**Interview question:** How does Vega relate to Niantic's earlier Large Geospatial Model plan and to ACE?

**What a strong answer contains:** A strong answer states the lineage with evidence labels. ACE (2023) and ACE0 gave per-scene neural maps, and Niantic's VPS ran more than 50 million of them. The 2024 LGM post named their failure, no extrapolation beyond seen views, and proposed one shared model. Vega, per the December 2026 posts, is a foundation model trained on hundreds of millions of images that compiles maps in seconds and stores only place-unique information. State what changed (training unit, build time, viewpoint robustness, outputs) and what is unpublished (architecture, size, failure rate). Say plainly that the LGM-to-Vega link is inferred.

Sources: [Niantic Spatial · Large Geospatial Model (Nov 2024)](https://www.nianticspatial.com/blog/largegeospatialmodel); [Niantic Spatial · Niantic Spatial and the Large Geospatial Model (Jan 2026)](https://www.nianticspatial.com/blog/world-models-2026); [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 2026)](https://www.nianticspatial.com/blog/vega); [Brachmann et al. · Accelerated Coordinate Encoding: Learning to Relocalize in Minutes using RGB and Poses](https://arxiv.org/abs/2305.14059)

### Labs in chapter 2

- **Method map: which family buys you what:** Set how much you care about build time, map size, viewpoint robustness and not needing poses, and the methods re-rank. Every cell carries an evidence label: sourced from a paper or a Niantic post, or Illustrative. The scatter shows build time against map size on log scales.

## Chapter 3. The data engine turns raw scans into co-registered, trustworthy, leakage-free training places

Topic: Data engine

Geometry told us what a pose is, and the lineage told us how earlier systems found one. Neither matters until there is data to learn from. This chapter builds the data engine that a rebuild of Vega would need before any model code: where captures come from, how their camera poses are made at crowd scale, how independent captures of one place are put into one frame, how metric scale and gravity are kept, how images are cleaned and anonymized, and how the whole corpus is split so a benchmark score means something. It sits here because every later chapter, sampling, architecture and training, can only be as good as these labels.

### 3.1 Where the captures come from decides what Vega can ever learn

Figure 3.1: Revisit is the scarce ingredient. Ratings from 0 to 3 and the stream map are **made up** to compare six candidate sources on pose quality, coverage and revisit. Pick a rating to switch.

Concept: Capture sources

A localization world model learns from **captures**. A capture is one continuous recording session of one place: a stream of images plus whatever sensor data came with it. A **place** is the physical location that several captures share. The unit that teaches the model how a place changes is the place seen in several independent captures. Candidate sources differ in three ways. **Pose quality**: a phone gives visual-inertial poses that drift, a professional scanner gives LiDAR-aided poses, and internet photos give no poses at all and need structure from motion. **Coverage**: a walking phone scan sees pedestrian viewpoints, a drone sees roofs, a 360° camera sees everything around one path. **Revisit**: how often the same place is recorded again, by different people, in different light, seasons and years. Revisit is the scarce ingredient for time robustness. A rebuild would weigh phone scans from an app, consumer 360° cameras, drones, professional scanners, internet photo collections, and historic photographs, which work better as hard test queries than as mapping data.

**Why it matters.** Every later chapter inherits the choices made here. Sampling can only build episodes from places that have more than one capture. The model can only learn that a facade looks different at dusk if some capture shows it at dusk. Pose quality sets the ceiling on every geometric loss, and capture hardware sets the camera models the network will see. A team that starts from the model and treats data as given finds these limits late, when they are expensive to change.

**Example.** Niantic's 2024 Large Geospatial Model post reports about 1 million fresh scans per week, each holding hundreds of discrete images, and 10 million scanned locations. Take 300 images per scan as an Illustrative midpoint of hundreds. One week of intake is then roughly 300 million images, already the size of the whole training set that the Vega for Localization post describes as hundreds of millions of images. So either Vega trained on a small, selected slice of the intake, or the intake rate has changed since 2024. Selection, not collection, is the bottleneck. At the other end, the public Map-free dataset has 460 training scenes and 522,921 training frames.

**What we know about Vega**

- [Niantic says] The Vega for Localization post says Vega was trained on hundreds of thousands of places and hundreds of millions of geolocated images. Places were recorded multiple times in independent captures, in some cases years apart. Mapping data can come from professional scanning devices, consumer 360° cameras or casual phone captures.
- [Niantic says] The 2024 Large Geospatial Model (LGM) post, which is not a Vega post, says Niantic's VPS is built from user scans taken in its games and Scaniverse, that scanning is optional at publicly accessible locations, and that about 1 million fresh scans arrive per week, each with hundreds of discrete images. The Vega posts do not say where Vega's own training images came from.
- [Inferred] A rebuild should assume the core of such a corpus is crowd-scanned phone video. Why: it is the only source in Niantic's posts that reaches this volume with repeat visits, and the public Map-free dataset was crowdsourced from members of the public who scanned places with phones.

**How a team builds it.** Write one adapter per source that emits the same per-image record: image path, intrinsics K, camera-to-world pose, a pose_source tag (vio, sfm, lidar, gps-only), pose uncertainty, gravity vector, timestamp, GPS fix with its accuracy, device model and licence flag. Keep everything else out of the loader. Publish a data card per source and track four distributions: images per place, independent captures per place, the time gap between captures of the same place, and device mix. The long tails hide in those. A corpus of 300 million images with one capture per place is a single-capture dataset in disguise. Decide early what happens to sources without poses: send them through structure from motion, or park them for pseudo-labelling later.

**Common trap.** More images always means more data. The unit of information is the independent capture, not the frame. Thousands of frames from one two-minute walk repeat nearly the same view and share lighting, weather and drift. A thousand places each captured twice, months apart, teach more about change than one place captured a thousand times in one afternoon.

**Going deeper.** Internet photo collections are the established alternative. MegaDepth built 200 landmark reconstructions from Flickr photos with COLMAP, about 150K reconstructed images and 130K after cleaning. MegaScenes reports over 100K SfM reconstructions from Internet photos and names lighting and transient objects as the main challenges. Their strength is free revisit across years and seasons, because people never stop photographing a landmark. Their weaknesses: a bias toward outdoor landmarks, which MegaDepth states itself, no inertial or gravity data, and SfM models with arbitrary scale. Pedestrian phone scans have the opposite profile. They carry metric, gravity-aware poses and reach places cars cannot, as the LGM post notes, but their revisit depends on how many people scan the same spot. Aerial and drone data feed the cross-view localization Niantic describes, and they need paired ground captures that a rebuild would have to find or make. Historic photos have no calibration, so they are better held out as an evaluation set: Niantic localizes 1901 to 1990 postcards against 2026 scans. Whatever the mix, tag every image with its source so that sampling can weight sources later (d-curriculum).

**Notes to keep**

- Capture, not frame, is the unit
- Revisit is the scarce ingredient
- One record format for every source

**Terms**

- **Capture:** One continuous recording session of a place: images plus sensor data.
- **Place:** The physical location that several captures share; the unit you split by.
- **Pose source:** Which algorithm or sensor produced an image's camera pose.
- **Revisit:** How often and how far apart in time the same place is captured again.

**Check yourself**

**A corpus has 300 million images. Which statistic tells you most about whether it can teach time robustness?**

A. Mean image resolution across the corpus
B. Median independent captures per place and the time gap between them
C. The number of distinct phone models in the corpus

**Answer:** Median independent captures per place and the time gap between them

Time robustness needs the same place seen under different conditions. Independent captures per place and the gaps between them measure exactly that. Resolution and device mix matter, but they do not say whether any place was ever seen twice.

**Interview question:** You can collect from phones, 360° cameras, drones and internet photos. Which do you start with for a Vega-style model, and why?

**What a strong answer contains:** A strong answer starts from the requirement, not the source: repeat visits to the same place under different conditions, with poses good enough to supervise geometry and metric scale. Phone scans from an app give metric, gravity-aware VIO poses and crowd-scale revisit, so they are the core. Internet photos add years of revisit at famous places but need SfM and lack scale. 360° cameras and professional scanners give clean mapping sets for evaluation. Drones are for cross-view later. The answer should name the per-image record, track independent captures per place, and admit what Niantic has not said about its own mix.

Sources: [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Niantic · Large Geospatial Model (2024)](https://www.nianticspatial.com/blog/largegeospatialmodel); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Li and Snavely · MegaDepth (CVPR 2018)](https://arxiv.org/abs/1804.00607); [Tung et al. · MegaScenes (ECCV 2024)](https://arxiv.org/abs/2406.11819)

### 3.2 Pseudo ground truth is an algorithm's opinion, and each source has its own error budget

Figure 3.2: Label error caps measurable accuracy. **Illustrative** errors in centimeters. The chart assumes independent errors that add in quadrature, so a method can never score better than the labels it is scored against.

Concept: Pseudo ground truth

**Predict first.**

**You label a dataset by running SfM over every image and train and test on the resulting poses. Which images are quietly missing from the data?**

A. Images that cannot be matched to the rest, such as night or other-season shots
B. Images that contain blur of any kind
C. Images that came from phones with GPS

**Answer:** Images that cannot be matched to the rest, such as night or other-season shots

SfM can only pose images that share enough matches with others. Sattler and colleagues note that benchmarks built this way tend to contain only images that are easy to localize in the first place, which is why they needed hand labels and LiDAR for night.

Real ground truth would be a measurement of where the camera was, made by an instrument far more accurate than anything the model sees. At crowd scale nobody has that, so datasets use **pseudo ground truth**: poses produced by a reference algorithm. Three families matter. **Visual-inertial odometry (VIO)**, the tracking inside ARKit and ARCore, fuses camera frames with the phone's inertial sensors on the device. It gives metric scale and a gravity direction for free, but it drifts, so error grows with path length. **Structure from motion (SfM)**, such as COLMAP, estimates all poses jointly from feature matches and bundle adjustment. It is globally consistent and accurate when matches are good, but its scale is arbitrary and it can only pose images that match other images. **GPS and compass** give an absolute position with no drift, but with errors of meters, which is no use for centimeter labels and is useful for deciding which place an image belongs to. Real pipelines chain them: VIO initializes, SfM refines, GPS anchors. An **error budget** lists each stage's error so you know what accuracy a label can honestly claim.

**Why it matters.** A pose loss can never teach more precision than the labels contain. If the labels carry 20 cm of drift, a model trained to the centimeter is memorizing noise, and a benchmark scored against those labels cannot tell a 5 cm method from a 15 cm one. The budget also tells you where to spend effort: improving the weakest stage beats polishing the others, and it sets the thresholds you can honestly evaluate at.

**Example.** Published numbers give a feel for scale. In a benchmark of commercial VIO, ARKit on closed loops of 50 to 69 m, checked against an OptiTrack motion-capture system, ended 0.02 to 0.26 m from the start. Over a 3,051 m car drive its final drift was 2.68 m, and ARCore finished 140.08 m off, though ARCore was the best system on a 514 m campus walk at 0.07 m. Loop closure was switched off in that test. Now an Illustrative budget for one phone scan: raw VIO drift 0.20 m, 0.05 m left after per-scan bundle adjustment, 0.05 m added by cross-capture alignment. Independent errors add in quadrature, so the final label is good to about 0.07 m.

**What we know about Vega**

- [Niantic says] Mapping poses can come from visual-inertial odometry and SLAM running on the scanning device, or from structure-from-motion preprocessing software. Vega can also build maps from images without known poses. The posts do not say how Vega's training labels were produced.
- [Published research] The Map-free dataset took ARKit or ARCore poses from phone scans, bundle-adjusted each scan from them with COLMAP, merged the scans, and called the result pseudo ground truth whose uncertainty is an open problem. It evaluates at coarse thresholds for that reason.
- [Inferred] A rebuild would likely run tiered labels: a VIO prior, per-capture bundle adjustment, cross-capture registration, then a pose_source tag and an uncertainty on every image. Why: it is the cheapest route that keeps metric scale and gravity, and the Map-free paper shows the pattern at crowd-sourced scale.

**How a team builds it.** Build the label pipeline in stages and keep every stage's output. Stage one is the raw VIO trace. Stage two is bundle adjustment per capture, initialized from VIO, with intrinsics refined. Stage three registers captures to each other. After each stage record the reprojection RMSE, mean track length, fraction of images registered and the pose change against the previous stage. Large jumps flag bad scans. Grade images gold, silver or bronze from those numbers and store a per-image sigma so losses can down-weight weak labels later. Audit a random sample against a hand-checked set at every release. The cost lives in matching, not in the optimizer. Choosing pairs with retrieval, as in b-sfm-maps, keeps matching near-linear in images instead of quadratic.

**Stand-out fact.** Aachen Day-Night night queries could not be added to SfM, so their ground truth came from 10 to 30 hand-labelled 2D-3D matches per image, with mean median pose errors of 36 cm and 1 degree.

**Common trap.** SfM poses are ground truth. They are the output of an algorithm, and the algorithm can only pose images it can match. A dataset labelled this way quietly drops the hard night and season images, and a benchmark scored against it can reward methods that behave like the reference algorithm. Brachmann and colleagues show that rankings of relocalisation methods change with the choice of reference algorithm.

**Going deeper.** The choice of reference matters in three ways. Bias: SfM-derived benchmarks tend to hold only easy images, so the Aachen night queries needed hand labels and RobotCar's night queries needed LiDAR alignment. RobotCar's INS poses could not serve as ground truth because of GPS drift, while ICP-aligned LiDAR gave median RMS errors below 0.10 m and 0.5 degrees. Cost: incremental SfM is accurate but slow, and GLOMAP reports accuracy on par with or better than COLMAP at orders of magnitude lower runtime, which matters when many captures must be processed. Honest thresholds: Map-free scores at 5 and 10 percent of the image diagonal, and Aachen night relaxes the high-precision bar from 0.25 m to 0.5 m at 2 degrees because its ground truth is less certain. A rebuild should set its thresholds from its own label noise, not from habit. Labels can also be bootstrapped: once a model is good, it can pose captures that SfM could not match, which is the self-training loop of f-teachers. Systematic errors such as a wrong scale or a miscalibrated lens do not average out across images, so audit them apart from random noise.

**Notes to keep**

- Pseudo GT is algorithm output
- VIO drifts, SfM lacks scale
- Store a sigma, not silence

**Terms**

- **VIO:** Visual-inertial odometry: camera plus IMU tracking on the device, metric but drifting.
- **Pseudo ground truth:** Poses produced by a reference algorithm instead of an independent instrument.
- **Error budget:** The list of per-stage errors that bounds how accurate a label can claim to be.
- **Bundle adjustment:** Joint refinement of poses and 3D points by minimizing reprojection error.

**Check yourself**

**A VIO trace and an SfM model disagree by 0.3 m at the far end of one capture. What is the best next step?**

A. Trust VIO, because it is metric
B. Inspect per-stage residuals and give the capture a larger sigma, since neither source is truth
C. Average the two poses and move on

**Answer:** Inspect per-stage residuals and give the capture a larger sigma, since neither source is truth

Neither source is ground truth. The disagreement is evidence about the capture's quality. Residuals per stage show where it came from, and a larger sigma tells the loss to trust the labels less. Averaging hides the problem.

**Interview question:** How would you get camera poses for hundreds of millions of images, and how accurate are they?

**What a strong answer contains:** A strong answer chains sources and states each error: VIO from the phone gives metric scale and gravity with drift that grows over the path, per-capture bundle adjustment removes most drift, cross-capture registration puts captures in one frame, and GPS only decides which place a capture belongs to. It quotes a budget, then tags each image with pose_source and sigma instead of claiming a single accuracy. It mentions that SfM misses hard images, so a hard-case subset needs another route such as hand labels or a teacher model, and that evaluation thresholds follow label noise.

Sources: [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Kim et al. · A Benchmark Comparison of Four Off-the-Shelf Proprietary Visual-Inertial Odometry Systems (Sensors 2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9785098); [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)](https://arxiv.org/abs/1707.09092); [Brachmann et al. · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021)](https://arxiv.org/abs/2109.00524); [Pan et al. · Global Structure-from-Motion Revisited (GLOMAP, 2024)](https://arxiv.org/abs/2407.20219); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization)

### 3.3 Independent captures become one training place only after a similarity transform aligns them

Figure 3.3: One transform puts two scans in one frame. **Illustrative** scene in meters. Capture B is a rotated, rescaled copy of the place with measurement noise. A fitted similarity pulls it back onto capture A.

Concept: Co-registration

Every capture is reconstructed in its own arbitrary frame: a VIO trace starts at the phone's position when the scan began, and SfM picks its own origin and scale. Two scans of the same bench, years apart, therefore live in two unrelated coordinate systems. **Co-registration** expresses them in one frame so a query from the second scan has a pose relative to the map of the first. The transform is a similarity, **Sim(3)**: scale s, rotation R and translation t, with x' = s R x + t, seven degrees of freedom. The usual recipe has five steps. Retrieve candidate image pairs across the two captures with global descriptors. Match local features. Turn matches into 3D-3D correspondences, for example by localizing one capture's images in the other's SfM model. Fit the transform with the **Umeyama** closed-form least-squares solution, wrapped in **RANSAC** because many correspondences are wrong. Finally refine everything by joint bundle adjustment. The Map-free dataset did exactly this with COLMAP for pairs of phone scans.

**Why it matters.** Vega's stated robustness, localizing night images, snowy scenes and photos years later, can only come from training pairs where a query and a map from different times share one pose frame. Within one capture, lighting, weather and clutter barely change, so a model could succeed by matching near-identical appearance. Co-registration is what lets a pair span months or years, with a pose label good enough to supervise. Without it you have many unrelated reconstructions and no cross-time supervision. It converts piles of scans into places, and its errors are the hardest to see in the final dataset.

**Example.** Map-free's recipe, as the paper describes it: bundle-adjust each scan from its raw ARKit or ARCore poses, merge the two reconstructions by matching features between scans, robustly align them, then bundle-adjust all frames jointly. Finally compute a scale factor per scan so its frames align with the raw metric poses, and rescale the merged model by the average of the two factors. Each training scene has two such scans, and the paper plots the time between them from under a day to more than six months. An Illustrative failure: a wrong alignment of 0.5 m shifts every label of the second scan by 0.5 m in one direction, which is a bias the model can learn.

**What we know about Vega**

- [Niantic says] Places were recorded multiple times in independent captures, in some cases years apart, and Vega has learned how a place looks at sunset and noon, across seasons, and during or after construction work. The posts do not describe how those captures were put into a common frame.
- [Published research] Map-free registers two phone scans per scene with COLMAP: per-scan bundle adjustment from ARKit or ARCore poses, feature matching between scans, robust alignment, joint bundle adjustment, then a scale correction from the raw metric poses.
- [Inferred] A rebuild needs the same step at much larger volume, because queries from a later capture can only be supervised with poses in the map's frame. Why: GPS is meters-level, so it can group candidates but cannot supply centimeter labels.

**How a team builds it.** Treat registration as a graph. Nodes are captures, edges are successful alignments with their inlier counts and transform covariance. Connected components become place ids. Check consistency around every cycle: composing the transforms around a triangle of captures should give the identity, and edges that break it are removed. Verify each edge by the residual of camera centers and by the share of inlier matches on stable structure. Matching dominates cost. Pair selection by retrieval keeps it from growing as the square of the number of captures per place. Register easy captures first and use them as bridges to harder ones, such as night to dusk to day. Keep a hand-checked subset for evaluation only. Measure the share of captures joined, the cycle error and the inlier ratio per edge.

**Sketch in code**

```python
import numpy as np

def umeyama(X, Y):
    """Least-squares s, R, t with Y ~ s * R @ x + t. X, Y: (N, 3), N >= 3 non-collinear."""
    mx, my = X.mean(0), Y.mean(0)
    Xc, Yc = X - mx, Y - my
    U, D, Vt = np.linalg.svd(Yc.T @ Xc / len(X))   # cross-covariance
    S = np.eye(3)
    if np.linalg.det(U) * np.linalg.det(Vt) < 0:
        S[2, 2] = -1                               # forbid a reflection
    R = U @ S @ Vt
    s = np.trace(np.diag(D) @ S) / Xc.var(0).sum() # variance of X sets the scale
    return s, R, my - s * R @ mx

def ransac_sim3(X, Y, iters=2000, thr=0.5, rng=np.random.default_rng(0)):
    """X: points in capture A's frame, Y: the same points in capture B's frame."""
    best = np.zeros(len(X), bool)
    for _ in range(iters):
        i = rng.choice(len(X), 3, replace=False)  # 3 points fix a Sim(3)
        s, R, t = umeyama(X[i], Y[i])
        err = np.linalg.norm(Y - (s * X @ R.T + t), axis=1)
        inliers = err < thr                        # meters, after scale
        if inliers.sum() > best.sum():
            best = inliers
    s, R, t = umeyama(X[best], Y[best])            # refit on all inliers
    return s, R, t, best
```

**Common trap.** Alignment errors look like random noise. They are systematic. One bad Sim(3) shifts every label of a capture by the same offset, and repeated structure such as identical windows or arcades can produce a confident wrong alignment with many inliers. The model then learns the offset. Consumer GPS does not rescue this, since Sattler and colleagues note their thresholds are tighter than consumer-grade GPS.

**Going deeper.** Degenerate geometry is the first failure. Three collinear points, or a nearly planar facade, leave rotation about the line unconstrained, so a minimal RANSAC sample can score well and be wrong. Use more matches spread over the place, and refit on inliers as in the code. Gravity helps: if both captures know the gravity direction, as VIO captures do, pitch and roll are fixed and only yaw and a 3D translation remain, so four unknowns instead of six or seven. Change over time is the second failure. For RobotCar Seasons, Sattler and colleagues aligned LiDAR point clouds across conditions with ICP and report that many alignments had to be adjusted manually because buildings and road layouts changed. Align on stable structure and keep the changed regions as the signal, not the anchor. Scale is the third issue. Metric VIO captures should have s close to 1, so a fitted s far from 1 is a diagnostic, not a parameter: flag the capture. Finally, matching across big appearance gaps is where classical features fail, and it is the case a trained matcher or a bridge capture has to cover. A mature model can then register new captures itself, which is the loop in f-teachers.

**Notes to keep**

- Each capture has its own frame
- Umeyama plus RANSAC fits Sim(3)
- Bad alignment is a systematic bias

**Terms**

- **Co-registration:** Putting independent reconstructions of one place into a single coordinate frame.
- **Sim(3):** Similarity transform: rotation, translation and one uniform scale, seven degrees of freedom.
- **Umeyama alignment:** Closed-form least-squares fit of a similarity between two matched 3D point sets.
- **Cycle consistency:** Transforms composed around a loop of captures should return to the identity.

**Check yourself**

**Two captures are metric and both know gravity. How many unknowns does their alignment have?**

A. Four: a yaw angle and a 3D translation
B. Seven: a full similarity transform
C. Two: the horizontal position only

**Answer:** Four: a yaw angle and a 3D translation

Known gravity fixes pitch and roll, known metric scale fixes s, leaving yaw and three translation components. Fitting all seven anyway wastes constraints and lets noise move the scale away from 1.

**Interview question:** Two phone scans of one plaza, taken a year apart, have no shared frame. How do you align them and trust the result?

**What a strong answer contains:** A strong answer retrieves cross-capture pairs, matches features, builds 3D-3D correspondences, fits Sim(3) with Umeyama inside RANSAC using a three-point sample, then refines with joint bundle adjustment. It adds checks: the fitted scale should be near 1 for metric captures, cycle consistency across a graph of captures, residuals of camera centers, and inlier share on stable structure only. It names the failure modes, repeated structure and large appearance gaps, and the remedies: gravity constraints, bridge captures, hand-checked evaluation subsets. It says GPS only proposes candidates.

Sources: [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Umeyama · Least-squares estimation of transformation parameters between two point patterns (TPAMI 1991)](https://ieeexplore.ieee.org/document/88573); [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)](https://arxiv.org/abs/1707.09092); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization)

### 3.4 Metric scale and gravity are data properties that must be preserved through every stage

Figure 3.4: Scale and gravity must survive every stage. **Illustrative.** The raw model is 40 percent too small and leans 12 degrees. Rotate it to gravity and scale it until the model door matches the known 2 m door.

Concept: Metric scale and gravity

A camera image does not contain scale: a small statue near the lens and a large one far away project identically. A model that outputs poses in meters must therefore be supervised with labels in meters, which means **metric scale** has to be carried from the capture device through every processing stage. Sources of scale are inertial sensors in **VIO**, which integrate acceleration, range sensors such as LiDAR or depth cameras, GPS baselines over long tracks, and known object sizes. **Gravity** comes along with the inertial data: the accelerometer gives the down direction, so a captured world frame can be gravity-aligned, which fixes two of the three rotation angles. **Scale drift** is the slow change of scale along a trajectory, typical of monocular odometry. Pure SfM has neither scale nor gravity and needs them added back, usually by aligning to the raw VIO poses. A practical frame convention is a local, gravity-aligned, east-north-up frame per place, linked to the globe by one geo-anchor.

**Why it matters.** Niantic says Vega's outputs are metric, including for single-image maps. To train that, the corpus needs consistent meters across captures. Scale errors do not average out: a 3 percent scale error in a capture produces translation errors proportional to distance for every query in it. And mixing scale-correct and arbitrary-scale data without telling the loss corrupts the model's learned sense of size.

**Example.** Niantic's own example: a single reference image of a statue. Is the statue 1.5 m or 2 m tall? That ratio is 1.33. If the true camera-to-statue distance is 3 m, an Illustrative scale error of 33 percent moves the estimated camera by about 1 m. A smaller error scales linearly: 3 percent at 20 m from the map origin is 0.6 m. For a coordinate sanity check, float32 numbers near 6.4 million have a spacing of 0.5 m, so Earth-centered coordinates stored as float32 cannot even represent centimeter poses. That is why per-place local frames exist.

**What we know about Vega**

- [Niantic says] Vega's outputs are metric. For a single-image map it must infer the scale of the scene from cues such as typical plant or object sizes, and multi-frame queries with known distances between them let it estimate scale more precisely.
- [Published research] Map-free rescales its merged reconstruction using a per-scan scale factor that aligns SfM frames with raw ARKit or ARCore poses. A VIO benchmark found Intel T265 had a scale inconsistency typical of monocular odometry, while ARKit's estimated floor heights matched a building blueprint.
- [Inferred] A rebuild would likely carry a scale_known flag per sample and use metric losses where it is true and scale-invariant losses elsewhere, as MegaDepth did for SfM depth. Why: it lets scaleless internet data contribute without corrupting metric training.

**How a team builds it.** Audit scale as a measurable quantity. For each capture fit the scale between the bundle-adjusted model and the raw VIO trace, and histogram it over the corpus; metric captures should cluster tightly around 1. Cut long trajectories into windows and fit scale per window to catch drift. Flag any capture whose fitted scale sits outside a tolerance, say 5 percent as an Illustrative starting point, and hold it out of metric training until checked. Store gravity per image, and verify it by checking that vertical structures such as walls and poles are vertical after alignment. Keep intrinsics from device metadata, since a wrong focal length also looks like a scale error. Use a local frame per place and keep float64 for coordinates.

**Common trap.** Scale is only a problem for single-image maps. It is a data problem first. If captures in a corpus carry different, undisclosed scale errors, the model learns a blurred average size and every metric result inherits the noise. Treating all SfM output as metric is the most common way to introduce this, and the damage is silent because the images still look right.

**Going deeper.** Several strategies coexist. Learned metric priors: Vega's single-image map relies on world knowledge about sizes, which can only be learned from corpora where size is correct. Scale-invariant supervision: MegaDepth works with SfM that is up to an unknown scale by training on depth ratios, and it lists correcting scale as future work, so a rebuild can use the same trick for data without trusted scale. Multi-frame cues: when queries come with known baselines between frames, as in Niantic's multi-frame toggle, scale can be pinned down better than from a single frame. Scale drift: a 1 percent drift over a 100 m path is 1 m, so long captures are best cut into segments and registered separately. VIO reliability is uneven. In the benchmark above, ARCore drifted far less than ARKit on the campus walk (0.07 m against 2.01 m) and far more on the car drive (140.08 m against 2.68 m), so no device should be trusted blindly and device model belongs in the metadata. Aerial data brings a different scale source, GPS baselines and camera metadata, with its own drift. Finally, gravity is a useful prior at test time too: the city-scale outlier rejection that Sattler and colleagues evaluate assumes known gravity and camera height.

**Notes to keep**

- Scale must survive every stage
- Fit and histogram per-capture scale
- Gravity fixes pitch and roll

**Terms**

- **Metric scale:** Poses and depths expressed in real units, meters.
- **Gravity alignment:** Choosing the world frame so one axis points along gravity.
- **Scale drift:** Slow change of scale along a trajectory, typical of monocular odometry.
- **Geo-anchor:** The transform tying a local place frame to global coordinates.

**Check yourself**

**A mapping capture has a 3 percent scale error. A query is 20 m from the map origin. What translation error follows, to first order?**

A. About 3 cm
B. About 60 cm
C. About 3 m

**Answer:** About 60 cm

Scale error multiplies distance: 0.03 times 20 m is 0.6 m. That is why a few percent of scale error is a large pose error at room-to-street distances.

**Interview question:** Your corpus mixes VIO captures, SfM-only internet photos and drone data. How do you train a model with metric outputs?

**What a strong answer contains:** A strong answer separates data by scale trust. VIO captures are metric after a scale audit against raw poses, so they get metric losses. Internet SfM is arbitrary scale, so it gets scale-invariant losses or a fitted scale from stronger sources, with a scale_known flag per sample. Drone data gets scale from GPS and camera metadata, checked against ground captures where the two overlap. It mentions per-place gravity-aligned frames with float64 coordinates, per-capture scale histograms, windowed drift checks, and holding out suspect captures instead of averaging away their error.

Sources: [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Kim et al. · A Benchmark Comparison of Four Off-the-Shelf Proprietary Visual-Inertial Odometry Systems (Sensors 2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9785098); [Li and Snavely · MegaDepth (CVPR 2018)](https://arxiv.org/abs/1804.00607); [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)](https://arxiv.org/abs/1707.09092)

### 3.5 Filtering and anonymization must happen at ingestion, and filters should tag hard images, not delete them

Figure 3.5: Clean at ingestion, tag the hard images. **Illustrative** counts from the lab's 300 million image default. The shares of faces, duplicates and blurry frames are made up. Move the recall slider and switch what happens to hard frames.

Concept: Quality and privacy

A crowd-scanned corpus needs three kinds of cleaning. **Quality filtering** removes images and captures that would poison the labels: severe motion blur, lens occlusion, over- or under-exposure, tracking failures flagged by the device, captures whose bundle adjustment did not converge, and near-duplicates. **Deduplication** matters in two places: frames of a stationary phone, removed by pose or overlap thresholds, and repeated uploads of the same scan, removed by hashing or global descriptors. **Anonymization** detects personal data in pixels and removes it. The standard minimum is faces and license plates, blurred automatically; Meta's EgoBlur does this with Gaussian blur and exposes score thresholds and a scale factor to blur extra area. Beyond pixels sit **consent and licensing**: whether the person who captured the data agreed to this use, whether the place was publicly accessible, and what licence an internet photo carries. These are product decisions as much as engineering ones, and they decide what may legally and ethically enter the corpus.

**Why it matters.** Dirty labels cost accuracy and privacy failures cost trust. Blurred, duplicated or mis-registered frames inflate the dataset without adding information. A face or license plate left in training data is a liability that is cheap to prevent at ingestion and very expensive to fix after months of training. A team that rebuilds Vega will be judged on both its metric and how it got its data.

**Example.** Illustrative privacy arithmetic. Say 300 million images, of which 10 percent show at least one face, so 30 million images. A detector with 99 percent recall leaves 1 percent unblurred, 300,000 images with a visible face. That is why the target is recall first, with box padding to catch partial faces, plus a sampled human audit that measures the true miss rate. Quality filtering has its own numbers: MegaDepth kept 130K of about 150K reconstructed images, and it kept an image for Euclidean depth only if at least 30 percent of its non-sky pixels had valid depth.

**What we know about Vega**

- [Niantic says] Scanning is optional and tied to visiting a specific publicly accessible location, and merely walking around while playing its games does not train an AI model (the LGM post's editor's note). The Vega posts add that Vega's maps store only information unique to a place, mapping images are not needed afterward, and a map can be decoded into a 3D point cloud for humans.
- [Published research] Niantic's Map-free dataset used automatic software to blur faces and license plates in all frames. EgoBlur's paper reports a state-of-the-art anonymization system for faces and license plates with a responsible-AI analysis.
- [Reported] TechCrunch (2024) reports that Niantic automatically blurs faces and license plates in all scans it processes for Scaniverse, and that a moving object in frame is averaged out of the final render.
- [Inferred] A rebuild would likely anonymize at the ingestion edge before any image is stored, and would test whether a trained map can leak recognizable content. Why: Niantic has not said what a neural map retains about people, so the claim must be measured rather than assumed.

**How a team builds it.** Run anonymization first and store only blurred pixels, keeping the detection masks as metadata so training can exclude or augment those regions. Pad detected boxes: EgoBlur has a scale-factor option for exactly this. Measure miss rate on a labelled audit set each release, per camera type and lighting, and track it as a release metric. For quality, compute cheap scores per frame: variance of the Laplacian for blur, saturation fractions, feature count and registered fraction. Score captures too: parallax, fraction of images registered, bundle-adjustment residual. Do not delete low scores. Write them as tags so sampling can choose. Keep capture ids on every derived shard so a deletion request can remove a capture and trigger a manifest rebuild. Strip EXIF GPS from anything that leaves the pipeline.

**Common trap.** Blur the faces and privacy is done. Pixels are one channel. Consent, the sensitivity of the place, indoor or private-property captures, location metadata and the purpose the data may be used for all matter, and so does what the trained model can reveal. Niantic's own framing makes scanning optional at public places, which is a consent and location rule, not only a detector.

**Going deeper.** Filtering strength is a trade-off, and for localization it should lean toward keeping hard data. MegaDepth's authors chose less data over bad data and show the payoff: training on cleaned depth cut Make3D RMS error from 11.41 to 5.322 compared with raw MVS depth. That argument is about wrong labels, not hard images. A night image with verified poses is exactly the signal Vega's robustness claims depend on, so a blur or darkness filter that deletes it undoes the point of the data. Tag by difficulty and let the sampler decide (d-hard-cases). Dynamic objects deserve similar care. MegaDepth uses semantic segmentation and discards foreground components whose reconstructed depth covers less than 50 percent, and Scaniverse averages moving objects out of its splats. For a localization model, people and cars are nuisances at test time too, so masks are useful as metadata rather than as a reason to drop images. Anonymization quality is not uniform: EgoBlur's paper evaluates on Casual Conversations V2 for responsible-AI analysis, which is the right habit, since detectors can behave differently across skin tones, ages and cameras. Finally, licensing differs by source: crowd scans come with an app agreement, internet photos carry per-photo licences, and a data card per source should say which.

**Notes to keep**

- Blur at ingestion, not later
- Tag hard images, never delete
- Privacy is consent plus pixels

**Terms**

- **Anonymization:** Detecting and blurring faces and license plates before storing images.
- **Near-duplicate:** A frame so similar to another, by pose or appearance, that it adds no information.
- **Detection recall:** Share of true faces or plates the detector finds; the key privacy metric.
- **Data card:** A short document per data source: origin, consent, licence, known biases.

**Check yourself**

**Which filtering rule most directly damages a localization model's robustness?**

A. Dropping every image darker than a brightness threshold
B. Blurring faces and license plates before storage
C. Removing frames of a stationary phone that repeat one view

**Answer:** Dropping every image darker than a brightness threshold

Night and dusk images with verified poses are the signal that teaches time robustness. A brightness filter deletes them wholesale. Anonymization and deduplication remove personal data or redundancy, not the hard conditions.

**Interview question:** Design the cleaning and privacy pipeline for a hundred-million-image scan corpus.

**What a strong answer contains:** A strong answer orders the stages: anonymize at ingestion and store only blurred pixels, then per-frame and per-capture quality scores, deduplicate by pose and descriptor, then register. It keeps scores as tags, because hard but correctly posed images are the point of the data. It sets recall targets for face and plate detection, pads boxes, audits miss rates on a labelled sample, strips EXIF location, records consent and licence per source, and keeps capture ids on every shard so deletions can propagate. It notes that Niantic has not said what a neural map retains and proposes testing it.

Sources: [Niantic · Large Geospatial Model (2024)](https://www.nianticspatial.com/blog/largegeospatialmodel); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [TechCrunch · Niantic aims to build a richer 3D map of the world with a new version of Scaniverse app (2024)](https://techcrunch.com/2024/08/26/niantic-aims-to-build-a-richer-3d-map-of-the-world-with-a-new-version-of-scanniverse-app/); [Raina et al. · EgoBlur: Responsible Innovation in Aria (2023)](https://arxiv.org/abs/2308.13093); [Meta · EgoBlur (GitHub)](https://github.com/facebookresearch/EgoBlur); [Li and Snavely · MegaDepth (CVPR 2018)](https://arxiv.org/abs/1804.00607)

### 3.6 Split by place, hash the place id, and freeze the manifest so a benchmark score means something

Figure 3.6: Split by place, not by image. **Illustrative** grid of 70 places with 6 images each. Circles are training images, squares are test images, and a dashed red outline marks a place that sits in both splits.

Concept: Data splits

**Predict first.**

**You hold out 5 percent of images at random. Validation recall at (25 cm, 2°) is 99 percent, but on unseen places it is 60 percent. What happened?**

A. Validation images shared places and captures with training, so it measured memorization
B. The test places are mislabelled
C. The model is underfitting the training set

**Answer:** Validation images shared places and captures with training, so it measured memorization

Random image splits put near-identical neighbouring frames on both sides. The validation score then measures recall of seen views, not generalization to a new place or time. A place-level split removes that overlap.

A split decides which data is used to train, tune and report. For localization the unit of splitting is the **place**, not the image or even the capture: neighbouring frames are almost the same picture, and two captures of one plaza share structure. A place-level split guarantees that test places were never seen in training. Three levels of generalization can be separated. Unseen images from a seen capture measure nothing useful. Unseen captures of a seen place measure **time robustness**, the same place later. Unseen places measure **world knowledge**. A **hash split** assigns each place to a split by hashing its id with a salt: the result is deterministic, needs no stored list, and a place never changes split when new data arrives. A **manifest** is the versioned file that lists every capture, its place id, its split and its provenance, with a checksum, so any experiment can be reproduced. Public benchmarks add a further rule: places that appear in an evaluation set must be kept out of training.

**Why it matters.** Vega's headline claim is a ranking against public benchmarks. A score is only meaningful if the training corpus did not contain the benchmark's places, and a validation curve is only useful if it predicts deployment. Both depend on split discipline that is trivial to set up on day one and impossible to repair afterward without retraining and re-evaluating everything.

**Example.** Map-free splits 655 places into 460 training, 65 validation and 130 test scenes, about 70, 10 and 20 percent, and keeps test ground truth private behind an evaluation service. MegaDepth holds out 46 of its 200 models as unseen places, and splits the remaining 154 models' images 96 and 4 percent, so its validation images share places with training. Illustrative hash split of 300,000 places at 2 percent test: 6,000 test places. Add 10,000 new places next month and about 200 more land in test, while every old place keeps its split. A shuffled file list would have moved everything.

**What we know about Vega**

- [Niantic says] Vega was compared with eight relocalization methods on five public datasets and ranks first on the Map-free leaderboard. It was trained on hundreds of thousands of places. The posts do not say how splits were built or whether benchmark places were excluded from training.
- [Published research] Map-free uses a place-level split with private test ground truth. MegaDepth holds out whole landmarks for testing. Brachmann and colleagues show that rankings depend on the reference algorithm that produced the labels.
- [Inferred] A rebuild would split by place and held-out time, exclude the places of every public benchmark from training, and publish manifest hashes. Why: Niantic's Map-free data is public and its places could otherwise leak into a corpus that is crowd-scanned from the same kind of sites.

**How a team builds it.** Make the manifest a table with one row per capture: capture_id, place_key, split, time, device, country, number of images, pose_source, source, license. Compute the split from the place key alone with a hash and a salt, record the salt, and never reuse it for a different purpose. Build the place key from the co-registration components, plus a geographic cell so that neighbouring places do not straddle splits. Run leakage tests on every build: no place key in two splits, a minimum distance between test and training places, and a retrieval check that finds no near-duplicate test image in training. Intersect with the coordinates of every public benchmark you care about and drop those places from training. Freeze the test split. Changing it is a major version bump, and every reported number carries the manifest hash.

**Sketch in code**

```python
import hashlib

def split_of(place_key: str, salt: str = "v1", test=0.02, val=0.01) -> str:
    """Deterministic: a place keeps its split forever, no list to store."""
    digest = hashlib.sha256(f"{salt}:{place_key}".encode()).digest()
    u = int.from_bytes(digest[:8], "big") / 2**64   # uniform in [0, 1)
    return "test" if u < test else "val" if u < test + val else "train"

def place_key(lat, lon, cell_deg=0.01):
    # shortcut: grid cells split neighbours across a cell edge; use a buffer ring
    # or merge cells that are co-visible when that matters.
    return f"{round(lat / cell_deg)}:{round(lon / cell_deg)}"

def build_manifest(captures, benchmark_cells):
    rows = []
    for c in captures:   # dict: capture_id, lat, lon, t, n_images, pose_source ...
        key = place_key(c["lat"], c["lon"])
        if key in benchmark_cells:
            continue                      # benchmark places never enter training
        rows.append({**c, "place_key": key, "split": split_of(key)})
    return rows

def check_no_leak(rows):
    seen = {}
    for r in rows:
        assert seen.setdefault(r["place_key"], r["split"]) == r["split"], r["place_key"]
```

**Common trap.** A random 95 and 5 percent split of images is fine because the test images are new. They are new pixels of the same places. The model has seen those walls from a step to the left. Episodic training makes this worse, since an episode's mapping set and query set can then come from one capture. The score looks excellent and predicts nothing about a customer's unseen site.

**Going deeper.** Deployment decides the test. A Vega customer maps a site and localizes against it. The foundation model may never have seen that site, so the unseen-place split is the primary measure, with the map compiled fresh from mapping images at test time. Time robustness needs its own test: hold out the latest captures of each place, or only pairs with a long gap, and report by gap bucket. Geography matters too. A split by country or city tests whether architecture and street layout generalize, since a European old town differs from a campus. Stratify the test set by difficulty, device, country and time gap, and report per-stratum numbers. Leakage also arrives through benchmarks. The 2024 LGM post says MicKey was trained on a tiny fraction of Niantic's data, data it released to the academic community, which is the Map-free dataset. Vega's ranking on that benchmark is only convincing if the corpus excluded those places or the test ground truth stayed private, which the posts do not state. Pretrained encoders add another path: web-scale self-supervised backbones have seen famous landmarks, so an evaluation on landmarks overstates generalization (Inferred). Finally, never tune on the test split, and keep a separate validation split for model selection, so the final number is read once.

**Notes to keep**

- Split by place, not by image
- Hash the place id with a salt
- Freeze and checksum the manifest

**Terms**

- **Place-level split:** Assigning whole places to train, validation or test so none are shared.
- **Hash split:** Deterministic split from a hash of the place id and a salt.
- **Manifest:** Versioned table listing every capture, place, split and provenance.
- **Leakage:** Information from test data reaching training, directly or through near-duplicates.

**Check yourself**

**A new batch of places arrives next month. Which splitting method keeps every existing place in its current split without any stored list?**

A. Shuffle the full file list with a fixed seed and cut it again
B. Hash each place key with a fixed salt and threshold the result
C. Take the newest 2 percent of captures as test

**Answer:** Hash each place key with a fixed salt and threshold the result

A hash of the place key plus a fixed salt depends only on that place, so existing places never move. Reshuffling a list changes everything when the list grows, and a newest-captures rule changes every month.

**Interview question:** How do you split a corpus of hundreds of thousands of places so a benchmark number is trustworthy?

**What a strong answer contains:** A strong answer splits by place using a hash of a canonical place key with a recorded salt, built from co-registration components plus a geographic cell. It adds a held-out time split for time robustness, a country or city split for geography, and removes every public benchmark's places from training. It lists leakage tests: no place in two splits, a minimum test-to-train distance, and a retrieval check for near-duplicates. It freezes and checksums a manifest, stratifies reporting by difficulty and time gap, never tunes on test, and says what it cannot know about Niantic's own splits.

Sources: [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Li and Snavely · MegaDepth (CVPR 2018)](https://arxiv.org/abs/1804.00607); [Brachmann et al. · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021)](https://arxiv.org/abs/2109.00524); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Niantic · Large Geospatial Model (2024)](https://www.nianticspatial.com/blog/largegeospatialmodel)

### Labs in chapter 3

- **Data budget: places, captures and images become storage, throughput and GPU-hours:** Move the sliders from the defaults, which sit inside Niantic's words hundreds of thousands of places and hundreds of millions of images, and watch where the data loader or the cluster becomes the bottleneck.

## Chapter 4. A pile of captures becomes training data only when a sampler builds episodes from it

Topic: Sampling

Chapters 1 to 3 gave you geometry, lineage and data: posed captures of many places, co-registered across years. A model does not train on a pile of captures. It trains on episodes: a map of posed images and a query whose pose it must predict. This chapter is the sampler that turns captures into episodes. It sits before architecture because it fixes the task the architecture must solve: which overlaps, which time gaps, which map sizes, which unanswerable queries, in which proportions. Niantic's robustness claims about night, seasons and years apart are statements about what this layer shows the model. Each lesson names a knob, the evidence, and the trade-off.

### 4.1 Training happens in episodes: a posed map, then a query from the same place

Figure 4.1: One episode is a posed map plus a query. Illustrative. Top view of a toy place. Grey cones are map images, the accent cone is the query. **Reshuffle** draws a new episode.

Concept: Episodic training

**Predict first.**

**FastForward trains with a fixed number of mapping images in each episode. Which number?**

A. 1
B. 5
C. 500

**Answer:** 5

Its paper fixes five mapping images during training and varies only how many features it samples from them, between 250 and 1,000. At test time it uses 10 to 20 images. The one-image case belongs to the Map-free task, a different setting.

An **episode** is one training example for a model that must localize without training on the place. It holds a **map set**, the mapping images of one place with known poses and intrinsics, and a **query set**, one or more images of the same place whose poses the model must predict. The loss is computed on the query poses, never on the map. The idea comes from **meta-learning**. Matching Networks and Prototypical Networks train on sampled mini-batches called episodes, each built to mimic the few-shot task faced at test time, because training that matches the test condition improves generalization. MAML goes further: it trains parameters so that a few gradient steps on a new task generalize well. Per-scene methods such as ACE take the opposite path and train a new network for every scene. A foundation localizer has to accept a new map and a new query with no per-scene training, so its training batches must look like that job. An episode needs four decisions: which place, which images become the map, which become the query, and what counts as the label. Chapter 3 produced the captures. This chapter decides how to slice them.

**Why it matters.** The sampler defines the task the model learns. If every episode draws map and query from one capture, the model learns to match neighboring video frames and fails on a return visit a year later. If episodes mix captures, times and viewpoints, the model is forced to learn what stays the same about a place. A rebuild therefore treats the episode sampler as a core component with its own tests and dashboards, not as a data-loader detail.

**Example.** Illustrative. One place has 3 captures of 300 frames each, so 900 posed images. A single training episode picks 5 map frames from capture A, taken by day, and 1 query frame from capture C, taken at night two years later. Capture A alone offers 300 choose 5 different five-frame maps, about 2 x 10^10, and each can pair with 300 query frames in capture C. One place therefore offers trillions of distinct episodes. The limit is never data volume. The limit is which episodes the sampler chooses to show. Published reference points: the Map-free dataset gives each of its 460 training scenes two sequences from two different scans, and FastForward fixes 5 mapping images per training episode.

**What we know about Vega**

- [Niantic says] Vega was trained on hundreds of thousands of places and hundreds of millions of images, with places recorded multiple times in independent captures, in some cases years apart.
- [Published research] FastForward, a Niantic Spatial feed-forward localizer, trains on episodes of 5 mapping images plus a query, while ACE trains one network per scene. Whether Vega uses this exact episode shape is not published.
- [Inferred] A rebuild would likely draw map and query from different captures of one place, because the product promise is to build a map once and localize images taken later.

**How a team builds it.** Store a manifest per place: capture ids, capture times, image paths, poses in one shared frame, intrinsics, a day or night flag and a precomputed co-visibility matrix. The sampler reads only the manifest and a seed, and returns indices, so it stays cheap and repeatable. Seed it per worker and per epoch. Log every episode's place, capture ids, map size, overlap band and time gap, so a bad batch can be replayed. Put a difficulty histogram per epoch on the training dashboard. Unit test the invariants: no image is both map and query, every map image respects the time gap, and the same seed gives the same episodes.

**Sketch in code**

```python
def sample_episode(manifest, rng, k_map, band=(0.2, 0.85), min_gap_days=30):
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
    )
```

**Stand-out fact.** FastForward trains with a fixed five mapping images per episode and samples 250 to 1,000 features from them. At test time it uses 20 mapping images outdoors and 10 indoors, sampling 20 percent of each image's features.

**Common trap.** Training on random image pairs from the same scene is not episodic training. Pairs from one video are near duplicates, and a pair has no map, no abstention case and no map-size variation. Interviewers probe whether you see that the unit of sampling is the whole task: a map plus a query, drawn across captures, matching how the product is used.

**Going deeper.** Prototypical Networks report a design lesson that transfers: it can be extremely beneficial to train with a higher 'way' than will be used at test time. The analogue here is to train on harder or larger episodes than the median deployment, and to vary the map size instead of fixing it. MAML differs in a way that matters. It adapts parameters with gradient steps on each task. A localizer that compiles a map in seconds can take either shape: ACE-style per-place optimization of a head on a shared backbone, or a single forward pass as in FastForward. Niantic says Vega compiles a map in seconds but does not say how, so a rebuild should keep both open and let the training recipe follow from the choice. Episode cost is the second trade-off. Every episode pays to encode its map images and its query, so a query set of several frames per map amortizes the encoding over more supervised targets, at the price of correlated queries. The third point is leakage. Episodes from one place must stay in one data split, or the model is graded on places it trained on; chapter 3 covers splits. Finally, store the episode's difficulty with the episode, so training curves can be cut by difficulty bucket later.

**Notes to keep**

- Episode = posed map plus query
- Query comes from another capture
- Train the way you deploy

**Terms**

- **Episode:** One training example: a posed map set plus a query set from one place.
- **Meta-learning:** Training on many small tasks so that a new task needs little or no adaptation.
- **Query set:** The images whose poses the model must predict.

**Check yourself**

**Why should an episode's map and query come from different captures?**

A. The product localizes images taken after the map was built, so training must match that
B. Images from one capture cannot be given poses
C. A query must never overlap a map image

**Answer:** The product localizes images taken after the map was built, so training must match that

Returning at another time is the deployment case. Neighboring frames from one capture are near duplicates. Overlap is wanted, inside a band: the next lesson covers it.

**Interview question:** Define a training episode for a localization foundation model, and say why you would not just train on image pairs.

**What a strong answer contains:** A strong answer defines the episode as a posed map set plus a query set from one place, with the loss on query poses. It links the idea to meta-learning: episodes mimic the test task, as in Prototypical Networks. It contrasts per-scene training, as in ACE, with a model that must accept a new map with no scene-specific training. It says pairs lack a map-size dimension and an abstention case, and that pairs within one capture are near duplicates. It names the sampler decisions: place, capture, map images, query, label. It mentions drawing map and query from different captures so the task matches the product, and it names leakage between data splits.

Sources: [Snell et al. · Prototypical Networks for Few-shot Learning](https://arxiv.org/abs/1703.05175); [Finn et al. · Model-Agnostic Meta-Learning](https://arxiv.org/abs/1703.03400); [Brachmann et al. · Accelerated Coordinate Encoding (ACE)](https://arxiv.org/abs/2305.14059); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494)

### 4.2 Co-visibility scores decide which images may share an episode

Figure 4.2: Co-visibility scores decide which images may pair. Illustrative. Each dot is a posed image of one toy place; a line joins two images that see the same points. Drag the threshold to prune edges.

Concept: Co-visibility graphs

**Co-visibility** measures how much of the scene two images both see. An **overlap score** turns it into a number from 0 to 1. There are three common ways to compute it. First, count shared 3D points from an SfM reconstruction. The Map-free dataset ships an overlap score for every training pair, computed from SfM co-visibility, and MegaLoc treats two images as overlapping when at least 1 percent of 3D points are shared. Second, project points or depth maps from one camera into the other and test for visibility and depth agreement. Third, gate on pose alone: MegaLoc also calls two ScanNet views overlapping when they are less than 10 meters and 30 degrees apart. When a dataset gives no pairs, DUSt3R finds them with off-the-shelf retrieval and point matching, then verifies them. The scores for all pairs of a place form a **co-visibility graph**: images are nodes and scores are edge weights. A sampler selects positives by asking the graph for images whose edge to the query lies inside a band, for example 0.2 to 0.85.

**Why it matters.** Overlap is the dial that sets how hard the geometry is. Too high and the task is near-duplicate matching. Too low and the label is noise, since nothing is shared to anchor on. Niantic says Vega is trained on places recorded in independent captures, so a rebuild needs overlap scores that work across captures years apart. That is why co-registration in chapter 3 comes first.

**Example.** Published numbers: FastForward draws mapping images whose overlap with the query lies between 0.2 and 0.85, using the overlap scores released with the DUSt3R training pairs, and for datasets without overlap information it samples mapping images at random. The Map-free repository's dataset config discards training pairs outside 0.2 to 0.7 by default, and its 3d3d regression config overrides that to 0.4 to 0.8. Illustrative arithmetic: a place has 1,200 SfM points and 100 images. Image A sees 400 points, image B sees 300, and 200 are shared. Intersection over union is 200 divided by 500, so 0.40, which makes B a valid positive for A under the 0.2 to 0.85 and 0.2 to 0.7 bands.

**What we know about Vega**

- [Niantic says] Vega saw places recorded multiple times in independent captures, in some cases years apart.
- [Published research] Map-free releases per-pair overlap scores for its training scenes. FastForward trains with a band of 0.2 to 0.85, taken from the DUSt3R and MASt3R pair scores. Vega's own band is not published.
- [Inferred] Cross-capture overlap needs all captures of a place in one coordinate frame, so a rebuild would compute scores from the co-registered reconstruction, not from per-capture tracking poses.

**How a team builds it.** Do the heavy work once, offline, per place. Reconstruct or co-register all captures, keep the 3D points with per-image visibility, and compute the image-by-image score matrix with one boolean matrix product. Store it sparse: Map-free ships only pairs with non-zero overlap. Build it from depth or points that were occlusion-checked, because frustum overlap alone says 'inside the view cone' and not 'visible'. Spot check by plotting score against ground-truth pose distance. Scores that do not fall with distance mean bad poses or bad visibility. Version the matrix next to the manifest.

**Sketch in code**

```python
import numpy as np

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
    return np.flatnonzero((s >= lo) & (s <= hi) & (np.arange(len(s)) != q))
```

**Stand-out fact.** Map-free ships an overlap score for every pair of training frames with non-zero overlap, computed from SfM co-visibility, so that training pairs can be sampled by view overlap.

**Common trap.** Frustum overlap is not co-visibility. Two cameras whose view cones intersect can see different surfaces, because a wall or a building sits between them. A frustum test without depth or a point-visibility check overstates overlap, and the sampler quietly hands out pairs with nothing in common. Interviewers want you to ask what the score measures and how occlusion is handled.

**Going deeper.** The normalization matters. Intersection over union is symmetric and punishes a wide query against a narrow map image. Dividing by the query's visible points asks how much of the query the map image explains, which is closer to what a localizer needs, and it is asymmetric. For a map of K images, set-level coverage, the share of the query's points seen by at least one map image, is a better target than any single pair, so a sampler can bin on coverage and on best single overlap separately. The band is the second choice. Capping overlap near 0.85 removes near duplicates. FastForward says that sampling inside the band, instead of using retrieval, ensures larger scene coverage and encourages the network to read mapping features from diverse locations. A floor above zero keeps labels defined. Low and zero overlap pairs are not useless: they are the abstention and behind-the-object cases of the next lessons. They must be labelled as such, not mixed into positives. Third, scores are only as good as poses. SfM co-visibility inherits pose and scale error, and the Map-free paper calls such poses pseudo ground truth. Finally, cost is local: a place with 1,000 images needs a million scores, which is trivial, and a whole city never needs the full matrix.

**Notes to keep**

- Overlap score runs 0 to 1
- A band excludes duplicates and noise
- Frustum alone ignores occlusion

**Terms**

- **Co-visibility:** How much of the scene two images both see.
- **Overlap score:** A 0 to 1 number for co-visibility, often shared points over all points.
- **Co-visibility graph:** Images as nodes, overlap scores as edge weights.

**Check yourself**

**Two cameras have intersecting view cones. What else must you check before calling them co-visible?**

A. That the shared region is not hidden behind a surface, using depth or point visibility
B. That both images were taken in the same minute
C. That the two cameras have equal intrinsics

**Answer:** That the shared region is not hidden behind a surface, using depth or point visibility

A cone intersection says only that the same space lies in both views. A wall can block one camera from the surfaces the other sees, so visibility needs depth or per-point checks.

**Interview question:** How would you compute overlap scores and use them to select positives for a localization episode sampler?

**What a strong answer contains:** A strong answer starts from a co-registered reconstruction of each place, with 3D points and per-image visibility, ideally occlusion-checked with depth. It computes a pairwise score such as shared points over points either image sees, with one matrix product per place, and stores it sparse and versioned. It selects positives inside a band, naming a published example such as FastForward's 0.2 to 0.85, and explains why: a ceiling removes near duplicates, a floor keeps the label defined. It mentions set-level coverage for multi-image maps, handles low-overlap pairs as separate hard or abstention cases, and checks scores against pose distance.

Sources: [Niantic Labs · map-free-reloc repository](https://github.com/nianticlabs/map-free-reloc); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization)

### 4.3 Hard cases are mined on purpose, in buckets, or the model learns only easy returns

Figure 4.3: Hard cases come from quotas, not from chance. Illustrative. Share of 100 training episodes per difficulty bucket. The dark end of a bar is the part with no trustworthy label.

Concept: Difficulty buckets

A **hard case** is an episode where the query differs from the map in a way a naive matcher fails on. Four axes cover most of them. **Appearance**: time of day, season, weather, years of change, construction. **Viewpoint**: a large baseline, a different height, or a query from **behind the object**, with little or no overlap with any map image. **Ambiguity**: repeated structure such as identical windows or arcades, and symmetric scenes that look alike from opposite sides. **Scale and optics**: zoom, wide lenses and unknown intrinsics. Random sampling over-represents easy cases, because most image pairs in a capture are close in time and place. A **difficulty bucket** is a named slice of the episode space, defined by cheap metadata: the capture time gap, the sun elevation computed from timestamp and location, the overlap with the best map image, and whether the query lies outside the map's viewing arc. The sampler holds a quota per bucket, so each hard slice appears at a known rate instead of waiting to show up by chance.

**Why it matters.** Everything in Niantic's localization post is a hard case: after sunset, after a snowstorm, decades later, from behind a structure. A model meets those cases at the rate users create them, but it learns them at the rate the sampler shows them. Without buckets the rare but important cases drown in easy returns, and one average metric will not tell you they are failing.

**Example.** Illustrative quotas for a mixed training stream, summing to 100 percent: same day with overlap above 0.5, 25; same season with a gap under one month, 20; day to night, 15; across seasons, 12; gap over two years, 13; overlap below 0.2 or behind the object, 10; repeated or symmetric structure, 5. Published context: the Map-free dataset was built to include changing conditions, stark viewpoint changes and queries with low to no overlap with the reference, and the FastForward project page highlights opposing shots and symmetric scenes as extreme scenarios.

**What we know about Vega**

- [Niantic says] Vega localizes images after the sun has gone down, after a snowstorm, years or decades later, and from drastically different viewpoints. Classical matching struggles behind a structure that was mapped only from the front, because no points are co-visible.
- [Published research] The Map-free dataset and FastForward's extreme scenarios (opposing shots, symmetric scenes) define two of these hard slices. How Vega's sampler weights them is not published.
- [Inferred] A rebuild would likely tag every capture with time, sun elevation and season at ingest, because buckets need metadata that is cheaper than running a model on every pair.

**How a team builds it.** Compute bucket tags at ingest, not at sampling time. Sun elevation comes from the capture timestamp and location, and beats a brightness heuristic, because a dark indoor scan is not a night scan. Season needs the hemisphere. The time gap needs trustworthy timestamps, so keep clock errors out of the manifest. For viewpoint, use the pose arc: the angle between the query's viewing direction and the nearest map image. Repeated structure is harder to tag; mine it with retrieval, as the negatives lesson describes, and with matcher failures. Then audit: look at 50 episodes per bucket by eye, because a bucket tagged night that is really dusk wastes its quota.

**Common trap.** Do not simply sample the hardest episodes. The hardest pairs are often unsolvable or mislabeled: no shared points, a wrong pose, a scene that was demolished. Training on them teaches noise, not robustness. Hard cases should be hard but answerable, with a label you trust. The unanswerable ones belong in the abstention class, labelled as such.

**Going deeper.** There are two ways to find hard cases. The first uses metadata and geometry, as above. It is cheap, predictable and independent of any model. The second is online hard example mining: score candidate episodes with the current model and oversample the high-loss ones. It finds failures nobody tagged, but it chases label noise and costs inference on candidates, and nothing Niantic has published says Vega uses it. NetVLAD and MegaLoc do mine hard negatives for retrieval, with the same caveats. A sensible rebuild mixes both: fixed bucket quotas for the known axes, plus a small online-mined fraction. Difficulty is also not a single scalar. A night query at overlap 0.8 and a day query at overlap 0.1 are hard for different reasons, so report loss per bucket rather than one histogram. The lab's difficulty score combines best overlap, night and gap with made-up weights, only to show the shape. A real system would fit difficulty to the model's measured error. Bucket definitions also change what years apart means. A two-year gap in a stable plaza is easy, and the same gap at a building site is hard. Appearance change is a property of the place, not only of the clock, which is why mining from observed error stays valuable.

**Notes to keep**

- Tag buckets at ingest
- Quotas beat chance
- Hard but answerable

**Terms**

- **Difficulty bucket:** A named slice of episodes, defined by cheap metadata and sampled at a set rate.
- **Sun elevation:** The sun's angle above the horizon, computed from time and place; a robust night tag.
- **Hard example mining:** Oversampling items on which the current model has high loss.

**Check yourself**

**Why tag night from sun elevation rather than from image brightness?**

A. A dark indoor scan is not a night scan, and timestamp metadata is cheap and stable
B. Brightness cannot be computed from pixels
C. Sun elevation needs no timestamp

**Answer:** A dark indoor scan is not a night scan, and timestamp metadata is cheap and stable

Brightness confuses dark rooms, tunnels and underexposure with night. Sun elevation uses the capture time and place, which are already in the manifest, so the tag is cheap and consistent.

**Interview question:** Your localizer scores well on average but fails at night and from behind objects. How do you change the sampler?

**What a strong answer contains:** A strong answer says to stop trusting the average and report loss per difficulty bucket. It then adds buckets with fixed quotas: day to night using sun elevation computed from timestamps, season, long time gaps, low overlap and behind-the-object viewpoints, and repeated or symmetric structure mined with retrieval. It warns against sampling only the hardest pairs, since those include unsolvable or mislabeled cases, and routes unanswerable ones to an abstention class. It proposes a small online-mined share on top of fixed quotas, audits each bucket by eye, and validates the change on frozen per-bucket evaluation episodes.

Sources: [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Arandjelovic et al. · NetVLAD (CVPR 2016)](https://arxiv.org/abs/1511.07247); [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237)

### 4.4 Map size is a sampled variable: one image to hundreds, and a burst of query frames

Figure 4.4: The map budget is sampled, and coverage grows with it. Illustrative. Top view of a toy place. Grey cones are the map images you give the model; filled dots are query points the map also sees.

Concept: Map-budget sampling

A **map budget** is how much evidence an episode's map holds: the number of mapping images, and how many features or tokens are kept from them. A product sees a very wide range. Map-free relocalization uses one reference image. A phone scan can give hundreds. Niantic reports maps from thousands of images. A model trained at one budget fails at others, so the budget is sampled per episode. FastForward shows one concrete scheme: it fixes 5 mapping images in training but samples between 250 and 1,000 features from them, then at test time it keeps the map size constant whatever the number of views. **Multi-frame queries** are the other axis: a short burst of query frames with known relative motion. The Map-free benchmark offers a 9-frame track, and bursts help pin down metric scale. A **level-of-detail** episode changes the question again: the map covers a larger area at lower precision, so the target is a coarse pose with a looser threshold.

**Why it matters.** Vega's map is built from one image or thousands, and Niantic says maps of the same storage size can cover different area sizes. A model that only ever saw five-image maps has no reason to handle either end. Budget sampling is how the training set teaches the range, and it is the cheapest lever for compute: episode cost grows with map size, so the size distribution sets your training bill.

**Example.** Arithmetic from published numbers. FastForward says a map of 768 features equals 100 percent of the features of one mapping image, so one image gives 768 features. A training episode with 5 mapping images holds 3,840 candidate features and keeps between 250 and 1,000 of them, which is 7 to 26 percent. At test time, 20 outdoor images give 15,360 features, and sampling 20 percent gives about 3,000, which matches its stated N of 3,000. Illustrative: drawing map size log-uniformly from 1 to 64 images puts as many episodes between 1 and 8 images as between 8 and 64.

**What we know about Vega**

- [Niantic says] Neural maps build in seconds from thousands of mapping images or from one. Maps of the same storage size can cover areas of different size by relaxing precision. A single reference image forces Vega to infer metric scale, and multiple query images with known distances between them make the scale estimate more precise. Its embedded Map-free chart (a draft page) shows a median position error of 0.29 m for a single image and 0.23 m for a 9-frame burst. A second chart reports 95.3 percent localization success for coarse-to-fine localization against 88.9 percent when MegaLoc retrieval picks the fine map area, on 21 internal test scenes.
- [Published research] FastForward trains with 5 mapping images and 250 to 1,000 sampled features. The Map-free benchmark has a single-frame track and a multi-frame track of up to 9 query frames with device poses.
- [Inferred] Episodes with thousands of images cost too much for most training steps, so a rebuild would likely train on tens of images and rely on a fixed map budget to generalize upward. Niantic has not said how Vega is trained at that scale.

**How a team builds it.** Treat map size, feature budget and burst length as three independent samplers. Draw map size from a heavy-tailed distribution with a floor of 1, and keep a fixed share of exact one-image episodes, so the Map-free case is trained, not hoped for. Choose which images fill the map by policy: random inside the overlap band, farthest-point spread over camera positions, or retrieval top-K as deployment would do. FastForward compares such strategies at test time. VGGT makes a related trade for its batches: 2 to 24 frames from one scene, with a constant total of 48 frames per batch. For bursts, add noise to the known relative poses at the level of real tracking drift, or the model learns to trust poses production will not supply.

**Common trap.** More mapping images do not always mean a better map. A fixed-size map compresses everything into the same budget, so extra images improve coverage but not the token count. And training on large maps does not teach one-image behavior: the model never learns to infer metric scale from priors. Interviewers expect you to name both ends of the range and to say each needs its own training share.

**Going deeper.** Consider what each budget teaches. At one image the model must lean on world knowledge: object size priors, typical camera heights, symmetry. Scale error dominates, which is why Niantic's post singles it out and why multi-frame queries help. At five to twenty images the map has coverage and baseline, and the task is closer to multi-view matching. At hundreds or thousands the problem is compression and anchoring, which is what the map compiler in chapter 5 handles, and not something one forward pass can hold in memory as raw episodes. That tension suggests a staged recipe: small, dense episodes for most steps, rare large ones with a subsampled map, and held-out evaluation at sizes never trained. Level-of-detail episodes add area as a sampled variable: pick a sub-region radius, keep storage fixed, and relax the pose threshold with the radius, so the label becomes localize within r meters at coarse levels. Niantic reports that Vega's coarse localization was more likely to return a correct approximate position than MegaLoc retrieval. Multi-frame bursts bring a leakage trap: frames in one burst are near duplicates, so split data by place and capture, never by frame.

**Notes to keep**

- Sample map size per episode
- Train exact one-image cases
- Bursts pin down metric scale

**Terms**

- **Map budget:** The images in the map and the features kept from them.
- **Multi-frame query:** A short burst of query frames with known relative motion.
- **Level of detail:** A map that covers a larger area at lower precision.

**Check yourself**

**FastForward's map stays the same size at test time whether it uses 1 or 30 mapping images. How?**

A. It samples a fixed number of features from the mapping images
B. It discards all but one image
C. It retrains for each map size

**Answer:** It samples a fixed number of features from the mapping images

FastForward represents the map as a random set of features with a fixed count N, so adding images changes which features are available but not how many the network reads.

**Interview question:** How would you vary map size and query type across training episodes, and why?

**What a strong answer contains:** A strong answer samples map size per episode from a heavy-tailed distribution with a floor of 1, and keeps a fixed share of exact one-image episodes so the map-free case is trained. It cites FastForward's scheme of a fixed image count with a varied feature budget and a constant test-time map size. It adds multi-frame query bursts with known relative poses and realistic noise to teach metric scale, and level-of-detail episodes with looser thresholds at larger areas. It names cost: episode cost grows with map size, so the size distribution sets the compute bill. It says to evaluate at map sizes never trained and to split by place and capture.

Sources: [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Niantic Labs · map-free-reloc repository](https://github.com/nianticlabs/map-free-reloc); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Niantic Vega localization post, embedded charts (draft page)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651)

### 4.5 Training must include queries the map cannot answer, or the model never learns to abstain

Figure 4.5: Negatives teach the model to say no. Illustrative. Pick a query, then switch negatives off to see an overconfident model. Confidence numbers are teaching values, not Vega's.

Concept: Negatives and abstention

**Predict first.**

**NetVLAD treats images within 10 meters of a query as potential positives. How far away must an image be to count as a negative?**

A. Anything beyond 10 meters
B. Beyond 25 meters
C. Beyond 500 meters

**Answer:** Beyond 25 meters

NetVLAD's supplement mines negatives from images further than 25 meters. GPS alone cannot say whether images between the two distances show the same place, so a gap is left between positives and negatives.

A **negative episode** is one whose correct output is a refusal: the query cannot be localized in the map. There are three kinds. A **wrong-place** query comes from a different place, and is hard when the places look alike. An **out-of-map** query comes from the same place but sees nothing the map saw, such as the far side of a building mapped only from the front. A third kind, a degenerate query showing no place at all, such as blur or sky, is a design option. Without negatives, a model trained only on answerable episodes always returns a pose, because that was always right in training. The negative label feeds an abstention head, covered in chapter 6. Retrieval has a long record with wrong-place negatives. NetVLAD treats images within 10 m as potential positives and images further than 25 m as negatives, keeping the 10 hardest from 1,000 random ones plus the 10 hardest from the previous epoch. MegaLoc uses CliqueMining so each batch holds visually similar but geographically different places. Map-free scores methods by precision at each confidence threshold, because a query may share no overlap with the reference.

**Why it matters.** Niantic says Vega reports a localization failure when it cannot determine the pose, and calls that an important property of a reliable localization system. A failure signal has to be trained. Negative episodes are where its label comes from, and where the sampler sets the class balance that decides how often the model says no.

**Example.** Illustrative: a stream with 10 percent negatives, half wrong-place and half out-of-map. A model that always answers returns a correct pose on at most 90 percent of episodes and is wrong on every negative, so judge it by precision at each confidence threshold, as Map-free does, not by its answer rate. At 50 percent negatives the model risks abstaining on hard but answerable night queries. The lab's negative-fraction slider shows the cost: every negative displaces a positive episode, so the positive histogram thins. Published reference: NetVLAD uses 10 m and 25 m as its positive and negative distances, with a gap between them.

**What we know about Vega**

- [Niantic says] In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure.
- [Published research] Map-free evaluates precision against the share of queries a method accepts at each confidence threshold, because a query may share no overlap with the reference. NetVLAD and MegaLoc mine hard negatives from distinct but similar-looking places.
- [Inferred] A rebuild would likely sample the negative types at set rates and train a confidence output on them. Niantic has not said how Vega's failure signal is trained.

**How a team builds it.** Mine wrong-place negatives with a retrieval model: embed one image per place, then for each place list the nearest places beyond a safe distance. Mine out-of-map negatives inside a place by choosing queries whose overlap with every map image is near zero, as the lab does at 0.02 or less. Always leave a margin. MegaLoc's authors found incorrect GPS labels even in Mapillary and Street View data, and found useful predictions just outside the 25 m threshold counted as failures. Audit negatives by sampling: a wrong place that is really the same plaza under another place id teaches the model to abstain on valid queries. Report the abstain rate by negative type.

**Common trap.** Abstention is not a threshold you tune after training. If the model never saw an unanswerable query, its confidence carries little reliable information about them, and a threshold on it may not separate answerable from unanswerable cases. Interviewers probe whether you plan negatives in the data, a loss for them, and an evaluation that reports precision against coverage.

**Going deeper.** Class balance is a product decision. The negative fraction sets the prior the model learns: at 10 percent it expects most queries to be answerable. Real traffic may differ, for instance a user pointing at a place that was never mapped, so compare the training prior with the deployment prior and calibrate the abstention threshold on held-out data with deployment-like balance. Two interactions matter. First, negatives dilute positives: at a fixed batch size each negative displaces a positive episode, so raise batch size or total steps. Second, hard negatives and hard positives compete. A query from the back of a building is a negative if no map image sees it and a positive if some map image does, and the overlap threshold decides which. Choose the thresholds with a margin, such as the lab's ceiling of 0.02 for negatives against a floor of 0.2 for positives, so the in-between zone is left out of both classes. DUSt3R shows a softer route to the same end: its confidence-weighted loss lets the model flag pixels it cannot predict without explicit labels. Whether Vega uses labelled negatives, a confidence loss or both is not published.

**Notes to keep**

- Failure must be trained
- Three negative types
- Leave a margin

**Terms**

- **Negative episode:** An episode whose right answer is to refuse.
- **Out-of-map query:** A query from the same place that sees nothing the map saw.
- **Hard negative:** A wrong answer that looks right, such as a similar-looking place.

**Check yourself**

**Why leave a gap between the positive overlap floor and the negative overlap ceiling?**

A. Pairs in between are ambiguous, and labelling them either way adds noise
B. Pairs in between always show identical images
C. Negatives must always overlap more than positives

**Answer:** Pairs in between are ambiguous, and labelling them either way adds noise

A pair with 0.1 overlap is neither clearly answerable nor clearly not. A margin keeps the labels clean, as NetVLAD does with its 10 m and 25 m distances.

**Interview question:** How do you train a localizer to say no, and how do you decide the share of negatives?

**What a strong answer contains:** A strong answer builds negatives into the sampler: wrong-place queries, mined with a retrieval model so some look similar, and out-of-map queries from the same place with near-zero overlap. It leaves a margin between positive and negative definitions because labels such as GPS are noisy near thresholds. It trains a confidence or abstention output on them, covered in the loss chapter. It sets the negative share as a product choice, compares training and deployment priors, and calibrates on held-out data with deployment-like balance. It evaluates with precision against coverage, as Map-free does, reports the abstain rate by negative type, and audits negatives for mislabeled same-place pairs.

Sources: [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494); [Arandjelovic et al. · NetVLAD (CVPR 2016)](https://arxiv.org/abs/1511.07247); [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132)

### 4.6 A sampling schedule balances places, datasets and difficulty over training

Figure 4.6: A schedule sets the mix at each training step. Illustrative. Stacked share of each episode type as training progresses, and how place sampling shrinks the head. All values are teaching numbers.

Concept: Curriculum and balance

**Curriculum learning** presents examples in a meaningful order, from simpler to more complex, which Bengio and colleagues showed can speed convergence and improve the quality of the minimum reached. A sampler has three separate dials. **Place balance**: draw a place first, then images within it, so a landmark with ten thousand captures does not outweigh a street corner with two. The Map-free repository's regression configs use a scene-balanced sampler with 700 samples per scene, drawn with replacement. **Dataset mixing**: DUSt3R takes an equal number of pairs from each dataset every epoch, MASt3R does the same with 650 thousand pairs across 14 datasets, and VGGT picks a dataset first with similar weights, then a scene uniformly. FastForward balances indoor and outdoor examples. **Difficulty schedule**: the bucket mix changes with training progress, for example easy episodes first. DUSt3R also trains at 224 pixels before 512, a resolution curriculum, and ACE applies its curriculum to the loss rather than the data.

**Why it matters.** Niantic reports hundreds of thousands of places in Vega's training data, and, for its VPS, about a million fresh scans a week with hundreds of images each. Such data has a long tail: a few popular places and many seen once or twice. Plain image-level sampling would train on the head. Balance and schedule decide what the model learns from the data you paid to collect.

**Example.** Illustrative: 100,000 places, with 1,000 places holding 40 percent of all images. Sampling images uniformly gives that 1 percent of places 40 percent of the training signal. Sampling a place first gives every place an equal 1 in 100,000. A compromise samples places with probability proportional to image count raised to a power such as 0.5, which shrinks the head's share without giving a rarely seen place a full vote. Published reference: MASt3R draws 650 thousand pairs per epoch equally from 14 datasets, so a small dataset counts as much as a large one.

**What we know about Vega**

- [Niantic says] Vega was trained on hundreds of thousands of places and hundreds of millions of images. The current version is a beginning, and Niantic plans to scale the data and the model.
- [Published research] DUSt3R and MASt3R equalize datasets per epoch, VGGT picks datasets then scenes uniformly, FastForward balances indoor and outdoor, and ACE uses a loss curriculum. None of these is stated to be Vega's recipe.
- [Inferred] A rebuild would likely balance by place before image, and bring in hard buckets and negatives after a short easy warm-up. That order is a hypothesis to test by ablation.

**How a team builds it.** Make every schedule a config the sampler reads each step: bucket quotas, map-size distribution, negative fraction, dataset weights, place temperature. Log the realized mix, not the configured one, because rejection sampling changes it. Run schedules as ablations on a small model first: uniform mix, easy first, hard first, and constant mix. Metric flags matter when mixing datasets: MASt3R drops scale normalization only when ground truth is metric, and 10 of its 14 datasets are. Keep a per-dataset loss curve so one dataset's noise does not hide behind an average. Freeze evaluation episodes with fixed seeds so curves are comparable across schedules.

**Common trap.** Curriculum is not guaranteed to help. Bengio's results are on specific tasks, and a schedule that starts easy can leave the model unready for hard cases it sees rarely later. Large-scale recipes in the papers above mix datasets from the start with balanced weights. Interviewers want you to propose a schedule as a hypothesis, with a constant-mix baseline, and not present curriculum as a free win.

**Going deeper.** Dataset mixing has a metric dimension. Public posed datasets such as ScanNet++ or ARKitScenes are small next to hundreds of millions of geolocated images, but their ground truth is cleaner, and some are metric while others are not. Equal weighting per dataset, as DUSt3R and MASt3R do, protects clean small sources from being swamped. It also repeats them many times, so overfitting to small sources is a risk to watch. The long tail has a second form: place types such as plazas, forests, indoor corridors and rooftops. Balance across types, using a cheap tag from a scene classifier or map metadata, not only across places. Scheduling is also a systems matter. Reordering by difficulty makes batches less random, and sharded loaders (chapter 6) can often supply only approximate ordering. Schedules also age with the data: when a new source arrives, rerun the baseline comparison, because a quota tuned for one mix may no longer hold. Niantic says it will scale data and model, and each doubling is a reason to re-examine the schedule, not to carry it over.

**Notes to keep**

- Balance places before images
- Mix datasets with set weights
- Test curriculum against constant mix

**Terms**

- **Curriculum learning:** Ordering training examples from easier to harder.
- **Place-balanced sampling:** Choosing a place first, then images inside it.
- **Temperature sampling:** Drawing items with probability proportional to count raised to a power below 1.

**Check yourself**

**Why sample a place first and then images, rather than images uniformly?**

A. A few places hold most images and would dominate the training signal
B. Images cannot be indexed directly
C. It makes every episode smaller

**Answer:** A few places hold most images and would dominate the training signal

Image-level uniform sampling gives each place weight proportional to its image count, so popular landmarks crowd out the long tail of rarely scanned places.

**Interview question:** Design the sampling schedule for the first full training run of a localization foundation model.

**What a strong answer contains:** A strong answer starts with place-balanced sampling, perhaps with a temperature below 1, then sets dataset weights explicitly, as DUSt3R and MASt3R do with equal draws per dataset, and balances place types and indoor against outdoor. It lists the dials: bucket quotas, map-size distribution, negative fraction, time gap. It proposes a constant-mix baseline against easy-first and hard-first schedules, run as ablations on a small model, logs realized mixes and per-dataset losses, and freezes evaluation episodes. It treats curriculum as a hypothesis, and notes metric against non-metric data and that schedules must be re-tested when data grows.

Sources: [Bengio et al. · Curriculum Learning (ICML 2009)](https://ronan.collobert.com/pub/matos/2009_curriculum_icml.pdf); [Niantic Labs · map-free-reloc repository](https://github.com/nianticlabs/map-free-reloc); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132); [Leroy et al. · Grounding Image Matching in 3D with MASt3R](https://arxiv.org/abs/2406.09756); [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)](https://arxiv.org/abs/2510.00978); [Brachmann et al. · Accelerated Coordinate Encoding (ACE)](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Large Geospatial Model](https://www.nianticspatial.com/blog/largegeospatialmodel)

### Labs in chapter 4

- **Episode sampler: set the knobs, read the difficulty:** A toy world of 24 places, each captured 2 to 4 times, on different days, some at night. Move the knobs, then look at which episodes the sampler can produce and how hard they are. The picture shows one episode: map cameras in grey, the query in the accent color.

## Chapter 5. A plausible blueprint: encode, compile a map, decode coordinates, solve, and share the map across experts

Topic: Architecture

This is the heart of the book and the part most open to interpretation. Niantic has published what Vega does, not how it is built. So this chapter assembles a blueprint from public research: ViT encoders, ray-based pose conditioning, Perceiver-style compression into a fixed token budget, a cross-attention decoder that predicts scene coordinates, a RANSAC solver, and a mixture of experts. Each lesson gives tensor shapes and costs, and every claim about how Vega is built carries the label Inferred. It sits after geometry, lineage, data and sampling because each box here answers something those chapters set up: what a pose is, what the ancestors did, what data exists, and how episodes are cut.

### 5.1 Vega is plausibly an encoder, a map compiler, a query decoder and a robust solver in a row

Figure 5.1: The whole pipeline in five boxes. Illustrative blueprint. Shapes and sizes are teaching numbers, **not** Vega's published design; every claim about Vega is labeled.

Concept: End-to-end pipeline

**Predict first.**

**Niantic says the mapping images are not needed once the neural map exists. What does that force in the design?**

A. Localization reads only the compact map, so the map must hold everything the query decoder needs
B. Each query is first matched against stored thumbnails, then refined with the map
C. The model is retrained on every new place before it can localize there

**Answer:** Localization reads only the compact map, so the map must hold everything the query decoder needs

If the images are discarded, the map is the only place-specific input left at query time. Thumbnails would make the map a retrieval system, and retraining per place is the ACE approach that Niantic says Vega replaces.

Learned localizers can be drawn as five boxes. An **encoder** turns each image into patch tokens. **Pose conditioning** tags each mapping token with the ray it was seen along. A **map compiler** squeezes all mapping tokens into a fixed set of **map tokens**, the **neural map**. A **query decoder** lets query tokens attend to the map and outputs, for each pixel, a 3D **scene coordinate** and a **confidence**. A **robust solver**, PnP inside RANSAC, turns the 2D-3D pairs into a 6-DoF pose, or abstains. The first three boxes run once per place at mapping time. The last two run per query. A **mixture of experts** can sit beside the decoder and read the same map for other jobs, such as splat reconstruction. Every shape in this chapter is Inferred: a blueprint built from public papers, not Vega's published design. The closest public relative is FastForward, which has the encoder, ray tokens, cross-attention decoder, coordinate head and PnP-RANSAC, but keeps a sample of raw mapping features instead of compiling them.

**Why it matters.** A whiteboard answer needs one picture with shapes before any detail. The picture also separates what is stable across the lineage (ViT features, ray conditioning, coordinate regression, PnP-RANSAC) from the one step Niantic describes as new: compiling the map so the images can be thrown away. Interviewers probe exactly that boundary, so know which boxes are published research and which are a guess.

**Example.** Inferred shapes with Illustrative sizes, one street, N = 1,000 mapping images at 512×384. Images [B, 3, 384, 512] become patch tokens [B, 768, 1024] (T = 24 × 32 = 768 at patch 16, d = 1024). Ray tags [B, 768, 6] are projected to d and added. The compiler maps all N·T = 768,000 tokens to a map [M, D] = [4096, 512], fp16, 4.19 MB, against 590 MB of raw pixels: about 140 times smaller. A query [1, 3, 384, 512] gives tokens [1, 768, 1024]. The decoder cross-attends to the map and returns coordinates [1, 768, 3] and confidence [1, 768]. The solver keeps the confident 2D-3D pairs and returns a 4×4 pose with an inlier count, or a failure. Only the map survives between the two phases.

**What we know about Vega**

- [Niantic says] Vega compiles all mapping images into a compact neural map once, and the images are not needed for localization afterwards. The map can live on a server or a device. A query takes under 100 ms on average, and Vega reports a localization failure when it cannot determine the pose.
- [Published research] FastForward (Niantic Spatial, ICLR 2026) uses a ViT encoder, ray embeddings, self- and cross-attention between query and mapping features, a 3D coordinate head and PnP-RANSAC. Its map is a sampled set of N mapping features, not a compiled code.
- [Inferred] Vega is probably this pipeline with a learned compression step in front of the decoder. The failure report suggests a confidence or inlier test at the end. Nothing public says which encoder or decoder sizes Vega uses.

**How a team builds it.** Build the pipeline as swappable modules with fixed tensor contracts: tokens [B, N·T, d], rays [B, N·T, 6], map [B, M, D], coordinates [B, T, 3], confidence [B, T]. Start with the FastForward-like version, sampled features instead of a compiler, and get a number on a public benchmark. Then swap in the compiler and plot accuracy against map bytes. Keep the solver in plain code outside the network so failures can be debugged by dumping correspondences. Log per-stage latency from day one. Track recall at your thresholds, map bytes, build seconds per 1,000 images, query milliseconds and abstain rate.

**Sketch in code**

```python
def build_map(images, poses, K):            # once per place
    tok = encoder(images)                    # [N, T, d]   patch tokens
    rays = plucker_rays(poses, K, grid=T)    # [N, T, 6]   where each token looked
    return compiler(tok, rays)               # [M, D]      the neural map, stored fp16

def localize(query, neural_map, K_q):        # per query
    q = encoder(query[None])                 # [1, T, d]
    xyz, conf = decoder(q, neural_map)       # [T, 3] scene coords, [T] confidence
    pose, stats = solve_pnp(xyz, conf, K_q)  # 4x4 camera-to-world or None
    return pose if pose is not None else FAILURE
```

**Stand-out fact.** FastForward fixes the number of mapping features N, so its decoder cost and GPU memory stay roughly constant as mapping images grow. Its heaviest outdoor setup, top-20 images and N = 3,000, predicts query coordinates in 0.4 seconds on a V100, including feature extraction.

**Common trap.** Believing Vega is a bigger image-matching model that still keeps the images somewhere. Niantic says the images are not needed after compilation, and contrasts Vega with fast methods built on retrieval that keep the whole corpus in memory. A matcher over stored images is a different system whose map grows linearly with images.

**Going deeper.** Three families differ in what the query consumes. Structure-based maps (SfM) store 3D points with descriptors and need triangulation that can take hours. Scene coordinate regression maps (ACE) store a small network trained per scene; FastForward's table lists ACE's map as 4 MB of weights and 5 minutes of training. Feed-forward methods (DUSt3R, MASt3R, FastForward) store images or features and run a transformer per query. Vega, as Niantic describes it, keeps the small footprint of the second family and the no-training speed of the third. The price is that one network must learn what a map should hold. Niantic says each Vega map stores only information unique to the location, while world knowledge, such as how grass changes at sunset or that objects have backs, lives in the model weights. That splits the parameter budget: place-specific facts go through a narrow map, general priors sit in the decoder. A rebuild would size the decoder for the priors and the map for what priors cannot supply. The hard design question is the bottleneck between them.

**Notes to keep**

- Five boxes, two run at mapping time
- Map is the only place-specific input
- FastForward is the nearest public relative
- Every shape here is Inferred

**Terms**

- **Neural map:** Compact learned code of a place that a model reads at query time.
- **Scene coordinate:** The 3D point, in the map frame, that a pixel sees.
- **PnP-RANSAC:** Pose from 2D-3D pairs, made robust by sampling minimal sets and counting inliers.

**Check yourself**

**In FastForward, what happens to decoder cost and GPU memory as you add more mapping images?**

A. They stay roughly constant because the feature budget N is fixed
B. They grow with the square of the image count
C. They fall because more images give better features

**Answer:** They stay roughly constant because the feature budget N is fixed

FastForward samples a fixed N features from all mapping features, so the decoder sees the same number of map tokens whatever the image count. Extracting features from the mapping images still costs time unless they are cached.

**Interview question:** Draw the Vega pipeline on the whiteboard and say which boxes are certain.

**What a strong answer contains:** Encoder, pose conditioning, map compiler, query decoder, solver, in that order, with shapes: patch tokens [N·T, d], rays [N·T, 6], map [M, D], coordinates and confidence per query pixel, then a 4×4 pose. Be explicit that Niantic states the behavior: the map is compiled once, images are discarded, queries take under 100 ms, failure is reported, the output is metric. The internal layout is my inference from FastForward, SACReg and Perceiver, not Vega's published design. The one step I would flag as the real research risk is the compiler: it must keep what the decoder needs at a few MB per street. I would first build the sampled-feature baseline, then replace it and plot accuracy against bytes.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059)

### 5.2 The encoder turns each image into a few hundred patch tokens that a map can be built from

Figure 5.2: An image becomes a grid of tokens. Illustrative. Drag the patch size and watch the token count and the attention pairs change on a log scale.

Concept: ViT patch tokens

A **vision transformer (ViT)** cuts an image into square patches, flattens each, projects it to a vector of width d, adds position information and runs transformer blocks. A 512×384 image with patch size 16 gives (512/16) × (384/16) = 32 × 24 = 768 **patch tokens**. Self-attention cost grows with the square of the token count, so doubling an image's side length quadruples tokens and multiplies attention cost by about 16. Two choices matter for localization. The first is initialization. **DINOv2** and **DINOv3** are self-supervised ViTs. DINOv3 adds a method called Gram anchoring that stops dense patch features from degrading in long training, which matters because a localizer reads patch features, not only a global descriptor. Geometry-aware weights such as DUSt3R's are another start, and FastForward uses them. The second is resolution and aspect ratio. Phone photos are 4:3, video is 16:9, historic prints are anything. A ViT accepts any sequence length, but pretrained position embeddings must be adapted, and every crop or resize changes the intrinsics K, so K must be updated with the image.

**Why it matters.** The encoder is the only part that touches every mapping image, so it sets mapping throughput. Niantic's district figure, 500,000 images in under 5 minutes, is at least 1,667 images per second, so the encoder cannot be enormous. It also bounds what the map can contain: if patch features lose a texture, no later module brings it back.

**Example.** Illustrative cost check. A ViT-L has about 300 million parameters, so its linear layers cost roughly 2 × 300M × 768 ≈ 4.6 × 10^11 FLOPs per 768-token image, ignoring attention. At 1,667 images per second that is about 7.7 × 10^14 FLOPs per second, roughly 770 TFLOP/s sustained, which already keeps several GPUs busy for the encoder alone. A 7-billion-parameter encoder would cost about 23 times more. A rebuild at Niantic's stated speed would therefore favor a ViT-B or ViT-L class encoder, distillation, or fewer tokens per image.

**What we know about Vega**

- [Niantic says] Vega is trained on hundreds of millions of geolocated images and builds a place's neural map in seconds. Niantic does not say which image encoder it uses.
- [Published research] FastForward tokenizes images with a ViT at patch size 16 and width 1,024, initialized from DUSt3R and frozen. Only its decoder and heads are trained.
- [Inferred] A rebuild would start from a self-supervised or geometry-pretrained ViT and likely unfreeze it late at a low learning rate, because frozen features cannot adapt to cues that identify a place. Whether Vega does this is unknown.

**How a team builds it.** Bucket images by aspect ratio so batches need no padding. Train at a long side of 512 and test at 512 and 768 to see the resolution trade. Record K after every crop and resize, and unit-test it by projecting a known 3D point. Use bf16 and fused attention. Check the encoder alone first with a simple probe, such as feature matching between two views of one place, before joint training. When unfreezing, give the encoder a learning rate about ten times lower than the decoder and watch for dense feature degradation. Measure images per second per GPU, since it feeds the mapping budget directly.

**Stand-out fact.** DINOv3 trains a 7-billion-parameter ViT and adds Gram anchoring to keep dense feature maps from degrading in long training. Its authors report that the ViT-L distilled from it reaches performance close to the 7B teacher on many tasks.

**Common trap.** Assuming a bigger encoder means better localization. Past some size the encoder is the mapping bottleneck: tokens times images times layers. For a map built in seconds the question is features per FLOP, and whether features survive night, season and viewpoint change, not classification accuracy.

**Going deeper.** Token counts set both cost and spatial precision. At patch size 16, a 256×192 image gives 192 tokens, 512×384 gives 768, and 1024×768 gives 3,072. Attention over those grows 16 times per doubling, which is why FastForward trains at DUSt3R's 512 resolution and then keeps its map budget fixed. One patch token spans 16 pixels, so coordinates are per patch unless a dense head such as DPT upsamples them. Many tokens are redundant: FastForward notes that similar image areas add little new information, and it simply samples a subset at random. A learned compiler can do better than random sampling. Resolution also interacts with level of detail: a coarse map can be compiled from low-resolution tokens or from fewer of them. Distortion and unknown intrinsics push work into the encoder or a calibration head, which Chapter 7 covers for historic photos. Finally, ViT position embeddings are tied to the training grid. The ViT paper keeps patch size fixed at higher resolution, which lengthens the sequence and makes pretrained position embeddings less meaningful, so interpolation or rotary-style relative positions are needed for mixed aspect ratios.

**Notes to keep**

- Tokens = H·W / patch²
- Attention cost grows with tokens squared
- Encoder sets mapping throughput
- Update K on every crop

**Terms**

- **Patch token:** Vector summarizing one square patch of an image.
- **DINOv3:** Self-supervised ViT family trained with Gram anchoring for dense features.
- **Gram anchoring:** Training term that keeps dense patch features from degrading.

**Check yourself**

**A 1024×768 image at patch size 16 gives how many patch tokens?**

A. 3,072
B. 6,144
C. 768

**Answer:** 3,072

1024/16 = 64 and 768/16 = 48, and 64 × 48 = 3,072. That is four times the tokens of a 512×384 image and about 16 times the self-attention cost.

**Interview question:** Which encoder would you start with for a Vega-like system, and why?

**What a strong answer contains:** A ViT-B or ViT-L class model with patch 16, initialized from a self-supervised or geometry-pretrained checkpoint such as DINOv3 or DUSt3R, because both give dense patch features and the mapping path runs on every image. Use Niantic's stated 500,000 images in under 5 minutes, at least 1,667 images per second, to bound size: a ViT-L at 768 tokens already needs about 770 TFLOP/s, so a 7B encoder is out. Start frozen, as FastForward does, then unfreeze late at a low rate. Check feature quality with a matching probe before joint training, and keep K consistent through every crop. All of this is my inference, since Niantic has not named the encoder.

Sources: [Dosovitskiy et al. · An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929); [Oquab et al. · DINOv2: Learning Robust Visual Features without Supervision](https://arxiv.org/abs/2304.07193); [Siméoni et al. · DINOv3](https://arxiv.org/abs/2508.10104); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132); [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization)

### 5.3 Known poses enter as a ray per patch, so every token carries where it was seen from

Figure 5.3: Every token carries a ray. Top view of a level camera. The six numbers under the picture are the Plücker code of the center ray.

Concept: Plücker ray embeddings

A patch token says what a region looks like, not where it points. **Pose conditioning** adds that. The standard trick is a **ray embedding**: for each patch center pixel, use the intrinsics K and camera rotation to compute the ray direction d, then encode origin and direction. **Plücker coordinates** do this with a six-vector (d, m), where m = p × d for any point p on the ray. Sliding p along the ray leaves m unchanged, so each ray has exactly one code. Light Field Networks use Plücker coordinates to parameterize 360-degree light fields. Cameras as Rays (RayDiffusion) represents a camera as a bundle of Plücker rays, one per image patch. FastForward encodes each mapping token's camera origin and ray direction with Fourier features, projects them with an MLP to width d, and adds them to the token. It first normalizes the scene: one mapping pose becomes the origin and the largest translation is scaled to 1. A **camera token** is another option, one learned token per image; VGGT appends camera tokens so the network can predict cameras. **Unposed mode** drops the ray embedding, so the model must infer relative poses itself.

**Why it matters.** Without ray conditioning a compiler cannot place anything in space, and metric output depends on the mapping poses supplying scale. Per-token rays give the compiler the geometry it needs to build spatial structure instead of an appearance bag. Niantic also says Vega works both with and without mapping poses, so a rebuild needs both modes.

**Example.** Worked example. A camera sits at p = (2, 0, 1.5) m and a patch looks along d = (0, 1, 0). Then m = p × d = (0·0 − 1.5·1, 1.5·0 − 2·0, 2·1 − 0·0) = (−1.5, 0, 2), so the Plücker vector is (0, 1, 0, −1.5, 0, 2). Move p along the ray to (2, 5, 1.5) and m is still (−1.5, 0, 2). With 8 Fourier frequencies, the 6 values become 6 × 2 × 8 = 96 sine and cosine terms plus the 6 raw values, 102 inputs. An MLP maps them to the token width, for example 1,024, and the result is added to the patch token.

**What we know about Vega**

- [Niantic says] Mapping can start from images with known poses, which a scanning device or structure-from-motion software may supply, or without poses. In the unposed case the map is still built in seconds and hundreds or thousands of images are registered in well under a minute. Vega also estimates intrinsics when missing.
- [Published research] FastForward adds a Fourier-encoded ray embedding to each mapping token and normalizes scene scale. RayDiffusion and Light Field Networks use Plücker rays. VGGT predicts cameras from camera tokens.
- [Inferred] One model most plausibly handles both modes by randomly dropping pose inputs in training: with poses, rays condition the tokens; without, a camera head predicts them as in VGGT. Niantic has not said how Vega does it.

**How a team builds it.** Frame conventions cause more bugs than any attention detail. Write a unit test that unprojects a pixel with a known depth, transforms it, and reprojects it, and a second test that confirms the Plücker moment does not change when the origin slides along the ray. Re-center every place in a local frame before encoding, since global coordinates lose precision. Inject small pose noise in training, a few centimeters, so the model tolerates drift from the visual-inertial odometry that produces most real mapping poses. Train with pose dropout so unposed mode is not an afterthought. Evaluate posed and unposed maps of the same place side by side.

**Sketch in code**

```python
def plucker_rays(K, R_wc, c, H, W, stride=16):
    """K: [3,3] intrinsics, R_wc: [3,3] camera-to-world rotation, c: [3] camera center."""
    v, u = torch.meshgrid(torch.arange(stride // 2, H, stride),
                          torch.arange(stride // 2, W, stride), indexing="ij")
    pix = torch.stack([u, v, torch.ones_like(u)], -1).float()   # [h, w, 3] patch centers
    d = pix @ (R_wc @ torch.linalg.inv(K)).T                    # ray directions in world frame
    d = d / d.norm(dim=-1, keepdim=True)
    m = torch.cross(c.expand_as(d), d, dim=-1)                  # moment: same along the whole ray
    return torch.cat([d, m], -1).reshape(-1, 6)                 # [h*w, 6] -> Fourier -> MLP -> d
```

**Stand-out fact.** In FastForward's appendix, removing scene scale normalization drops its 10 cm, 10 degree accuracy on Cambridge Landmarks from 26.7 percent to 1.8 percent, because the large outdoor scenes have scale ranges the model did not see in training.

**Common trap.** Thinking that a ray embedding hands the model the answer. It tells each token where its camera looked, not what lies along the ray. The model must still work out depth and scene structure from appearance across views, which is why the learned compiler and decoder are needed at all.

**Going deeper.** Plücker coordinates are redundant: six numbers for a four-dimensional space of lines, but Light Field Networks argue they represent all oriented rays without singular directions, and they suit scenes with no bound. Their invariance to the origin along the ray is useful here, since two cameras looking down the same line give identical codes. The cost is that position along the ray is lost, which is fine because depth is exactly what is unknown. FastForward uses origin plus direction instead, which keeps camera position explicit. Fourier encoding needs a sensible scale: frequencies tuned for a normalized scene saturate in a kilometer-wide area, which is what the scale normalization above repairs. Geolocated data adds a trap. Earth-centered coordinates are around 6.4 million meters from the origin, so encode poses in a local east-north-up frame per place, with gravity along an axis. Per-patch rays cost N·T × 6 inputs; per-image camera tokens cost N, far fewer, but give the compiler less to anchor spatial structure on. Unposed mode shifts the burden to the network: it must predict poses for registration, so the training set needs poses as targets, not only as inputs.

**Notes to keep**

- Ray per patch, not per image
- Plücker moment is origin-invariant
- Normalize scale and re-center frames
- Unposed mode needs pose dropout

**Terms**

- **Plücker coordinates:** Six-number code (d, p×d) for an oriented ray.
- **Ray embedding:** Per-token encoding of camera origin and ray direction.
- **Camera token:** One learned token per image that carries or predicts its camera.

**Check yourself**

**A ray passes through p = (2, 0, 1.5) with direction (0, 1, 0). What is its Plücker moment m = p × d?**

A. (−1.5, 0, 2)
B. (0, 1, 0)
C. (2, 0, 1.5)

**Answer:** (−1.5, 0, 2)

The cross product is (py·dz − pz·dy, pz·dx − px·dz, px·dy − py·dx) = (0 − 1.5, 0 − 0, 2 − 0) = (−1.5, 0, 2). Any other point on the ray gives the same m.

**Interview question:** How would you tell the model where the mapping images were taken?

**What a strong answer contains:** Compute a ray for each patch center from K and the camera rotation, encode it as a Plücker six-vector or origin plus direction, expand with Fourier features, project with an MLP and add it to the patch token, as FastForward does with its ray embedding. Normalize the scene first: one pose to the origin, translations scaled to 1, then multiply outputs by the scale to recover meters. Use a local gravity-aligned frame. For unposed maps, train with pose dropout and add a camera head that predicts poses from camera tokens, as VGGT does. Niantic says Vega supports both modes, but how it does so is unpublished, so I would present this as one plausible design.

Sources: [Sitzmann et al. · Light Field Networks](https://arxiv.org/abs/2106.02634); [Zhang et al. · Cameras as Rays: Pose Estimation via Ray Diffusion](https://arxiv.org/abs/2402.14817); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978); [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651); [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization)

### 5.4 A fixed set of latent tokens cross-attends to all mapping tokens, and that set is the map

Figure 5.4: Many tokens squeeze into a fixed map. Illustrative. The map is a byte budget; area per token is a dial. Costs use 1,000 images at 768 tokens each.

Concept: Set-to-latent map compiler

**Predict first.**

**A map has 4,096 tokens of width 512, stored in fp16. About how large is it?**

A. 4.2 MB
B. 42 MB
C. 420 KB

**Answer:** 4.2 MB

4,096 × 512 values is 2,097,152 values, and fp16 uses 2 bytes each, so 4,194,304 bytes, about 4.2 MB. In int8 it would be about 2.1 MB.

A **map compiler** turns a variable-size set of mapping tokens, N images times T tokens each, possibly millions, into a fixed set of **map tokens**, M × D. The Perceiver recipe does it with **latent tokens**: M vectors act as queries, the mapping tokens are keys and values, and **cross-attention** lets each latent pull in what it needs. A few latent self-attention blocks then mix them. Cross-attention costs about 4·M·L·d FLOPs for L = N·T input tokens, linear in images, against 4·L²·d for full self-attention. Perceiver IO adds output queries, which the decoder lesson reuses. **Map size** is a budget: bytes = M × D × bytes per value. **Spatial anchoring** gives each latent a 3D location, for example a cell on a grid, so it only attends to tokens whose rays pass nearby and a query can tell where a latent lives. **Level of detail (LOD)** keeps M fixed while enlarging the area per token, which relaxes precision. The lab below lets you move all these dials.

**Why it matters.** This box is where Niantic's headline claims live: seconds to build, a few megabytes per street, images discarded, same storage at different area sizes. If you can state the budget equation and the cost of attention, you can answer how big the map is and how mapping time scales, with numbers.

**Example.** Illustrative. A street of 200 m × 20 m is 4,000 m². M = 4,096 tokens of width 512 in fp16 is 4.19 MB, or 2.10 MB in int8, about one token per square meter, so one token covers a cell roughly 1 m on a side. The same bytes at a 4 m cell cover 16 times the area, 65,536 m². Niantic's 100,000 m² district at a 1 m cell would need about 100,000 tokens, 102 MB in fp16 at width 512; at a 4 m cell it needs 6,250 tokens, 6.4 MB. Niantic published the district build time, not a district map size.

**What we know about Vega**

- [Niantic says] Everything Vega knows about a place is in the neural map. An entire street takes a few megabytes. Maps of the same storage size can cover areas of different size by relaxing precision. Vega decided for itself what to store; it was not forced to resemble a point cloud.
- [Niantic says] In Niantic's embedded chart over 21 internal test scenes, coarse-to-fine localization with Vega's own coarse map reached 95.3 percent success, against 88.9 percent when MegaLoc retrieval chose the fine map area.
- [Published research] The Perceiver uses cross-attention from a small latent array to cut attention cost from quadratic to linear in input size. ACE's map is 4 MB of network weights per scene; SACReg compresses a database image from 3.7 MB to 115 kB with product quantization.
- [Inferred] A rebuild would likely use learned latents with 3D anchors and nested token budgets for LOD. Whether Vega's map is a token set, network weights, a grid or something else is unpublished.

**How a team builds it.** Pick M by a byte budget, not by accuracy, then plot accuracy against bytes as an ablation. Train with random M, random area and random image counts, down to a single image, so one model serves every budget. Add quantization-aware training for int8 maps. For large areas, tile: each tile has its own latents and attends only to images whose frusta overlap it, using the known poses to gate the attention, which keeps build time linear in area. Test determinism: the same images in a different order should give a near-identical map. Measure bytes per square meter, build seconds per 1,000 images, and accuracy against retrieval at equal bytes.

**Sketch in code**

```python
class MapCompiler(nn.Module):
    def __init__(self, M=4096, D=512, d=1024, heads=8, depth=4):
        super().__init__()
        self.latents = nn.Parameter(torch.randn(M, D) * 0.02)     # learned slots (optionally 3D-anchored)
        self.kv = nn.Linear(d, D)
        self.ray = nn.Sequential(nn.Linear(102, D), nn.GELU(), nn.Linear(D, D))
        self.cross = nn.ModuleList(nn.MultiheadAttention(D, heads, batch_first=True) for _ in range(depth))
        self.mix = nn.ModuleList(TransformerBlock(D, heads) for _ in range(depth))   # latent self-attention
        self.norm = nn.LayerNorm(D)

    def forward(self, tok, rays):
        # tok [B, N*T, d] image tokens, rays [B, N*T, 6] Plucker rays
        kv = self.kv(tok) + self.ray(fourier(rays, bands=8))      # [B, N*T, D]
        z = self.latents.expand(tok.size(0), -1, -1)              # [B, M, D]
        for cross, mix in zip(self.cross, self.mix):
            z = z + cross(self.norm(z), kv, kv, need_weights=False)[0]   # O(M * N*T * D)
            z = mix(z)                                                    # O(M^2 * D)
        return z.half()                                           # [B, M, D] -> the neural map
```

**Stand-out fact.** Perceiver authors note that ImageNet images at 224 resolution have 50,176 pixels, while the latent array is a small hyperparameter. Cross-attention into it reduces attention cost from quadratic to linear in the input size.

**Common trap.** Thinking a fixed token budget means a fixed area. The budget is bytes, and area per token is a dial: the same bytes covering 16 times the area means a four times coarser cell, which is the level-of-detail trade Niantic describes. Also, a few megabytes per street is not a per-square-meter figure until someone fixes the street size.

**Going deeper.** Scale the costs for 1,000 images of 768 tokens at width 1,024, so L = 768,000. Full self-attention costs 4·L²·d ≈ 2.4 × 10^15 FLOPs per layer, and a naive score matrix would hold 5.9 × 10^11 entries, over a terabyte in fp16 per head. Cross-attention from M = 4,096 latents costs 4·M·L·d ≈ 1.3 × 10^13, about 187 times less, and its score matrix is 4,096 × 768,000. That is why compiling through latents is the only plausible way to ingest thousands of images in seconds. The cost of the latent route is information: M latents compete for L tokens, so accuracy at a given byte budget depends on what each latent learns to store. Alternatives are FastForward's random sampling, which needs no learning but keeps raw features; ACE's network weights, which need training per scene; hash grids; and Gaussian splats, which suit rendering but are large. Incremental updates are a design choice: a new image could be added by one more cross-attention pass into the existing latents, which is cheap but order-dependent, or by re-running the compile. Maps are also tied to the model version that wrote them, which Chapter 7's update lesson returns to.

**Notes to keep**

- Map bytes = M × D × bytes
- Cross-attention is linear in images
- Same bytes, bigger area, coarser cell
- Few MB per street is Niantic's marker

**Terms**

- **Latent tokens:** Learned queries that gather information from many inputs.
- **Spatial anchoring:** Giving each map token a 3D location so queries can find it.
- **Level of detail (LOD):** Coarser maps that cover more area at the same size.

**Check yourself**

**You double the cell side of a map at a fixed token count. What happens to the area it covers?**

A. It quadruples
B. It doubles
C. It stays the same

**Answer:** It quadruples

Each token covers a cell of side s, so M tokens cover M·s² of ground. Doubling s multiplies the area by four, at the same bytes and with coarser precision.

**Interview question:** How would you compress thousands of images into a few-megabyte map?

**What a strong answer contains:** Encode every image to patch tokens with ray embeddings, then run a Perceiver-style compiler: M learned latent tokens cross-attend to all N·T tokens, with latent self-attention in between. Cost is linear in images, 4·M·L·d, instead of quadratic. Size is M × D × bytes: 4,096 × 512 × 2 is 4.2 MB. Give latents 3D anchors, tile large areas, and train with random M, areas and image counts so one model also supports level of detail. Quantize to int8 for half the size. Plot accuracy against bytes to choose M. Niantic says the map is compiled once and images are discarded, but the compiler design is my inference, labeled as such.

Sources: [Jaegle et al. · Perceiver: General Perception with Iterative Attention](https://arxiv.org/abs/2103.03206); [Jaegle et al. · Perceiver IO: A General Architecture for Structured Inputs & Outputs](https://arxiv.org/abs/2107.14795); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059); [Revaud et al. · SACReg: Scene-Agnostic Coordinate Regression for Visual Localization (Naver Labs Europe, 2023)](https://arxiv.org/abs/2307.11702); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978); [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Vega localization post, embedded charts (draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html)

### 5.5 The decoder predicts a scene coordinate for every pixel, and geometry finds the pose

Figure 5.5: The decoder predicts a point for every patch. Illustrative toy street. Each patch gets a scene coordinate and a confidence; block part of the image and watch confidence fall.

Concept: Scene coordinate decoding

A **query decoder** takes the query image's patch tokens and the map and outputs, for each pixel or patch, a **scene coordinate** X in 3D, the point in the map frame that this pixel sees, plus a **confidence** C. This is **scene coordinate regression (SCR)** as in DSAC and ACE, with one change: the scene lives in the map input, not in the network weights. SACReg and FastForward show the pattern in public. SACReg takes database images with sparse 2D-3D annotations plus a query, uses cross-attention to predict a dense 3D coordinate map and a confidence, and fuses predictions across database images by confidence. FastForward runs self- and cross-attention between query features and the map features and uses a DPT head for coordinates. The alternative is **direct pose regression**, which outputs a pose without correspondences. Correspondences generalize better: each pixel is a local vote, outliers can be filtered by RANSAC, confidence is per pixel, and the network learns appearance to position rather than memorizing a global answer. The Perceiver IO idea of output queries also suggests a second use: query with virtual rays or 3D points to decode a point cloud from the map.

**Why it matters.** The decoder is where the map is read, so it decides what the map must contain. It also produces the evidence the solver uses to say no. Niantic reports failures, outputs metric poses and can show the map as a point cloud, and all three are natural with explicit coordinates and confidences.

**Example.** Illustrative cost for one query: T_q = 768 tokens, M = 4,096 map tokens, width 1,024, 12 decoder layers. Cross-attention scores are 768 × 4,096 ≈ 3.1 million per head per layer. Cross-attention FLOPs are about 4·768·4096·1024 ≈ 1.3 × 10^10 per layer, self-attention about 2.4 × 10^9, MLP and projections about 10^10. Over 12 layers that is roughly 3 × 10^11 FLOPs, a few milliseconds on a modern GPU at partial use. Real latency is dominated by memory movement, the encoder and the solver. For scale, FastForward reports 0.4 seconds on a V100 in its heaviest outdoor setup, which includes extracting features from 20 mapping images.

**What we know about Vega**

- [Niantic says] Vega's outputs are metric: it estimates the relative position of map and query in meters. When it cannot determine the query position it reports a localization failure. It can decode the neural map into a 3D point cloud on request.
- [Published research] SACReg and FastForward predict dense 3D coordinates and confidence from a query plus map information using cross-attention. DUSt3R-style confidence loss trains the confidence output.
- [Inferred] A scene coordinate head with a solver is the most plausible query path, since it gives per-pixel evidence for failure reports. A point-cloud decode is probably a second head or query type on the same map. Direct pose regression is possible but would be a surprise.

**How a team builds it.** Debug by visualization. Render the predicted coordinates as a colored point cloud, reproject them into the query image, and color pixels by confidence. Sky, glass and moving objects should be low confidence. Initialize from a DUSt3R or MASt3R-style checkpoint if one is available. Supervise the map-side tokens with an auxiliary coordinate head as FastForward does. Cache each decoder layer's map keys and values after loading a map so a query only pays for its own tokens. Log coordinate error by distance and by place type, and keep a gallery of the worst queries for each release.

**Sketch in code**

```python
class QueryDecoder(nn.Module):
    def __init__(self, d=1024, D=512, depth=12, heads=16):
        super().__init__()
        self.blocks = nn.ModuleList(DecBlock(d, D, heads) for _ in range(depth))
        self.coord = nn.Linear(d, 3)      # FastForward uses a DPT head for dense output
        self.conf = nn.Linear(d, 1)

    def forward(self, q_tok, map_tok, scale):
        # q_tok [B, T, d] query patch tokens; map_tok [B, M, D] the neural map
        x = q_tok
        for blk in self.blocks:
            x = x + blk.self_attn(x)                   # O(T^2 d): the query sees itself
            x = x + blk.cross_attn(x, map_tok)         # O(T * M * D): the query reads the map
            x = x + blk.mlp(x)
        xyz = self.coord(x) * scale                    # metric scene coordinates [B, T, 3]
        conf = 1 + F.softplus(self.conf(x)).squeeze(-1)    # [B, T], DUSt3R-style C > 1
        return xyz, conf
```

**Stand-out fact.** SACReg trains from CroCo pretrained weights, predicts a dense 3D coordinate map and confidence by cross-attention, and fuses per-image predictions by confidence. It also shows that database images with 2D-3D annotations compress from 3.7 MB to 115 kB per image with product quantization.

**Common trap.** Believing a direct pose head would be simpler and just as good. Absolute pose regression behaves like image retrieval, generalizes poorly to new places, and gives no inliers to check. Coordinates plus a solver cost a little more code, but they give geometry you can test and a natural place to say no.

**Going deeper.** FastForward trains with the DUSt3R confidence loss: the sum over pixels of C·ℓ minus α·log C, where ℓ is the Euclidean distance to the ground-truth coordinate. A network can lower the loss on hard pixels by lowering C, but pays a log penalty, so confidence becomes an uncertainty estimate. Chapter 6 covers calibration. FastForward also lets the map features attend back to the query, so each query changes the map representation in a single pass. A compiled, stored map suggests a one-way read instead, which allows caching the map's keys and values per layer. For a 4,096-token, width-512 map and 12 layers, cached keys and values hold 2 × 4,096 × 512 × 2 bytes × 12 ≈ 100 MB on the GPU, though the map on disk is 4.2 MB. A pointmap decoder as in DUSt3R can output metrically consistent coordinates for query images. Repeated structure and symmetry give two valid answers; a single regression head averages them to nonsense, so a rebuild should watch for low confidence, mixture outputs, or retrieval cues as disambiguators. Dense output at patch granularity is also a precision floor, and sub-patch refinement is a late optimization.

**Notes to keep**

- Per-pixel coordinate plus confidence
- Scene lives in the map input
- Direct pose heads behave like retrieval
- Cache map keys and values

**Terms**

- **Scene coordinate regression:** Predicting a pixel's 3D point in the map frame.
- **Confidence:** Per-pixel score for how much to trust a coordinate.
- **Direct pose regression:** Output a pose without correspondences or a solver.

**Check yourself**

**Why do correspondences plus a solver usually generalize better than a direct pose head?**

A. Each pixel gives a local, checkable vote, and RANSAC can reject outliers
B. A direct pose head cannot be trained on posed images
C. Correspondences make the network smaller

**Answer:** Each pixel gives a local, checkable vote, and RANSAC can reject outliers

Pixel-level coordinates are local and consistent with geometry, so a solver can discard bad ones and report inliers. A direct head must produce one global answer that behaves like retrieval.

**Interview question:** Why predict scene coordinates instead of a pose directly?

**What a strong answer contains:** Scene coordinates are local, so each pixel carries independent evidence. A RANSAC solver can discard outliers such as sky and moving objects, and the inlier count and spread give a principled failure signal. Direct pose regression behaves like image retrieval, generalizes poorly, and hides its uncertainty. I would use cross-attention from query tokens into the map, a DPT-style head for dense coordinates and a confidence trained with the DUSt3R loss, supervising map-side tokens as FastForward does. The same decoder can be queried with virtual rays to decode a point cloud, as Perceiver IO suggests. Niantic says Vega reports failures and can decode points, which fits this, but the exact head is my inference.

Sources: [Revaud et al. · SACReg: Scene-Agnostic Coordinate Regression for Visual Localization (Naver Labs Europe, 2023)](https://arxiv.org/abs/2307.11702); [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132); [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R](https://arxiv.org/abs/2406.09756); [Jaegle et al. · Perceiver IO: A General Architecture for Structured Inputs & Outputs](https://arxiv.org/abs/2107.14795); [Brachmann et al. · DSAC: Differentiable RANSAC for Camera Localization](https://arxiv.org/abs/1611.05705); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization)

### 5.6 A weighted PnP-RANSAC turns coordinates into a pose, and the same evidence decides when to abstain

Figure 5.6: Robust solving keeps the good points or says no. Illustrative. Raise the confidence threshold or switch to a wrong place and see when the solver abstains.

Concept: Robust pose solver

**PnP** (Perspective-n-Point) finds the camera pose from n pairs of 2D pixels and 3D points. Three pairs give a few candidate poses; a fourth picks the right one. **RANSAC** samples minimal sets, builds a pose from each, counts **inliers** whose reprojection error is under τ pixels, keeps the best, then refines with Levenberg-Marquardt on the inliers. **Weighted** means the confidence from the decoder selects and weighs pairs: drop pixels below a threshold, cap the count, and minimize the sum of w_i·ρ(reprojection error) with a robust kernel ρ. FastForward filters by confidence, caps at 5,000 correspondences, and its PnP-RANSAC takes about 0.1 seconds. **DSAC** made hypothesis selection differentiable by sampling hypotheses with a probability; it matters for training through the solver, not for inference. **Intrinsics**: when K is unknown, search focal length or predict ray directions. **Metric scale** comes from metric mapping poses; a single-image map must infer it, and several query frames with known distances help. **Abstention** returns failure when the evidence is weak: few inliers, a low inlier ratio, poor spatial spread or low confidence mass.

**Why it matters.** The solver is the last line of defense, and a wrong pose delivered with confidence is worse than no pose. Niantic stresses that Vega reports a failure when it cannot determine the pose. A rebuild needs an explicit rule for when to say no, and it must be calibrated, not hopeful.

**Example.** Illustrative. After confidence filtering, 5,000 correspondences remain. With 4-point samples and inlier ratio w, RANSAC needs k = ln(1 − 0.99) / ln(1 − w⁴) samples for 99 percent confidence. At w = 0.38 that is about 219; 256 hypotheses suffice. At w = 0.10 it is about 46,000, which is not worth running. A correct query ends with 1,900 inliers, 38 percent, spread across the image: accept. A wrong-place query ends with 120 inliers, 2.4 percent, in one corner: abstain. A camera with width 1,000 px and focal length 800 px has horizontal FoV 2·atan(500/800) ≈ 64 degrees.

**What we know about Vega**

- [Niantic says] In the rare cases where Vega cannot determine the query position, it reports a localization failure. Outputs are metric. Several query images with known distances improve the scale estimate. Vega estimates intrinsics when missing and reports an estimated horizontal field of view for historic photos.
- [Published research] FastForward uses PnP-RANSAC on confident predicted coordinates, capped at 5,000 correspondences. DSAC introduced a differentiable, probabilistic hypothesis selection for training scene coordinate regression.
- [Inferred] The abstain decision most plausibly combines geometric statistics (inlier count, ratio, spread) with the model's own confidence, possibly through a learned head trained on wrong-place queries. Niantic has not published its rule or failure rate.

**How a team builds it.** Use an existing solver library such as PoseLib or OpenCV, with a fixed seed so failures reproduce. Return diagnostics with every pose: inlier count, ratio, spatial spread, mean confidence, final reprojection error. If latency matters, batch hypotheses on the GPU. With a gravity direction known, a four-degree-of-freedom solver is faster and more stable. Calibrate the abstain threshold on held-out places, including wrong-place and out-of-map queries, never on training places. Measure precision of accepted poses against the abstain rate at several thresholds, plus the false-accept rate on out-of-map queries.

**Sketch in code**

```python
def localize(xyz, conf, pix, K, tau=1.5, max_pts=5000, thresh_px=3.0,
             min_inliers=40, min_ratio=0.10, min_spread=0.25):
    idx = (conf > tau).nonzero().squeeze(1)                    # drop low-confidence pixels
    if idx.numel() < min_inliers:
        return None, {"why": "too few confident pixels"}
    idx = idx[conf[idx].argsort(descending=True)[:max_pts]]    # strongest pairs first
    X, x = xyz[idx].cpu().numpy(), pix[idx].cpu().numpy()
    ok, rvec, tvec, inl = cv2.solvePnPRansac(X, x, K, None, iterationsCount=512,
                                             reprojectionError=thresh_px, confidence=0.999,
                                             flags=cv2.SOLVEPNP_SQPNP)
    if not ok or inl is None:
        return None, {"why": "ransac failed"}
    inl = inl[:, 0]
    w = conf[idx][inl].cpu().numpy()                           # confidence-weighted refinement
    rvec, tvec = refine_lm(X[inl], x[inl], K, rvec, tvec, weights=w)
    ratio, spread = len(inl) / len(idx), image_coverage(x[inl], grid=4)   # share of 4x4 cells hit
    stats = {"inliers": len(inl), "ratio": ratio, "spread": spread}
    if len(inl) < min_inliers or ratio < min_ratio or spread < min_spread:
        return None, {"why": "weak evidence", **stats}         # abstain: report failure
    return pose_from_rt(rvec, tvec), stats
```

**Common trap.** Thinking RANSAC will rescue a bad network, so the inlier count alone proves the pose is right. RANSAC only finds the largest consistent set. Repeated facades or symmetric buildings can produce a large, consistent and wrong set, so a safe rule needs independent signals such as spread, confidence and consistency with a coarse location.

**Going deeper.** Unknown intrinsics have three standard answers. Search a grid of focal lengths, for example horizontal FoV from 30 to 120 degrees, run RANSAC on each and keep the best inlier count; refine focal length in the final LM step. Predict per-pixel ray directions instead of using K, which also absorbs distortion. Or use a minimal solver that estimates pose and focal together. The reported horizontal FoV is then 2·atan(W / 2f). Metric scale follows from where the coordinates come from. If mapping poses are metric, as with visual-inertial odometry or LiDAR, coordinates come out in meters; FastForward normalizes the scene and multiplies the predicted coordinates back by the scene scale s. A single-image map has no scale, so the model must guess from cues such as typical object sizes, and a multi-frame query with known inter-frame distances can use a generalized PnP over the rig to fix it. DSAC's insight is training-time: sample hypotheses by their score, so the expected pose loss is differentiable. At inference plain RANSAC suffices. The abstain rule trades coverage for precision: a stricter rule raises accepted-pose accuracy and the abstain rate together, so Chapter 8's calibration lab shows the curve.

**Notes to keep**

- Filter, cap, RANSAC, refine
- Abstain on weak evidence, not on error
- Inliers alone are not a safety proof
- Focal search recovers unknown FoV

**Terms**

- **PnP:** Camera pose from known 3D points and their 2D projections.
- **Inlier:** A correspondence whose reprojection error is under the threshold.
- **Abstention:** Returning failure instead of a low-trust pose.

**Check yourself**

**With 4-point samples and inlier ratio w = 0.10, why is RANSAC for 99 percent confidence impractical?**

A. It needs about 46,000 samples because w⁴ = 0.0001
B. PnP needs 100 points at least
C. RANSAC cannot run when the ratio is below 0.5

**Answer:** It needs about 46,000 samples because w⁴ = 0.0001

The chance that a 4-point sample is all inliers is w⁴ = 10⁻⁴, so reaching 99 percent takes ln(0.01) / ln(1 − 10⁻⁴) ≈ 46,000 samples. A low ratio is a sign to abstain.

**Interview question:** How does Vega say 'I do not know where this is'?

**What a strong answer contains:** I would run weighted PnP-RANSAC on confident coordinates and return diagnostics with every pose: inlier count, inlier ratio, spatial spread, mean confidence and final reprojection error. The rule abstains when evidence is weak, for example fewer than 40 inliers, a ratio under 0.1 or inliers bunched in one corner, with thresholds calibrated on held-out and wrong-place queries, not training scenes. A learned abstain head can add to it. Inlier count alone is not safe because repeated structure creates large wrong sets. Niantic says Vega reports a localization failure; its actual rule and failure rate are unpublished, so I would present mine as an inferred design and measure precision against abstain rate.

Sources: [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978); [Brachmann et al. · DSAC: Differentiable RANSAC for Camera Localization](https://arxiv.org/abs/1611.05705); [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059)

### 5.7 A mixture of experts probably means task experts reading one shared map, and maybe sparse experts inside layers

Figure 5.7: One map, many experts. Illustrative. Task experts share one map; sparse experts route tokens inside a layer. Both senses are shown.

Concept: Mixture of experts

In a **mixture of experts (MoE)**, a **router** chooses which **experts** process an input and combines their outputs. There are two senses. **Sparse token-level MoE**, as in Switch Transformer and Mixtral, replaces each layer's feed-forward block with several experts; a router picks the top k per token. Mixtral has 8 experts per layer, uses 2 per token, holds 47 billion parameters and activates 13 billion. Switch routes each token to 1 expert, sets expert capacity as tokens per batch divided by experts times a capacity factor, and adds a load-balancing loss so experts are used evenly. **Task-level modular MoE** is what Niantic's wording describes: learned sub-modules, each specialized for a spatial task, sharing one unified neural map. For Vega that could be a localization expert (decoder plus solver), a reconstruction expert that decodes Gaussian splats, a semantic expert that answers text queries, and an interface to language models. The map is the shared contract: every expert reads the same compiled tokens. Routing may be explicit, the caller names the task, rather than learned.

**Why it matters.** One map for many jobs is the product argument: scan once, ask again. It also drives engineering choices: a stable map format, versioned experts, and a decision about whether sparse layers are worth their cost. Be ready to say which sense of MoE you mean and why.

**Example.** Illustrative. One 4.19 MB map feeds three consumers: a localizer that returns a pose, a splat decoder that returns Gaussians, and a semantic head that answers a query like fire extinguisher. With Mixtral's published split, 13B of 47B parameters are active, about 28 percent. Solving 2 × expert size + shared = 13B and 8 × expert size + shared = 47B gives experts of roughly 5.7B each and about 1.7B shared. A pose query in a modular design runs the encoder, the localizer and the solver, and leaves the splat and semantic experts idle in memory or off the device entirely.

**What we know about Vega**

- [Niantic says] Vega works as a mixture of experts: learned sub-modules, each specialized for a spatial task. Niantic sees them sharing one unified memory of each place, a compact neural map that any spatial input can feed into, from phone video and drone surveys to LiDAR, satellite imagery and historic maps.
- [Niantic says] Semantic answers come on demand from the neural map itself, so a place is scanned once and queried again as new questions arise. The reconstruction side builds Gaussian splats feed-forward.
- [Published research] Switch Transformer routes each token to one expert with a capacity factor and a load-balancing loss. Mixtral uses top-2 of 8 experts per layer, with 47B total and 13B active parameters.
- [Inferred] Niantic's wording most plausibly describes task-level experts around one map; sparse layers inside an expert may also exist. The post does not say, and the router, expert count and sizes are unpublished.

**How a team builds it.** Define the map interface first: shape, dtype, coordinate frame, version tag. Then add experts as separate heads with their own losses. Train in stages: compile and localize first, freeze the map, then train splat and semantic heads as probes on the frozen map, then fine-tune jointly with loss weights tuned to avoid one task hurting localization. Re-run the localization benchmarks whenever an expert is added. Version everything: a map is readable only by the model that wrote it, so a model upgrade means a recompile or a converter. Ship experts separately so a phone can carry only the localizer.

**Stand-out fact.** Mixtral 8x7B has 8 feed-forward experts per layer and a router picks 2 per token. Each token sees 47 billion parameters but only 13 billion are active in inference, and it matches or beats Llama 2 70B on the authors' benchmarks.

**Common trap.** Equating mixture of experts with an ensemble where a router picks one big model per input. Sparse MoE experts share attention and routing happens per token per layer. Niantic's usage is about tasks sharing a map. Neither means that Vega runs several complete localizers and votes.

**Going deeper.** Sparse MoE routing has failure modes that task-level designs avoid. A router can collapse onto a few experts, so Switch adds an auxiliary load-balancing loss; capacity overflow drops tokens when too many pick one expert, so a capacity factor above 1.0 pads buffers at the cost of compute and communication; and experts spread across devices cause all-to-all traffic. A model with a large total and small active count trades memory for speed: every expert must be resident, so on-device deployment favors a modular system where only the localizer ships. For localization, a learned spatial routing is conceivable, for example experts for indoor, urban canyon and aerial views, but that is a different axis from Niantic's task experts and nothing public supports it. Cross-view localization, street images against aerial-only maps, is a distinct modality and plausibly an expert of its own. The strongest risk of a shared map is the bottleneck: the compiler must keep enough for every expert, and an expert added later may need information that was never stored, forcing a recompile from images. Niantic's claim that semantic queries come from the same map implies the map keeps more than pose cues. How much that costs in bytes is unknown, and the budget lab shows what the numbers could look like.

**Notes to keep**

- Task experts share one map
- Sparse MoE routes tokens per layer
- Total versus active parameters differ
- Version the map with the model

**Terms**

- **Router:** Gate that chooses which experts process an input.
- **Expert:** A sub-network specialized by training or by task.
- **Capacity factor:** Buffer multiplier on how many tokens an expert accepts.

**Check yourself**

**What is the main contract that lets several spatial experts work from one scan?**

A. A shared, versioned neural map that every expert reads
B. A router that votes among full localizers
C. Storing the mapping images for each expert

**Answer:** A shared, versioned neural map that every expert reads

Niantic describes experts sharing one unified neural map. A stable map format lets each expert be trained, versioned and shipped on its own, with no stored images.

**Interview question:** What does 'mixture of experts' mean for Vega, and how would you build it?

**What a strong answer contains:** Niantic says Vega is a mixture of experts, learned sub-modules each specialized for a spatial task, sharing one neural map. I would read that as task-level experts: a localizer, a splat reconstructor, a semantic head and a language interface, all reading the same compiled tokens. I would fix the map interface first, train the compiler and localizer, freeze the map, train other experts as probes, then fine-tune jointly while watching localization regress. Sparse token-level MoE as in Switch or Mixtral is a separate lever for scaling parameters at constant compute, and I would add it only if capacity limits show up. The post does not say which sense Vega uses, so I would ask.

Sources: [Fedus, Zoph, Shazeer · Switch Transformers](https://arxiv.org/abs/2101.03961); [Jiang et al. · Mixtral of Experts](https://arxiv.org/abs/2401.04088); [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization)

### Labs in chapter 5

- **Token budget: how big is the neural map?:** Map size is tokens × dimension × bytes. Move the sliders and watch size, ground cell and level-of-detail coverage. The defaults are Illustrative; Niantic has not published Vega's token count or map size.
- **Attention cost: compile through latents, or attend over everything?:** Full self-attention over all mapping tokens grows with the square of the image count. M latents cross-attending to them grow linearly. One layer, FLOPs counted as 4 × rows × columns × width. Defaults are Illustrative.

## Chapter 6. Train on reprojection, learn your own confidence, and keep the GPUs fed

Topic: Training

The architecture in chapter 5 says what the model can express. Training decides what it actually learns. This chapter follows the recipe in the order a team would build it: the loss that ties a prediction to a camera pose, the confidence that says which predictions to trust, the extra heads that give the encoder more to learn from, the teacher models that supply labels the data engine lacks, the scaling choices that set the budget, and the infrastructure that keeps a 100-million-image job running. Niantic has published no Vega training recipe, so most of it rests on the research Vega descends from.

### 6.1 Train on reprojection error, and cap what a hopeless pixel can cost

Figure 6.1: A capped loss stops hopeless pixels from steering the model. Illustrative. The curve shows how hard one residual pulls on the network compared with a good 2 px pixel, for five loss shapes. Drag the residual and pick a loss.

Concept: Reprojection and robust losses

**Predict first.**

**A coordinate head predicts a point 400 pixels off in the image for a pixel on the sky. The loss is plain squared reprojection error. How does that pixel's gradient compare with a good pixel that is 2 pixels off?**

A. About the same, because gradients are normalized per pixel
B. About 200 times larger, so it dominates the batch
C. Zero, because the point is invalid

**Answer:** About 200 times larger, so it dominates the batch

For squared error the gradient equals the error itself, so a 400 px miss pulls 200 times harder than a 2 px miss. That is the case robust kernels exist for: they cap or flatten the influence of pixels a solver would discard anyway.

Training a localization model means choosing what the network is punished for. Four families exist. A **3D coordinate loss** compares each predicted scene point with a ground-truth point, and needs depth or a mesh for every training image. A **reprojection loss** projects the predicted 3D point through the known camera pose and intrinsics and compares the landing pixel with the pixel that was asked about. It needs only posed RGB images, which is why scene coordinate regression (SCR) systems such as DSAC* and ACE use it. A **pose loss through a differentiable solver** runs a RANSAC pose solver on the predictions, compares the pose with ground truth and backpropagates through the solver. DSAC makes this possible with soft inlier counting and approximate gradients for PnP and refinement. Finally, **pointmap regression**, used by DUSt3R and MASt3R, regresses 3D points directly with a scale-normalized Euclidean loss. Whatever the family, a **robust kernel** ρ(r) sets how much a residual r costs. Squared error (L2) has influence ρ'(r) = r, so one wild prediction dominates. L1 caps the influence at a constant. **Huber** is quadratic below a knee and linear above it. **Geman-McClure** and tanh clamps flatten out, so a hopeless pixel stops pulling.

**Why it matters.** Mapping images are full of pixels no network can predict: sky, glass, moving people, regions seen once. A loss that charges them in full wrecks the pixels that matter, and at query time a RANSAC solver ignores those pixels anyway. The training loss should mirror that: spend gradient on the points the solver will keep. The loss family also fixes your data bill. Per-pixel depth is rare at the scale of hundreds of millions of images, while camera poses are usually cheaper to obtain.

**Example.** Illustrative numbers, one image with 10,000 predicted pixels. 8,000 are within 2 px. 2,000 sit on sky, glass or a passing car and miss by 100 to 600 px. Under squared error the bad pixels carry gradients 50 to 300 times the good ones, so a fifth of the pixels supply most of the gradient. Cap the pixel error with a tanh clamp at a threshold of 10 px and the gradient of a 3 px error is about 0.92 of full strength, while a 40 px error keeps about 0.001. The bad pixels fall silent. The good pixels keep learning.

**What we know about Vega**

- [Niantic says] Vega was trained on hundreds of thousands of places and hundreds of millions of images, and it reports a failure when it cannot determine a pose. The training objective itself is not published.
- [Published research] ACE, which Niantic names as Vega's conceptual ancestor, trains a scene head with a pixel reprojection loss clamped by tanh. Its threshold shrinks from 50 px to 1 px over training.
- [Inferred] A model that takes posed mapping images could pair a reprojection term, which needs only poses, with a metric 3D term where depth exists. This is a design option, because the Vega loss is unpublished.

**How a team builds it.** Write the loss as a pure function and test it on a synthetic camera before any training run. Project known 3D points with a known pose and check the loss is exactly zero. Move the pose by a known amount and check the loss grows as expected. Run a numerical gradient check, because the clamp and the invalid-point branch are where sign errors hide. In training, log the share of pixels under the current threshold, per place and per capture condition. A flat share means the schedule is too fast or the data labels are noisy. Predictions behind the camera or absurdly far make the projection undefined, so give them a separate fallback target, as ACE does with a dummy point at 10 m depth.

**Sketch in code**

```python
def reproj_loss(Y, T_wc, K, x, tau):
    """Y: (N,3) predicted scene coords. x: (N,2) pixels asked about.
    T_wc: 4x4 world-to-camera pose of the mapping image. tau: current threshold in px."""
    Yc = Y @ T_wc[:3, :3].T + T_wc[:3, 3]          # world -> camera frame
    z = Yc[:, 2]
    uv = (Yc @ K.T)[:, :2] / z.clamp(min=1e-6)[:, None]
    e = (uv - x).abs().sum(dim=1)                   # reprojection error in px; ACE's code uses the L1 norm
    valid = (z > 0.1) & (z < 1000.0) & (e < 1000.0)  # ACE's gate: 10 cm..1000 m depth, error under 1000 px
    robust = tau * torch.tanh(e / tau)              # ~e for e << tau, flat above tau
    y_dummy = (torch.linalg.inv(K) @ torch.cat([x, torch.ones_like(x[:, :1])], 1).T).T * 10.0  # pixel at 10 m depth, camera frame
    fallback = (Yc - y_dummy).abs().sum(dim=1)      # invalid points: L1 distance to the dummy target, in camera frame
    return torch.where(valid, robust, fallback).sum() / len(x)

def tau_schedule(t, tau_min=1.0, tau_max=50.0):     # t in (0,1): fraction of training done
    return (1.0 - t * t) ** 0.5 * tau_max + tau_min  # circular: starts near 51, ends at 1
```

**Stand-out fact.** ACE builds a buffer of 8 million backbone features in one minute, then trains four minutes with batch size 5,120 and ends with a 4 MB map.

**Common trap.** The trap is to train on the metric you are scored on: pose error after RANSAC. It is sparse, noisy and slow. The ACE paper reports that end-to-end training through the solver in DSAC* used half the training time for about 10% of the parameter updates. ACE replaced it with a pixel loss whose threshold tightens over training, and kept the accuracy.

**Going deeper.** Barron's general robust loss puts the kernels on one dial. A shape parameter α gives L2 at 2, Charbonnier at 1, Cauchy at 0 and Geman-McClure at −2, with a scale c setting the width of the quadratic bowl near zero. Lowering α makes the kernel more forgiving of outliers and also less convex, which means gradient descent can settle on the wrong answer. That is why recipes start soft and tighten. ACE's circular schedule is exactly this: a loose threshold early lets the network find the global layout, and a tight one later makes it spend capacity on points RANSAC would keep. Lab f-robust-loss shows the same effect in a toy: Geman-McClure, started from the L1 solution, ignores 30% outliers, and degrades sharply by 50%, where outliers are half the data. Pointmap losses add a scale issue. DUSt3R divides prediction and ground truth by their mean distance to the origin, which makes outputs scale-free. MASt3R drops the normalization for the predictions when the ground truth is metric, so outputs become metric, which map-free relocalization needs. A rebuild chooses per dataset whether labels are metric.

**Notes to keep**

- Reprojection loss needs only poses
- Robust kernel caps outlier influence
- Tighten threshold over training
- Geman-McClure needs a good start

**Terms**

- **Reprojection error:** Pixel distance between where a predicted 3D point lands under the true pose and where it should land.
- **Robust kernel:** A loss shape that stops large residuals from dominating, such as L1, Huber or Geman-McClure.
- **Influence function:** The derivative of the loss with respect to the residual: how hard one residual pulls.
- **Differentiable RANSAC (DSAC):** A RANSAC variant with soft scoring so a pose loss can backpropagate to the network.

**Check yourself**

**ACE shrinks a tanh clamp threshold from 50 px to 1 px during training. What does that schedule do?**

A. It makes the loss convex so training cannot get stuck
B. It lets early training explore with a loose kernel, then focuses on points RANSAC would keep
C. It raises the learning rate in the second half of training

**Answer:** It lets early training explore with a loose kernel, then focuses on points RANSAC would keep

The threshold decides which predictions still receive meaningful gradient. Loose early, the network learns the global layout. Tight late, it refines the points a solver would keep and ignores the rest. The kernel is not convex at any setting.

**Interview question:** Why train a coordinate regressor with a reprojection loss instead of a 3D distance loss, and what does a robust kernel add?

**What a strong answer contains:** A strong answer says reprojection needs only posed RGB, while a 3D loss needs depth or a mesh for every image, which does not scale to a data engine of hundreds of millions of images. Then it names the failure of L2: pixels that cannot be predicted, such as sky, glass or moving objects, produce huge residuals and dominate the gradient. A robust kernel caps or flattens their influence, matching what RANSAC does at test time. It mentions the tightening schedule from ACE, from 50 px to 1 px, as a cheap stand-in for end-to-end training through the solver. It also admits the trade-off: non-convex kernels need a soft start, and the loss should be unit-tested on a synthetic camera.

Sources: [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), 2023](https://arxiv.org/abs/2305.14059); [Brachmann, Rother · Visual Camera Re-Localization from RGB and RGB-D Images Using DSAC](https://arxiv.org/abs/2002.12324); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy, 2023](https://arxiv.org/abs/2312.14132); [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024](https://arxiv.org/abs/2406.09756); [Barron · A General and Adaptive Robust Loss Function, 2017](https://arxiv.org/abs/1701.03077); [Niantic Spatial · Vega for Localization, Dec 8 2026](https://www.nianticspatial.com/blog/vega-localization)

### 6.2 Make the model say how sure it is, trained by the same loss

Figure 6.2: Confidence is useful only if it matches how often the model is right. Illustrative. Each bar is the real accuracy of predictions that share a confidence. **Temperature** stretches or squeezes confidence until the bars meet the dashed line.

Concept: Confidence and calibration

**Predict first.**

**A DUSt3R-style loss multiplies each pixel's error by a confidence C and subtracts α log C. One pixel's error is always about 10 times larger than the others. Where does its confidence settle?**

A. About 10 times higher, because it needs more weight
B. About the same as the others
C. About 10 times lower, because the optimum is inversely proportional to the error

**Answer:** About 10 times lower, because the optimum is inversely proportional to the error

For a fixed error ℓ the loss Cℓ − α log C is minimized at C = α/ℓ. A pixel with ten times the error gets one tenth the confidence, so the network pays less for being wrong where it cannot be right.

A model that outputs a pose should also output how much to trust it. **Aleatoric uncertainty** is noise in the observation itself: a blurred frame, a textureless wall, a view of the sky. **Epistemic uncertainty** is the model's own ignorance, which more data could remove (Kendall and Gal). A **confidence-weighted loss** learns aleatoric uncertainty with no extra labels. Kendall and Gal train the network to predict a log variance s per output and minimize ½·exp(−s)·error² + ½·s: the first term discounts hard pixels, the second stops the network from calling everything hard. DUSt3R writes the same idea as a per-pixel loss C·ℓ − α·log C, with C = 1 + exp(C̃) kept above 1 and α a regularization weight. The result is a **confidence map**. A confidence is only useful if it is **calibrated**: among predictions at 80% confidence, about 80% should be right. **Expected calibration error (ECE)** bins predictions by confidence and averages the gap between accuracy and mean confidence, weighted by bin size. Guo and colleagues found modern networks poorly calibrated and showed that **temperature scaling**, one scalar fitted on held-out data, often fixes it.

**Why it matters.** Vega must localize and also know when it cannot. A per-point confidence feeds a weighted pose solver, filters image pairs when mapping without poses, and gives the abstention signal for a failure report. Training it jointly costs one extra output channel. Getting it calibrated costs a held-out set that the model never trained on.

**Example.** Illustrative numbers. Take α = 1. A pixel with typical error 0.05 m settles near C = α/ℓ = 20. A pixel with error 0.2 m settles near 5. A pixel with error 2 m would want 0.5, but C stays above 1, so it sits at the floor and its error barely counts. Now the calibration check. Of 1,000 localizations, 600 have confidence near 0.95 and 540 are right (accuracy 0.90). 300 sit near 0.75 and 186 are right (0.62). 100 sit near 0.30 and 20 are right (0.20). ECE = 0.6 × 0.05 + 0.3 × 0.13 + 0.1 × 0.10 = 0.079, so the model is overconfident by about 8 points.

**What we know about Vega**

- [Niantic says] Vega reports a localization failure when it cannot determine the pose. How that decision is made is not published.
- [Published research] DUSt3R and MASt3R train a confidence map with C·ℓ − α·log C, and VGGT predicts aleatoric uncertainty for its depth and point maps and uses it in the loss.
- [Inferred] One plausible abstention rule combines inlier count from the solver with the mean confidence of the inliers, thresholded on held-out places. This is a design option, not a Vega fact.

**How a team builds it.** Initialize the confidence head so C starts near 1, otherwise early training chases a moving weight. Clamp the log-variance or use the 1 + exp form so the loss cannot blow up. Do not trust confidence on the training distribution: fit the calibration, for example temperature scaling, on places held out of training, and re-fit when the data mix changes. Report reliability diagrams per condition, such as day against night or indoor against outdoor, because a good global ECE can hide a bad slice. For the abstention decision, define the event explicitly, for example pose within 25 cm and 2 degrees, label it on held-out queries and fit a small classifier on solver outputs and confidences.

**Sketch in code**

```python
def confidence_loss(pred, gt, conf_raw, valid, alpha=0.2):
    """pred, gt: (N,3) points in a common frame. conf_raw: (N,) raw head output.
    Normalization by scene scale is assumed done upstream (DUSt3R), or skipped if metric (MASt3R)."""
    C = 1.0 + torch.exp(conf_raw)                  # strictly above 1, as in DUSt3R
    ell = (pred - gt).norm(dim=-1)                 # per-pixel regression error
    per_pixel = C * ell - alpha * torch.log(C)     # hard pixels pay less, but C cannot run to infinity
    return per_pixel[valid].mean()

# At the optimum C* = alpha / ell, so the loss behaves like alpha * (1 + log(ell / alpha)):
# it grows only logarithmically in the error, a learned heavy-tailed kernel.
```

**Common trap.** The trap is to read the confidence head as a probability. It is a loss-balancing weight whose scale comes from α and the error scale, so it ranks pixels but does not tell you the chance of being right. It also measures only noise the model has learned to recognize. A place unlike any in training can produce confident wrong answers, which is epistemic uncertainty and needs held-out checks.

**Going deeper.** The confidence-weighted loss is secretly a robust loss. Put the optimum C* = α/ℓ back into C·ℓ − α·log C and you get α(1 + log(ℓ/α)): the cost of an error grows only as its logarithm, which is the Cauchy end of Barron's family and far gentler than L2. The network learns a kernel per pixel instead of a fixed one. The two failure modes sit on either side. With α too large, confidence stays high and the loss reverts toward plain regression. With α too small, the network learns to give up and lets hard regions go unlearned. Confidence also travels downstream. DUSt3R scores image pairs by mean confidence to drop weak edges before global alignment, and weights each pointmap point by confidence in the alignment objective. In a Vega-style pipeline the same score could weight PnP residuals or gate map tokens. Two cautions apply. A confidence trained on pixel error says nothing about scale errors that shift all points together. And ECE, being an average over bins, can hide a tail of confident failures, so chapter 8 adds abstain-rate against accuracy curves.

**Notes to keep**

- Confidence learned from the loss alone
- Optimum confidence is alpha over error
- Calibrate on held-out places
- ECE can hide confident tail failures

**Terms**

- **Aleatoric uncertainty:** Noise inherent in the observation, which more data cannot remove.
- **Epistemic uncertainty:** Model ignorance that more or different data could reduce.
- **ECE:** Expected calibration error: bin-weighted gap between accuracy and mean confidence.
- **Temperature scaling:** Dividing logits by one fitted scalar so confidences match accuracy on held-out data.

**Check yourself**

**What does Expected Calibration Error measure?**

A. The average pose error of the most confident predictions
B. The bin-weighted gap between how confident predictions are and how often they are right
C. How many pixels the confidence head marks as invalid

**Answer:** The bin-weighted gap between how confident predictions are and how often they are right

ECE groups predictions by confidence and averages |accuracy − mean confidence| over the groups, weighted by how many predictions each holds. It says nothing about accuracy itself, only whether the stated confidence matches it.

**Interview question:** How would you give the model a confidence output and make sure it is trustworthy for abstaining?

**What a strong answer contains:** A strong answer starts with a learned confidence trained by the same loss, using the Kendall-style log variance or the DUSt3R form C·ℓ − α·log C, and notes that the optimum is inversely proportional to error. It then separates ranking from calibration: the raw head ranks predictions, but probabilities need fitting on held-out places, for example with temperature scaling, and checking with reliability diagrams and ECE per condition. It defines the abstention event as a pose within explicit thresholds, labels it on held-out queries, and thresholds a score built from solver inliers and confidences. It flags the limits: epistemic uncertainty on unseen place types, scale errors, and ECE hiding tails, so it also reports the abstain-rate and accuracy trade-off.

Sources: [Kendall, Gal · What Uncertainties Do We Need in Bayesian Deep Learning for Computer Vision?, 2017](https://arxiv.org/abs/1703.04977); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy, 2023](https://arxiv.org/abs/2312.14132); [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024](https://arxiv.org/abs/2406.09756); [Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025](https://arxiv.org/abs/2503.11651); [Guo, Pleiss, Sun, Weinberger · On Calibration of Modern Neural Networks, 2017](https://arxiv.org/abs/1706.04599); [Barron · A General and Adaptive Robust Loss Function, 2017](https://arxiv.org/abs/1701.03077); [Niantic Spatial · Vega for Localization, Dec 8 2026](https://www.nianticspatial.com/blog/vega-localization)

### 6.3 Extra heads give the encoder signals the pose loss never would

Figure 6.3: Extra heads give the shared encoder more to learn from. Illustrative weights. Raise the **auxiliary weight** to see the pose loss become one voice among several. The ablation numbers come from MASt3R.

Concept: Auxiliary heads

An **auxiliary task** is an extra output trained alongside the main one, so the shared encoder must serve both. Four kinds matter here. A **pointmap or depth head** regresses a dense 3D point for every pixel. DUSt3R makes this its main output, and VGGT predicts cameras, depth maps, point maps and 3D point tracks together. It teaches geometry that a sparse pose loss barely touches, and it is the natural route to decoding a map into a point cloud. A **matching head** outputs a feature per pixel and is trained with a contrastive loss. MASt3R uses **InfoNCE**: for each ground-truth correspondence the true partner must score higher than all other pixels, so the loss is a classification, and only the exactly right pixel is rewarded. A **retrieval head** outputs one global descriptor per image. MegaLoc trains it with a multi-similarity loss on batches built from many places. A **semantic head** aligns map features with language or labels. All are summed with weights. VGGT sums its camera, depth and point-map losses unweighted because their ranges are similar, and weights tracking by 0.05.

**Why it matters.** A single pose loss gives a thin training signal: one 6-DoF target per image. Dense heads give thousands of supervised values per image and force the encoder to learn geometry, correspondence and place identity. Niantic describes Vega's map as decodable into a 3D point cloud, as searchable by early semantic queries, and as compared with a retrieval baseline for coarse localization. Each of those is a head a rebuild would have to train.

**Example.** MASt3R reports an ablation on the validation set of the Map-free benchmark. Trained with only the matching loss, the median rotation error is 10.8 degrees. Trained with the 3D regression loss as well, it falls to 3.0 degrees. That is a worse-looking, narrower objective winning only when it is paired with a geometric one. MegaLoc's retrieval batches show the sampling side: each sub-batch holds 128 images, four images from each of 32 places, and six sub-batches per iteration come from five datasets, two of them from SF-XL.

**What we know about Vega**

- [Niantic says] Vega can decode its neural map into a 3D point cloud for humans. Early results return what is at any point in the map and support text queries such as fire extinguisher. Its coarse localization compared favorably against MegaLoc retrieval.
- [Niantic says] Vega is described as a mixture of experts, learned sub-modules each specialized for a spatial task, sharing one unified neural map of each place.
- [Published research] MASt3R pairs a 3D regression loss with an InfoNCE matching loss, and VGGT trains cameras, depth, point maps and tracks jointly. Neither is stated to be inside Vega.
- [Inferred] A rebuild would likely train the point-cloud decoder and the semantic head as auxiliary losses on the map tokens, so the compact map stays decodable. This is a design guess.

**How a team builds it.** Treat each head as a product with its own metric. Log the loss and a task metric per head per place type, because a head can improve while the pose head quietly regresses. Watch gradient conflict: if cosine similarity between two heads' gradients on the encoder is negative for long stretches, lower one weight, add a stop-gradient on the auxiliary branch, or alternate heads between steps. Give heads a warm-up so a noisy head cannot damage the encoder in the first thousand steps. Build negatives for contrastive losses from the same place and the neighboring place, not only random ones, because easy negatives teach nothing. Keep an ablation switch for every head, since chapter 8 needs to show each one earns its compute.

**Common trap.** The trap is to assume more heads always help and that they are free. Each head costs decoder compute at training time and competes for encoder capacity. The MASt3R ablation cuts the other way too: matching alone was worse for pose than matching with 3D regression. Add a head only when you can name the capability it unlocks and the ablation that proves it.

**Going deeper.** Matching loss and regression loss fail differently. Regression is a smooth objective that rewards being near the right answer, which suits getting the geometry roughly right and is robust to viewpoint change, but it is noisy at pixel scale. InfoNCE rewards being exactly right and punishes near misses, which gives high-precision matches but needs the geometry to organize the feature space. MASt3R keeps both with a weight β of 1 and builds ground-truth correspondences from the 3D pointmaps, sampling 4,096 per pair. The retrieval head has a different job: it must group images of one place across years while separating similar places, which is why MegaLoc builds batches by place and draws from several datasets at once. For a Vega-like model the open design question is where the heads attach. Heads on the query side reuse the localization features. Heads on the map side, such as the point-cloud decoder and semantic queries, read from the compiled neural map, which couples their quality to the map's token budget from chapter 5. A semantic head also needs labels or language pairs that the data engine in chapter 3 may not carry, so it is likely the last head added.

**Notes to keep**

- Dense heads add training signal
- InfoNCE rewards exact correspondence only
- Pair matching with 3D regression
- Log metrics per head

**Terms**

- **Pointmap:** A dense image-sized field of 3D points, one per pixel.
- **InfoNCE:** A contrastive loss that asks the true match to outscore all other candidates.
- **Multi-similarity loss:** A retrieval loss that weights positive and negative pairs by how informative they are.
- **Auxiliary task:** An extra training output that shapes a shared encoder.

**Check yourself**

**In the MASt3R ablation, what happened when the model was trained with only the matching loss?**

A. Median rotation error rose from 3.0 to 10.8 degrees compared with adding the 3D loss
B. Median rotation error fell below 1 degree
C. Training no longer converged

**Answer:** Median rotation error rose from 3.0 to 10.8 degrees compared with adding the 3D loss

MASt3R reports 10.8 degrees median rotation with the matching loss alone against 3.0 degrees with matching plus 3D regression on the Map-free validation set. Grounding matching in 3D helped pose.

**Interview question:** Which auxiliary heads would you add to a localization model, and how do you stop them hurting the main task?

**What a strong answer contains:** A strong answer names the heads and the capability each unlocks: a pointmap or depth head for geometry and for decoding the map to a point cloud, an InfoNCE matching head for precise correspondence, a retrieval head for coarse localization, and a semantic head for language queries. It cites the MASt3R result that matching improved when paired with 3D regression. It then covers the controls: per-head metrics, loss weights set so ranges match, gradient-conflict checks and stop-gradients, warm-up for noisy heads, hard negatives from neighboring places, and ablation switches so every head must earn its compute. It adds that map-side heads depend on the compiled map's token budget.

Sources: [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy, 2023](https://arxiv.org/abs/2312.14132); [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024](https://arxiv.org/abs/2406.09756); [Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025](https://arxiv.org/abs/2503.11651); [Berton, Masone · MegaLoc: One Retrieval to Place Them All, 2025](https://arxiv.org/abs/2502.17237); [Niantic Spatial · Vega for Localization, Dec 8 2026](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega, Dec 8 2026](https://www.nianticspatial.com/blog/vega)

### 6.4 Bootstrap labels from stronger models, then let the student catch up

Figure 6.4: A student can pass its teacher only if the errors are not shared. Illustrative. Random label errors average out over rounds. **Blind spots** are copied, and grading by the teacher hides them.

Concept: Distillation and pseudo-labels

Real ground truth is scarce, so a team borrows labels from models. In **knowledge distillation**, a large teacher produces soft targets and a smaller student is trained to match them. Hinton and colleagues raise the softmax temperature so the teacher's output is soft enough to carry information about wrong classes, and note that the transfer set can be unlabeled. A **pseudo-label** is a teacher's prediction used as if it were ground truth. **Self-training** repeats the loop: Noisy Student trains a teacher on labeled images, labels 300 million unlabeled images with it, trains an equal-or-larger student on both with noise added, then makes the student the next teacher. In geometry the teacher can be a feed-forward 3D model such as MASt3R or VGGT, which outputs pointmaps and poses for images that have none. ACE0 shows another route without any teacher network: it registers a subset of images, treats their estimated poses as pseudo ground truth, trains a scene coordinate model on them with a reprojection loss, registers more images, and repeats. Every such loop needs a filter, because errors in the labels become errors in the student.

**Why it matters.** A data engine of hundreds of millions of images cannot have surveyed poses for all of them. Teachers turn unposed or weakly posed captures into training pairs, and they let a model that is slow but accurate pass its skill to a fast one. The risk is confirmation bias: a student trained on a teacher's errors reproduces them and becomes confident about them.

**Example.** Illustrative numbers. A teacher registers 10 million unposed images from 20,000 places. Keep only registrations with at least 200 solver inliers and a mean confidence above a threshold, plus agreement with a second teacher within 0.5 degrees and 10 percent in scale. Suppose that keeps 6 million. A 1 percent sample of the rejects, about 40,000 images, is checked against GPS and surveyed poses to estimate how many good labels the filter threw away. Published anchors: Noisy Student labeled 300 million unlabeled images, and ACE0 reconstructs poses for a collection starting with no ground-truth poses.

**What we know about Vega**

- [Niantic says] Vega can map without camera poses, estimating poses for thousands of images in under a minute at inference. Where Vega's training data and labels come from is not published.
- [Published research] ACE0 trains from its own estimated poses used as pseudo ground truth, Noisy Student iterates teacher and student on unlabeled images, and MASt3R and VGGT can serve as feed-forward geometry teachers. None is stated to be used for Vega.
- [Inferred] A rebuild would likely start from labeled, posed captures, then extend to unposed data with a teacher plus filters. Niantic's posted pose-free mapping suggests the model could eventually become its own teacher, which is a guess.

**How a team builds it.** Make the label provenance a column in the data manifest: which teacher, which version, which filter threshold. That lets you retrain without a teacher's known bad batch. Filter on several independent signals: solver inlier count, mean confidence, agreement between two teachers, and cycle consistency across views. Always keep a clean evaluation set whose labels come from a different process, for example surveyed or sensor poses, so the student is never graded by its teacher's opinion. Cap the share of pseudo-labeled data per place and per capture condition to avoid one teacher bias dominating. Start from real labels, then widen the pseudo-label share in stages and watch the clean metric after each stage.

**Common trap.** The trap is to believe a student can only be as good as its teacher. Noisy Student shows students that match or exceed the teacher by adding noise and more data, and distillation can compress a slow model into a fast one. The opposite trap is worse: a student graded on the teacher's own pseudo-labels looks perfect and has learned nothing about the teacher's blind spots.

**Going deeper.** Three design choices shape a teacher loop. First, which signal is distilled: soft logits in Hinton's sense, pointmaps and confidences as in DUSt3R-style outputs, or full poses. Dense outputs carry more information per image but are only as accurate as the teacher's geometry, and feed-forward models can be off in scale. Second, how the student differs from the teacher. Noisy Student found value in noise, such as augmentation and dropout, applied only to the student, so the student must match the teacher on harder inputs than the teacher saw. Third, how the loop is gated: ACE0's incremental registration uses a relocalizer's success or failure to decide which images join, which is a built-in filter. For a Vega-style system the sharpest test is time. Teachers see one capture at a time, while independent captures years apart supply the supervision that no single capture does. A rebuild could use the teacher inside each capture and rely on co-registration across captures for the cross-time signal. Finally, watch for scale. A teacher with no metric prior gives labels up to an unknown scale, which a metric student cannot learn from without a rescale step.

**Notes to keep**

- Teachers label what data lacks
- Filter pseudo-labels on independent signals
- Never grade a student by its teacher
- Track label provenance in manifests

**Terms**

- **Knowledge distillation:** Training a student to match a teacher's soft outputs.
- **Pseudo-label:** A model prediction used as a training target.
- **Self-training:** Iterating pseudo-labeling, with the student becoming the next teacher.
- **Confirmation bias:** A student learning and then trusting its teacher's mistakes.

**Check yourself**

**Why keep an evaluation set whose labels come from a different process than the teacher?**

A. Because pseudo-labels are never accurate enough to train on
B. Because a student graded on its teacher's labels hides the teacher's blind spots
C. Because evaluation sets must be smaller than training sets

**Answer:** Because a student graded on its teacher's labels hides the teacher's blind spots

If the student is scored against the same teacher that labeled its training data, shared errors count as correct. Independent labels such as surveyed poses reveal where teacher and student are both wrong.

**Interview question:** How would you bootstrap training labels for hundreds of millions of images with few surveyed poses?

**What a strong answer contains:** A strong answer layers the sources. Start from the posed, high-trust captures. Add unposed captures through a teacher, either a feed-forward 3D model for dense pointmaps and poses, or an ACE0-style incremental relocalizer. Then gate the pseudo-labels with independent signals: inlier counts, confidence, agreement between teachers and cycle consistency. Record provenance in the manifest, cap the pseudo-labeled share per place, and widen it in stages while watching a clean evaluation set built from surveyed or sensor poses. It cites Noisy Student for noised students and distillation for compression, and it flags scale: a teacher without a metric prior needs a rescale before a metric student can learn from it.

Sources: [Hinton, Vinyals, Dean · Distilling the Knowledge in a Neural Network, 2015](https://arxiv.org/abs/1503.02531); [Xie et al. · Self-training with Noisy Student improves ImageNet classification, 2019](https://arxiv.org/abs/1911.04252); [Brachmann et al. · Scene Coordinate Reconstruction (ACE0), 2024](https://arxiv.org/abs/2404.14351); [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024](https://arxiv.org/abs/2406.09756); [Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025](https://arxiv.org/abs/2503.11651); [Niantic Spatial · Vega for Localization, Dec 8 2026](https://www.nianticspatial.com/blog/vega-localization)

### 6.5 Scale data diversity first, and treat experts as capacity at fixed per-query cost

Figure 6.5: Diversity and experts bend the scaling curve. Illustrative power laws on log log axes. Slide the **budget** along each curve. Only the VGGT GPU hours are a reported number.

Concept: Scaling and mixture of experts

A training budget is compute C, set by model size N and data size D: C is roughly proportional to N times D. The Chinchilla study trained over 400 language models from 70 million to over 16 billion parameters and found that for compute-optimal training, model size and training tokens should scale equally: double N, double D. Models then in use were undertrained. Chinchilla matched Gopher's compute with 70 billion parameters and four times more data. That result is for language tokens. For geometry, D is not a token count: ten thousand images of one street teach less than ten images each of a thousand streets, so a rebuild should count **places** and **capture conditions** as the scarce resource. A **mixture of experts (MoE)** adds parameters without adding per-input compute: a router sends each input to a few of many expert sub-networks. The Switch Transformer routes each token to one expert and adds an auxiliary loss α·N·Σ f_i·P_i, where f_i is the fraction of tokens sent to expert i and P_i is the router probability given to it, to keep load balanced. It used α = 0.01.

**Why it matters.** Niantic says Vega's capabilities will scale with training and compute, and describes it as a mixture of experts. Any rebuild plan needs a rule for spending a fixed budget: more places, a bigger encoder, more map tokens, or more experts. A wrong order wastes months of GPU time on a model that was starved of the one resource that mattered.

**Example.** Published anchors for scale, none of them Vega. VGGT trained on 64 A100 GPUs for nine days, which is 64 × 9 × 24 = 13,824 GPU-hours. DUSt3R extracted 8.5 million image pairs. MASt3R sampled 650,000 pairs per epoch for 35 epochs, 22.75 million pair samples, starting from DUSt3R weights. Illustrative planning split for a Vega-like run: first fix the token budget and resolution, then grow the number of places before the encoder, because a larger encoder on few places overfits. A router with 8 experts and perfect balance gives each expert one eighth of the traffic, and the balance loss then equals α exactly.

**What we know about Vega**

- [Niantic says] Vega's performance and capabilities will scale with training and compute. It is a mixture of experts of learned sub-modules specialized for spatial tasks, trained on hundreds of thousands of places and hundreds of millions of images.
- [Published research] Chinchilla's equal scaling of parameters and tokens and the Switch Transformer's load-balancing loss are results for language models. Their transfer to 3D vision is untested here.
- [Inferred] Niantic's mixture of experts is described by task, not by routing tokens. A rebuild could implement it as task-specific heads over a shared backbone, or add token-routed experts inside the backbone. These are different designs.

**How a team builds it.** Run scaling studies small before spending big. Train three or four sizes on the same data at the same recipe, fit loss against compute, and extrapolate before committing a large run. Plot against places, not images, and against the hard-case share from chapter 4, because diversity buckets move metrics more than raw counts. If you add token-routed experts, log per-expert load, dropped tokens and router entropy every few hundred steps. Switch Transformer reports typically under 1 percent dropped tokens when the balance loss is strong enough. Keep a dense baseline with the same active parameters, so you can prove the experts earn their added memory and communication.

**Stand-out fact.** Chinchilla used the same compute budget as Gopher but 70 billion parameters and four times more data, found by training over 400 models from 70 million to over 16 billion parameters.

**Common trap.** The trap is to carry language scaling laws into 3D vision unchanged, or to hear mixture of experts and assume token-routed MoE. Niantic's wording describes task-specialized sub-modules. The Switch-style router is a different mechanism. Neither the data-versus-parameter ratio nor the routing design for Vega is published.

**Going deeper.** Three kinds of scaling interact. Data scaling has two axes: the number of places and the number of independent captures per place, and Niantic's emphasis on repeated captures years apart suggests the second axis matters as much as the first. Resolution and tokens scale cost quadratically in attention, so a token budget is both a quality and a cost dial. Model scaling raises encoder and decoder capacity. MoE trades a larger parameter count for communication and memory, and its failure modes are specific: unbalanced experts waste capacity, and a router can collapse onto a few experts if the balance loss is too small. The Switch paper swept α from 0.1 to 0.00001 and settled on 0.01 as large enough to balance load yet small enough not to overwhelm the main objective. Compute also hides inside the training recipe: ACE trains its backbone on 100 ScanNet scenes for a week but its per-scene head in minutes, a reminder that the cheap stage and the expensive stage can differ by orders of magnitude. For a rebuild, the practical order is a clean data manifest, a small fast baseline, scaling curves on places, then the encoder, then experts if curves show the dense model saturating.

**Notes to keep**

- Count places, not just images
- Scale data before model size
- Balance loss keeps experts used
- Task experts differ from token routing

**Terms**

- **Compute-optimal:** The split of a fixed compute budget between model size and data that minimizes loss.
- **Mixture of experts:** A model with many sub-networks, where each input uses only a few.
- **Router:** The small network that picks which experts handle an input.
- **Load-balancing loss:** An auxiliary loss that discourages routing everything to a few experts.

**Check yourself**

**In the Switch Transformer, what does the auxiliary balance loss α·N·Σ f_i·P_i discourage?**

A. Using more than one expert per token
B. Sending most tokens to a few experts
C. Training with mixed precision

**Answer:** Sending most tokens to a few experts

The loss is smallest when the fraction of tokens f_i and the router probability P_i are spread evenly across experts. Heavy use of a few experts makes both large for those experts and raises the loss.

**Interview question:** You have a fixed GPU budget to rebuild Vega. What do you scale first, and how do you decide?

**What a strong answer contains:** A strong answer orders the choices and justifies each. First clean data and a fixed token budget and resolution. Then scale the number of places and independent captures, because diversity drives robustness more than image count. Then the encoder, using small scaling studies that fit loss against compute before any large run. Experts come last, and only if dense curves saturate, with per-expert load, dropped-token and router-entropy logging and a same-active-parameter dense baseline. It cites Chinchilla for equal scaling of model and data and Switch for the balance loss, while stating that both are language results, and it distinguishes task-level experts, which Niantic describes, from token-routed experts.

Sources: [Hoffmann et al. · Training Compute-Optimal Large Language Models, 2022](https://arxiv.org/abs/2203.15556); [Fedus, Zoph, Shazeer · Switch Transformers, 2021](https://arxiv.org/abs/2101.03961); [Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025](https://arxiv.org/abs/2503.11651); [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy, 2023](https://arxiv.org/abs/2312.14132); [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024](https://arxiv.org/abs/2406.09756); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), 2023](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Introducing Vega, Dec 8 2026](https://www.nianticspatial.com/blog/vega)

### 6.6 At 100 million images, the data loader decides whether GPUs stay busy

Figure 6.6: The loader decides whether the GPUs stay busy. Illustrative. Make the loader slower than the GPUs and watch utilization, pass time and GPU hours move. The 15 TB sum is the lesson example.

Concept: Training infrastructure

Three systems problems dominate a run this size. First, **data loading**. Millions of tiny image files crush a file system, so samples are packed into large tar **shards**. The WebDataset format keeps files that belong together under one basename inside a tar and numbers shards like something-000000.tar. A loader reads each shard sequentially, which is fast, and recovers randomness by shuffling shard order and keeping a shuffle buffer. Each data-parallel rank must read a disjoint slice of shards. Second, **memory and parallelism**. **FSDP** (fully sharded data parallel) shards parameters, gradients and optimizer state across GPUs. Before a layer group's forward pass it gathers the full parameters from peers, runs the computation, frees the peer shards, and after backward it reduce-scatters gradients so each rank keeps only its shard. Third, **numerics**. Mixed-precision training keeps an FP32 master copy of weights, scales the loss so small FP16 gradients do not vanish, and accumulates in FP32. Add **checkpointing**, for model and loader state, and **evaluation during training** on held-out places.

**Why it matters.** A GPU that waits on data is wasted money, and a run that cannot resume loses days. For a model trained on hundreds of millions of images, the loader and the checkpoint design are part of the model. They also decide whether chapter 8's evaluation can run on every checkpoint instead of at the end.

**Example.** Illustrative numbers. 100 million images at about 150 KB each is 15 TB. Pack them into shards of about 1 GB, which gives 15,000 shards. Suppose 64 GPUs each consume 100 images a second, 6,400 per second in total. One pass over the data takes 100,000,000 / 6,400 ≈ 15,600 seconds, about 4.3 hours, and the loader must decode 6,400 JPEG images a second without stalling. If a rank runs out of shards one step before the others, a collective hangs, so shard counts per rank are made equal. A sourced anchor: VGGT trained with bfloat16, gradient checkpointing and gradient clipping at 1.0 on 64 GPUs.

**What we know about Vega**

- [Niantic says] Vega was trained on hundreds of millions of images from hundreds of thousands of places. Niantic has not published hardware, framework, data-format or training-time details.
- [Published research] FSDP, mixed-precision training and WebDataset-style shards are public tools. VGGT reports nine days on 64 A100 GPUs with bfloat16, gradient checkpointing and gradient clipping.
- [Inferred] A rebuild at this scale would likely use sharded archives built from the data manifest, one episode set per shard, so that an episode stays together. This is a design option.

**How a team builds it.** Build shards from the chapter 4 episode manifest so that an episode and its mapping and query images land in the same shard, and so the split by place is enforced at shard level. Shuffle at three levels: shard order per epoch, a buffer within a worker, and episode composition upstream. Make the loader checkpointable: store epoch, shard index and buffer seed, so resume does not repeat or skip data. Equalize samples per rank, or drop the final partial batch. Checkpoint sharded state asynchronously, keep several, and verify a restore in a test. Run evaluation on a small held-out slice per checkpoint and a full benchmark suite on a schedule. Watch GPU utilization and loader wait time: if loader wait exceeds a few percent of step time, add workers or pre-decode.

**Sketch in code**

```python
class ShardedEpisodes(IterableDataset):
    """Sketch: tar shards, disjoint per rank and worker, shard-order shuffle + buffer shuffle."""
    def __init__(self, shards, rank, world, seed=0, buf=2048):
        self.shards, self.rank, self.world, self.seed, self.buf = shards, rank, world, seed, buf
        self.epoch = 0                                   # set by the training loop each epoch

    def __iter__(self):
        info = get_worker_info()
        wid, nw = (info.id, info.num_workers) if info else (0, 1)
        rng = random.Random(self.seed + self.epoch)      # same shard order on every rank
        order = self.shards[:]
        rng.shuffle(order)
        mine = order[self.rank::self.world][wid::nw]     # disjoint across ranks, then workers
        pool = []
        for path in mine:
            for episode in read_episodes(path):          # one sequential tar read per shard
                pool.append(episode)
                if len(pool) >= self.buf:                # mix episodes from different places
                    yield pool.pop(rng.randrange(len(pool)))
        rng.shuffle(pool)
        yield from pool
```

**Stand-out fact.** VGGT trained on 64 A100 GPUs over nine days, using bfloat16 precision, gradient checkpointing and gradient-norm clipping at a threshold of 1.0.

**Common trap.** The trap is to think a faster model fixes slow training. When GPUs idle, the cause is often the loader: small random file reads, JPEG decode on too few cores, or one slow shard. Profile loader wait time first. The second trap is to shuffle only inside a worker, which leaves every worker seeing the same few places per epoch.

**Going deeper.** Sharded archives trade random access for throughput. You cannot fetch image number 42 million cheaply, so everything that wants random access, such as episode sampling by co-visibility in chapter 4, must happen at manifest-build time, which writes episodes into shards. Shuffling becomes a hierarchy: shard order, buffer, and the episodes themselves. FSDP trades memory for communication: each unit gathers parameters before use and frees them afterward, so unit size matters, since many tiny all-gathers are inefficient and the FSDP paper shows communication efficiency depends on input size. Mixed precision has two schools. The original recipe uses FP16 with an FP32 master copy and loss scaling to keep small gradients from rounding to zero. bfloat16, used by VGGT, widens the dynamic range and removes most of the need for loss scaling. Either way, keep sensitive pieces, such as the confidence head's log term and the reprojection projection, in full precision. Gradient checkpointing recomputes activations to save memory at the price of extra compute. Finally, preemption: a run that survives restarts needs deterministic seeds, loader state and sharded checkpoints, and a restore test in CI.

**Notes to keep**

- Pack samples into large tar shards
- Disjoint shards per rank and worker
- FSDP shards weights, grads, optimizer
- Checkpoint loader state too

**Terms**

- **Shard:** A large archive holding many samples, read sequentially.
- **FSDP:** Fully sharded data parallelism: parameters, gradients and optimizer state split across GPUs.
- **Loss scaling:** Multiplying the loss so small FP16 gradients do not underflow.
- **Gradient checkpointing:** Recomputing activations in the backward pass to save memory.

**Check yourself**

**What does FSDP do just before a layer group's forward computation?**

A. It gathers the full parameters from the other ranks, then frees them after use
B. It copies the whole model to every GPU permanently
C. It reduces the precision of the weights to FP16

**Answer:** It gathers the full parameters from the other ranks, then frees them after use

FSDP keeps parameters sharded between uses. It all-gathers the shards needed for a unit, computes, frees the peer shards, and reduce-scatters gradients after backward so memory stays low.

**Interview question:** How would you set up training infrastructure for a 100-million-image run?

**What a strong answer contains:** A strong answer covers four layers. Data: tar shards built from the episode manifest, disjoint reads per rank and worker, multi-level shuffling, equal samples per rank, and a checkpointable loader. Parallelism: FSDP to shard parameters, gradients and optimizer state, with sensible unit sizes. Numerics: mixed precision, either FP16 with an FP32 master copy and loss scaling, or bfloat16 as VGGT used, with gradient clipping, and sensitive terms in full precision. Operations: asynchronous sharded checkpoints, restore tests, and evaluation on held-out places at every checkpoint. It adds how to diagnose slowness: profile loader wait time and GPU utilization before touching the model, and compute throughput from images per second against pass time.

Sources: [WebDataset · format and README](https://github.com/webdataset/webdataset); [Zhao et al. · PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel, 2023](https://arxiv.org/abs/2304.11277); [Micikevicius et al. · Mixed Precision Training, 2017](https://arxiv.org/abs/1710.03740); [Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025](https://arxiv.org/abs/2503.11651)

### Labs in chapter 6

- **Robust loss: why L2 chases the outliers:** Fit a level (1D) or a line (2D) to seeded data with a fraction of one-sided outliers, under L2, L1, Huber and Geman-McClure, all solved by iteratively reweighted least squares. Push the outlier fraction up and watch which fits stay put.

## Chapter 7. A localization model becomes a product when it meets budgets for throughput, latency, storage and freshness

Topic: Systems

Chapters 1 to 6 explained the model: the geometry, the lineage, the data, the sampling, the architecture and the training. This chapter turns it into something that runs. How fast must a map be built, how do you place images that come with no poses, how is a city tiled, what does a 100 ms query cost, what happens to a photo with no camera data, and how do maps stay true over time? It sits after training because every number here is a constraint a rebuild must meet, and before evaluation because Chapter 8 measures this system. Niantic published rates and timings, not architecture, so each lesson derives the arithmetic and labels the rest.

### 7.1 Mapping a district in under five minutes means ingesting at least 1,667 images per second

Figure 7.1: Map building has a throughput floor. Illustrative. Niantic's published rate sets the floor of **1,667 images per second**. Move the sliders to see which stage limits the pipeline.

Concept: Map-build throughput

**Predict first.**

**Niantic mapped half a million images in under 5 minutes. What is the minimum average rate?**

A. About 167 images per second
B. About 1,667 images per second
C. About 16,667 images per second

**Answer:** About 1,667 images per second

500,000 images divided by 300 seconds is 1,666.7 per second, so at least 1,667 per second on average.

A **neural map** is built once from the mapping images, and Niantic says the images are not needed afterwards. Building it is therefore a batch job with a simple cost model: total time is roughly the number of images times the cost per image, divided by how many you process in parallel, plus fixed start-up. The published example sets the target. Half a million images covering more than 100,000 m² were mapped in under 5 minutes. That is 500,000 divided by 300 seconds, which is 1,666.7, so at least **1,667 images per second** on average. It is about 5 images per square meter and about 333 m² of map per second. Niantic also says the time grows with the area, so a few hundred square meters should take a second or two (our arithmetic, assuming linear scaling). The per-image budget is small. One device handling the whole stream has 0.6 ms per image. Spread over eight devices, each has 4.8 ms. Those numbers rule out training a network per scene, which is what ACE did in minutes. They point to a **feed-forward** pass: encode each image once, then pool the encodings into the map. The budget covers more than the model. **Decoding** files, reading them from storage, resizing and copying tensors to the GPU all count, and often dominate.

**Why it matters.** The throughput number is the first requirement you can derive from Niantic's claims, and it constrains everything after it: encoder size, input resolution, how many tokens each image may emit, and how data reaches the GPU. If your model needs 50 ms per image on one GPU, the district takes about 7 hours. A rebuild must choose an architecture whose per-image cost, not only its accuracy, fits the budget.

**Example.** Illustrative cluster: eight GPUs, each encoding 210 images per second after batching. Together that is 1,680 images per second, just above the 1,667 floor, so the district finishes in about 298 seconds. Now the input side. If each JPEG is 0.5 MB, 500,000 images are 250 GB, and reading them in 300 seconds needs about 0.83 GB per second of storage bandwidth. If one CPU core decodes 100 images per second, decoding alone needs 17 cores. At the same rate of 3 ms per square meter, a 500 m² site takes about 1.5 seconds, which matches Niantic's 'seconds' for hundreds of square meters. All hardware figures here are Illustrative.

**What we know about Vega**

- [Niantic says] Half a million images over more than 100,000 square meters were mapped in less than 5 minutes. Creating a neural map takes seconds for thousands of mapping images over hundreds of square meters, and the time scales with the area size.
- [Niantic says] ACE, Niantic's 2023 method, created neural maps in minutes. Vega needs seconds. In Niantic's benchmark chart, Vega's mapping time is 'seconds' while ACE, GLACE and ACE-G are 'minutes' and MASt3R plus Kapture is 'hours'.
- [Inferred] A budget of about 0.6 ms of device time per image fits a forward-pass compiler, not a per-scene optimizer. The posts do not state the hardware, batch size or GPU count behind the 5 minute run.

**How a team builds it.** Treat map building as a data pipeline first. Shard images into fixed-size chunks per tile, store them in a format the GPU loader reads without a Python loop, and decode on dedicated CPU workers or on the GPU. Use large batches, mixed precision and a fixed input resolution so kernels stay hot. Overlap reading, compute and writing so the GPU never waits. Measure images per second for each stage (read, decode, encode, pool, write), because the slowest stage sets the ceiling. Log time per tile and per image. A district build is a distributed job, so plan for retries when a worker dies, and make tile builds idempotent so a retry cannot corrupt a map.

**Stand-out fact.** ACE0 stores its whole scene map in a 9-layer MLP with 512 channels, about 4 MB of weights in 16-bit precision. That is the older per-scene ancestor of the neural map.

**Common trap.** 'Seconds to build a map' means the model is small. It does not. The claim covers the whole job: 500,000 images in 300 seconds needs at least 1,667 images per second, so the model must be fast per image and the pipeline around it must keep up. Also, 'seconds' is a statement about hundreds of square meters. A city is not seconds.

**Going deeper.** Three levers set the rate. Per-image compute: encoder size, resolution and tokens per image. Parallelism: batch size per GPU, number of GPUs and how well work splits across tiles. Overheads: input and output, and start-up. Niantic's reconstruction post says compute cost scales with the size and detail of a place, not with the number of images, because more photos of the same wall do not make the scene larger. For mapping, one design option is to cap tokens per area instead of per image, and to merge redundant frames before the expensive layers. The same post notes that short runs are dominated by start-up time, so a fixed overhead matters when maps are small. Two cautions. First, reconstruction and localization mapping are different jobs, and the posts report different numbers for each, so do not mix them. Second, we do not know the cluster. If the 5 minute run used 64 GPUs, the per-GPU rate is about 26 images per second, a far easier target than 1,667 (our arithmetic). A fair interview answer states the floor, shows the cost per image under two or three cluster sizes, and says which assumption would change the design.

**Notes to keep**

- 500,000 ÷ 300 s ≈ 1,667/s
- Time scales with area
- Decode and storage count too

**Terms**

- **Throughput:** Images, or area, processed per second.
- **Feed-forward:** One pass through the network with no per-scene training.
- **Idempotent job:** A job that can be rerun without changing the result.

**Check yourself**

**A rebuild's encoder takes 20 ms per image on one GPU with perfect batching. How many such GPUs map Niantic's 500,000 images in 300 seconds?**

A. About 17
B. About 34
C. About 167

**Answer:** About 34

500,000 images times 0.02 s is 10,000 GPU-seconds. Divided by 300 seconds that is 33.3, so 34 GPUs, before input and output or start-up costs.

**Interview question:** Niantic maps 500,000 images in under 5 minutes. What does that tell you about the design?

**What a strong answer contains:** It gives a floor of about 1,667 images per second, so about 0.6 ms of device time per image, or 4.8 ms on eight devices. That rules out per-scene training and favors a feed-forward encoder with a fixed budget per image, plus a pipeline that decodes and loads images fast enough. I would then say what I do not know: the GPU count, resolution, and whether frames are subsampled. I would size my encoder so its cost per image fits a stated cluster, measure each pipeline stage, and report cost per square meter as well as per image, since Niantic says time scales with area.

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Niantic Vega localization post, embedded charts (draft page)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ECCV 2024)](https://arxiv.org/abs/2404.14351)

### 7.2 Without known poses, Vega registers thousands of images in under a minute where classic tools take hours

Figure 7.2: Poses can come after the map. Illustrative. Eight images start with no poses. Registered images move to their place around the scene, and some never connect.

Concept: Pose-free mapping

In **pose-free mapping** the mapping images arrive without camera poses. The system must first work out where each image was taken, then build the map. This is the **structure from motion** (SfM) problem. Classic **incremental SfM**, as in COLMAP, seeds a reconstruction from two views and registers one image at a time, repeating triangulation and bundle adjustment. It is accurate and slow. **Global SfM**, as in GLOMAP, matches image pairs into a view graph, recovers all rotations, then all camera and point positions together, then runs one global bundle adjustment. Its authors report accuracy on par with or better than COLMAP while being orders of magnitude faster. A third family is Niantic's ACE0, which treats incremental SfM as a loop around a **relocalizer**: start from one image with an identity pose and a depth estimate, train a scene coordinate network, register every image it can, retrain, and repeat until under 1% more images register. Vega's post describes a different shape: build the neural map in seconds, then register hundreds or thousands of images to it in well under a minute. How is not published.

**Why it matters.** Real capture rarely comes with trusted poses. Phone scans drift, 360 cameras may not report poses, and archives are unordered photos. Pose-free mode makes any capture usable, and it is a data-engine tool: the same system can pose tens of thousands of images that become training data. A rebuild needs a registration step, a confidence rule that rejects bad poses, and a plan for images that fall into disconnected pieces.

**Example.** Published ACE0 numbers: 10,000 images of one 7-Scenes room were posed in about one hour on a single GPU, and its relocalization step costs about 20 to 30 ms per image. Its worst case grows with the square of the image count and its best case linearly. Niantic's Vega post says registering thousands of images takes under a minute. Take 2,000 images in 60 seconds: 33 images per second. ACE0's 10,000 in 3,600 seconds is 2.8 images per second. That is roughly 12 times faster, though the hardware differs and Niantic gives no exact image count, so treat it as an order of magnitude (our arithmetic).

**What we know about Vega**

- [Niantic says] Vega can build neural maps from mapping images without poses. The map still takes seconds, then hundreds or thousands of images register to it in well under a minute. Vega can estimate camera poses for thousands of images in under a minute, a step that can take off-the-shelf reconstruction tools hours or days.
- [Published research] ACE0 (Niantic, ECCV 2024) poses unordered images with no pose priors by looping between training a scene coordinate regressor and relocalizing more images. GLOMAP (ETH Zurich and Microsoft, 2024) is a global SfM system reported on par with COLMAP and orders of magnitude faster. Neither is stated to be inside Vega.
- [Inferred] A foundation-model version would likely replace the retrain-and-register loop with a forward pass, then use the map for a registration pass over the images. The post's wording suggests registration against the map, but does not confirm it.

**How a team builds it.** Plan the pose-free path as a pipeline with a quality gate. Choose seed images by covisibility, not blindly: ACE0 tries 5 random seeds and keeps the one that registers best on 1,000 other images. Keep a confidence per image. ACE0 uses inlier counts, 500 at a 10 pixel threshold to accept an image during the loop and 1,000 at the end. Log how many images end up registered and how many disconnected components appear, because disconnected pieces are the typical failure. Compare against a classic tool on a few scenes before you trust the speed, and keep one slow, careful reference reconstruction to use as labels.

**Sketch in code**

```python
def pose_free_map(images, relocalizer, solver, min_inliers=500):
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
    return registered, model
```

**Stand-out fact.** ACE0 stops its loop when fewer than 1% additional images register compared with the last round. Its worst case grows with the square of the image count, a long trajectory with no loops, and its best case linearly.

**Common trap.** 'Without poses' means the model guesses from nothing. A frame built from image content alone has no GPS, no north and no guaranteed scale until you tie it to something such as GPS, gravity or known distances. And images that share no content cannot be connected, whatever the model. Pose-free mapping is only as good as its overlap and its anchoring.

**Going deeper.** The families trade differently. Incremental SfM is robust because each added image is checked against a growing model, but repeated bundle adjustment limits scale. Global SfM solves rotations and positions in one pass and is fast, but it is sensitive to bad pairs and to nearly collinear motion, and many older global systems needed known intrinsics. GLOMAP addresses both by estimating camera and point positions jointly instead of averaging translations. ACE0 skips image-to-image matching entirely: no feature tracks, and the scene lives in a small network. Its documented limits are repetitive structure, large areas, extreme viewpoint or lighting change such as day versus night, and a pinhole model with shared intrinsics and no distortion. Those are limits a foundation model has to remove. Vega's method is unpublished. Two design options: pose and map in one pass over a set of images, or build a cheap map first and register each image against it, which matches Niantic's phrase about images being registered to the neural map. The second makes registration the same operation as localization, so one model serves mapping, queries and data-engine posing. The cost is a registration pass after the map, and a choice of which images build the map and which are registered afterwards.

**Notes to keep**

- Map first, register after
- ACE0: 10k images per hour
- GLOMAP: global SfM, far faster

**Terms**

- **Structure from motion (SfM):** Recovering camera poses and 3D structure from unposed images.
- **Bundle adjustment:** Jointly refining poses and points to minimize reprojection error.
- **Relocalizer:** A model that registers a new image to an existing map.

**Check yourself**

**Which step makes classic incremental SfM slow on large image sets?**

A. Repeating triangulation and bundle adjustment as images are added
B. Reading each image from disk once
C. Estimating a single global rotation

**Answer:** Repeating triangulation and bundle adjustment as images are added

The GLOMAP authors say incremental methods interleave pose estimation, triangulation and bundle adjustment, and the costly repeated bundle adjustments limit scalability.

**Interview question:** You must pose 20,000 phone photos that have no metadata. How do you approach it, and what could fail?

**What a strong answer contains:** I would pick a pose-free method and name the options: incremental SfM for accuracy, global SfM such as GLOMAP for speed, or a learned relocalizer loop such as ACE0. I would run a classic tool on a small subset as reference, then gate every registered image by inlier count and reject low-confidence poses. I would check how many images register and how many disconnected components appear. Failures: repeated structure, too little overlap, wrong focal length, and a frame with no scale or north until anchored by GPS or a known distance. I would report registered fraction and pose error against the reference.

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ECCV 2024)](https://arxiv.org/abs/2404.14351); [Pan et al. · Global Structure-from-Motion Revisited (ECCV 2024)](https://arxiv.org/abs/2407.20219)

### 7.3 City scale needs a coarse-to-fine hierarchy: a small coarse map narrows the search and a fine map gives the pose

Figure 7.3: A coarse map narrows the search, a fine map decides. Illustrative. Hexagons follow H3 sizes: resolution 9 tiles are about 2.6 times wider than resolution 10. Change the GPS error to see how many tiles a query touches.

Concept: Hierarchical localization

**Predict first.**

**A GPS fix has a 30 m error radius. Map tiles are hexagons with edges of about 76 m. About how many tiles must a query consider on average?**

A. Exactly 1
B. About 2
C. About 20

**Answer:** About 2

For a disc of radius r over tiles of area A and perimeter P, the expected number of tiles touched is 1 + (P·r + πr²) / A. Here that is 1 + (6·76·30 + π·900) / 15,048, about 2.1.

**Hierarchical localization** splits one hard search into two cheaper ones. A coarse stage narrows where the query could be, and a fine stage computes the exact pose inside that region. The classic version, in HF-Net and the hloc toolbox, first retrieves candidate mapping images with a global descriptor and only then matches local features inside those candidates. Niantic describes a neural-map version built on **level-of-detail (LOD) maps**: maps of the same storage size cover areas of different size, because larger areas fit by gradually relaxing precision. A coarse neural map quickly narrows a query's location in a large area, then a fine map estimates the position within those bounds. To run this over a planet you also need a tiling scheme. **S2** splits the sphere into a hierarchy where each cell has 4 children and a 64-bit id. **H3** uses hexagons with 7 children each. A tile id then names one map at one level. A GPS fix, even a poor one, gives a **prior** that decides which tiles to load.

**Why it matters.** Without a hierarchy, a city map is either enormous or imprecise, and every query pays for all of it. With one, query cost depends on the size of the search region, not the size of the world. It is also where an important product behavior lives: the coarse stage answers 'which district', and just as important, 'is this place mapped at all', which is the first abstain decision.

**Example.** H3's published sizes: a resolution 9 hexagon averages 105,333 m², close to Niantic's 100,000 m² district, and a resolution 10 hexagon averages 15,048 m² with edges of about 76 m. Each step down cuts the area about 7 times. A phone with a 30 m GPS error, on resolution 10 tiles, touches about 2.1 tiles on average (our arithmetic with the formula above). At an Illustrative 150 MB per km², one resolution 10 tile is 2.26 MB, so a cold query downloads about 4.7 MB. At resolution 9, one tile is 15.8 MB, but the same 30 m error touches only about 1.4 tiles, so the two choices trade tile size against tile count.

**What we know about Vega**

- [Niantic says] Vega can create neural maps at different levels of granularity. Maps of the same storage size can cover areas of different size, by gradually relaxing precision without sacrificing robustness or reliability. This enables coarse-to-fine hierarchical localization.
- [Niantic says] Niantic compared Vega's coarse localization with MegaLoc, a state-of-the-art image retrieval system, and found Vega more likely to return a correct approximate position. The post's embedded chart, labeled draft, shows 95.3% success for Vega's coarse-to-fine choice of the fine map versus 88.9% with MegaLoc retrieval, on 21 internal test scenes.
- [Inferred] The tile index, the shard size, the number of levels and whether S2 or H3 is used are not stated. A rebuild would likely choose a scheme with parent and child ids, so a coarse tile and its fine children are addressable together.

**How a team builds it.** Store tiles as immutable blobs keyed by tile id, level and map version, in object storage behind a CDN. Keep a small manifest that lists tiles per level and their bytes, so a client can plan downloads. Choose the tile size so one tile is a few megabytes and larger than the GPS error, otherwise a cold query touches many tiles. Neighbor tiles need overlap or a stitching rule at borders, or queries near an edge fail. Measure coarse-stage recall at tile level (is the right tile in the top k) separately from fine-stage accuracy, because most end-to-end failures hide in the coarse stage. Log the tile ids and level of every query to decide what to pre-warm.

**Sketch in code**

```python
def localize(query, gps, tiles, model, tau):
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
    return Pose(hyp.T_world_cam, hyp.sigma_m, hyp.confidence)
```

**Stand-out fact.** HF-Net, the work behind hloc, first runs global retrieval to get location hypotheses and only then matches local features within those candidate places. The authors say this brings significant runtime savings.

**Common trap.** Coarse localization is just image retrieval under a new name. Retrieval returns mapping images that look alike, so it keeps the image corpus or its descriptors in memory. Niantic's coarse stage reads a compact map and, it says, returns a correct approximate position more often than MegaLoc. And a wrong coarse answer is worse than none: it sends the fine stage to the wrong place, so coarse confidence must be calibrated.

**Going deeper.** MegaLoc pairs a DINOv2-base backbone with a SALAD aggregation layer and outputs an 8,448-number descriptor. Its paper evaluates on San Francisco XL, a 2.8 million image database spanning 150 km². One 16-bit descriptor per image is 2.8M times 16,896 bytes, about 47 GB, before any local features or images (our arithmetic). A neural map over the same 150 km² at an Illustrative 150 MB per km² is about 22.5 GB at the finest level and a quarter of that at each coarser level, so descriptor storage alone is not the main saving. The real difference is that retrieval pipelines still need the mapping images or local features for the fine stage, while Niantic says its neural map replaces them. GPS is a weak prior. A NASA and MITRE study reports pseudorange errors of tens or hundreds of meters in urban canyons, with reported positions off by about the canyon width (its Columbus street plus sidewalk is roughly 27 m wide). So the tile cover must be wide, and the coarse stage must carry several hypotheses forward. Repeated structure makes the top coarse hypothesis wrong often, so a beam of two or three candidates, each with a confidence, is a cheap fix. Finally, coarse maps trade precision for coverage by design. They should only localize to the tile, never be reported as a final pose.

**Notes to keep**

- Coarse narrows, fine decides
- Same bytes, bigger area, less precision
- GPS prior picks tiles, not pose

**Terms**

- **LOD map:** A map at a chosen granularity: coarser levels cover more area per byte with less precision.
- **S2 cell:** A cell of a hierarchical division of the sphere with a 64-bit id and 4 children.
- **H3 cell:** A hexagonal cell of a hierarchical global grid with 7 children.
- **Prior:** What you believe about the pose before looking at the image, such as a GPS fix.

**Check yourself**

**Why does a hierarchical scheme make query cost depend less on total map size?**

A. The fine stage runs only inside the region the coarse stage selected
B. The coarse map stores every image at full resolution
C. GPS gives the exact pose, so no search is needed

**Answer:** The fine stage runs only inside the region the coarse stage selected

The coarse stage shrinks the search region, so the expensive fine stage handles one or a few tiles instead of the whole map.

**Interview question:** Design the map hierarchy for a 100 km² city. What are the tile size, the levels, and what does a query do with a noisy GPS fix?

**What a strong answer contains:** I would index tiles with S2 or H3 ids and pick a fine tile around 15,000 to 100,000 m² so a tile is a few megabytes. Coarser levels each cover about 4 to 7 times more area at the same bytes with less precision. A query computes which tiles its GPS error disc touches, loads the coarse level there, localizes to get a position and sigma, then loads fine tiles within about three sigma. Each stage has a confidence threshold, and below it the system abstains. I would carry two or three coarse hypotheses forward, measure tile-level recall separately, and cache the coarse level in memory.

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Vega localization post, embedded charts (draft page)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [Sarlin et al. · From Coarse to Fine: Robust Hierarchical Localization at Large Scale](https://arxiv.org/abs/1812.03506); [cvg · hloc, the hierarchical localization toolbox](https://github.com/cvg/Hierarchical-Localization); [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237); [S2Geometry · S2 Cells](https://s2geometry.io/devguide/s2cell_hierarchy); [H3 · Tables of Cell Statistics Across Resolutions](https://h3geo.org/docs/core-library/restable); [Peretic et al. (MITRE and NASA) · Statistical Analysis of GNSS Multipath Errors in Urban Canyons (ION PLANS 2025)](https://ntrs.nasa.gov/citations/20250000589)

### 7.4 Under 100 ms on average is a budget across upload, tile fetch, model and solver, and the cache hit rate decides the tail

Figure 7.4: One query, one latency budget. Illustrative. Each bar is one query path. Hits skip storage and misses pay for it, so the mean can pass while the tail does not.

Concept: Serving a localization query

A localization query is a small pipeline. The client captures an image and sends it, or features from it, to the model. The model needs the right map tiles, runs an encoder and a decoder, and a solver turns the predictions into a pose. Niantic reports under 100 ms on average per query and does not say where the model runs or on what hardware. The decision it forces is **placement**. On a **server** you pay the network round trip and the upload, but you keep large GPUs, cached tiles and easy updates. **On device** you pay in model size and mobile compute, but upload disappears and the system works offline. Niantic says the neural map can be stored on a client's server or on the device. Placement then sets the **map delivery** problem: tiles must reach whoever runs the model, and a **cache** turns most fetches into memory reads. **Dynamic batching** groups queries on one GPU to raise throughput but adds waiting time, so you cap the wait. The metric is not only the mean. Users feel the tail, the p95 and p99, and tails come from cache misses, queueing and slow networks.

**Why it matters.** A localization system that is right but late is not usable in AR or navigation. The latency budget decides where the model runs, how big it can be, how tiles are cached and what each query costs. It is also where a research prototype becomes a product, and a good answer to 'how would you serve this' is mostly arithmetic over a budget.

**Example.** Illustrative budget for a server query. Upload and round trip: 42 ms (30 ms round trip plus a 60 KB image at 40 Mbps, which is 12 ms). Encode 12 ms, map decode 10 ms, solver 25 ms, tile fetch 1 ms on a cache hit. Hit path: 90 ms. On a miss the query fetches about 4.7 MB from storage, about 27 ms, so the miss path is 116 ms. With a 90% hit rate the mean is 92.6 ms, under Niantic's 100 ms, but the p95 is the miss path, 116 ms. Raise the round trip from 30 to 45 ms and the mean becomes 107.6 ms. The lab below lets you move each number.

**What we know about Vega**

- [Niantic says] Localizing a new image against a neural map takes less than 100 ms on average. The neural map can be stored on a client's server or on the device, and the mapping images are not needed for localization afterwards.
- [Niantic says] In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure.
- [Inferred] The hardware, batch size, network assumed in the 100 ms figure, and whether it is measured on a server or a device are not published. A rebuild should state its own assumptions with its own numbers.

**How a team builds it.** Build the request path with a latency budget per stage and a trace id that follows each query. Cache tiles in RAM keyed by tile id, level and map version, pre-warm tiles around active users and evict by recency. Use dynamic batching with a short maximum wait, a few milliseconds, so the GPU stays busy without visible delay. Keep the solver on CPU threads beside the GPU so it overlaps with the next batch. The ACE0 paper reports about 20 to 30 ms per image for its RANSAC pose step, a useful reference for sizing. Export per-stage histograms and watch p95 and p99, miss rate and abstain rate. Decide early what privacy rules apply to uploaded images and to maps.

**Sketch in code**

```python
async def handle(req):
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
                ms=now() - t0, map_version=maps.version)  # record version for debugging
```

**Stand-out fact.** Apple says its fifth-generation Neural Engine, 16 cores in 2021, reaches 15.8 teraflops in half precision, 26 times the 0.6 teraflops of the first generation in 2017. That is a peak, not a typical throughput.

**Common trap.** Quoting a mean latency as if it were the user's experience. A 90 ms mean can hide a 300 ms tail, because one query in ten waits for a tile fetch. Another trap is timing only the model and ignoring upload, tile fetch and the solver. Niantic's number is an average, so ask what it includes: network, hardware, hit rate and map size.

**Going deeper.** Server versus device in numbers. On device, upload goes away but the model must fit the phone. The Neural Engine's 15.8 teraflops is a ceiling for one 2021 generation; sustained use is limited by memory bandwidth, heat and the share of operations the accelerator supports, so measure rather than divide. A map is small: Niantic says a street fits in a few megabytes, and the older ACE0 scene network is about 4 MB. Fetch strategy matters more than model speed on a miss: prefetch tiles around the GPS prior, keep the coarse level resident, download fine tiles on demand and ship regional packs for offline use. On a server, batching across users raises utilization. At 22 ms of GPU time per query and no batching, one GPU serves about 45 queries per second (Illustrative), and batching can raise that at the price of waiting time. Privacy: Niantic says a neural map can be decoded into a 3D point cloud, so a rebuild should treat maps as sensitive data, not anonymous blobs. Because mapping images are not needed after compilation, a service can delete them, which shrinks the stored footprint. That is a design benefit worth stating in an interview.

**Notes to keep**

- 100 ms is an average, not p99
- Hit path versus miss path
- Placement: server or device

**Terms**

- **Placement:** Where the model runs: on a server or on the device.
- **Cache hit rate:** Share of queries whose map tiles are already in memory.
- **Dynamic batching:** Grouping queries on one GPU, with a cap on how long a query waits.
- **Tail latency:** The slow end of the distribution, such as the p95 or p99.

**Check yourself**

**Hits (90% of queries) take 90 ms and misses (10%) take 116 ms. Which statement is correct?**

A. The p95 is about 116 ms, the miss path
B. The p95 is about 90 ms, because most queries hit
C. The p95 equals the mean, about 92.6 ms

**Answer:** The p95 is about 116 ms, the miss path

Hits cover only the fastest 90% of queries. The 95th percentile falls inside the 10% of misses, so it is the miss time.

**Interview question:** Your localization model takes 22 ms of GPU time. How do you serve it under a 100 ms average, and what do you measure?

**What a strong answer contains:** I would write the budget by stage: upload, encode, tile fetch, decode, solver, return. Then choose placement. A server removes model-size limits but pays the round trip. A phone removes upload but needs a smaller model. For a server I would cache tiles in RAM, pre-warm around active users, batch with a few milliseconds of maximum wait, and run the solver on CPU beside the GPU. I would measure per-stage histograms, p95 and p99, cache miss rate, abstain rate and cost per query. I would also ask what Niantic's 100 ms includes.

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ECCV 2024)](https://arxiv.org/abs/2404.14351); [Apple Machine Learning Research · Deploying Transformers on the Apple Neural Engine](https://machinelearning.apple.com/research/neural-engine-transformers)

### 7.5 Localizing a 1901 postcard means estimating the camera's focal length from the picture itself

Figure 7.5: A wrong focal length bends every ray. Illustrative. A scene of 15 points is seen by a camera with a true 60° field of view. Guess another value and watch the predictions drift.

Concept: Unknown intrinsics

Visual localization normally assumes known **intrinsics**: focal length, principal point and lens distortion. Phones write them into image metadata. A historic photograph has none, and scanning, cropping or enlarging it changes the numbers further. The unknown that matters most is the focal length, usually reported as the horizontal **field of view (FoV)**, because the focal length in pixels is f = (W/2) / tan(FoV/2) for an image W pixels wide. A wrong value bends every viewing ray and corrupts the pose. **Single-image calibration** estimates intrinsics from one picture using cues such as lines, vanishing points and the horizon. GeoCalib combines a network with a geometric optimization and returns gravity direction and intrinsics, with uncertainties that flag failures. **Perspective Fields** predict, for every pixel, an up vector and a latitude value, which convert to camera parameters. The multi-view alternative is to estimate focal length while reconstructing: ACE0 starts from 70% of the image diagonal, shared by all cameras, and refines it, assuming a centered principal point and no distortion. Niantic says Vega estimates calibration when it is missing and reports the horizontal FoV it estimated.

**Why it matters.** Unknown intrinsics occur in every crowd-sourced, archival or consumer photo that lost its metadata, and a system that needs metadata cannot use them. Estimating intrinsics also helps modern captures, where metadata can be wrong after a crop or digital zoom. A rebuild needs the model to take intrinsics as optional input, predict them when absent, and report how sure it is.

**Example.** Take a scanned postcard 1,800 px wide. If the true horizontal FoV is 60°, the focal length is 900 / tan(30°) = 1,559 px. If you guess 50°, you use 900 / tan(25°) = 1,930 px, 24% too long. The camera is then modeled as more zoomed in, and the estimated position tends to slide along the viewing direction to compensate (our reasoning, not a published result). Niantic localized postcards and photographs from 1901 to 1990 against maps built from 2026 scans, a gap of 36 to 125 years, and shows the horizontal FoV it estimated for each photo.

**What we know about Vega**

- [Niantic says] When calibration parameters are unknown, as for historical photographs, Vega estimates them. Postcards and photographs from 1901 to 1990 are localized in maps built from scans of the same places made in 2026, and the post shows the estimated horizontal field of view.
- [Published research] GeoCalib estimates gravity and intrinsics from one image, and its optimization yields uncertainties that flag failure cases. Perspective Fields predicts an up vector and a latitude per pixel. Neither is stated to be inside Vega.
- [Inferred] One design option is to predict intrinsics together with the pose, with a flag for 'intrinsics known', so metadata is used when it is trusted. Niantic does not say how Vega does it.

**How a team builds it.** Treat intrinsics as a field with a source flag: from metadata, from a calibration model, or estimated by the localizer. Keep the camera model explicit: pinhole, radial distortion, fisheye, panorama. Train with randomized focal length, crops and distortion so the model does not memorize one lens. You get calibrated ground truth for free by cropping and digitally zooming images from known cameras, so build that test set first. For old photos, collect a small hand-verified set with known landmarks and measure FoV error, not only pose error. Return the estimated FoV and its uncertainty to the caller, and abstain when the uncertainty is large.

**Stand-out fact.** GeoCalib's authors say its optimization yields uncertainties that help flag failure cases, and that when some parameters are known it can estimate the rest more accurately, covering pinhole and fisheye cameras without retraining.

**Common trap.** Treating focal length as a nuisance a bigger model will absorb. A model that has never seen unusual FoV, crops or distortion fails on them quietly. The other trap is judging success by pose error alone: for historic photos there is no calibrated ground truth, so you need landmarks, consistency checks and an uncertainty estimate.

**Going deeper.** Intrinsics are only part of the era gap. Old photos are grayscale or sepia, grainy, low resolution, vignetted and cropped, and the scene itself has changed: buildings are gone, signs differ, trees are larger. Niantic says Vega learned how places look across times of day and seasons, how things age and how to recognize the same place during or after construction, from places recorded in independent captures years apart. A 1901 postcard goes beyond that range, so evaluation on it is a stress test, not a guarantee. Single-image calibration has its own limits. Classical line-and-vanishing-point methods fail in natural scenes with no straight lines, and learned regressors can fail quietly outside their training data. GeoCalib's design choice, a network steering a geometric optimization with uncertainty, shows one way to keep a failure signal. Multi-view systems can estimate focal length from many images, but they assume things: ACE0 assumes one shared pinhole camera and does not model distortion, and GLOMAP is designed to cope with unknown intrinsics. For a rebuild the question is which assumption to relax: a single image, a single camera or no distortion. Each relaxation needs its own training data and its own test set.

**Notes to keep**

- No metadata, so estimate FoV
- f = (W/2) / tan(FoV/2)
- Report estimated FoV and uncertainty

**Terms**

- **Intrinsics:** Camera parameters that map rays to pixels: focal length, principal point, distortion.
- **Field of view (FoV):** The angle the image covers, usually reported horizontally.
- **Principal point:** Where the optical axis meets the image, usually near the center.
- **Single-image calibration:** Estimating camera parameters from one picture.

**Check yourself**

**A scanned photo is 2,000 px wide and its true horizontal FoV is 60°. What focal length in pixels does that imply?**

A. About 1,155 px
B. About 1,732 px
C. About 3,464 px

**Answer:** About 1,732 px

f = (W/2) / tan(FoV/2) = 1,000 / tan(30°) = 1,000 / 0.5774, about 1,732 px.

**Interview question:** A customer wants to localize 1960s photos in a 2026 map. What breaks, and how do you test it?

**What a strong answer contains:** Metadata is missing, so the focal length and possibly distortion must be estimated, and the appearance gap is large: grayscale, grain, changed buildings. I would make intrinsics optional input with a source flag, train with random focal lengths, crops and distortion, and have the model return estimated FoV and an uncertainty. For testing I would create calibrated crops and zooms from known cameras, and a small hand-verified set of old photos with landmarks, measuring FoV error and pose error separately. I would also report abstain rate, because a refusal is better than a confident wrong place.

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ECCV 2024)](https://arxiv.org/abs/2404.14351); [Pan et al. · Global Structure-from-Motion Revisited (ECCV 2024)](https://arxiv.org/abs/2407.20219); [Veicht et al. · GeoCalib: Learning Single-image Calibration with Geometric Optimization](https://arxiv.org/abs/2409.06704); [Jin et al. · Perspective Fields for Single Image Camera Calibration](https://arxiv.org/abs/2212.03239)

### 7.6 Maps age, so a system needs cheap re-mapping, versioning, change detection and fallbacks for places with no map

Figure 7.6: Maps age, refreshes restore them. Illustrative. The curve is a teaching model of how often queries still localize as a place changes. Only the 5 minute job for 100,000 m² is Niantic's.

Concept: Map lifecycle

A map is a snapshot. Shops change, trees grow, construction removes landmarks, and a map built from last year's scan drifts from today's scene. Three ideas cover this. First, make the model robust to change: Niantic says Vega trained on places recorded several times, in some cases years apart, so one scan can still serve later queries, while classic maps go stale when appearance changes. Second, make re-mapping cheap. Niantic says places can be rescanned quickly and often, building a 4D picture: capture a site weekly, compare versions, see what changed. Third, add **map versions**. Each tile carries a version, each answer records which version produced it, and a **change detector** decides when a tile needs a new scan. Beyond maps built from the ground, Niantic describes **cross-view localization**, matching a street-level image against a map built entirely from aerial imagery, and positioning with no prior site scan, using the live camera view with other data to beat GPS in dense urban canyons. Early results also let you search a neural map by text, such as 'fire extinguisher'.

**Why it matters.** Static benchmarks hide the real cost of a localization product: keeping maps true. If a refresh takes hours, you refresh rarely and accuracy decays. If it takes seconds per hundred square meters, weekly rescans are routine. A rebuild must plan versioning, refresh triggers, rollback, and what to do when no map exists.

**Example.** Illustrative weekly refresh for a 0.1 km² district (100,000 m²). Niantic's mapping example took under 5 minutes for that area from half a million images, so one weekly re-map is a 5-minute job on a similar cluster. A year is 52 jobs, 260 minutes or about 4.3 hours of cluster time. Store each version as a tile set. At an Illustrative 150 MB per km², the district is 15 MB per version, so 52 versions are 780 MB, and keeping only the last 4 versions needs 60 MB. The refresh is cheap, so the hard parts are the capture routine and deciding which tiles changed.

**What we know about Vega**

- [Niantic says] Vega trained on places recorded multiple times in independent captures, in some cases years apart. Classic visual maps become stale when the appearance of a place changes. Places can be rescanned quickly and often, so teams can capture a site weekly, compare versions and see what changed.
- [Niantic says] Vega can match a street-level image against a map built entirely from aerial imagery. Without a prior site scan it can estimate a device's position and heading more accurately than GPS from the live camera view, with the largest gains in dense urban canyons.
- [Niantic says] In early results the neural map returns what is at any point of the place, so a site becomes searchable by text such as 'fire extinguisher' without labeling the scan or training a detector per object.
- [Inferred] The refresh policy, change detection method and versioning scheme are not published. A rebuild would likely flag tiles where queries abstain more often or confidence drops, and compare a new map against the previous version.

**How a team builds it.** Run change detection on two signals. Online: track the share of queries per tile that abstain or return low confidence, because a rising rate marks a stale tile. Offline: when a rescan arrives, localize a sample of its images against the old map and compare predicted and observed content to find what changed. Version tiles immutably and keep a manifest that points at the current version per tile, so a bad map is rolled back by changing the manifest. Keep a small replay set per tile, a handful of past query images with known poses, and run it on every new version before promoting it. For cross-view and no-scan modes, route by availability: ground map first, aerial map next, GNSS plus camera last, and tell the caller which one answered.

**Stand-out fact.** A NASA and MITRE study says multipath and non-line-of-sight reception can cause GNSS pseudorange errors of tens or even hundreds of meters in urban canyons, giving reported positions off by about the width of the canyon.

**Common trap.** 'A robust model means maps never need refreshing.' Vega is trained across years of change, but a map holds only what was scanned. If a building is demolished or a hall is rebuilt, a stale map eventually misleads. The second trap is trusting cross-view or no-scan positioning at ground-map accuracy: Niantic says centimeter-level accuracy is possible at scanned sites and only a more reliable fix than GPS alone where no scan exists.

**Going deeper.** Cross-view is the least mature piece. Published research frames it as matching street-level queries against GPS-tagged aerial images. The VIGOR benchmark uses 90,618 aerial images and 238,696 street panoramas from four US cities, lets queries fall anywhere in the area, and adds an offset prediction inside the retrieved aerial image to make the localization coarse to fine. Its authors say the realistic setting is still challenging. Niantic's post names the core difficulty: a drone sees rooftops and parked cars while a street camera sees storefronts and doorways, often with few features in common. Accuracy numbers for Vega's cross-view mode are not published. For GNSS, the NASA and MITRE data show errors with heavy tails and a bias that grows with canyon depth, which breaks the zero-mean Gaussian assumption in many Kalman filters. A Sensors 2026 study of smartphones reduces urban-canyon CEP95 by about 15 m by inflating observation covariance with environment context and detecting non-line-of-sight satellites. For a rebuild, treat a visual fix as a measurement into a fusion filter with a heavy-tailed error model, and use the abstain signal to decide how much weight it gets. Text search over a neural map and 4D differencing are also unpublished, so describe them as goals, not features.

**Notes to keep**

- Maps are snapshots, plan refreshes
- Version every tile, roll back by manifest
- Cross-view and GPS-free are fallbacks

**Terms**

- **Map version:** An immutable set of tiles built from one capture, with an id.
- **Cross-view localization:** Locating a street-level image against an aerial map.
- **Change detection:** Finding which parts of a place differ between two captures.
- **Urban canyon:** A street between tall buildings that blocks and reflects GNSS signals.

**Check yourself**

**Which production signal best indicates that a tile's map has gone stale?**

A. A rising share of queries on that tile that abstain or return low confidence
B. The tile's file size in storage
C. The number of users near the tile

**Answer:** A rising share of queries on that tile that abstain or return low confidence

Staleness shows up as the model failing to match the scene. Abstain and low-confidence rates per tile track that directly, while file size and user counts do not.

**Interview question:** How would you keep maps fresh for 10,000 sites that are rescanned weekly?

**What a strong answer contains:** I would treat each tile as an immutable versioned build. A weekly rescan produces a new map, which must pass a replay set of old query images with known poses before the manifest promotes it, so rollback is a manifest change. For change detection I would watch per-tile abstain and low-confidence rates online, and compare the new map with the old offline. I would budget cluster time from Niantic's rate: 5 minutes for 100,000 m². Where a site has no map, I would fall back to aerial or GNSS fusion and label the answer's source and accuracy.

Sources: [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega); [Zhu, Yang and Chen · VIGOR: Cross-View Image Geo-localization beyond One-to-one Retrieval](https://arxiv.org/abs/2011.12172); [Peretic et al. (MITRE and NASA) · Statistical Analysis of GNSS Multipath Errors in Urban Canyons (ION PLANS 2025)](https://ntrs.nasa.gov/citations/20250000589); [Park et al. · Improving Smartphone GNSS Positioning Accuracy Using Contextual Information (Sensors, 2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC13259408/)

### Labs in chapter 7

- **Latency budget and map storage:** Add up upload, encode, tile fetch, decode and solver time for one query and compare the average with Niantic's 100 ms. Then see how many megabytes a map costs at each level of detail. Niantic's numbers are fixed; every other default is Illustrative.

## Chapter 8. A localizer is proved by benchmarks, ablations and an honest failure rate

Topic: Evaluation and interview

This last layer asks two questions: how would you know a rebuilt Vega works, and how would you explain building it. It sits at the end of the bottom-up order because every earlier choice, from geometry to serving, is only justified by a number here. The chapter covers the public benchmarks and what Niantic's own table shows, the ablations that prove each component, the failure modes and the confidence-versus-coverage trade, the metrics a product cares about, a full whiteboard answer to 'rebuild Vega from scratch', and a 30/60/90 plan with sharp questions for the team.

### 8.1 Five public datasets carry Niantic's claim, and each tests something different

Figure 8.1: Five datasets, five different tests. Errors are from Niantic's table, read from a widget titled draft, so live numbers may differ. **Reference poses come from another algorithm**, not physical truth.

Concept: Relocalization benchmarks

**Predict first.**

**A method gets 97% of 7-Scenes frames within 5 cm and 5 degrees against one set of reference poses. You score the same predictions against the other published reference poses. What happens?**

A. The score stays within about a point
B. The score can fall by around 15 points
C. The score rises, because depth-based references are always more exact

**Answer:** The score can fall by around 15 points

ACE's own table lists 97.1% against SfM reference poses and 80.8% against depth-SLAM reference poses on 7-Scenes. The reference algorithm is part of the benchmark, and a study of exactly this effect showed rankings can even reverse.

A **relocalization benchmark** is mapping images, query images, reference poses for the queries, and a metric. The reference poses are **pseudo ground truth (pGT)**: output of an offline algorithm such as RGB-D SLAM or structure-from-motion. So a benchmark measures agreement with that algorithm, not with physical truth. Datasets differ in scale, appearance change, mapping coverage and map size. Niantic's Vega post compares Vega with eight methods on five datasets and tags each easy, medium or hard. The tags come from the table's data: **7-Scenes** (easy) is seven small indoor rooms filmed with a handheld Kinect at 640 by 480, with KinectFusion reference tracks. **Cambridge Landmarks** (easy) is five outdoor urban scenes with pedestrians, vehicles and weather change, with SfM reference poses. **Indoor6** (medium) is six larger multi-room indoor scenes filmed over several days, with COLMAP reference poses. **Wayspots** (hard) is ten small outdoor places that ACE's authors cut from the Map-free training set: two independent phone scans each, one for mapping and one for queries. **RIO10** (hard) is a long-term indoor benchmark with changing scenes, adapted from 3RScan.

**Why it matters.** A rebuild needs these same five datasets before it needs a final architecture, because they give you a number you can set beside Niantic's table. They also span the claims the product makes: a regression guard (easy), multi-day change (medium), sparse coverage and long-term change (hard). Add Map-free for the one-image claim and Aachen Day-Night for the night claim.

**Example.** Read Niantic's table as numbers: mean position error over all frames, in cm, failures replaced by an image-retrieval pose. Vega scores 3 (7-Scenes), 31 (Cambridge), 5 (Indoor6), 15 (Wayspots) and 31 (RIO10), average 17. ACE, which needs minutes to map, gets 1 cm on 7-Scenes but 441 cm on RIO10. MASt3R with Kapture, which needs hours, averages 27 cm mean but 12 cm median, against Vega's 11 cm. Vega is not best everywhere: ACE has the lowest 7-Scenes mean and MASt3R with Kapture the lowest Cambridge mean at 13 cm. The average is the plain mean of five numbers, (3+31+5+15+31)/5 = 17, so large-error datasets dominate it.

**What we know about Vega**

- [Niantic says] Vega is compared with eight relocalization methods on five public datasets and ranks first on average. 'Easy' means very good mapping coverage of static scenes; 'hard' means limited coverage, entirely different viewpoints, changed lighting and moved objects. The table also shows whether each method needs seconds, minutes or hours to map.
- [Niantic says] The datasets, read from the table widget's data on Niantic's CDN (a page titled 'draft', so live numbers may differ): 7-Scenes, Cambridge, Indoor6, Wayspots, RIO10. Average mean error 17 cm, average median error 11 cm. The eight baselines are FastForward, E5+1 (ALIKED+LightGlue, shown as ALKD+LG), Reloc3r, MASt3R, ACE, GLACE, ACE-G and MASt3R+Kapture.
- [Inferred] MIT Technology Review's 17 cm average, with no test named, matches Vega's average mean error in this table. That match is our reading, not something either source states.

**How a team builds it.** Build one adapter per dataset that converts to a common record: image, intrinsics K, reference world-to-camera pose, split, scene id. Run the whole suite nightly and store per-frame errors, not just medians, so you can slice by scene, lighting and failure. Report both reference-pose sets for 7-Scenes and 12-Scenes. Make the failure policy explicit: Niantic's table scores a failed frame with a retrieval pose, so a system that abstains needs a separate coverage and accuracy report. Log mapping time and map size next to every accuracy number. Check each licence: the 12-Scenes page says CC BY-NC-SA 4.0, which is non-commercial.

**Stand-out fact.** Aachen Day-Night v1.1 has 6,697 reference images and 1,015 queries, 191 of them at night. The original release has 922 queries, 98 at night, so one night failure moves that recall by about one point.

**Common trap.** Two wrong beliefs: that a benchmark number is true accuracy, and that 'ranks first on average' means best everywhere. The reference poses are another algorithm's output, and this average is a plain mean of five dataset means. A method can win the average while losing individual datasets, as ACE does on 7-Scenes.

**Going deeper.** Datasets Niantic did not list also matter for a rebuild. **12-Scenes** is four large scenes holding twelve rooms, captured with a Structure.io depth sensor on an iPad, with several sequences per room aligned by global bundle adjustment. **Aachen Day-Night** has daytime database images from the old city of Aachen and phone queries by day and by night; the night images use software HDR. **Map-free** has 655 places, each with one reference image and dozens of metric-pose queries, and its VCRE metric reprojects a 3D grid of virtual points (4 by 7 by 7, 30 cm apart, 1.8 m in front of the camera). Its benchmark demands a confidence estimate along with the pose. **LaMAR** captures with HoloLens 2 and iPhone and aligns trajectories to laser scans; it argues the reference poses of some older benchmarks, Cambridge among them, are not accurate enough for AR, and reports recall at 10 cm and 1 degree. **RIO10** shows that long-term indoor change remains hard. The pseudo-ground-truth paper is the guard rail: report results under more than one reference algorithm when you can.

**Notes to keep**

- Reference poses are another algorithm's output
- Five datasets, three difficulty tags
- Failures scored with a retrieval pose
- Vega wins hard sets, not every easy one

**Terms**

- **Pseudo ground truth (pGT):** Reference poses produced by an offline algorithm such as SfM or RGB-D SLAM and used as if they were truth.
- **Easy and hard dataset:** Easy: dense mapping coverage of static scenes. Hard: sparse coverage, different viewpoints, changed lighting, moved objects.
- **Mean versus median error:** The median hides outliers; the mean exposes them, so a gap between the two means extreme failures.

**Check yourself**

**On Niantic's five-dataset table, which statement about mean position error is true?**

A. Vega has the lowest mean error on all five datasets
B. Vega has the lowest mean error on Wayspots and RIO10, the two hard datasets
C. Vega has the lowest mean error only on 7-Scenes

**Answer:** Vega has the lowest mean error on Wayspots and RIO10, the two hard datasets

On the table, Vega's 15 cm on Wayspots and 31 cm on RIO10 are the lowest. ACE has the lowest 7-Scenes mean (1 cm) and MASt3R with Kapture the lowest Cambridge mean (13 cm). Vega ranks first on the average of the five.

**Interview question:** Niantic reports a 17 cm average error over five datasets. What do you want to know before you trust it?

**What a strong answer contains:** A strong answer asks what the number is: a mean over frames, per-dataset means averaged with equal weight, or a median. It asks how failures are scored (the table substitutes a retrieval pose) and whether any benchmark place appears in the training data, since Wayspots is cut from the Map-free training split. It asks which reference poses were used, because pGT choice moves scores by double-digit points. It compares mean against median (17 versus 11 cm) to size the outliers, and notes the average hides that Vega is not first on every dataset.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Vega localization post, embedded charts (widget page on Niantic's CDN, titled draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world (Dec 8 2026)](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/); [Microsoft Research · RGB-D Dataset 7-Scenes](https://www.microsoft.com/en-us/research/project/rgb-d-dataset-7-scenes/); [Valentin et al. · Learning to Navigate the Energy Landscape, 12-Scenes dataset page (Stanford)](https://graphics.stanford.edu/projects/reloc/); [Kendall, Grimes, Cipolla · PoseNet (arXiv 1505.07427)](https://arxiv.org/abs/1505.07427); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (CVPR 2023, arXiv 2305.14059)](https://arxiv.org/abs/2305.14059); [Do, Miksik, DeGol, Park, Sinha · Learning to Detect Scene Landmarks for Camera Localization (CVPR 2022)](https://openaccess.thecvf.com/content/CVPR2022/papers/Do_Learning_To_Detect_Scene_Landmarks_for_Camera_Localization_CVPR_2022_paper.pdf); [Wald, Sattler, Golodetz, Cavallari, Tombari · Beyond Controlled Environments: 3D Camera Re-Localization in Changing Indoor Scenes (ECCV 2020, arXiv 2008.02004)](https://arxiv.org/abs/2008.02004); [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022, arXiv 2210.05494)](https://arxiv.org/abs/2210.05494); [Niantic Spatial · Map-free Visual Relocalization project page](https://nianticspatial.com/research/map-free); [visuallocalization.net · Long-term visual localization datasets](https://www.visuallocalization.net/datasets/); [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018, arXiv 1707.09092)](https://arxiv.org/abs/1707.09092); [Brachmann, Humenberger, Rother, Sattler · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021, arXiv 2109.00524)](https://arxiv.org/abs/2109.00524); [Sarlin et al. · LaMAR: Benchmarking Localization and Mapping for Augmented Reality (ECCV 2022, arXiv 2210.10770)](https://arxiv.org/abs/2210.10770)

### 8.2 An ablation grid proves that each component earns its place

Figure 8.2: One change at a time. Illustrative deltas, made up to show how to read a grid. Niantic has published **no training ablations** for Vega.

Concept: Ablation grid

An **ablation** removes or varies one component of a system, keeps everything else and the compute fixed, and measures the change on fixed benchmarks. For a rebuilt Vega the components worth isolating are the **map token budget** (how many tokens the compiled map may hold), **pose conditioning** (posed, unposed or mixed training), **time-gap data** (whether episodes pair captures taken months or years apart), the **abstention head** (a learned reject option) and **level-of-detail (LOD) maps**. Others follow: auxiliary heads, teacher distillation, query count. Two kinds exist. Train-time ablations need a retraining run per cell and are expensive, so teams run them at proxy scale: a small model on a small share of the data, then check that rankings hold at full scale. Inference-time ablations need no retraining: change the map size, the number of mapping images or the LOD level at test time. Always add the cost columns: map megabytes, milliseconds, GPU-hours.

**Why it matters.** A design with ten moving parts cannot be defended by 'the whole thing works'. Ablations tell you which parts carry the accuracy, which only cost memory, and what to cut when compute runs short. In the interview they are also the honest answer to 'how would you know that component helps', since Niantic has published none for Vega.

**Example.** Illustrative grid, made-up numbers. Map tokens per 100 square metres at 64, 256 and 1,024 give median error 31, 14 and 12 cm and map size 0.2, 0.8 and 3.1 MB: the knee is at 256, and 1,024 buys 2 cm for four times the storage. Removing the abstention head leaves median error unchanged but raises wrong-but-accepted answers from 3% to 9% at 90% coverage. Removing time-gap data costs 1 cm on easy sets and 9 cm on the night and years-apart slice. The lesson of the grid is the slice: the average hides which component matters for which condition.

**What we know about Vega**

- [Niantic says] Niantic shows two comparisons that act like ablations. Coarse localization with Vega's LOD maps followed by a fine map reached 95.3% localization success on 21 internal test scenes, against 88.9% when MegaLoc retrieval chose the fine map area.
- [Niantic says] On the Map-free leaderboard Vega's median position error is 0.29 m from a single reference image and 0.23 m with a burst of 9 frames, the multi-frame toggle that helps recover scale.
- [Inferred] Niantic has published no training ablations (token budget, pose conditioning, time-gap data, abstention head). The grid here is a plan for a rebuild, not a claim about Vega.

**How a team builds it.** Drive every run from one config file, so a cell is a diff against the base config. Include the base run three times with different seeds, because that gives you the noise floor: any delta smaller than the seed spread is not a finding. Evaluate on held-out places, never held-out frames of training places. Keep per-frame errors so you can slice by easy and hard, day and night, one image and many. Auto-generate the table as Markdown from the run directory. Record GPU-hours per cell, so the final table shows accuracy gained per unit of cost. Freeze the benchmark suite before the first run, so no cell is tuned to its test set.

**Sketch in code**

```python
GRID = {
    "map_tokens_per_100m2": [64, 256, 1024],   # train- and test-time
    "pose_mode":            ["posed", "unposed", "mixed"],
    "min_time_gap_days":    [0, 30, 365],       # which episodes training may use
    "abstain_head":         [False, True],
    "lod_levels":           [1, 3],
}
BASE = dict(map_tokens_per_100m2=256, pose_mode="mixed",
            min_time_gap_days=30, abstain_head=True, lod_levels=3)
SUITE = ["7scenes", "cambridge", "indoor6", "wayspots", "rio10", "mapfree"]

def one_factor_runs(grid, base):
    yield "base", base
    for key, values in grid.items():
        for v in values:
            if v != base[key]:
                yield f"{key}={v}", {**base, key: v}

def run_grid(train, evaluate, seeds=(0, 1, 2)):
    rows = []
    for name, cfg in one_factor_runs(GRID, BASE):
        for seed in seeds:
            model = train(cfg, seed=seed, data_fraction=0.05)  # proxy scale
            per_set = {d: evaluate(model, d) for d in SUITE}   # keeps per-frame errors
            rows.append((name, seed, summarize(per_set)))      # median cm, recall, coverage, MB, ms
    return aggregate(rows)  # mean and std over seeds, delta vs base, per slice
```

**Common trap.** Believing an ablation is any comparison where the full system wins. It compares the full system with exactly one thing changed at equal compute. Beating an older system changes ten things at once and proves none of them. A delta inside the seed noise is also not a result, so one run per cell is a guess.

**Going deeper.** Proxy-scale grids carry two risks. First, interactions: the token budget and LOD levels trade against each other, and pose conditioning may matter only when the map is small, so one-factor sweeps can miss a combination; run a second pass over the two or three winners jointly. Second, scale effects: a component that helps a small model can wash out in a large one, so verify the ranking of your top and bottom cells at a bigger scale. Statistics matter on small slices. With n queries and success rate p the standard error is sqrt(p(1-p)/n); on a 98-query night split at 90% that is about 3 points, so a 2-point gain is noise. Report confidence intervals, not just means. For the abstention head, never compare overall accuracy: compare accuracy of accepted answers at a fixed coverage, or coverage at a fixed accuracy, otherwise the head looks useless because the answered set shrinks. For inference-time ablations, such as the LOD result above, fix the model and vary only the map. Finally, ablate the data engine as hard as the model: dropping the hardest 10% of episodes often moves the hard slice more than any architecture change.

**Notes to keep**

- Change one thing, hold compute fixed
- Seeds give the noise floor
- Slice results, do not average
- Compare abstention at fixed coverage

**Terms**

- **Ablation grid:** A table of runs, each changing one component of a base configuration, measured on the same benchmarks.
- **Proxy-scale run:** A small, cheap training run used to rank design choices before paying for the full-scale run.
- **Noise floor:** The spread of results from repeating the same configuration with different seeds.

**Check yourself**

**In an ablation of the abstention head, which comparison is fair?**

A. Overall accuracy on all queries, with and without the head
B. Accuracy of accepted answers at the same coverage, with and without the head
C. Training loss with and without the head

**Answer:** Accuracy of accepted answers at the same coverage, with and without the head

The head changes which queries are answered. Overall accuracy ignores the abstain option, and training loss says nothing about deployment behavior. Matching coverage isolates whether the head ranks right answers above wrong ones.

**Interview question:** You have budget for five ablations of your Vega rebuild. Which do you run, and what would each tell you?

**What a strong answer contains:** A strong answer names five and ties each to a decision. Map token budget: where the accuracy-versus-megabytes knee sits, against Niantic's few megabytes per street. Pose conditioning: whether one model can serve posed and unposed mapping. Time-gap data: how much of the night and years-apart slice comes from independent captures. Abstention head: accuracy of accepted answers at fixed coverage. LOD maps: coarse-to-fine against retrieval, as in Niantic's 95.3% versus 88.9%. It states the base config, three seeds, held-out places, proxy scale with a larger-scale check, and per-slice reporting.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Vega localization post, embedded charts (widget page on Niantic's CDN, titled draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [Berton, Masone · MegaLoc: One Retrieval to Place Them All (arXiv 2502.17237)](https://arxiv.org/abs/2502.17237); [Niantic Spatial · Map-free Visual Relocalization project page](https://nianticspatial.com/research/map-free)

### 8.3 Failure modes are structural, so a localizer must be able to say no

Figure 8.3: Confident and wrong is the failure to fear. Illustrative. A seeded synthetic set of 300 attempts per mode, not Vega data. **Raise the threshold** to trade coverage for accuracy.

Concept: Failure modes and calibration

**Predict first.**

**A localizer is right on 90% of all queries. You let it abstain, answering only the 70% of queries where it is most confident. What do you expect for the answered queries?**

A. Accuracy stays at 90%, because abstaining changes nothing about the answers
B. Accuracy rises above 90% if confidence ranks right answers above wrong ones
C. Accuracy falls, because the model sees fewer queries

**Answer:** Accuracy rises above 90% if confidence ranks right answers above wrong ones

Abstaining removes the answers the model trusts least. If confidence carries information, those are disproportionately the wrong ones, so accuracy of accepted answers rises while coverage falls. If confidence is uninformative, nothing improves.

A localizer fails in a handful of structural ways. **Repetitive structure**: identical windows, corridors or shelves make two places look alike, which is perceptual aliasing. **Symmetry**: a mirrored or rotationally symmetric building can yield a pose flipped by 180 degrees. **Textureless regions**: blank walls, glass and sky give no distinctive content. **Dynamic scenes**: crowds, vehicles, moved furniture and construction change what the map remembers. **Appearance change**: night, snow, and years of renovation. **Missing overlap**: standing behind an object mapped only from the front. **Scale error**: a single image has no metric scale, so a size guess can shift the whole translation. **Out-of-map queries**: there is no right answer. The key split is between detected failures, where the system abstains, and silent failures, where it returns a confident wrong pose. **Calibration** is the property that makes the first kind possible: a score of 0.9 should be right 90% of the time. Expected calibration error (ECE) measures the gap, and the accuracy-versus-coverage curve shows the price of abstaining.

**Why it matters.** A product runs unattended, so the dangerous event is a confident wrong pose, not a wrong pose. Niantic stresses reporting a failure when the pose cannot be determined, and a rebuild must treat abstention as a first-class output with its own training signal, negatives and metric. The lab in this chapter lets you feel the trade.

**Example.** Illustrative synthetic set from this chapter's lab: 2,000 attempts, half easy scenes and half hard, with an overconfident model. Accepting everything gives 73.9% accuracy. Accepting only confidence 0.9 or higher gives 94.3% accuracy on 56.8% of queries. On hard scenes alone the same threshold keeps 23.3% of queries at 88.9% accuracy, so one global threshold is either too loose for hard scenes or wastes easy ones. ECE is 4.6% on easy, 7.2% on hard and 5.6% mixed: the model is overconfident most where it is wrong most. These numbers come from a seeded generator, not from Vega.

**What we know about Vega**

- [Niantic says] 'In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure, an important property of a reliable localization system.' Niantic also says Vega returns a reasonable estimate almost every time on the hard datasets and that its low mean error shows no outlier estimates with extreme errors.
- [Published research] The Map-free paper found that feature-matching methods with a depth-based scale can land arbitrarily far from the truth when geometry fails, that regression methods fail more gracefully, and that regressors then lacked a confidence estimate. Its benchmark requires methods to report confidence.
- [Inferred] How Vega decides to abstain is unpublished. A rebuild would likely combine a learned confidence per predicted coordinate with solver evidence such as the inlier count, then calibrate a threshold per use case.

**How a team builds it.** Build the failure taxonomy as a labelled evaluation set: tag queries by cause using capture metadata (time of day, crowd, symmetric scene) and by hand for a few hundred. Report every metric per tag. Collect confidence signals that cost nothing extra: the inlier count and ratio of the robust solver, mean predicted confidence on inliers, agreement between a coarse and a fine localization, and consistency with the previous frame in a video. Fit the threshold on held-out places, per slice if the product can know the slice. Include wrong-place and out-of-map queries in the test set, otherwise false accepts are invisible. Track a false-accept budget as a hard release gate.

**Common trap.** Thinking a low failure rate means a safe system. Products die on silent failures: confident wrong poses. A system that abstains on 10% of queries and is right on 99.9% of the rest can be safer than one that answers everything at 97%. Measure accuracy of accepted answers and calibration per slice, not recall alone.

**Going deeper.** Calibration can be repaired after training. Temperature scaling divides the confidence logit by a scalar fitted on held-out places; it fixes uniform overconfidence but not slice-specific miscalibration. ECE has limits: it depends on binning, and it can be zero for a useless but honest score, so pair it with the accuracy-versus-coverage curve, which has no binning. The threshold itself is a cost decision. If a correct answer is worth 1 and a wrong accepted answer costs 20, accept only when p is at least 20/(1+20), about 0.95, since the expected gain p minus 20(1-p) is then non-negative. For symmetric scenes, returning several hypotheses with scores often beats forcing a single pose. Scale errors need their own metric: report the translation error after optimal scale alignment next to the metric error, which separates a scale failure from a geometry failure. Finally, calibrate per input regime. A single-image map, a thousand-image map and an unposed map have different error distributions, and a threshold fitted on one will miscalibrate the others. Retrain or recalibrate whenever the data engine changes.

**Notes to keep**

- Silent failures are the dangerous ones
- Abstain trades coverage for accuracy
- One global threshold is a compromise
- Threshold follows the cost of a wrong answer

**Terms**

- **Perceptual aliasing:** Two different places looking alike, so a confident match points at the wrong one.
- **Calibration and ECE:** Calibrated confidence matches the actual hit rate; ECE is the average gap across confidence bins.
- **Accuracy of accepted:** Share of answered queries that are correct, for a given confidence threshold.
- **Silent failure:** A wrong result returned with high confidence, so the system does not know it failed.

**Check yourself**

**A model's confidence is 0.9 on a bin of queries, but only 70% are correct. What does that say?**

A. It is underconfident, so lower thresholds are safe
B. It is overconfident in that bin, so a 0.9 threshold overstates accuracy
C. ECE cannot be computed for this bin

**Answer:** It is overconfident in that bin, so a 0.9 threshold overstates accuracy

Mean confidence above actual accuracy is overconfidence. The 20-point gap in that bin adds to ECE in proportion to the bin's share of queries.

**Interview question:** How would you train and evaluate Vega's ability to say 'I cannot localize this'?

**What a strong answer contains:** A strong answer gives four parts. Training: add out-of-map and wrong-place queries to the episodes, and a confidence head trained with a likelihood or correctness target against the true pose error. Signals: solver inliers, predicted confidence and coarse-fine agreement. Evaluation: accuracy of accepted answers against coverage, ECE per slice, and a false-accept rate on out-of-map queries. Decision: a threshold set from the cost of a wrong answer, calibrated on held-out places and re-checked per input regime (one image, many images, unposed). It also reports the failure rate by cause, not a single number.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Vega localization post, embedded charts (widget page on Niantic's CDN, titled draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html); [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022, arXiv 2210.05494)](https://arxiv.org/abs/2210.05494); [Niantic Spatial · Map-free Visual Relocalization project page](https://nianticspatial.com/research/map-free)

### 8.4 A product is judged by success at a threshold, tail latency and cost, not a benchmark average

Figure 8.4: From query to placed content. Rates and costs are illustrative; drag the sliders. Throughput and latency marked Niantic says are Niantic's own.

Concept: Product metrics

Benchmarks report accuracy. A product also reports **success rate at a threshold**: the share of queries whose error is below a bound chosen for the use case, for example 10 cm and 1 degree for pinning AR content, which is the setting LaMAR reports, or 25 cm and 5 degrees as in the Map-free benchmark. The next group is reliability: the share of queries that abstain, and the **false-accept rate**, wrong answers returned as right. Then speed: **p50, p95 and p99 latency** per query, because averages hide the slow tail, plus map build time per square metre and per image. Then storage and delivery: map size per street or per district. Then **freshness**: how long after a place changes until its map reflects it, and the share of the map older than a set age. Last, **cost**: GPU-seconds and map-delivery cost per localization, and per square metre mapped. A service level objective (SLO) then fixes targets, such as success at 25 cm and 5 degrees above a stated value on a golden set, false accepts below a stated rate, and p95 latency below a stated limit.

**Why it matters.** Customers buy a promise, not a leaderboard rank. A rebuild must show it can state an SLO, measure it continuously, and price it. The same numbers also decide what to build next: if p95 is dominated by map fetches, a better encoder is the wrong investment.

**Example.** Arithmetic from Niantic's numbers, then Illustrative costs. Half a million images in under 5 minutes means at least 500,000 / 300 = 1,667 images per second, and a 100,000 square metre district means at least 333 square metres per second of mapping. Illustrative: if the build used 8 GPUs at $3 per hour for 5 minutes, one district costs $2.00, or $0.00002 per square metre. Illustrative: if a query takes 100 ms of one $3-per-hour GPU, that is $0.000083 per query, or about $83 per million queries, before map delivery and idle capacity.

**What we know about Vega**

- [Niantic says] Localization takes under 100 ms on average per query. A district of more than 100,000 square metres was mapped from half a million images in under 5 minutes, and an entire street's neural map takes a few megabytes.
- [Niantic says] Other fast methods keep every mapping image in memory to build a retrieval shortlist on the fly. Vega's neural map is compiled once and the mapping images are not needed afterwards, so the map can live on a server or on the device.
- [Inferred] Niantic has not published p95 or p99 latency, per-query cost or the hardware behind the timings. Average latency under 100 ms is compatible with a slow tail.

**How a team builds it.** Wire the metrics into the product from the first release. Keep a golden set per customer site: a few hundred queries with trusted poses, replayed on every model or map change. Run shadow mode on live traffic, where the new model answers silently next to the current one and you compare disagreement rates. Use label-free health signals in production, such as the abstain rate and consistency between consecutive frames, because true poses are rare. Break latency into stages (map fetch, encode, decode, solve, network) so the tail has an owner. Alert on drift in the abstain rate, since a jump usually signals a changed place or a bad deploy.

**Stand-out fact.** Niantic says Vega localizes a query in under 100 ms on average. It does not publish a p95 or p99 latency, so the tail behavior of the service is unknown.

**Common trap.** Assuming 'under 100 ms on average' means every query is fast. One in twenty queries can be slow, for example when the map must be fetched or the GPU is cold, and users remember those. Always ask for p95 and p99, the hardware, and whether the map was already loaded.

**Going deeper.** Tail latency usually comes from outside the model: a cache miss that pulls a map tile over the network, a cold start, queueing behind a batch, or a robust solver that runs more RANSAC iterations on hard queries. Niantic itself notes, for reconstruction timings, that short runs are dominated by start-up time, the same effect you should expect for the first query after a map is loaded. On device versus on server is a metrics decision as much as an architecture one: on device removes the network and keeps the map private but ties accuracy to phone hardware; on server allows a larger model but adds network and per-query cost. Freshness has its own cost curve. Re-mapping a district every night is cheap if mapping takes minutes, as Niantic's numbers suggest, but each remap invalidates cached tiles and needs a version policy. Cost per localization should be compared with the retrieval baseline, whose memory footprint grows with the number of mapping images, while a compiled map's footprint grows with the area covered. State the denominator: per query, per user per month, or per square metre of map.

**Notes to keep**

- Success rate needs a stated threshold
- Report p95 and p99, not the mean
- Freshness and cost are metrics too
- An SLO turns metrics into a promise

**Terms**

- **Success rate at a threshold:** Share of queries with pose error under a chosen translation and rotation bound.
- **False-accept rate:** Share of accepted answers, or of queries, where the system returned a wrong pose as if right.
- **p95 latency:** The time within which 95% of queries finish; it shows the slow tail that an average hides.
- **Service level objective (SLO):** A measurable target, such as a latency or accuracy bound, that a service promises to meet.

**Check yourself**

**From 'half a million images in under 5 minutes', what is the minimum implied mapping throughput?**

A. About 167 images per second
B. About 1,667 images per second
C. About 16,667 images per second

**Answer:** About 1,667 images per second

5 minutes is 300 seconds, and 500,000 divided by 300 is about 1,667 images per second. This is a lower bound, since the build took under 5 minutes.

**Interview question:** Which metrics would you put in the Vega localization SLO, and how would you measure them in production?

**What a strong answer contains:** A strong answer lists success at a stated threshold on a golden set, false-accept rate on out-of-map and wrong-place queries, abstain rate, p50, p95 and p99 latency split by stage, map build time per square metre, map size per street, freshness, and cost per query and per square metre. For production it adds shadow mode, golden-set replay on every deploy, label-free health signals such as the abstain rate and frame-to-frame consistency, and alerts on drift. It notes the published figures (under 100 ms on average, a few megabytes per street) are averages or scales, not tails.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega); [Sarlin et al. · LaMAR: Benchmarking Localization and Mapping for Augmented Reality (ECCV 2022, arXiv 2210.10770)](https://arxiv.org/abs/2210.10770); [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022, arXiv 2210.05494)](https://arxiv.org/abs/2210.05494)

### 8.5 Rebuild Vega from scratch: a whiteboard answer in nine steps

Figure 8.5: Rebuild Vega on a whiteboard. Solid boxes follow what Niantic says. **Dashed boxes are our reconstruction**, an option to defend with an ablation, not a claim about Vega.

Concept: System design answer

Answer in nine steps and say which numbers are Niantic's and which are your own. **1. Requirements and SLAs (Niantic numbers).** Query: under 100 ms on average; set your own p95, none is published. Map build: seconds per place, and half a million images covering over 100,000 square metres in under 5 minutes, at least 1,667 images per second. Storage: a few megabytes per street. Inputs: posed or unposed images, unknown intrinsics, one to thousands of mapping images. Output: a pose or an explicit failure. **2. Data engine.** Hundreds of thousands of places, each captured several times, some years apart, co-registered into one metric, gravity-aligned frame, with privacy filtering and splits by place. **3. Episodes.** Sample a mapping set and a query set per place, with controlled overlap, time gap and map size, plus out-of-map negatives. **4. Model.** An image encoder, a map compiler that compresses images into a fixed token budget, a query decoder that predicts scene coordinates and confidence, and a robust solver. **5. Losses.** Reprojection and coordinate losses, a confidence term, auxiliary depth. **6. Infra.** Sharded loaders and sharded training. **7. Serving.** Batched map building, tiled map storage with LOD, a cached query service. **8. Evaluation.** The five-dataset suite, ablations, calibration. **9. Risks.** Data rights, pGT quality, leakage, scale, abstention.

**Why it matters.** Interviewers grade structure and honesty at least as much as the architecture. A good answer begins with requirements anchored to published numbers, builds a pipeline whose parts each have a metric, and marks every Vega internals claim as a guess. This lesson is the page to rehearse; the other chapters supply the detail behind each step.

**Example.** Illustrative sizing, our assumptions. Data: 300,000 places times 5 captures times 300 images is 450 million images, inside Niantic's 'hundreds of millions'. Tokens: an image at 448 by 336 with 14-pixel patches is 32 by 24 = 768 tokens, so a 72-image episode is about 55,000 input tokens. Map: 2,048 tokens times 768 channels times 2 bytes (fp16) is 3.1 MB, in line with a few megabytes per street. Build compute: a ViT-B encoder costs about 2 x 86 million x 768 = 132 GFLOP per image, so 1,667 images per second needs about 220 TFLOP per second of encoder compute, a few GPUs at realistic utilization. Query budget: encode 15 ms, cross-attention 20 ms, solve 15 ms, network 30 ms, headroom 20 ms is 100 ms.

**What we know about Vega**

- [Niantic says] Vega compiles mapping images into a compact neural map in seconds, from known or unknown poses, estimates missing intrinsics, localizes in under 100 ms on average, and reports a failure when it cannot determine the pose. It was trained on hundreds of thousands of places and hundreds of millions of geolocated images, with places captured several times, some years apart. Each map stores only place-unique information; world knowledge lives in the model.
- [Niantic says] Vega is described as a mixture of experts, learned sub-modules each specialized for a spatial task, sharing one neural map of each place. Architecture, parameter count, training data origin and failure rate are not published.
- [Published research] ACE, Niantic's 2023 work, is the stated conceptual ancestor: a scene-agnostic feature backbone with a per-scene regression head trained in about 5 minutes into a 4 MB map.
- [Inferred] The nine-step design is a plausible reconstruction from these constraints, not a description of Vega. Every component choice in steps 4 to 7 is an option you would defend, with an ablation.

**How a team builds it.** Open with two minutes of clarifying questions: posed or unposed, known intrinsics or not, on device or server, which customers and thresholds. State assumptions with numbers, then draw the data flow once: images to episodes to model to map store to query service to eval. Spend the time on three places an interviewer will probe: how ground truth is obtained at scale, how the map is compressed, and how abstention is trained. Name a fallback for each risky component, such as an hloc-style retrieval and matching baseline you can ship in month one if the learned map underperforms. Close with the evaluation plan and the first ablation, which shows you know how to be wrong cheaply.

**Sketch in code**

```python
@dataclass
class NeuralMap:
    tokens: Array["N", "D"]          # fp16 map tokens, a fixed budget per area
    anchors: Array["N", 3]           # metric, gravity-aligned frame
    lod: int; version: str; bbox: Box3
    intrinsics: list[K] | None

@dataclass
class Pose:    R: Array[3, 3]; t: Array[3]; metric: bool; fov_deg: float | None
@dataclass
class Failure: reason: Literal["low_confidence", "out_of_map", "no_overlap", "bad_input"]

def build_map(images: list[Image], poses: list[SE3] | None = None,
              K: list[Intrinsics] | None = None, lod: int = 0) -> NeuralMap:
    """Seconds. Posed: encode and compile. Unposed: infer poses and K first."""

def localize(map: NeuralMap, image: Image, K: Intrinsics | None = None) -> Pose | Failure:
    """Under 100 ms. Query tokens cross-attend map tokens -> scene coordinates
    and confidence -> weighted PnP-RANSAC. K None: solve focal length too.
    Abstain below the calibrated confidence threshold."""

def decode_points(map: NeuralMap) -> PointCloud: ...      # human-readable view
def update_map(map: NeuralMap, images, poses=None) -> NeuralMap: ...
```

**Common trap.** Starting with the model, or presenting guesses as Vega facts. The structure that scores is requirements, data, evaluation, then model. And the architecture is unpublished: say 'a rebuild would likely use a set-to-latent map compiler', never 'Vega uses one'. Claiming internals you cannot source is the fastest way to lose the room.

**Going deeper.** Model. A rebuild would likely start from a self-supervised ViT encoder, inject known poses and intrinsics as ray embeddings, compress the image tokens into a fixed token budget with Perceiver-style cross-attention, and decode a query by cross-attending to those tokens and regressing dense scene coordinates with a confidence map; a weighted PnP-RANSAC then yields the pose. Regressing coordinates and solving generalizes better than regressing the pose directly. Losses. Reprojection error of predicted coordinates under the known pose, a robust kernel, a confidence term that learns to down-weight unreliable pixels, auxiliary depth or pointmap heads that also give the 'decode the map to a point cloud' ability, and negatives for abstention. Infra. Shard data by place so that all captures of one place stay together, train with FSDP and bf16, evaluate the five-dataset suite every N thousand steps. Serving. Batch map builds, store maps as tiles with LOD levels in object storage, cache hot tiles near the query service. Trade-offs. Bigger token budgets raise accuracy and storage together. Unposed mode costs build time. A compiled map ties maps to a model version, so a model upgrade means re-mapping unless mapping images are retained: a real cost the compact-map design hides.

**Notes to keep**

- Requirements anchored to Niantic's numbers
- Every box has a metric
- Label guesses as guesses
- Name a fallback for each risk

**Terms**

- **Neural map:** A compact learned representation of a place, compiled from mapping images, that a model can query to localize.
- **Place-unique information:** What a map must store beyond the model's world knowledge: the specifics of one location.
- **Fallback baseline:** A conventional pipeline, such as retrieval plus feature matching, kept as the shippable safety net.

**Check yourself**

**Which opening best shows senior judgment in the 'Rebuild Vega' answer?**

A. Draw the transformer architecture and its layer sizes
B. Clarify inputs and thresholds, then anchor requirements to Niantic's published numbers
C. Say Vega uses a mixture of experts and describe the router

**Answer:** Clarify inputs and thresholds, then anchor requirements to Niantic's published numbers

Architecture is unpublished, so leading with it means leading with guesses. Requirements anchored to published numbers (under 100 ms, district in under 5 minutes, few megabytes per street) give the rest of the answer a spine.

**Interview question:** Rebuild Niantic's Vega from scratch. Walk me through your design.

**What a strong answer contains:** Give the two-minute version. Requirements from Niantic's numbers: under 100 ms per query, 500,000 images in under 5 minutes, a few megabytes per street, pose or explicit failure. Data engine of independent, co-registered, metric captures split by place. Episodes of mapping and query sets with controlled overlap, time gap, map size and negatives. Model: encoder, set-to-latent map compiler, query decoder to scene coordinates plus confidence, robust PnP solver. Losses, sharded training, tiled serving with LOD. Evaluation on five datasets, ablations, calibration. Then risks and a fallback baseline. Mark every internal as an inference.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (CVPR 2023, arXiv 2305.14059)](https://arxiv.org/abs/2305.14059); [Berton, Masone · MegaLoc: One Retrieval to Place Them All (arXiv 2502.17237)](https://arxiv.org/abs/2502.17237)

### 8.6 A 30/60/90 plan starts with evaluation and a baseline, not the big model

Figure 8.6: Measure, build the loop, then scale. The plan and gates are an illustrative proposal for a rebuild like project. Niantic's availability is the only real date.

Concept: Roadmap and risks

A plan for the first year orders work by what removes the most uncertainty. **Days 1 to 30**: understand and measure. Reproduce the five-dataset suite plus Map-free and Aachen Day-Night, run two baselines (an hloc-style retrieval and matching pipeline, and ACE) to get your own numbers, audit the training data for rights, ground-truth quality and place-level splits, and learn the infrastructure. **Days 31 to 60**: build the loop. Stand up the episode sampler on a data subset, train a small map-compiler model at proxy scale, run the first ablation grid, and put a calibration dashboard next to the accuracy table. **Days 61 to 90**: scale and decide. Train at about a tenth of the data, add the abstention head and unposed mode, prototype serving against a latency budget, and hold a go or no-go review against baselines. **Year one**: full-scale training, LOD maps and sharded city-scale serving, map updates and freshness, cross-view and GPS-denied use cases, and customer SLOs ahead of Niantic's planned January 2027 general availability.

**Why it matters.** Hiring panels look for people who sequence risk: measurement before modelling, a baseline before a bet, a small win before a large run. A plan that begins with an eval harness and a data audit shows you know that the hardest parts of Vega are data and evaluation, not the transformer.

**Example.** Illustrative milestone gates. Day 30: baselines reproduced within 10% of published numbers on 7-Scenes and Cambridge, harness runs the suite in under 2 hours. Day 60: proxy model beats ACE on the Wayspots slice and the grid has three seeds per cell. Day 90: tenth-scale model within 1.5 times the target median error on RIO10 and Wayspots, abstention reaches 95% accuracy of accepted at 70% coverage, p50 query latency under 100 ms on one GPU with the map resident. If a gate is missed, the plan names the fallback: ship the retrieval baseline and keep training.

**What we know about Vega**

- [Niantic says] Vega is available today through custom integrations, with general availability planned for January 2027. Niantic says it will add capabilities as it scales data and model, unlocks more data sources and solves more problems in physical AI.
- [Reported] MIT Technology Review reports early-access customers, including the government of Singapore and the city of Rancho Cordova, and robotics pilots, and says Vega is available through an API.
- [Inferred] The 30/60/90 content and the gates are a proposal for a new engineer on a rebuild-like project, not Niantic's roadmap.

**How a team builds it.** Five risks lead the list, each with a mitigation. Data rights: consent and licence per source, a manifest that records provenance, and opt-out handling. Ground-truth quality: the model can only be as accurate as its labels, so measure pGT error per source and weight or drop the worst. Scale: scaling laws are expensive to learn late, so run small-scale curves early and decide what to scale first. Leakage: benchmark places, such as Wayspots cut from the Map-free training split, must be excluded and time-split. Abstention calibration: treat it as a release gate with a false-accept budget. Add an organizational risk: one owner for the eval suite, so numbers never drift.

**Common trap.** Proposing to start training the full model in week two. Without a trusted evaluation harness and a data audit, a large run produces an expensive number you cannot interpret, and leaked or mislabelled data stays invisible until a customer finds it. Baselines first; they are also your fallback.

**Going deeper.** Ask the team sharp questions; they show you read the posts. 1. Is a failure scored as a retrieval fallback, as in your benchmark table, or as an abstain, and what is the false-accept budget per customer? 2. How do you produce ground-truth poses for hundreds of millions of images, and what is their error budget? 3. Wayspots is cut from the Map-free training split of phone scans: how do you keep benchmark places out of training? 4. Is the latency SLA the under 100 ms average or a p95, on what hardware, with the map resident? 5. What does the map hold at each LOD, and how does accuracy degrade per megabyte? 6. Maps are compiled by a model version: does a model upgrade force re-mapping, and are mapping images retained? 7. In the mixture of experts, how are shared map tokens regression-tested when one expert changes? 8. How are consent, licensing and customer-data exclusion handled for training data? 9. Where does Vega fail today, and what is the silent-failure rate on customer sites? 10. What would success look like at 90 days in this role?

**Notes to keep**

- Measure, then model, then scale
- Baseline is also the fallback
- Five risks: rights, labels, scale, leakage, calibration
- Questions show you read the posts

**Terms**

- **Go or no-go review:** A scheduled decision point where results against agreed gates decide whether to continue, change or stop.
- **Data leakage:** Benchmark places or captures that also appear in training data, which inflates evaluation.

**Check yourself**

**Which is the best first 30 days for a new engineer on a Vega-like rebuild?**

A. Start the largest feasible training run to learn about scaling
B. Reproduce benchmarks and baselines, and audit data rights, labels and splits
C. Design the serving architecture and map storage format

**Answer:** Reproduce benchmarks and baselines, and audit data rights, labels and splits

Measurement and a data audit remove the most uncertainty and make every later number interpretable. A giant run or a serving design first would build on unmeasured foundations.

**Interview question:** What are the biggest risks in rebuilding Vega, and what would you do about each?

**What a strong answer contains:** Name five. Data rights: provenance manifest, consent per source, opt-out. Ground-truth quality: measure pGT error per source and down-weight bad labels. Scale: early small-scale curves to decide what to scale first. Leakage: split by place and time, exclude benchmark places such as Wayspots. Abstention calibration: a false-accept budget as a release gate, calibration per input regime. For each give a metric, an owner and a fallback. Add that a conventional retrieval and matching pipeline is the safety net while the learned map matures, and that the first 30 days are measurement, not modelling.

Sources: [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization); [MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world (Dec 8 2026)](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/); [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (CVPR 2023, arXiv 2305.14059)](https://arxiv.org/abs/2305.14059); [Niantic Spatial · Map-free Visual Relocalization project page](https://nianticspatial.com/research/map-free); [visuallocalization.net · Long-term visual localization datasets](https://www.visuallocalization.net/datasets/)

### Labs in chapter 8

- **Confidence threshold: how much do you answer, and how right are you?:** Illustrative synthetic localization attempts with an overconfident model. Move the threshold to trade coverage for accuracy, and switch scene difficulty to see why one global threshold is a compromise.

## Team

**Illustrative team design.** These roles are a plausible team for rebuilding a localization world model. They are not Niantic Spatial's organization; Niantic has not published how its team is structured.

### Data

#### Capture and data ops lead

Owns where images come from, how they are captured, and whether a place is covered more than once.

**A day in the job.** Reviews the coverage map for new places and for places that have not been revisited in a year. Talks to partners about scanning rigs: phone, 360 camera, drone, handheld scanner. Writes capture guidelines that a non-expert can follow, such as walk slowly, overlap passes, revisit at a different hour. Reads rejection reports from the data engine to see which capture habits produce unusable scans. Negotiates what can be collected, under which consent and licence. The metric that matters most is not volume but repeat coverage of the same place across conditions.

**Measured on:** Places with two or more independent captures; Share of captures that pass quality gates; Cost per usable image; Time-gap diversity of repeat captures

**Tools:** Coverage dashboards; Capture apps and SDKs; Partner scanning rigs; Ticketing for re-scan requests

**How people get here and grow.** Often comes from mapping, field operations or an AR product team. Grows into head of data or a product role for capture.

**Works most with:** Data engine engineer, Privacy and policy lead, Product manager, visual positioning

#### Data engine engineer

Builds the pipeline that turns raw uploads into clean, deduplicated, indexed, versioned training data.

**A day in the job.** Debugs a stage that silently dropped 3% of a city because of a timestamp bug. Adds a blur filter and checks its false-reject rate on a labeled sample. Looks at storage growth and decides whether to keep full-resolution frames or re-encode them. Reviews a pull request that changes the manifest format and makes sure old training runs can still be reproduced. Pairs with the sampling engineer on which per-image metadata (exposure, gravity, intrinsics, capture time) must be kept. Most of the work is boring correctness at hundreds of millions of rows.

**Measured on:** Pipeline throughput (images per hour); Manifest reproducibility; Fraction of data with valid metadata; Dropped-data incidents

**Tools:** Distributed data frameworks; Columnar manifests; Object storage; Perceptual hashing and dedup; Workflow orchestrators

**How people get here and grow.** Backend or data engineering with a vision data background. Senior track leads to data platform architecture.

**Works most with:** Capture and data ops lead, Pose ground-truth engineer, Training data and sampling engineer, Training infrastructure engineer, Privacy and policy lead

### Trust and policy

#### Privacy and policy lead

Makes sure street-level and indoor imagery can be used, stored and shipped within consent, law and customer contracts.

**A day in the job.** Reviews the anonymization pipeline: does it blur faces and number plates reliably in night shots and motion blur? Decides what a customer may keep on their own server versus on a vendor cloud, since a neural map can stand alone from the images. Works with legal on licences and regional rules, and with the capture lead on what consent text is shown. Writes the answer to a security questionnaire about whether a neural map can be reversed into recognisable imagery, and asks research for a test rather than guessing.

**Measured on:** Anonymization recall on audited samples; Time to answer a customer review; Open compliance findings; Data deletion request turnaround

**Tools:** Audit sampling tools; Consent and licence registry; Access-control reviews; Security questionnaires

**How people get here and grow.** Privacy engineering, legal or trust and safety, with enough ML literacy to review a model pipeline.

**Works most with:** Capture and data ops lead, Data engine engineer, Map platform engineer, Product manager, visual positioning

### Geometry and ground truth

#### Geometry and SfM engineer

Runs and improves the classical reconstruction stack that creates trustworthy poses and teacher maps.

**A day in the job.** Investigates a scene where bundle adjustment drifted by half a meter across a long corridor. Compares a retrieval-plus-matching pipeline with a learned matcher on a hard night subset. Checks that camera models and distortion parameters are handled consistently from capture to training. Tunes RANSAC thresholds in pixels and discusses with the pose solver owner what the threshold means at different focal lengths. Maintains the reference pipeline that every learned method is judged against, and knows exactly where it fails.

**Measured on:** Reconstruction success rate; Reprojection error on audited scenes; Runtime per scene; Agreement with independent ground truth

**Tools:** COLMAP-style SfM; Local features and matchers; Bundle adjustment solvers; Visualization of tracks and covisibility

**How people get here and grow.** Computer vision engineer or PhD in 3D vision. Grows into a geometry lead who owns the reference pipelines.

**Works most with:** Pose ground-truth engineer, Research scientist, neural maps, Pose solver and calibration engineer, Benchmarks engineer

#### Pose ground-truth engineer

Produces and audits the camera poses and shared coordinate frames that every training example depends on.

**A day in the job.** Fuses visual-inertial odometry, GPS and compass from phone scans into one trajectory, then measures how much each source disagrees. Aligns a scan from last winter with one from this summer so both sit in the same frame, and flags places where the alignment residual is too high to trust. Maintains an error budget: what pose noise can the model tolerate before the labels become the bottleneck? Builds a small, hand-verified set of scenes with survey-grade poses, because every other label is judged against it.

**Measured on:** Co-registration success across time gaps; Pose error against survey-grade checks; Fraction of scans with trusted metric scale; Label noise estimate

**Tools:** VIO and SLAM outputs; Pose-graph optimizers; GPS and compass fusion; Survey-grade reference scans

**How people get here and grow.** Robotics state estimation, SLAM or survey and geodesy backgrounds. Grows into an owner of the whole label-quality system.

**Works most with:** Geometry and SfM engineer, Data engine engineer, Training data and sampling engineer, Evaluation lead

#### Pose solver and calibration engineer

Owns the last step from predicted correspondences to a pose, a field of view and a failure decision.

**A day in the job.** Tunes weighted PnP with RANSAC on predicted scene coordinates and checks timings on the target device. Handles photos with unknown intrinsics by solving for focal length jointly, and compares the field of view to known values on a test set. Decides the rule for reporting localization failure: minimum inliers, confidence floor, agreement across frames. Plots accuracy against abstain rate and proposes an operating point per product. A one-pixel threshold change can move recall by points, so it measures before arguing.

**Measured on:** Recall at product thresholds; Abstain precision; Solver latency p95; Field-of-view error

**Tools:** PnP and RANSAC implementations; Nonlinear refinement; Calibration tools; Calibration curves

**How people get here and grow.** Geometric vision engineer. Grows into a localization quality owner.

**Works most with:** Geometry and SfM engineer, Research scientist, neural maps, Evaluation lead, On-device and serving engineer

### Research

#### Research scientist, neural maps

Designs how a set of posed images becomes a compact map and how a query reads it.

**A day in the job.** Runs an ablation on how many map tokens a street needs before precision falls off. Reads a new paper on feed-forward pointmaps and decides whether the map compiler should consume its features. Argues with the systems side about whether the map should be a fixed number of tokens or grow with area. Looks at failure cases where two similar facades fall into the same map region and proposes a change to the query decoder. Writes a short internal note after each experiment: what was tried, what the number was and what to try next.

**Measured on:** Accuracy at fixed map size; Map size at fixed accuracy; Ablation turnaround time; Failure cases explained

**Tools:** PyTorch; Attention and set-latent architectures; Experiment tracking; Visual debugging of correspondences

**How people get here and grow.** PhD in 3D vision or learning-based localization. Grows into a principal scientist who sets the model roadmap.

**Works most with:** Research scientist, foundation models, Training infrastructure engineer, Pose solver and calibration engineer, Evaluation lead

#### Research scientist, foundation models

Owns the backbone, the pretraining recipe and the scaling plan for the shared model.

**A day in the job.** Decides which self-supervised backbone to initialize from and at what resolution. Plans a scaling study: more places, more images per place or a bigger model? Reviews loss curves with the training infrastructure engineer and spots a data-loader imbalance that favors big cities. Tries a teacher model to bootstrap labels for unposed images and checks that student errors are not copied blindly. Keeps the long list of ideas ranked by expected gain per GPU-week and cuts it ruthlessly when budgets change.

**Measured on:** Held-out place accuracy vs compute; Quality of scaling-law fits; GPU-weeks per accepted experiment; Teacher-to-student gap

**Tools:** PyTorch; Distributed training; Self-supervised backbones; Scaling-law notebooks

**How people get here and grow.** Research in large vision models. Moves into a head-of-research role for the foundation model program.

**Works most with:** Research scientist, neural maps, Training infrastructure engineer, Training data and sampling engineer, Semantics scientist

#### Applied scientist, cross-view

Makes a street-level photo localizable against a map built only from aerial imagery.

**A day in the job.** Studies why a rooftop view and a doorway view share almost no features, and what they do share: building footprints, edges, vegetation, road geometry. Builds a paired dataset by projecting aerial reconstructions to a street camera's expected view and measures how often alignment fails. Tests whether the same map tokens can serve both views or whether an adapter is cheaper. Reports honestly where it only narrows to a block, not to a few centimeters, so the product team can describe it correctly.

**Measured on:** Cross-view recall at coarse thresholds; Coverage of aerial maps; Failure rate by building type; Gap to same-view accuracy

**Tools:** Aerial and drone reconstructions; Orthophotos and DSMs; PyTorch; Pair-mining scripts

**How people get here and grow.** Remote sensing, geo-localization or multi-view geometry research.

**Works most with:** Research scientist, neural maps, Reconstruction and splat scientist, Training data and sampling engineer, Evaluation lead

#### Reconstruction and splat scientist

Builds the feed-forward reconstruction path: metric geometry, meshes and Gaussian splats from imagery.

**A day in the job.** Checks a splat of a courtyard where glass is missing and a mirror produced a ghost room. Compares a single-pass result with a short refinement step on perceptual quality and time. Works out how compute grows with area rather than image count, and designs tiles so a city job can run across many GPUs. Shares a depth head with the localization team and keeps tabs on whether improving reconstruction changes localization accuracy for better or worse.

**Measured on:** Perceptual quality (LPIPS) at fixed time; Geometry accuracy on glass and mirrors; Time per square kilometer; Out-of-memory failures

**Tools:** 3D Gaussian splatting; Mesh extraction; Multi-GPU tiling; Depth and pointmap heads

**How people get here and grow.** 3D reconstruction, graphics or neural rendering research.

**Works most with:** Research scientist, neural maps, Applied scientist, cross-view, Training infrastructure engineer, On-device and serving engineer

#### Semantics scientist

Makes the neural map answer what is at a place, and connects it to language.

**A day in the job.** Tests whether a text query such as a valve or a fire extinguisher lights up the right place in a decoded map. Builds a small, hand-labeled evaluation set because accuracy cannot be judged by eye. Studies whether adding the semantic head helps or hurts localization accuracy and what it costs in map size. Works with the foundation model scientist on which language-aligned features to distill. Documents queries that fail, for example rare objects or regional naming.

**Measured on:** Retrieval accuracy on labeled queries; Impact on localization accuracy; Added bytes per map; Query latency

**Tools:** Vision-language embeddings; PyTorch; Annotation tools; Language model interfaces

**How people get here and grow.** Vision-language research or open-vocabulary 3D scene understanding.

**Works most with:** Research scientist, foundation models, Research scientist, neural maps, Evaluation lead, Product manager, visual positioning

### ML systems

#### Training data and sampling engineer

Turns captures into training episodes: what the mapping set is, what the queries are, and how hard each is.

**A day in the job.** Builds a covisibility graph for a new city and checks that sampled query images overlap the mapping set by the intended amount. Looks at the difficulty histogram for the last epoch and sees too few night-versus-day pairs. Adds a bucket for repeated structure, such as identical windows. Watches place balance: a few famous squares must not dominate. Writes the mixing schedule between datasets and the curriculum from easy to extreme viewpoints. Tracks the share of episodes with no valid query, used to train abstention.

**Measured on:** Episode difficulty coverage; Place balance (effective number of places); Share of out-of-map queries; Sampler throughput

**Tools:** Covisibility graphs; Weighted samplers; Manifest queries; Histogram dashboards

**How people get here and grow.** ML engineer with an interest in data design. Often the least glamorous and most decisive role.

**Works most with:** Data engine engineer, Pose ground-truth engineer, Research scientist, foundation models, Training infrastructure engineer

#### Training infrastructure engineer

Keeps large training runs fast, stable and cheap, and makes sure data actually reaches the GPUs.

**A day in the job.** Finds that GPUs wait on image decoding and moves decoding to a cheaper stage. Sets up sharded data loading for a corpus of hundreds of millions of images. Chooses precision, parallelism and checkpoint frequency so a node failure costs minutes, not a day. Wires evaluation into training so a drop on the night subset is seen within hours. Presents a cost-per-experiment report to research leadership and flags which experiments are not worth their GPU time.

**Measured on:** GPU utilization; Time lost to failures; Cost per training run; Time from commit to first eval

**Tools:** Sharded and streaming data loaders; FSDP or similar sharding; Mixed precision; Checkpointing; Cluster schedulers

**How people get here and grow.** Distributed systems or ML systems engineer. Grows into a head of ML infrastructure.

**Works most with:** Research scientist, foundation models, Training data and sampling engineer, Data engine engineer, Benchmarks engineer, Site reliability engineer

#### On-device and serving engineer

Gets the model to answer a query in under a tenth of a second, on a server or on the device.

**A day in the job.** Profiles a query: image decode, encoder, map read, decoder, solver. Moves the encoder to half precision and checks accuracy impact. Decides whether a map tile stays in memory, on local disk or is fetched when the user moves. Prototypes quantizing the decoder for a phone-class chip and records the accuracy loss. Handles batching so a server can serve many robots without breaking the latency budget. Reports p50 and p95, because the average hides slow tails.

**Measured on:** End-to-end latency p50 and p95; Throughput per GPU; Map load time; Accuracy loss from quantization

**Tools:** Inference runtimes; Quantization toolkits; Profilers; Caching layers

**How people get here and grow.** ML inference or mobile ML engineer.

**Works most with:** Pose solver and calibration engineer, Map platform engineer, Site reliability engineer, Reconstruction and splat scientist

### Evaluation

#### Evaluation lead

Decides what counts as good, protects the test sets from leakage, and signs off on releases.

**A day in the job.** Reviews the weekly regression report: aggregate recall rose but the hard-set error fell on repeated structure. Designs a held-out set of places that are in no training split, with captures years apart. Chases a leaked benchmark scene found in training data and fixes the split manifest. Writes the release gate: success at thresholds, failure-reporting precision, latency and map size. Insists on median and mean together, since a good median can hide meter-level outliers, and keeps an independent set that research cannot see.

**Measured on:** Test-set leakage incidents; Release gate pass rate; Correlation of offline and field metrics; Time to evaluate a checkpoint

**Tools:** Evaluation harness; Split manifests; Dashboards; Failure galleries

**How people get here and grow.** Applied scientist or senior ML engineer with a taste for measurement. Moves into head of quality.

**Works most with:** Benchmarks engineer, Research scientist, neural maps, Pose solver and calibration engineer, Product manager, visual positioning, Pose ground-truth engineer

#### Benchmarks engineer

Runs public and internal benchmarks reproducibly, including competitor and baseline methods.

**A day in the job.** Reruns a baseline on a public leaderboard dataset to check that the reported numbers can be reproduced. Updates the scripts for a new dataset with a different pose convention and checks conversion with a unit test. Collects per-dataset tables so the team can see which dataset drives the average. Keeps the build times of each baseline beside its accuracy, because a method that takes hours to map is a different product. Files a bug when a leaderboard metric changes definition.

**Measured on:** Reproduced baseline gap; Datasets covered; Time to add a dataset; Harness test coverage

**Tools:** Public benchmark repositories; Pose-convention converters; Reproducible environments; Result databases

**How people get here and grow.** ML engineer with research reproduction experience.

**Works most with:** Evaluation lead, Geometry and SfM engineer, Training infrastructure engineer, Research scientist, neural maps

### Product and platform

#### Map platform engineer

Builds the service that stores, versions, shards and delivers neural maps to customers.

**A day in the job.** Designs tile boundaries for a district so a query can pick the right coarse map and then a fine one. Adds map versioning so a customer can roll back after a bad rescan. Implements access control for maps stored on a customer server. Builds a job that rebuilds a map when enough new images arrive and compares old and new accuracy before swapping. Estimates storage cost per square kilometer for different level-of-detail settings and shares it with product.

**Measured on:** Map build success rate; Time from upload to usable map; Storage per area; Rollback time

**Tools:** Object storage; Job queues; Tile indexes; API gateways

**How people get here and grow.** Backend platform engineer. Grows into a platform architect.

**Works most with:** On-device and serving engineer, Privacy and policy lead, Product manager, visual positioning, Site reliability engineer, Data engine engineer

#### Site reliability engineer

Keeps map builds and localization queries available, measured and affordable.

**A day in the job.** Looks at an alert: map-build queue latency rose after a new customer uploaded half a million images. Adds autoscaling for GPU workers and sets an upper cost bound. Reviews an incident where one tile was served with an older version, and adds a version check. Defines service-level objectives with product: availability, p95 latency and acceptable failure-report rate. Runs game days to practice a GPU shortage. Tracks cost per localization and cost per map build.

**Measured on:** Availability; p95 latency vs objective; Cost per localization; Mean time to recover

**Tools:** Observability stacks; Autoscalers; GPU scheduling; Runbooks

**How people get here and grow.** Infrastructure or SRE background with exposure to GPU workloads.

**Works most with:** On-device and serving engineer, Map platform engineer, Training infrastructure engineer

#### Product manager, visual positioning

Translates customer needs, such as a robot in a factory or a worker locating a valve, into model and platform requirements.

**A day in the job.** Interviews an inspection customer about how often a localization failure can be tolerated, and whether a failure message is acceptable if wrong answers are rare. Turns that into a target: success rate at a threshold and a maximum silent-error rate. Prioritizes work between accuracy, map size and latency. Writes the early-access terms with legal and coordinates a pilot with a robotics partner. Reads the evaluation lead's report and decides what to say publicly, so claims match what was measured.

**Measured on:** Customer success rate at agreed thresholds; Time to first working integration; Pilot conversion; Claim accuracy review passed

**Tools:** Customer interviews; Pilot dashboards; Roadmaps; Pricing models

**How people get here and grow.** Product manager in mapping, robotics or developer platforms.

**Works most with:** Evaluation lead, Map platform engineer, Capture and data ops lead, Privacy and policy lead, Semantics scientist

## Glossary

- **6-DoF pose:** Position (3 numbers) plus orientation (3 numbers) of a camera in a map frame.
- **Ablation grid:** A table of runs, each changing one component of a base configuration, measured on the same benchmarks.
- **Absolute pose regression:** A network that outputs a camera pose in the map frame directly from an image.
- **Abstention:** Returning failure instead of a low-trust pose.
- **Accuracy of accepted:** Share of answered queries that are correct, for a given confidence threshold.
- **ACE:** Niantic's method: frozen backbone plus a per-scene MLP head, trained in minutes.
- **ACE0:** ACE extended to build maps and camera poses from unposed images.
- **Aleatoric uncertainty:** Noise inherent in the observation, which more data cannot remove.
- **Anonymization:** Detecting and blurring faces and license plates before storing images.
- **Auxiliary task:** An extra training output that shapes a shared encoder.
- **Axis-angle:** A 3-vector whose direction is the rotation axis and whose length is the angle.
- **Baseline:** The distance between two camera centers.
- **Bundle adjustment:** Joint refinement of poses and points that minimizes reprojection error.
- **Cache hit rate:** Share of queries whose map tiles are already in memory.
- **Calibration and ECE:** Calibrated confidence matches the actual hit rate; ECE is the average gap across confidence bins.
- **Camera token:** One learned token per image that carries or predicts its camera.
- **Capacity factor:** Buffer multiplier on how many tokens an expert accepts.
- **Capture:** One continuous recording session of a place: images plus sensor data.
- **Change detection:** Finding which parts of a place differ between two captures.
- **Cheirality:** The check that triangulated points lie in front of both cameras.
- **Co-registration:** Putting independent reconstructions of one place into a single coordinate frame.
- **Co-visibility:** How much of the scene two images both see.
- **Co-visibility graph:** Images as nodes, overlap scores as edge weights.
- **Compute-optimal:** The split of a fixed compute budget between model size and data that minimizes loss.
- **Confidence:** Per-pixel score for how much to trust a coordinate.
- **Confirmation bias:** A student learning and then trusting its teacher's mistakes.
- **Consensus set:** The correspondences that agree with a candidate model within the threshold.
- **Cross-view localization:** Locating a street-level image against an aerial map.
- **Curriculum learning:** Ordering training examples from easier to harder.
- **Cycle consistency:** Transforms composed around a loop of captures should return to the identity.
- **Data card:** A short document per data source: origin, consent, licence, known biases.
- **Data leakage:** Benchmark places or captures that also appear in training data, which inflates evaluation.
- **Detection recall:** Share of true faces or plates the detector finds; the key privacy metric.
- **Differentiable RANSAC (DSAC):** A RANSAC variant with soft scoring so a pose loss can backpropagate to the network.
- **Difficulty bucket:** A named slice of episodes, defined by cheap metadata and sampled at a set rate.
- **DINOv3:** Self-supervised ViT family trained with Gram anchoring for dense features.
- **Direct pose regression:** Output a pose without correspondences or a solver.
- **Dynamic batching:** Grouping queries on one GPU, with a cap on how long a query waits.
- **Easy and hard dataset:** Easy: dense mapping coverage of static scenes. Hard: sparse coverage, different viewpoints, changed lighting, moved objects.
- **ECE:** Expected calibration error: bin-weighted gap between accuracy and mean confidence.
- **Episode:** One training example: a posed map set plus a query set from one place.
- **Epistemic uncertainty:** Model ignorance that more or different data could reduce.
- **EPnP:** O(n) PnP solver using four virtual control points.
- **Error budget:** The list of per-stage errors that bounds how accurate a label can claim to be.
- **Essential matrix:** E = [t]x R: relates normalized points between two calibrated views.
- **Expert:** A sub-network specialized by training or by task.
- **Fallback baseline:** A conventional pipeline, such as retrieval plus feature matching, kept as the shippable safety net.
- **False-accept rate:** Share of accepted answers, or of queries, where the system returned a wrong pose as if right.
- **Feature budget:** A fixed number of map features, which fixes cost regardless of image count.
- **Feed-forward:** Predicting the result in one network pass, without per-scene optimization.
- **Field of view:** The angle the image spans: 2 * atan(W / (2 * fx)) horizontally.
- **Field of view (FoV):** The angle the image covers, usually reported horizontally.
- **Five-point algorithm:** Nistér's solver for E from 5 correspondences, with up to 10 candidates.
- **Focal length (pixels):** Physical focal length divided by pixel pitch; sets the field of view.
- **FSDP:** Fully sharded data parallelism: parameters, gradients and optimizer state split across GPUs.
- **Geo-anchor:** The transform tying a local place frame to global coordinates.
- **Gimbal lock:** Loss of a degree of freedom in Euler angles at certain orientations.
- **Global alignment:** Optimizing pairwise predictions into one consistent frame.
- **Global descriptor:** One fixed-size vector that summarizes a whole image for place matching.
- **Go or no-go review:** A scheduled decision point where results against agreed gates decide whether to continue, change or stop.
- **Gradient checkpointing:** Recomputing activations in the backward pass to save memory.
- **Gram anchoring:** Training term that keeps dense patch features from degrading.
- **Gravity alignment:** Choosing the world frame so one axis points along gravity.
- **Gravity direction:** The down vector from an inertial sensor; fixes roll and pitch.
- **H3 cell:** A hexagonal cell of a hierarchical global grid with 7 children.
- **Hard example mining:** Oversampling items on which the current model has high loss.
- **Hard negative:** A wrong answer that looks right, such as a similar-looking place.
- **Hash split:** Deterministic split from a hash of the place id and a salt.
- **Hierarchical localization:** Coarse retrieval first, fine matching and pose solving second.
- **hloc:** A toolbox for hierarchical localization: features, retrieval, matching, SfM and PnP.
- **Idempotent job:** A job that can be rerun without changing the result.
- **Influence function:** The derivative of the loss with respect to the residual: how hard one residual pulls.
- **InfoNCE:** A contrastive loss that asks the true match to outscore all other candidates.
- **Inlier:** A correspondence whose reprojection error is under the threshold.
- **Intrinsic matrix K:** The 3x3 matrix of focal lengths and principal point that maps camera-frame points to pixels.
- **Intrinsics:** Camera parameters that map rays to pixels: focal length, principal point, distortion.
- **Knowledge distillation:** Training a student to match a teacher's soft outputs.
- **Large Geospatial Model:** Niantic's term for one large model of how places look and relate, anchored to the globe.
- **Latent tokens:** Learned queries that gather information from many inputs.
- **Leakage:** Information from test data reaching training, directly or through near-duplicates.
- **Level of detail:** A map that covers a larger area at lower precision.
- **Level of detail (LOD):** Coarser maps that cover more area at the same size.
- **Levenberg-Marquardt:** A damped Gauss-Newton optimizer used to refine the pose on inliers.
- **Load-balancing loss:** An auxiliary loss that discourages routing everything to a few experts.
- **Local feature:** A keypoint with a descriptor that can be matched between images.
- **LOD map:** A map at a chosen granularity: coarser levels cover more area per byte with less precision.
- **Loss scaling:** Multiplying the loss so small FP16 gradients do not underflow.
- **Manifest:** Versioned table listing every capture, place, split and provenance.
- **Map budget:** The images in the map and the features kept from them.
- **Map version:** An immutable set of tiles built from one capture, with an id.
- **Map-free relocalization:** Metric pose relative to a single reference image, with no map.
- **Mapping image:** A photo, with known or recoverable pose, used to build the map.
- **Mean versus median error:** The median hides outliers; the mean exposes them, so a gap between the two means extreme failures.
- **Meta-learning:** Training on many small tasks so that a new task needs little or no adaptation.
- **Metric scale:** Poses and depths expressed in real units, meters.
- **MicKey:** A Niantic two-view relative pose network cited as an LGM proof of concept.
- **Mixture of experts:** A model with many sub-networks, where each input uses only a few.
- **Multi-frame query:** A short burst of query frames with known relative motion.
- **Multi-similarity loss:** A retrieval loss that weights positive and negative pairs by how informative they are.
- **Near-duplicate:** A frame so similar to another, by pose or appearance, that it adds no information.
- **Negative episode:** An episode whose right answer is to refuse.
- **Neural map:** Compact learned code of a place that a model reads at query time.
- **Noise floor:** The spread of results from repeating the same configuration with different seeds.
- **Normalized image coordinates:** The ratios X/Z and Y/Z, before K is applied.
- **Out-of-map query:** A query from the same place that sees nothing the map saw.
- **Overlap score:** A 0 to 1 number for co-visibility, often shared points over all points.
- **P3P:** Minimal PnP with 3 points; up to 4 solutions.
- **p95 latency:** The time within which 95% of queries finish; it shows the slow tail that an average hides.
- **Patch token:** Vector summarizing one square patch of an image.
- **Perceptual aliasing:** Two different places looking alike, so a confident match points at the wrong one.
- **Place:** The physical location that several captures share; the unit you split by.
- **Place-balanced sampling:** Choosing a place first, then images inside it.
- **Place-level split:** Assigning whole places to train, validation or test so none are shared.
- **Place-unique information:** What a map must store beyond the model's world knowledge: the specifics of one location.
- **Placement:** Where the model runs: on a server or on the device.
- **Plücker coordinates:** Six-number code (d, p×d) for an oriented ray.
- **PnP:** Perspective-n-Point: pose from n 2D-3D correspondences and known K.
- **PnP-RANSAC:** Pose from 2D-3D pairs, made robust by sampling minimal sets and counting inliers.
- **Pointmap:** A per-pixel 3D point image, in a shared coordinate frame.
- **Pose approximation:** Reporting the pose of a similar known image instead of computing the query's own pose.
- **Pose source:** Which algorithm or sensor produced an image's camera pose.
- **PoseNet:** The first widely known CNN for 6-DoF pose regression from one image.
- **Precision curve:** Accuracy of accepted queries as the confidence threshold rises.
- **Principal point:** The pixel where the optical axis hits the image, near the center.
- **Prior:** What you believe about the pose before looking at the image, such as a GPS fix.
- **Proxy-scale run:** A small, cheap training run used to rank design choices before paying for the full-scale run.
- **Pseudo ground truth:** Poses produced by a reference algorithm instead of an independent instrument.
- **Pseudo ground truth (pGT):** Reference poses produced by an offline algorithm such as SfM or RGB-D SLAM and used as if they were truth.
- **Pseudo-label:** A model prediction used as a training target.
- **Quaternion:** A 4-number, unit-norm rotation encoding; q and -q are the same rotation.
- **Query image:** The new photo whose pose the system must estimate.
- **Query set:** The images whose poses the model must predict.
- **Radial distortion:** Lens effect that bends lines by a factor depending on distance from the center.
- **RANSAC:** Random sample consensus: fit minimal samples, keep the model with most inliers.
- **Ray embedding:** A vector encoding a feature's camera position and viewing direction.
- **Recall at threshold:** Share of queries with translation and rotation error both under the limits.
- **Recall@k:** Share of queries whose correct place appears in the top k results.
- **Relative pose regression:** A network that predicts the pose between two images.
- **Relocalization:** Estimating pose from one image against an existing map, with no prior pose.
- **Relocalizer:** A model that registers a new image to an existing map.
- **Reprojection error:** Pixel distance between an observed point and the projection of its 3D point.
- **Reprojection loss:** Pixel distance between a predicted 3D point projected into the image and its true pixel.
- **Revisit:** How often and how far apart in time the same place is captured again.
- **Robust kernel:** A loss shape that stops large residuals from dominating, such as L1, Huber or Geman-McClure.
- **Rotation error:** Angle of the rotation between estimated and true orientation.
- **Router:** Gate that chooses which experts process an input.
- **S2 cell:** A cell of a hierarchical division of the sphere with a 64-bit id and 4 children.
- **Scale ambiguity:** Images are unchanged if the scene and camera motion are scaled together.
- **Scale drift:** Slow change of scale along a trajectory, typical of monocular odometry.
- **Scene coordinate:** The 3D point, in the map frame, that a pixel sees.
- **Scene coordinate regression:** Predicting a pixel's 3D point in the map frame.
- **Scene coordinates:** Per-pixel 3D positions in the map frame, predicted by a network.
- **SE(3):** The group of rigid transforms: a rotation plus a translation.
- **Self-training:** Iterating pseudo-labeling, with the student becoming the next teacher.
- **Service level objective (SLO):** A measurable target, such as a latency or accuracy bound, that a service promises to meet.
- **Shard:** A large archive holding many samples, read sequentially.
- **Silent failure:** A wrong result returned with high confidence, so the system does not know it failed.
- **Sim(3):** Similarity transforms: rotation, translation and a scale, 7 degrees of freedom.
- **Single-image calibration:** Estimating camera parameters from one picture.
- **SLAM:** Simultaneous localization and mapping: tracking pose while building the map.
- **SO(3):** The group of 3D rotations: orthonormal 3x3 matrices with determinant +1.
- **Spatial anchoring:** Giving each map token a 3D location so queries can find it.
- **Structure from Motion:** Recovering camera poses and sparse 3D points from overlapping images.
- **Structure from motion (SfM):** Recovering camera poses and 3D structure from unposed images.
- **Success rate at a threshold:** Share of queries with pose error under a chosen translation and rotation bound.
- **Sun elevation:** The sun's angle above the horizon, computed from time and place; a robust night tag.
- **T_cw:** World-to-camera transform; its inverse T_wc places the camera in the world.
- **Tail latency:** The slow end of the distribution, such as the p95 or p99.
- **Temperature sampling:** Drawing items with probability proportional to count raised to a power below 1.
- **Temperature scaling:** Dividing logits by one fitted scalar so confidences match accuracy on held-out data.
- **Throughput:** Images, or area, processed per second.
- **Translation error:** Distance between estimated and true camera centers.
- **Umeyama alignment:** Closed-form least-squares fit of a similarity between two matched 3D point sets.
- **Urban canyon:** A street between tall buildings that blocks and reflects GNSS signals.
- **VCRE:** Virtual Correspondence Reprojection Error: pixel error of virtual 3D points under the true and estimated pose.
- **VIO:** Visual-inertial odometry: camera plus IMU tracking on the device, metric but drifting.
- **Visual place recognition:** Finding the place an image shows by retrieving similar database images.
- **VPS:** Visual positioning system: a service that localizes camera images against a visual map.

## Sources

### Chapter 1. Geometry

- [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization): Source for the localization task definition, neural maps, metric single-image maps, calibration estimation, failure reporting and the Map-free ranking.
- [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): The benchmark and Map-free charts embedded in the localization post: mean and median errors, baselines and AUC; the page's title says draft.
- [Niantic Spatial · Introducing Vega](https://www.nianticspatial.com/blog/vega): Source for the announcement: envisioned inputs, cross-view localization and positioning where GPS is weak.
- [MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/): Press report of an average error of about 17 cm inside a built map; the test is not specified.
- [Hartley and Zisserman · Multiple View Geometry in Computer Vision](https://www.robots.ox.ac.uk/~vgg/hzbook/): Standard reference for the pinhole model, epipolar geometry, the essential matrix and its decomposition.
- [Fischler and Bolles · Random Sample Consensus (CACM 1981)](https://www.cs.ait.ac.th/~mdailey/cvreadings/Fischler-RANSAC.pdf): Original RANSAC paper: the iteration formula, and the result that P3P has at most four solutions.
- [Kneip, Scaramuzza and Siegwart · A novel parametrization of the P3P problem (CVPR 2011)](https://rpg.ifi.uzh.ch/docs/CVPR11_kneip.pdf): Direct P3P solver, up to four solutions disambiguated by a fourth point, suited to RANSAC.
- [Lepetit, Moreno-Noguer and Fua · EPnP: an accurate O(n) solution to the PnP problem](https://www.epfl.ch/labs/cvlab/software/multi-view-stereo/epnp/): Non-iterative O(n) PnP solver for many points.
- [Nister · An efficient solution to the five-point relative pose problem (PAMI 2004)](https://www-users.cse.umn.edu/~hspark/CSci5980/nister.pdf): Five-point solver for the essential matrix via a tenth-degree polynomial.
- [OpenCV · Camera calibration and 3D reconstruction (calib3d)](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html): Pinhole and distortion model, K, scaling K with the image, the world-to-camera transform and its inverse, and the PnP and RANSAC options.
- [Sola, Deray and Atchuthan · A micro Lie theory for state estimation in robotics](https://arxiv.org/abs/1812.01537): Compact reference for SO(3), SE(3), the exponential map and tangent-space updates.
- [Zhou et al. · On the continuity of rotation representations in neural networks](https://arxiv.org/abs/1812.07035): Shows quaternions and Euler angles are discontinuous targets for networks, and 5D and 6D representations are continuous.
- [GeoCalib · Learning single-image calibration with geometric optimization](https://arxiv.org/abs/2409.06704): Research on deducing focal length and gravity direction from a single image.
- [Brachmann et al. · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059): Neural-map ancestor: PnP-RANSAC on predicted scene coordinates, 4 MB maps, and the 5 cm 5 degree metric on 7-Scenes.
- [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022)](https://arxiv.org/abs/2210.05494): Defines the single-image task, the scale problem and the VCRE metric with confidence-aware precision.
- [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)](https://arxiv.org/abs/1707.09092): Rotation error formula and the (0.25 m, 2 deg), (0.5 m, 5 deg), (5 m, 10 deg) recall thresholds.

### Chapter 2. Lineage

- [COLMAP · Structure-from-Motion and Multi-View Stereo](https://colmap.github.io/): Describes COLMAP's incremental SfM pipeline and shows a sparse model of central Rome from 21K photos; lists GLOMAP as a global pipeline.
- [cvg/Hierarchical-Localization (hloc) README](https://github.com/cvg/Hierarchical-Localization): Lists the hloc pipeline steps, supported features, matchers and retrievers, and the retrieval depths used in its Aachen and InLoc results.
- [DeTone et al. · SuperPoint: Self-Supervised Interest Point Detection and Description](https://arxiv.org/abs/1712.07629): Fully convolutional keypoint and descriptor network trained self-supervised with Homographic Adaptation.
- [Lindenberger et al. · LightGlue: Local Feature Matching at Light Speed](https://arxiv.org/abs/2306.13643): Learned sparse matcher that is more efficient than SuperGlue and adapts its work to the difficulty of the pair.
- [Sarlin et al. · From Coarse to Fine: Robust Hierarchical Localization at Large Scale](https://arxiv.org/abs/1812.03506): Introduces coarse-to-fine localization with global retrieval first and local matching second.
- [Arandjelovic et al. · NetVLAD: CNN architecture for weakly supervised place recognition](https://arxiv.org/abs/1511.07247): Learnable VLAD layer trained from Street View Time Machine images of the same places over time.
- [Keetha et al. · AnyLoc: Towards Universal Visual Place Recognition](https://arxiv.org/abs/2308.00688): Self-supervised foundation features with unsupervised aggregation give place recognition across many environments without retraining.
- [Izquierdo and Civera · Optimal Transport Aggregation for Visual Place Recognition (SALAD)](https://arxiv.org/abs/2311.15937): Optimal-transport reformulation of NetVLAD assignment with a dustbin cluster, on a fine-tuned DINOv2 backbone.
- [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237): One retrieval model for place recognition, landmark retrieval and localization, with new state of the art on the LaMAR datasets.
- [Kendall et al. · PoseNet: A Convolutional Network for Real-Time 6-DOF Camera Relocalization](https://arxiv.org/abs/1505.07427): Pose regression CNN with 5 ms per frame, about 2 m and 6 degrees outdoors, 0.5 m and 10 degrees indoors.
- [Sattler et al. · Understanding the Limitations of CNN-based Absolute Camera Pose Regression (CVPR 2019)](https://arxiv.org/abs/1903.07504): Shows pose regression is closer to image retrieval than to 3D structure-based estimation and does not consistently beat a retrieval baseline.
- [Brachmann and Rother · Visual Camera Re-Localization from RGB and RGB-D Images Using DSAC (DSAC*)](https://arxiv.org/abs/2002.12324): Scene coordinate network with differentiable RANSAC; needs only RGB images and poses in the minimal case.
- [Brachmann et al. · Accelerated Coordinate Encoding: Learning to Relocalize in Minutes using RGB and Poses](https://arxiv.org/abs/2305.14059): ACE mapping times, 4 MB maps, backbone and head split, loss and tables comparing classical, APR and SCR methods.
- [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ACE0)](https://arxiv.org/abs/2404.14351): Builds scene representations and poses from unposed images; 10k images posed in about an hour on one GPU.
- [Wang et al. · GLACE: Global Local Accelerated Coordinate Encoding](https://arxiv.org/abs/2406.04340): Adds global features and co-visibility so one small SCR network scales to large scenes.
- [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132): Pointmap regression from uncalibrated, unposed image pairs plus global alignment for more images.
- [Leroy et al. · Grounding Image Matching in 3D with MASt3R](https://arxiv.org/abs/2406.09756): Adds dense matching features and fast reciprocal matching; reports over 93 percent VCRE AUC on the Map-free test set.
- [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651): Feed-forward transformer inferring cameras, point maps, depth and tracks from one to hundreds of views in under a second.
- [Keetha et al. · MapAnything: Universal Feed-Forward Metric 3D Reconstruction](https://arxiv.org/abs/2509.13414): Unified feed-forward model that accepts optional intrinsics, poses and depth and regresses metric geometry and cameras.
- [Niantic Spatial · Map-free Visual Relocalization (ECCV 2022)](https://nianticspatial.com/research/map-free): Benchmark of 655 places with one reference image each, metric poses and a VCRE-based metric with public leaderboard.
- [Dong et al. · Reloc3r: Large-Scale Training of Relative Camera Pose Regression (CVPR 2025)](https://arxiv.org/abs/2412.08376): Relative pose regression trained on about eight million posed pairs, with motion averaging for absolute pose.
- [Barroso-Laguna et al. · A Scene is Worth a Thousand Features: Feed-Forward Camera Localization from a Collection of Image Features (ICLR 2026)](https://arxiv.org/abs/2510.00978): Architecture, fixed feature budget, Wayspots timings versus ACE and GLACE, storage and break-even discussion.
- [Niantic Spatial · FastForward project page](https://nianticspatial.github.io/fastforward/): Describes the ray embedding, ViT features, DPT head and the 20 and 10 mapping image settings with 20 percent of features.
- [Niantic Spatial · Large Geospatial Model (Nov 2024)](https://www.nianticspatial.com/blog/largegeospatialmodel): Defines the LGM idea, the 50 million networks and 150 trillion parameters of VPS, scan volumes, the church example and MicKey.
- [Niantic Spatial · Niantic Spatial and the Large Geospatial Model (Jan 2026)](https://www.nianticspatial.com/blog/world-models-2026): Frames LGMs as AI-native 3D models of the real world, complementary to language and world foundation models.
- [Niantic Spatial · Vega for Localization (Dec 2026)](https://www.nianticspatial.com/blog/vega-localization): Neural map compiled in seconds, comparisons with ACE, retrieval and MegaLoc, single-image maps, failure reporting and the Map-free result.
- [Niantic Vega localization post, embedded charts (draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): Embedded chart page of the localization post with the Map-free single-image and 9-frame results; its title says draft.
- [Niantic Spatial · Introducing Vega (Dec 2026)](https://www.nianticspatial.com/blog/vega): Feed-forward reconstruction, mixture of experts, neural maps, Map-free leaderboard figures and what Niantic does and does not state.

### Chapter 3. Data engine

- [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization): States Vega's training scale (hundreds of thousands of places, hundreds of millions of geolocated images, independent captures years apart), metric outputs, pose-free mapping, and the Map-free and public-benchmark results.
- [Niantic · Large Geospatial Model (2024)](https://www.nianticspatial.com/blog/largegeospatialmodel): Niantic's 2024 LGM post (not a Vega post): VPS built from optional player and Scaniverse scans, 10 million scanned locations, about 1 million fresh scans per week with hundreds of images each, and MicKey trained on a tiny fraction of Niantic's data, released for research.
- [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494): Documents how Niantic crowdsourced phone scans with ARKit/ARCore poses, anonymized and registered them with COLMAP, and split 655 places into 460/65/130.
- [Brachmann et al. · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021)](https://arxiv.org/abs/2109.00524): Shows relocalization rankings depend on the reference algorithm that produced the pseudo ground truth.
- [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)](https://arxiv.org/abs/1707.09092): Explains how Aachen Day-Night, RobotCar Seasons and CMU Seasons ground truth was built with hand labels, ICP-aligned LiDAR and bundle adjustment, and its accuracy.
- [Kim et al. · A Benchmark Comparison of Four Off-the-Shelf Proprietary Visual-Inertial Odometry Systems (Sensors 2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9785098): Measures drift of ARKit, ARCore, RealSense T265 and ZED 2 indoors and outdoors, including against OptiTrack.
- [Pan et al. · Global Structure-from-Motion Revisited (GLOMAP, 2024)](https://arxiv.org/abs/2407.20219): Reports a global SfM system on par with or better than COLMAP in accuracy and orders of magnitude faster.
- [Umeyama · Least-squares estimation of transformation parameters between two point patterns (TPAMI 1991)](https://ieeexplore.ieee.org/document/88573): Gives the closed-form similarity (rotation, translation, scale) between matched point sets, correct even for noisy data.
- [Li and Snavely · MegaDepth (CVPR 2018)](https://arxiv.org/abs/1804.00607): Shows how Internet photos become training data through SfM, MVS and cleaning, and how cleaning improved generalization.
- [Tung et al. · MegaScenes (ECCV 2024)](https://arxiv.org/abs/2406.11819): Describes a dataset of over 100K SfM reconstructions from Internet photo collections and its lighting and transient-object challenges.
- [Raina et al. · EgoBlur: Responsible Innovation in Aria (2023)](https://arxiv.org/abs/2308.13093): Presents Meta's face and license plate anonymization system with Gaussian blur and a responsible-AI analysis.
- [Meta · EgoBlur (GitHub)](https://github.com/facebookresearch/EgoBlur): Open-source CLI with detection score thresholds and a scale factor to blur extra area around faces and plates.
- [TechCrunch · Niantic aims to build a richer 3D map of the world with a new version of Scaniverse app (2024)](https://techcrunch.com/2024/08/26/niantic-aims-to-build-a-richer-3d-map-of-the-world-with-a-new-version-of-scanniverse-app/): Reports that Niantic blurs faces and license plates in scans it processes and averages moving objects out of splats.

### Chapter 4. Sampling

- [Niantic Spatial · Vega for Localization](https://www.nianticspatial.com/blog/vega-localization): Vega's training data description, robustness to night, snow and decades, single-image maps, multi-frame queries, level-of-detail maps and failure reporting.
- [Niantic Vega localization post, embedded charts (draft page)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): Map-free single-image 0.29 m and 9-frame burst 0.23 m median position error, and coarse-to-fine 95.3 percent against MegaLoc plus Vega 88.9 percent on 21 internal scenes.
- [Niantic Spatial · Large Geospatial Model](https://www.nianticspatial.com/blog/largegeospatialmodel): About a million fresh scans a week in VPS, hundreds of images each, ACE-style per-place neural maps, and local-model limits.
- [Arnold et al. · Map-free Visual Relocalization (ECCV 2022)](https://arxiv.org/abs/2210.05494): 655 places, two scans per training scene, overlap scores for pair sampling, low-overlap queries, and confidence-based evaluation.
- [Niantic Labs · map-free-reloc repository](https://github.com/nianticlabs/map-free-reloc): overlaps.npz for training scenes, dataset-config overlap bounds 0.2 to 0.7 (the 3d3d regression config uses 0.4 to 0.8), a scene-balanced sampler, and the 9-frame multi-frame track.
- [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132): 8.5M training pairs from retrieval and matching, equal pairs per dataset per epoch, 224 then 512 pixel training, confidence-weighted loss.
- [Leroy et al. · Grounding Image Matching in 3D with MASt3R](https://arxiv.org/abs/2406.09756): 14 training datasets, 650k pairs per epoch equally distributed, metric loss when ground truth is metric.
- [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651): Dataset-then-scene sampling and 2 to 24 frames per scene with 48 frames per batch.
- [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (ICLR 2026)](https://arxiv.org/abs/2510.00978): Five mapping images per training episode, 250 to 1,000 sampled features, overlap band 0.2 to 0.85, indoor and outdoor balancing.
- [Brachmann et al. · Accelerated Coordinate Encoding (ACE)](https://arxiv.org/abs/2305.14059): Scene-agnostic backbone with a per-scene head, and a curriculum over a reprojection loss.
- [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237): Quadruplet sampling, CliqueMining hard negatives, overlap definitions of 1 percent shared points and 10 m with 30 degrees, and failure analysis.
- [Arandjelovic et al. · NetVLAD (CVPR 2016)](https://arxiv.org/abs/1511.07247): Potential positives within 10 m, randomized hard negative mining beyond 25 m, and GPS as weak supervision.
- [Snell et al. · Prototypical Networks for Few-shot Learning](https://arxiv.org/abs/1703.05175): Episodes that mimic the test task, and the benefit of training with a higher way than test time.
- [Finn et al. · Model-Agnostic Meta-Learning](https://arxiv.org/abs/1703.03400): Training parameters so a few gradient steps on a new task generalize well.
- [Bengio et al. · Curriculum Learning (ICML 2009)](https://ronan.collobert.com/pub/matos/2009_curriculum_icml.pdf): Ordering examples from simple to complex can speed convergence and improve the minima found.

### Chapter 5. Architecture

- [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization): States the compiled neural map, seconds-scale builds, under-100 ms queries, level-of-detail maps, metric single-image output and failure reporting.
- [Niantic Vega localization post, embedded charts (draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): Contains the coarse-to-fine LOD chart: 95.3 percent success for Vega against 88.9 percent for MegaLoc retrieval plus Vega on 21 internal test scenes.
- [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega): States the mixture-of-experts framing, the shared neural map, and a street in a few megabytes.
- [Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026](https://arxiv.org/abs/2510.00978): Shows a ViT encoder, ray embeddings, cross-attention to a fixed feature budget, coordinate and confidence heads, and PnP-RANSAC with timings.
- [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), CVPR 2023](https://arxiv.org/abs/2305.14059): Frozen backbone plus per-scene head trained in minutes; the conceptual ancestor Niantic names.
- [Revaud et al. · SACReg: Scene-Agnostic Coordinate Regression for Visual Localization (Naver Labs Europe, 2023)](https://arxiv.org/abs/2307.11702): A query image cross-attends to a database image with sparse 2D-3D annotations and predicts dense coordinates plus confidence; product quantization cuts storage from 3.7 MB to 115 kB per image.
- [Dosovitskiy et al. · An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929): Defines patch tokenization, sequence length and the position-embedding issue at higher resolution.
- [Oquab et al. · DINOv2: Learning Robust Visual Features without Supervision](https://arxiv.org/abs/2304.07193): Self-supervised ViT features trained on a curated corpus of 142M images.
- [Siméoni et al. · DINOv3](https://arxiv.org/abs/2508.10104): Introduces Gram anchoring and a 7B-parameter ViT with strong dense features.
- [Jaegle et al. · Perceiver: General Perception with Iterative Attention](https://arxiv.org/abs/2103.03206): Cross-attention from a small latent array makes attention linear in the input size.
- [Jaegle et al. · Perceiver IO: A General Architecture for Structured Inputs & Outputs](https://arxiv.org/abs/2107.14795): Decodes arbitrary outputs by attending from output queries to the latent array.
- [Zhang et al. · Cameras as Rays: Pose Estimation via Ray Diffusion](https://arxiv.org/abs/2402.14817): Represents a camera as a bundle of Plücker rays tied to image patches.
- [Sitzmann et al. · Light Field Networks](https://arxiv.org/abs/2106.02634): Uses 6D Plücker coordinates to parameterize 360-degree light fields.
- [Wang et al. · VGGT: Visual Geometry Grounded Transformer](https://arxiv.org/abs/2503.11651): Feed-forward cameras, pointmaps and depth with camera tokens and alternating frame-wise and global attention.
- [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy](https://arxiv.org/abs/2312.14132): Pointmap regression with a confidence-weighted loss that FastForward adopts.
- [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R](https://arxiv.org/abs/2406.09756): Extends DUSt3R pointmaps to matching with 3D grounding.
- [Brachmann et al. · DSAC: Differentiable RANSAC for Camera Localization](https://arxiv.org/abs/1611.05705): Makes RANSAC hypothesis selection probabilistic and differentiable for end-to-end training.
- [Fedus, Zoph, Shazeer · Switch Transformers](https://arxiv.org/abs/2101.03961): Top-1 expert routing, capacity factor and load-balancing loss for sparse models.
- [Jiang et al. · Mixtral of Experts](https://arxiv.org/abs/2401.04088): Top-2 of 8 experts per layer, 47B total and 13B active parameters.

### Chapter 6. Training

- [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), 2023](https://arxiv.org/abs/2305.14059): Supports the tanh-clamped reprojection loss with a 50 px to 1 px curriculum, the 8M-feature training buffer, half-precision training and 4 MB maps.
- [Brachmann et al. · Scene Coordinate Reconstruction (ACE0), 2024](https://arxiv.org/abs/2404.14351): Supports incremental training of a relocalizer from its own estimated poses as pseudo ground truth.
- [Brachmann, Rother · Visual Camera Re-Localization from RGB and RGB-D Images Using DSAC](https://arxiv.org/abs/2002.12324): Supports differentiable RANSAC with soft inlier counting and the reprojection objective with a soft clamp beyond 100 px for RGB.
- [Wang et al. · DUSt3R: Geometric 3D Vision Made Easy, 2023](https://arxiv.org/abs/2312.14132): Supports the scale-normalized pointmap regression loss and the confidence-aware loss C·ℓ − α·log C with C = 1 + exp(C̃).
- [Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024](https://arxiv.org/abs/2406.09756): Supports the InfoNCE matching loss, metric-scale regression when ground truth is metric, and the matching-only versus matching-plus-3D ablation.
- [Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025](https://arxiv.org/abs/2503.11651): Supports the multi-task loss with Huber camera loss, aleatoric-uncertainty depth loss, tracking weight 0.05 and nine days on 64 A100 GPUs with bfloat16.
- [Kendall, Gal · What Uncertainties Do We Need in Bayesian Deep Learning for Computer Vision?, 2017](https://arxiv.org/abs/1703.04977): Supports aleatoric versus epistemic uncertainty and the log-variance heteroscedastic loss.
- [Barron · A General and Adaptive Robust Loss Function, 2017](https://arxiv.org/abs/1701.03077): Supports the shape parameter that spans L2, Charbonnier, Cauchy and Geman-McClure losses.
- [Guo, Pleiss, Sun, Weinberger · On Calibration of Modern Neural Networks, 2017](https://arxiv.org/abs/1706.04599): Supports the ECE definition and temperature scaling as a simple calibration fix.
- [Berton, Masone · MegaLoc: One Retrieval to Place Them All, 2025](https://arxiv.org/abs/2502.17237): Supports training a retrieval model with a multi-similarity loss on place-based sub-batches from several datasets.
- [Hinton, Vinyals, Dean · Distilling the Knowledge in a Neural Network, 2015](https://arxiv.org/abs/1503.02531): Supports distillation with softened teacher outputs at raised temperature and an unlabeled transfer set.
- [Xie et al. · Self-training with Noisy Student improves ImageNet classification, 2019](https://arxiv.org/abs/1911.04252): Supports iterated self-training with pseudo-labels on 300M unlabeled images and a noised, equal-or-larger student.
- [Hoffmann et al. · Training Compute-Optimal Large Language Models, 2022](https://arxiv.org/abs/2203.15556): Supports scaling model size and training tokens equally and the Chinchilla result against Gopher.
- [Fedus, Zoph, Shazeer · Switch Transformers, 2021](https://arxiv.org/abs/2101.03961): Supports token routing to one expert and the auxiliary load-balancing loss with coefficient 0.01.
- [Zhao et al. · PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel, 2023](https://arxiv.org/abs/2304.11277): Supports parameter gathering before forward, freeing after use and reduce-scatter of gradients.
- [Micikevicius et al. · Mixed Precision Training, 2017](https://arxiv.org/abs/1710.03740): Supports FP32 master weights, loss scaling and FP32 accumulation for half-precision training.
- [WebDataset · format and README](https://github.com/webdataset/webdataset): Supports tar shards where files sharing a basename form a sample and shards are numbered with brace notation.
- [Niantic Spatial · Vega for Localization, Dec 8 2026](https://www.nianticspatial.com/blog/vega-localization): Supports Vega's training scale, repeated captures years apart, ACE comparison and failure reporting.
- [Niantic Spatial · Introducing Vega, Dec 8 2026](https://www.nianticspatial.com/blog/vega): Supports the mixture-of-experts description, scaling with training and compute, and map decoding and semantic queries.

### Chapter 7. Systems

- [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization): Mapping speed, under-100 ms queries, level-of-detail maps, pose-free mapping, the MegaLoc comparison and the 1901 to 1990 photographs.
- [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega): Weekly rescans and 4D change, cross-view localization, positioning without a prior scan, semantic queries and a street in a few megabytes.
- [Niantic Vega localization post, embedded charts (draft page)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): The embedded benchmark table with mapping-time classes and the level-of-detail chart: 95.3% versus 88.9% success on 21 internal scenes.
- [Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ECCV 2024)](https://arxiv.org/abs/2404.14351): The ACE0 loop, 10,000 images in about one hour, 20 to 30 ms per RANSAC registration, the 4 MB scene network, focal length refinement and its limits.
- [Pan et al. · Global Structure-from-Motion Revisited (ECCV 2024)](https://arxiv.org/abs/2407.20219): Global SfM reported on par with COLMAP and orders of magnitude faster, with unknown intrinsics supported.
- [Sarlin et al. · From Coarse to Fine: Robust Hierarchical Localization at Large Scale](https://arxiv.org/abs/1812.03506): Global retrieval first, local matching inside candidate places, with significant runtime savings.
- [cvg · hloc, the hierarchical localization toolbox](https://github.com/cvg/Hierarchical-Localization): An open toolbox that implements hierarchical localization with image retrieval and feature matching.
- [Berton and Masone · MegaLoc: One Retrieval to Place Them All](https://arxiv.org/abs/2502.17237): The DINOv2 plus SALAD retrieval model, its 8,448-number descriptor and the 2.8 million image San Francisco XL database over 150 km².
- [S2Geometry · S2 Cells](https://s2geometry.io/devguide/s2cell_hierarchy): Hierarchy of cells with 4 children each, 64-bit cell ids and leaf cells about 1 cm across.
- [H3 · Tables of Cell Statistics Across Resolutions](https://h3geo.org/docs/core-library/restable): Average hexagon area and edge length at each H3 resolution, for example 105,333 m² at resolution 9.
- [Peretic et al. (MITRE and NASA) · Statistical Analysis of GNSS Multipath Errors in Urban Canyons (ION PLANS 2025)](https://ntrs.nasa.gov/citations/20250000589): Multipath and non-line-of-sight errors of tens to hundreds of meters, heavy tails and positions off by about the canyon width.
- [Park et al. · Improving Smartphone GNSS Positioning Accuracy Using Contextual Information (Sensors, 2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC13259408/): Adaptive observation covariance and non-line-of-sight detection reducing urban-canyon CEP95 by about 15 m.
- [Veicht et al. · GeoCalib: Learning Single-image Calibration with Geometric Optimization](https://arxiv.org/abs/2409.06704): Single-image gravity and intrinsics estimation with uncertainties that flag failure cases.
- [Jin et al. · Perspective Fields for Single Image Camera Calibration](https://arxiv.org/abs/2212.03239): Per-pixel up vector and latitude that convert to camera calibration parameters.
- [Zhu, Yang and Chen · VIGOR: Cross-View Image Geo-localization beyond One-to-one Retrieval](https://arxiv.org/abs/2011.12172): Cross-view benchmark with 90,618 aerial images and 238,696 street panoramas, and a coarse-to-fine framework.
- [Apple Machine Learning Research · Deploying Transformers on the Apple Neural Engine](https://machinelearning.apple.com/research/neural-engine-transformers): Peak half-precision throughput of the Neural Engine across generations: 0.6 teraflops in 2017, 15.8 teraflops in 2021.

### Chapter 8. Evaluation and interview

- [Niantic Spatial · Vega for Localization (Dec 8 2026)](https://www.nianticspatial.com/blog/vega-localization): Neural maps, under 100 ms localization, 500,000-image district in under 5 minutes, five-dataset comparison, failure reporting, LOD maps, general availability plan.
- [Niantic Vega localization post, embedded charts (widget page on Niantic's CDN, titled draft)](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): Data behind the benchmark table (datasets, eight baselines, mean and median errors), the LOD success rates and the Map-free leaderboard chart.
- [Niantic Spatial · Introducing Vega (Dec 8 2026)](https://www.nianticspatial.com/blog/vega): Mixture-of-experts description, a few megabytes per street, reconstruction speeds and timing notes.
- [MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world (Dec 8 2026)](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/): Reports a 17 cm average localization error inside a built map, early-access customers and an API rollout.
- [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (CVPR 2023, arXiv 2305.14059)](https://arxiv.org/abs/2305.14059): 7Scenes and 12Scenes with two reference-pose sets, Cambridge Landmarks, the Wayspots dataset built from the Map-free training split, and mapping times and map sizes.
- [Niantic Spatial · Map-free Visual Relocalization project page](https://nianticspatial.com/research/map-free): 655 places, one reference image per place, and a benchmark that asks for a confidence estimate.
- [Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022, arXiv 2210.05494)](https://arxiv.org/abs/2210.05494): VCRE metric, evaluation protocol, and failure behavior of feature-matching versus regression baselines.
- [Brachmann, Humenberger, Rother, Sattler · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021, arXiv 2109.00524)](https://arxiv.org/abs/2109.00524): Shows that the choice of reference algorithm for pseudo ground truth changes benchmark rankings on 7Scenes and 12Scenes.
- [Microsoft Research · RGB-D Dataset 7-Scenes](https://www.microsoft.com/en-us/research/project/rgb-d-dataset-7-scenes/): Seven scenes recorded with a handheld Kinect at 640 by 480, KinectFusion ground-truth tracks, train and test sequence split.
- [Valentin et al. · Learning to Navigate the Energy Landscape, 12-Scenes dataset page (Stanford)](https://graphics.stanford.edu/projects/reloc/): Four large scenes with twelve rooms, Structure.io depth sensor with iPad color camera, globally aligned sequences, CC BY-NC-SA 4.0 licence.
- [Kendall, Grimes, Cipolla · PoseNet (arXiv 1505.07427)](https://arxiv.org/abs/1505.07427): Introduces Cambridge Landmarks: five outdoor urban scenes with clutter and varied lighting and weather.
- [Do, Miksik, DeGol, Park, Sinha · Learning to Detect Scene Landmarks for Camera Localization (CVPR 2022)](https://openaccess.thecvf.com/content/CVPR2022/papers/Do_Learning_To_Detect_Scene_Landmarks_for_Camera_Localization_CVPR_2022_paper.pdf): Introduces Indoor6: six indoor scenes filmed over multiple days with COLMAP pseudo ground truth, and notes near-100% recall on 7-Scenes.
- [Wald, Sattler, Golodetz, Cavallari, Tombari · Beyond Controlled Environments: 3D Camera Re-Localization in Changing Indoor Scenes (ECCV 2020, arXiv 2008.02004)](https://arxiv.org/abs/2008.02004): RIO10, a long-term indoor camera re-localization benchmark adapted from 3RScan; long-term change remains unsolved.
- [visuallocalization.net · Long-term visual localization datasets](https://www.visuallocalization.net/datasets/): Aachen Day-Night reference and query counts, including the v1.1 release; phone queries by day and night.
- [Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018, arXiv 1707.09092)](https://arxiv.org/abs/1707.09092): Introduces Aachen Day-Night, RobotCar Seasons and CMU Seasons for day-night, weather and seasonal change.
- [Sarlin et al. · LaMAR: Benchmarking Localization and Mapping for Augmented Reality (ECCV 2022, arXiv 2210.10770)](https://arxiv.org/abs/2210.10770): AR-device benchmark with laser-scan ground truth; argues older benchmarks lack AR-grade ground truth; recall at 10 cm and 1 degree.
- [Berton, Masone · MegaLoc: One Retrieval to Place Them All (arXiv 2502.17237)](https://arxiv.org/abs/2502.17237): The state-of-the-art image retrieval model Niantic compares Vega's coarse localization against.

### Vega profile

- [Niantic Spatial · Vega localization post, embedded charts](https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html): The benchmark table, level-of-detail comparison and map-free figures drawn in the localization post (page title marked draft).
- [Niantic Spatial · Vega for Localization (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega-localization): Neural maps, speed, training data, single-image maps, LOD maps, unposed mapping, historic photos, benchmark claims, availability.
- [Niantic Spatial · Introducing Vega (Dec 8, 2026)](https://www.nianticspatial.com/blog/vega): Mixture of experts, cross-view, semantics, reconstruction speed, leaderboard figures, early access and general availability in January 2027.
- [MIT Technology Review · The creator of Pokémon Go has built an AI model that mirrors the real world](https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/): Third-party report with the 17 cm average figure and early-access details.
- [Niantic Spatial · Large Geospatial Model (Nov 12, 2024)](https://www.nianticspatial.com/blog/largegeospatialmodel): The LGM idea, 50 million neural networks, and ACE-based neural maps inside Niantic's VPS.
- [Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (arXiv 2305.14059)](https://arxiv.org/abs/2305.14059): ACE: relocalize in minutes using RGB and poses; scene-agnostic backbone plus per-scene head.
- [Brachmann et al. · Scene Coordinate Reconstruction (arXiv 2404.14351)](https://arxiv.org/abs/2404.14351): ACE0: neural scene representations from unposed images by incremental relocalization.
- [Niantic Spatial · Map-free Visual Relocalization (ECCV 2022)](https://nianticspatial.com/research/map-free): The single-image benchmark with 655 places and metric pose evaluation.
- [Barroso-Laguna et al. · FastForward, ICLR 2026](https://nianticspatial.github.io/fastforward/): Feed-forward camera localization from a collection of anchored image features.
- [Niantic Spatial · Day One for Niantic Spatial (May 29, 2025)](https://www.nianticspatial.com/en/blog/niantic-spatial-day-one): Founding of Niantic Spatial, funding and the Large Geospatial Model mission.
