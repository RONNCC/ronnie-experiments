import lab1, { attentionLab } from "../labs/e-architecture.mjs";

export default {
  id: "E",
  slug: "architecture",
  title: "A plausible blueprint: encode, compile a map, decode coordinates, solve, and share the map across experts",
  topic: "Architecture",
  intro:
    "This is the heart of the book and the part most open to interpretation. Niantic has published what Vega does, not how it is built. So this chapter assembles a blueprint from public research: ViT encoders, ray-based pose conditioning, Perceiver-style compression into a fixed token budget, a cross-attention decoder that predicts scene coordinates, a RANSAC solver, and a mixture of experts. Each lesson gives tensor shapes and costs, and every claim about how Vega is built carries the label Inferred. It sits after geometry, lineage, data and sampling because each box here answers something those chapters set up: what a pose is, what the ancestors did, what data exists, and how episodes are cut.",
  lessons: [
    {
      id: "e-overview",
      title: "Vega is plausibly an encoder, a map compiler, a query decoder and a robust solver in a row",
      concept: "End-to-end pipeline",
      predict: {
        q: "Niantic says the mapping images are not needed once the neural map exists. What does that force in the design?",
        choices: [
          "Localization reads only the compact map, so the map must hold everything the query decoder needs",
          "Each query is first matched against stored thumbnails, then refined with the map",
          "The model is retrained on every new place before it can localize there",
        ],
        answer: 0,
        why: "If the images are discarded, the map is the only place-specific input left at query time. Thumbnails would make the map a retrieval system, and retraining per place is the ACE approach that Niantic says Vega replaces.",
      },
      definition:
        "Learned localizers can be drawn as five boxes. An **encoder** turns each image into patch tokens. **Pose conditioning** tags each mapping token with the ray it was seen along. A **map compiler** squeezes all mapping tokens into a fixed set of **map tokens**, the **neural map**. A **query decoder** lets query tokens attend to the map and outputs, for each pixel, a 3D **scene coordinate** and a **confidence**. A **robust solver**, PnP inside RANSAC, turns the 2D-3D pairs into a 6-DoF pose, or abstains. The first three boxes run once per place at mapping time. The last two run per query. A **mixture of experts** can sit beside the decoder and read the same map for other jobs, such as splat reconstruction. Every shape in this chapter is Inferred: a blueprint built from public papers, not Vega's published design. The closest public relative is FastForward, which has the encoder, ray tokens, cross-attention decoder, coordinate head and PnP-RANSAC, but keeps a sample of raw mapping features instead of compiling them.",
      why:
        "A whiteboard answer needs one picture with shapes before any detail. The picture also separates what is stable across the lineage (ViT features, ray conditioning, coordinate regression, PnP-RANSAC) from the one step Niantic describes as new: compiling the map so the images can be thrown away. Interviewers probe exactly that boundary, so know which boxes are published research and which are a guess.",
      example:
        "Inferred shapes with Illustrative sizes, one street, N = 1,000 mapping images at 512×384. Images [B, 3, 384, 512] become patch tokens [B, 768, 1024] (T = 24 × 32 = 768 at patch 16, d = 1024). Ray tags [B, 768, 6] are projected to d and added. The compiler maps all N·T = 768,000 tokens to a map [M, D] = [4096, 512], fp16, 4.19 MB, against 590 MB of raw pixels: about 140 times smaller. A query [1, 3, 384, 512] gives tokens [1, 768, 1024]. The decoder cross-attends to the map and returns coordinates [1, 768, 3] and confidence [1, 768]. The solver keeps the confident 2D-3D pairs and returns a 4×4 pose with an inlier count, or a failure. Only the map survives between the two phases.",
      vega: [
        ["Niantic says", "Vega compiles all mapping images into a compact neural map once, and the images are not needed for localization afterwards. The map can live on a server or a device. A query takes under 100 ms on average, and Vega reports a localization failure when it cannot determine the pose."],
        ["Published research", "FastForward (Niantic Spatial, ICLR 2026) uses a ViT encoder, ray embeddings, self- and cross-attention between query and mapping features, a 3D coordinate head and PnP-RANSAC. Its map is a sampled set of N mapping features, not a compiled code."],
        ["Inferred", "Vega is probably this pipeline with a learned compression step in front of the decoder. The failure report suggests a confidence or inlier test at the end. Nothing public says which encoder or decoder sizes Vega uses."],
      ],
      insider:
        "Build the pipeline as swappable modules with fixed tensor contracts: tokens [B, N·T, d], rays [B, N·T, 6], map [B, M, D], coordinates [B, T, 3], confidence [B, T]. Start with the FastForward-like version, sampled features instead of a compiler, and get a number on a public benchmark. Then swap in the compiler and plot accuracy against map bytes. Keep the solver in plain code outside the network so failures can be debugged by dumping correspondences. Log per-stage latency from day one. Track recall at your thresholds, map bytes, build seconds per 1,000 images, query milliseconds and abstain rate.",
      code: {
        lang: "python",
        text: `def build_map(images, poses, K):            # once per place
    tok = encoder(images)                    # [N, T, d]   patch tokens
    rays = plucker_rays(poses, K, grid=T)    # [N, T, 6]   where each token looked
    return compiler(tok, rays)               # [M, D]      the neural map, stored fp16

def localize(query, neural_map, K_q):        # per query
    q = encoder(query[None])                 # [1, T, d]
    xyz, conf = decoder(q, neural_map)       # [T, 3] scene coords, [T] confidence
    pose, stats = solve_pnp(xyz, conf, K_q)  # 4x4 camera-to-world or None
    return pose if pose is not None else FAILURE`,
      },
      fact:
        "FastForward fixes the number of mapping features N, so its decoder cost and GPU memory stay roughly constant as mapping images grow. Its heaviest outdoor setup, top-20 images and N = 3,000, predicts query coordinates in 0.4 seconds on a V100, including feature extraction.",
      trap:
        "Believing Vega is a bigger image-matching model that still keeps the images somewhere. Niantic says the images are not needed after compilation, and contrasts Vega with fast methods built on retrieval that keep the whole corpus in memory. A matcher over stored images is a different system whose map grows linearly with images.",
      deeper:
        "Three families differ in what the query consumes. Structure-based maps (SfM) store 3D points with descriptors and need triangulation that can take hours. Scene coordinate regression maps (ACE) store a small network trained per scene; FastForward's table lists ACE's map as 4 MB of weights and 5 minutes of training. Feed-forward methods (DUSt3R, MASt3R, FastForward) store images or features and run a transformer per query. Vega, as Niantic describes it, keeps the small footprint of the second family and the no-training speed of the third. The price is that one network must learn what a map should hold. Niantic says each Vega map stores only information unique to the location, while world knowledge, such as how grass changes at sunset or that objects have backs, lives in the model weights. That splits the parameter budget: place-specific facts go through a narrow map, general priors sit in the decoder. A rebuild would size the decoder for the priors and the map for what priors cannot supply. The hard design question is the bottleneck between them.",
      jots: ["Five boxes, two run at mapping time", "Map is the only place-specific input", "FastForward is the nearest public relative", "Every shape here is Inferred"],
      terms: [
        ["Neural map", "Compact learned code of a place that a model reads at query time."],
        ["Scene coordinate", "The 3D point, in the map frame, that a pixel sees."],
        ["PnP-RANSAC", "Pose from 2D-3D pairs, made robust by sampling minimal sets and counting inliers."],
      ],
      refs: ["e-vega-loc", "e-vega-intro", "e-ff", "e-ace"],
      check: {
        q: "In FastForward, what happens to decoder cost and GPU memory as you add more mapping images?",
        choices: [
          "They stay roughly constant because the feature budget N is fixed",
          "They grow with the square of the image count",
          "They fall because more images give better features",
        ],
        answer: 0,
        why: "FastForward samples a fixed N features from all mapping features, so the decoder sees the same number of map tokens whatever the image count. Extracting features from the mapping images still costs time unless they are cached.",
      },
      ask: [
        "Draw the Vega pipeline on the whiteboard and say which boxes are certain.",
        "Encoder, pose conditioning, map compiler, query decoder, solver, in that order, with shapes: patch tokens [N·T, d], rays [N·T, 6], map [M, D], coordinates and confidence per query pixel, then a 4×4 pose. Be explicit that Niantic states the behavior: the map is compiled once, images are discarded, queries take under 100 ms, failure is reported, the output is metric. The internal layout is my inference from FastForward, SACReg and Perceiver, not Vega's published design. The one step I would flag as the real research risk is the compiler: it must keep what the decoder needs at a few MB per street. I would first build the sampled-feature baseline, then replace it and plot accuracy against bytes.",
      ],
    },
    {
      id: "e-encoder",
      title: "The encoder turns each image into a few hundred patch tokens that a map can be built from",
      concept: "ViT patch tokens",
      definition:
        "A **vision transformer (ViT)** cuts an image into square patches, flattens each, projects it to a vector of width d, adds position information and runs transformer blocks. A 512×384 image with patch size 16 gives (512/16) × (384/16) = 32 × 24 = 768 **patch tokens**. Self-attention cost grows with the square of the token count, so doubling an image's side length quadruples tokens and multiplies attention cost by about 16. Two choices matter for localization. The first is initialization. **DINOv2** and **DINOv3** are self-supervised ViTs. DINOv3 adds a method called Gram anchoring that stops dense patch features from degrading in long training, which matters because a localizer reads patch features, not only a global descriptor. Geometry-aware weights such as DUSt3R's are another start, and FastForward uses them. The second is resolution and aspect ratio. Phone photos are 4:3, video is 16:9, historic prints are anything. A ViT accepts any sequence length, but pretrained position embeddings must be adapted, and every crop or resize changes the intrinsics K, so K must be updated with the image.",
      why:
        "The encoder is the only part that touches every mapping image, so it sets mapping throughput. Niantic's district figure, 500,000 images in under 5 minutes, is at least 1,667 images per second, so the encoder cannot be enormous. It also bounds what the map can contain: if patch features lose a texture, no later module brings it back.",
      example:
        "Illustrative cost check. A ViT-L has about 300 million parameters, so its linear layers cost roughly 2 × 300M × 768 ≈ 4.6 × 10^11 FLOPs per 768-token image, ignoring attention. At 1,667 images per second that is about 7.7 × 10^14 FLOPs per second, roughly 770 TFLOP/s sustained, which already keeps several GPUs busy for the encoder alone. A 7-billion-parameter encoder would cost about 23 times more. A rebuild at Niantic's stated speed would therefore favor a ViT-B or ViT-L class encoder, distillation, or fewer tokens per image.",
      vega: [
        ["Niantic says", "Vega is trained on hundreds of millions of geolocated images and builds a place's neural map in seconds. Niantic does not say which image encoder it uses."],
        ["Published research", "FastForward tokenizes images with a ViT at patch size 16 and width 1,024, initialized from DUSt3R and frozen. Only its decoder and heads are trained."],
        ["Inferred", "A rebuild would start from a self-supervised or geometry-pretrained ViT and likely unfreeze it late at a low learning rate, because frozen features cannot adapt to cues that identify a place. Whether Vega does this is unknown."],
      ],
      insider:
        "Bucket images by aspect ratio so batches need no padding. Train at a long side of 512 and test at 512 and 768 to see the resolution trade. Record K after every crop and resize, and unit-test it by projecting a known 3D point. Use bf16 and fused attention. Check the encoder alone first with a simple probe, such as feature matching between two views of one place, before joint training. When unfreezing, give the encoder a learning rate about ten times lower than the decoder and watch for dense feature degradation. Measure images per second per GPU, since it feeds the mapping budget directly.",
      fact:
        "DINOv3 trains a 7-billion-parameter ViT and adds Gram anchoring to keep dense feature maps from degrading in long training. Its authors report that the ViT-L distilled from it reaches performance close to the 7B teacher on many tasks.",
      trap:
        "Assuming a bigger encoder means better localization. Past some size the encoder is the mapping bottleneck: tokens times images times layers. For a map built in seconds the question is features per FLOP, and whether features survive night, season and viewpoint change, not classification accuracy.",
      deeper:
        "Token counts set both cost and spatial precision. At patch size 16, a 256×192 image gives 192 tokens, 512×384 gives 768, and 1024×768 gives 3,072. Attention over those grows 16 times per doubling, which is why FastForward trains at DUSt3R's 512 resolution and then keeps its map budget fixed. One patch token spans 16 pixels, so coordinates are per patch unless a dense head such as DPT upsamples them. Many tokens are redundant: FastForward notes that similar image areas add little new information, and it simply samples a subset at random. A learned compiler can do better than random sampling. Resolution also interacts with level of detail: a coarse map can be compiled from low-resolution tokens or from fewer of them. Distortion and unknown intrinsics push work into the encoder or a calibration head, which Chapter 7 covers for historic photos. Finally, ViT position embeddings are tied to the training grid. The ViT paper keeps patch size fixed at higher resolution, which lengthens the sequence and makes pretrained position embeddings less meaningful, so interpolation or rotary-style relative positions are needed for mixed aspect ratios.",
      jots: ["Tokens = H·W / patch²", "Attention cost grows with tokens squared", "Encoder sets mapping throughput", "Update K on every crop"],
      terms: [
        ["Patch token", "Vector summarizing one square patch of an image."],
        ["DINOv3", "Self-supervised ViT family trained with Gram anchoring for dense features."],
        ["Gram anchoring", "Training term that keeps dense patch features from degrading."],
      ],
      refs: ["e-vit", "e-dinov2", "e-dinov3", "e-ff", "e-dust3r", "e-vega-loc"],
      check: {
        q: "A 1024×768 image at patch size 16 gives how many patch tokens?",
        choices: ["3,072", "6,144", "768"],
        answer: 0,
        why: "1024/16 = 64 and 768/16 = 48, and 64 × 48 = 3,072. That is four times the tokens of a 512×384 image and about 16 times the self-attention cost.",
      },
      ask: [
        "Which encoder would you start with for a Vega-like system, and why?",
        "A ViT-B or ViT-L class model with patch 16, initialized from a self-supervised or geometry-pretrained checkpoint such as DINOv3 or DUSt3R, because both give dense patch features and the mapping path runs on every image. Use Niantic's stated 500,000 images in under 5 minutes, at least 1,667 images per second, to bound size: a ViT-L at 768 tokens already needs about 770 TFLOP/s, so a 7B encoder is out. Start frozen, as FastForward does, then unfreeze late at a low rate. Check feature quality with a matching probe before joint training, and keep K consistent through every crop. All of this is my inference, since Niantic has not named the encoder.",
      ],
    },
    {
      id: "e-pose-conditioning",
      title: "Known poses enter as a ray per patch, so every token carries where it was seen from",
      concept: "Plücker ray embeddings",
      definition:
        "A patch token says what a region looks like, not where it points. **Pose conditioning** adds that. The standard trick is a **ray embedding**: for each patch center pixel, use the intrinsics K and camera rotation to compute the ray direction d, then encode origin and direction. **Plücker coordinates** do this with a six-vector (d, m), where m = p × d for any point p on the ray. Sliding p along the ray leaves m unchanged, so each ray has exactly one code. Light Field Networks use Plücker coordinates to parameterize 360-degree light fields. Cameras as Rays (RayDiffusion) represents a camera as a bundle of Plücker rays, one per image patch. FastForward encodes each mapping token's camera origin and ray direction with Fourier features, projects them with an MLP to width d, and adds them to the token. It first normalizes the scene: one mapping pose becomes the origin and the largest translation is scaled to 1. A **camera token** is another option, one learned token per image; VGGT appends camera tokens so the network can predict cameras. **Unposed mode** drops the ray embedding, so the model must infer relative poses itself.",
      why:
        "Without ray conditioning a compiler cannot place anything in space, and metric output depends on the mapping poses supplying scale. Per-token rays give the compiler the geometry it needs to build spatial structure instead of an appearance bag. Niantic also says Vega works both with and without mapping poses, so a rebuild needs both modes.",
      example:
        "Worked example. A camera sits at p = (2, 0, 1.5) m and a patch looks along d = (0, 1, 0). Then m = p × d = (0·0 − 1.5·1, 1.5·0 − 2·0, 2·1 − 0·0) = (−1.5, 0, 2), so the Plücker vector is (0, 1, 0, −1.5, 0, 2). Move p along the ray to (2, 5, 1.5) and m is still (−1.5, 0, 2). With 8 Fourier frequencies, the 6 values become 6 × 2 × 8 = 96 sine and cosine terms plus the 6 raw values, 102 inputs. An MLP maps them to the token width, for example 1,024, and the result is added to the patch token.",
      vega: [
        ["Niantic says", "Mapping can start from images with known poses, which a scanning device or structure-from-motion software may supply, or without poses. In the unposed case the map is still built in seconds and hundreds or thousands of images are registered in well under a minute. Vega also estimates intrinsics when missing."],
        ["Published research", "FastForward adds a Fourier-encoded ray embedding to each mapping token and normalizes scene scale. RayDiffusion and Light Field Networks use Plücker rays. VGGT predicts cameras from camera tokens."],
        ["Inferred", "One model most plausibly handles both modes by randomly dropping pose inputs in training: with poses, rays condition the tokens; without, a camera head predicts them as in VGGT. Niantic has not said how Vega does it."],
      ],
      insider:
        "Frame conventions cause more bugs than any attention detail. Write a unit test that unprojects a pixel with a known depth, transforms it, and reprojects it, and a second test that confirms the Plücker moment does not change when the origin slides along the ray. Re-center every place in a local frame before encoding, since global coordinates lose precision. Inject small pose noise in training, a few centimeters, so the model tolerates drift from the visual-inertial odometry that produces most real mapping poses. Train with pose dropout so unposed mode is not an afterthought. Evaluate posed and unposed maps of the same place side by side.",
      code: {
        lang: "python",
        text: `def plucker_rays(K, R_wc, c, H, W, stride=16):
    """K: [3,3] intrinsics, R_wc: [3,3] camera-to-world rotation, c: [3] camera center."""
    v, u = torch.meshgrid(torch.arange(stride // 2, H, stride),
                          torch.arange(stride // 2, W, stride), indexing="ij")
    pix = torch.stack([u, v, torch.ones_like(u)], -1).float()   # [h, w, 3] patch centers
    d = pix @ (R_wc @ torch.linalg.inv(K)).T                    # ray directions in world frame
    d = d / d.norm(dim=-1, keepdim=True)
    m = torch.cross(c.expand_as(d), d, dim=-1)                  # moment: same along the whole ray
    return torch.cat([d, m], -1).reshape(-1, 6)                 # [h*w, 6] -> Fourier -> MLP -> d`,
      },
      fact:
        "In FastForward's appendix, removing scene scale normalization drops its 10 cm, 10 degree accuracy on Cambridge Landmarks from 26.7 percent to 1.8 percent, because the large outdoor scenes have scale ranges the model did not see in training.",
      trap:
        "Thinking that a ray embedding hands the model the answer. It tells each token where its camera looked, not what lies along the ray. The model must still work out depth and scene structure from appearance across views, which is why the learned compiler and decoder are needed at all.",
      deeper:
        "Plücker coordinates are redundant: six numbers for a four-dimensional space of lines, but Light Field Networks argue they represent all oriented rays without singular directions, and they suit scenes with no bound. Their invariance to the origin along the ray is useful here, since two cameras looking down the same line give identical codes. The cost is that position along the ray is lost, which is fine because depth is exactly what is unknown. FastForward uses origin plus direction instead, which keeps camera position explicit. Fourier encoding needs a sensible scale: frequencies tuned for a normalized scene saturate in a kilometer-wide area, which is what the scale normalization above repairs. Geolocated data adds a trap. Earth-centered coordinates are around 6.4 million meters from the origin, so encode poses in a local east-north-up frame per place, with gravity along an axis. Per-patch rays cost N·T × 6 inputs; per-image camera tokens cost N, far fewer, but give the compiler less to anchor spatial structure on. Unposed mode shifts the burden to the network: it must predict poses for registration, so the training set needs poses as targets, not only as inputs.",
      jots: ["Ray per patch, not per image", "Plücker moment is origin-invariant", "Normalize scale and re-center frames", "Unposed mode needs pose dropout"],
      terms: [
        ["Plücker coordinates", "Six-number code (d, p×d) for an oriented ray."],
        ["Ray embedding", "Per-token encoding of camera origin and ray direction."],
        ["Camera token", "One learned token per image that carries or predicts its camera."],
      ],
      refs: ["e-lfn", "e-raydiff", "e-ff", "e-vggt", "e-vega-loc"],
      check: {
        q: "A ray passes through p = (2, 0, 1.5) with direction (0, 1, 0). What is its Plücker moment m = p × d?",
        choices: ["(−1.5, 0, 2)", "(0, 1, 0)", "(2, 0, 1.5)"],
        answer: 0,
        why: "The cross product is (py·dz − pz·dy, pz·dx − px·dz, px·dy − py·dx) = (0 − 1.5, 0 − 0, 2 − 0) = (−1.5, 0, 2). Any other point on the ray gives the same m.",
      },
      ask: [
        "How would you tell the model where the mapping images were taken?",
        "Compute a ray for each patch center from K and the camera rotation, encode it as a Plücker six-vector or origin plus direction, expand with Fourier features, project with an MLP and add it to the patch token, as FastForward does with its ray embedding. Normalize the scene first: one pose to the origin, translations scaled to 1, then multiply outputs by the scale to recover meters. Use a local gravity-aligned frame. For unposed maps, train with pose dropout and add a camera head that predicts poses from camera tokens, as VGGT does. Niantic says Vega supports both modes, but how it does so is unpublished, so I would present this as one plausible design.",
      ],
    },
    {
      id: "e-map-compiler",
      title: "A fixed set of latent tokens cross-attends to all mapping tokens, and that set is the map",
      concept: "Set-to-latent map compiler",
      predict: {
        q: "A map has 4,096 tokens of width 512, stored in fp16. About how large is it?",
        choices: ["4.2 MB", "42 MB", "420 KB"],
        answer: 0,
        why: "4,096 × 512 values is 2,097,152 values, and fp16 uses 2 bytes each, so 4,194,304 bytes, about 4.2 MB. In int8 it would be about 2.1 MB.",
      },
      definition:
        "A **map compiler** turns a variable-size set of mapping tokens, N images times T tokens each, possibly millions, into a fixed set of **map tokens**, M × D. The Perceiver recipe does it with **latent tokens**: M vectors act as queries, the mapping tokens are keys and values, and **cross-attention** lets each latent pull in what it needs. A few latent self-attention blocks then mix them. Cross-attention costs about 4·M·L·d FLOPs for L = N·T input tokens, linear in images, against 4·L²·d for full self-attention. Perceiver IO adds output queries, which the decoder lesson reuses. **Map size** is a budget: bytes = M × D × bytes per value. **Spatial anchoring** gives each latent a 3D location, for example a cell on a grid, so it only attends to tokens whose rays pass nearby and a query can tell where a latent lives. **Level of detail (LOD)** keeps M fixed while enlarging the area per token, which relaxes precision. The lab below lets you move all these dials.",
      why:
        "This box is where Niantic's headline claims live: seconds to build, a few megabytes per street, images discarded, same storage at different area sizes. If you can state the budget equation and the cost of attention, you can answer how big the map is and how mapping time scales, with numbers.",
      example:
        "Illustrative. A street of 200 m × 20 m is 4,000 m². M = 4,096 tokens of width 512 in fp16 is 4.19 MB, or 2.10 MB in int8, about one token per square meter, so one token covers a cell roughly 1 m on a side. The same bytes at a 4 m cell cover 16 times the area, 65,536 m². Niantic's 100,000 m² district at a 1 m cell would need about 100,000 tokens, 102 MB in fp16 at width 512; at a 4 m cell it needs 6,250 tokens, 6.4 MB. Niantic published the district build time, not a district map size.",
      vega: [
        ["Niantic says", "Everything Vega knows about a place is in the neural map. An entire street takes a few megabytes. Maps of the same storage size can cover areas of different size by relaxing precision. Vega decided for itself what to store; it was not forced to resemble a point cloud."],
        ["Niantic says", "In Niantic's embedded chart over 21 internal test scenes, coarse-to-fine localization with Vega's own coarse map reached 95.3 percent success, against 88.9 percent when MegaLoc retrieval chose the fine map area."],
        ["Published research", "The Perceiver uses cross-attention from a small latent array to cut attention cost from quadratic to linear in input size. ACE's map is 4 MB of network weights per scene; SACReg compresses a database image from 3.7 MB to 115 kB with product quantization."],
        ["Inferred", "A rebuild would likely use learned latents with 3D anchors and nested token budgets for LOD. Whether Vega's map is a token set, network weights, a grid or something else is unpublished."],
      ],
      insider:
        "Pick M by a byte budget, not by accuracy, then plot accuracy against bytes as an ablation. Train with random M, random area and random image counts, down to a single image, so one model serves every budget. Add quantization-aware training for int8 maps. For large areas, tile: each tile has its own latents and attends only to images whose frusta overlap it, using the known poses to gate the attention, which keeps build time linear in area. Test determinism: the same images in a different order should give a near-identical map. Measure bytes per square meter, build seconds per 1,000 images, and accuracy against retrieval at equal bytes.",
      code: {
        lang: "python",
        text: `class MapCompiler(nn.Module):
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
        return z.half()                                           # [B, M, D] -> the neural map`,
      },
      fact:
        "Perceiver authors note that ImageNet images at 224 resolution have 50,176 pixels, while the latent array is a small hyperparameter. Cross-attention into it reduces attention cost from quadratic to linear in the input size.",
      trap:
        "Thinking a fixed token budget means a fixed area. The budget is bytes, and area per token is a dial: the same bytes covering 16 times the area means a four times coarser cell, which is the level-of-detail trade Niantic describes. Also, a few megabytes per street is not a per-square-meter figure until someone fixes the street size.",
      deeper:
        "Scale the costs for 1,000 images of 768 tokens at width 1,024, so L = 768,000. Full self-attention costs 4·L²·d ≈ 2.4 × 10^15 FLOPs per layer, and a naive score matrix would hold 5.9 × 10^11 entries, over a terabyte in fp16 per head. Cross-attention from M = 4,096 latents costs 4·M·L·d ≈ 1.3 × 10^13, about 187 times less, and its score matrix is 4,096 × 768,000. That is why compiling through latents is the only plausible way to ingest thousands of images in seconds. The cost of the latent route is information: M latents compete for L tokens, so accuracy at a given byte budget depends on what each latent learns to store. Alternatives are FastForward's random sampling, which needs no learning but keeps raw features; ACE's network weights, which need training per scene; hash grids; and Gaussian splats, which suit rendering but are large. Incremental updates are a design choice: a new image could be added by one more cross-attention pass into the existing latents, which is cheap but order-dependent, or by re-running the compile. Maps are also tied to the model version that wrote them, which Chapter 7's update lesson returns to.",
      jots: ["Map bytes = M × D × bytes", "Cross-attention is linear in images", "Same bytes, bigger area, coarser cell", "Few MB per street is Niantic's marker"],
      terms: [
        ["Latent tokens", "Learned queries that gather information from many inputs."],
        ["Spatial anchoring", "Giving each map token a 3D location so queries can find it."],
        ["Level of detail (LOD)", "Coarser maps that cover more area at the same size."],
      ],
      refs: ["e-perceiver", "e-perceiverio", "e-ace", "e-sacreg", "e-ff", "e-vega-loc", "e-vega-intro", "e-vega-charts"],
      check: {
        q: "You double the cell side of a map at a fixed token count. What happens to the area it covers?",
        choices: ["It quadruples", "It doubles", "It stays the same"],
        answer: 0,
        why: "Each token covers a cell of side s, so M tokens cover M·s² of ground. Doubling s multiplies the area by four, at the same bytes and with coarser precision.",
      },
      ask: [
        "How would you compress thousands of images into a few-megabyte map?",
        "Encode every image to patch tokens with ray embeddings, then run a Perceiver-style compiler: M learned latent tokens cross-attend to all N·T tokens, with latent self-attention in between. Cost is linear in images, 4·M·L·d, instead of quadratic. Size is M × D × bytes: 4,096 × 512 × 2 is 4.2 MB. Give latents 3D anchors, tile large areas, and train with random M, areas and image counts so one model also supports level of detail. Quantize to int8 for half the size. Plot accuracy against bytes to choose M. Niantic says the map is compiled once and images are discarded, but the compiler design is my inference, labeled as such.",
      ],
    },
    {
      id: "e-query-decoder",
      title: "The decoder predicts a scene coordinate for every pixel, and geometry finds the pose",
      concept: "Scene coordinate decoding",
      definition:
        "A **query decoder** takes the query image's patch tokens and the map and outputs, for each pixel or patch, a **scene coordinate** X in 3D, the point in the map frame that this pixel sees, plus a **confidence** C. This is **scene coordinate regression (SCR)** as in DSAC and ACE, with one change: the scene lives in the map input, not in the network weights. SACReg and FastForward show the pattern in public. SACReg takes database images with sparse 2D-3D annotations plus a query, uses cross-attention to predict a dense 3D coordinate map and a confidence, and fuses predictions across database images by confidence. FastForward runs self- and cross-attention between query features and the map features and uses a DPT head for coordinates. The alternative is **direct pose regression**, which outputs a pose without correspondences. Correspondences generalize better: each pixel is a local vote, outliers can be filtered by RANSAC, confidence is per pixel, and the network learns appearance to position rather than memorizing a global answer. The Perceiver IO idea of output queries also suggests a second use: query with virtual rays or 3D points to decode a point cloud from the map.",
      why:
        "The decoder is where the map is read, so it decides what the map must contain. It also produces the evidence the solver uses to say no. Niantic reports failures, outputs metric poses and can show the map as a point cloud, and all three are natural with explicit coordinates and confidences.",
      example:
        "Illustrative cost for one query: T_q = 768 tokens, M = 4,096 map tokens, width 1,024, 12 decoder layers. Cross-attention scores are 768 × 4,096 ≈ 3.1 million per head per layer. Cross-attention FLOPs are about 4·768·4096·1024 ≈ 1.3 × 10^10 per layer, self-attention about 2.4 × 10^9, MLP and projections about 10^10. Over 12 layers that is roughly 3 × 10^11 FLOPs, a few milliseconds on a modern GPU at partial use. Real latency is dominated by memory movement, the encoder and the solver. For scale, FastForward reports 0.4 seconds on a V100 in its heaviest outdoor setup, which includes extracting features from 20 mapping images.",
      vega: [
        ["Niantic says", "Vega's outputs are metric: it estimates the relative position of map and query in meters. When it cannot determine the query position it reports a localization failure. It can decode the neural map into a 3D point cloud on request."],
        ["Published research", "SACReg and FastForward predict dense 3D coordinates and confidence from a query plus map information using cross-attention. DUSt3R-style confidence loss trains the confidence output."],
        ["Inferred", "A scene coordinate head with a solver is the most plausible query path, since it gives per-pixel evidence for failure reports. A point-cloud decode is probably a second head or query type on the same map. Direct pose regression is possible but would be a surprise."],
      ],
      insider:
        "Debug by visualization. Render the predicted coordinates as a colored point cloud, reproject them into the query image, and color pixels by confidence. Sky, glass and moving objects should be low confidence. Initialize from a DUSt3R or MASt3R-style checkpoint if one is available. Supervise the map-side tokens with an auxiliary coordinate head as FastForward does. Cache each decoder layer's map keys and values after loading a map so a query only pays for its own tokens. Log coordinate error by distance and by place type, and keep a gallery of the worst queries for each release.",
      code: {
        lang: "python",
        text: `class QueryDecoder(nn.Module):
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
        return xyz, conf`,
      },
      fact:
        "SACReg trains from CroCo pretrained weights, predicts a dense 3D coordinate map and confidence by cross-attention, and fuses per-image predictions by confidence. It also shows that database images with 2D-3D annotations compress from 3.7 MB to 115 kB per image with product quantization.",
      trap:
        "Believing a direct pose head would be simpler and just as good. Absolute pose regression behaves like image retrieval, generalizes poorly to new places, and gives no inliers to check. Coordinates plus a solver cost a little more code, but they give geometry you can test and a natural place to say no.",
      deeper:
        "FastForward trains with the DUSt3R confidence loss: the sum over pixels of C·ℓ minus α·log C, where ℓ is the Euclidean distance to the ground-truth coordinate. A network can lower the loss on hard pixels by lowering C, but pays a log penalty, so confidence becomes an uncertainty estimate. Chapter 6 covers calibration. FastForward also lets the map features attend back to the query, so each query changes the map representation in a single pass. A compiled, stored map suggests a one-way read instead, which allows caching the map's keys and values per layer. For a 4,096-token, width-512 map and 12 layers, cached keys and values hold 2 × 4,096 × 512 × 2 bytes × 12 ≈ 100 MB on the GPU, though the map on disk is 4.2 MB. A pointmap decoder as in DUSt3R can output metrically consistent coordinates for query images. Repeated structure and symmetry give two valid answers; a single regression head averages them to nonsense, so a rebuild should watch for low confidence, mixture outputs, or retrieval cues as disambiguators. Dense output at patch granularity is also a precision floor, and sub-patch refinement is a late optimization.",
      jots: ["Per-pixel coordinate plus confidence", "Scene lives in the map input", "Direct pose heads behave like retrieval", "Cache map keys and values"],
      terms: [
        ["Scene coordinate regression", "Predicting a pixel's 3D point in the map frame."],
        ["Confidence", "Per-pixel score for how much to trust a coordinate."],
        ["Direct pose regression", "Output a pose without correspondences or a solver."],
      ],
      refs: ["e-sacreg", "e-ff", "e-dust3r", "e-mast3r", "e-perceiverio", "e-dsac", "e-ace", "e-vega-loc"],
      check: {
        q: "Why do correspondences plus a solver usually generalize better than a direct pose head?",
        choices: [
          "Each pixel gives a local, checkable vote, and RANSAC can reject outliers",
          "A direct pose head cannot be trained on posed images",
          "Correspondences make the network smaller",
        ],
        answer: 0,
        why: "Pixel-level coordinates are local and consistent with geometry, so a solver can discard bad ones and report inliers. A direct head must produce one global answer that behaves like retrieval.",
      },
      ask: [
        "Why predict scene coordinates instead of a pose directly?",
        "Scene coordinates are local, so each pixel carries independent evidence. A RANSAC solver can discard outliers such as sky and moving objects, and the inlier count and spread give a principled failure signal. Direct pose regression behaves like image retrieval, generalizes poorly, and hides its uncertainty. I would use cross-attention from query tokens into the map, a DPT-style head for dense coordinates and a confidence trained with the DUSt3R loss, supervising map-side tokens as FastForward does. The same decoder can be queried with virtual rays to decode a point cloud, as Perceiver IO suggests. Niantic says Vega reports failures and can decode points, which fits this, but the exact head is my inference.",
      ],
    },
    {
      id: "e-pose-solver",
      title: "A weighted PnP-RANSAC turns coordinates into a pose, and the same evidence decides when to abstain",
      concept: "Robust pose solver",
      definition:
        "**PnP** (Perspective-n-Point) finds the camera pose from n pairs of 2D pixels and 3D points. Three pairs give a few candidate poses; a fourth picks the right one. **RANSAC** samples minimal sets, builds a pose from each, counts **inliers** whose reprojection error is under τ pixels, keeps the best, then refines with Levenberg-Marquardt on the inliers. **Weighted** means the confidence from the decoder selects and weighs pairs: drop pixels below a threshold, cap the count, and minimize the sum of w_i·ρ(reprojection error) with a robust kernel ρ. FastForward filters by confidence, caps at 5,000 correspondences, and its PnP-RANSAC takes about 0.1 seconds. **DSAC** made hypothesis selection differentiable by sampling hypotheses with a probability; it matters for training through the solver, not for inference. **Intrinsics**: when K is unknown, search focal length or predict ray directions. **Metric scale** comes from metric mapping poses; a single-image map must infer it, and several query frames with known distances help. **Abstention** returns failure when the evidence is weak: few inliers, a low inlier ratio, poor spatial spread or low confidence mass.",
      why:
        "The solver is the last line of defense, and a wrong pose delivered with confidence is worse than no pose. Niantic stresses that Vega reports a failure when it cannot determine the pose. A rebuild needs an explicit rule for when to say no, and it must be calibrated, not hopeful.",
      example:
        "Illustrative. After confidence filtering, 5,000 correspondences remain. With 4-point samples and inlier ratio w, RANSAC needs k = ln(1 − 0.99) / ln(1 − w⁴) samples for 99 percent confidence. At w = 0.38 that is about 219; 256 hypotheses suffice. At w = 0.10 it is about 46,000, which is not worth running. A correct query ends with 1,900 inliers, 38 percent, spread across the image: accept. A wrong-place query ends with 120 inliers, 2.4 percent, in one corner: abstain. A camera with width 1,000 px and focal length 800 px has horizontal FoV 2·atan(500/800) ≈ 64 degrees.",
      vega: [
        ["Niantic says", "In the rare cases where Vega cannot determine the query position, it reports a localization failure. Outputs are metric. Several query images with known distances improve the scale estimate. Vega estimates intrinsics when missing and reports an estimated horizontal field of view for historic photos."],
        ["Published research", "FastForward uses PnP-RANSAC on confident predicted coordinates, capped at 5,000 correspondences. DSAC introduced a differentiable, probabilistic hypothesis selection for training scene coordinate regression."],
        ["Inferred", "The abstain decision most plausibly combines geometric statistics (inlier count, ratio, spread) with the model's own confidence, possibly through a learned head trained on wrong-place queries. Niantic has not published its rule or failure rate."],
      ],
      insider:
        "Use an existing solver library such as PoseLib or OpenCV, with a fixed seed so failures reproduce. Return diagnostics with every pose: inlier count, ratio, spatial spread, mean confidence, final reprojection error. If latency matters, batch hypotheses on the GPU. With a gravity direction known, a four-degree-of-freedom solver is faster and more stable. Calibrate the abstain threshold on held-out places, including wrong-place and out-of-map queries, never on training places. Measure precision of accepted poses against the abstain rate at several thresholds, plus the false-accept rate on out-of-map queries.",
      code: {
        lang: "python",
        text: `def localize(xyz, conf, pix, K, tau=1.5, max_pts=5000, thresh_px=3.0,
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
    return pose_from_rt(rvec, tvec), stats`,
      },
      trap:
        "Thinking RANSAC will rescue a bad network, so the inlier count alone proves the pose is right. RANSAC only finds the largest consistent set. Repeated facades or symmetric buildings can produce a large, consistent and wrong set, so a safe rule needs independent signals such as spread, confidence and consistency with a coarse location.",
      deeper:
        "Unknown intrinsics have three standard answers. Search a grid of focal lengths, for example horizontal FoV from 30 to 120 degrees, run RANSAC on each and keep the best inlier count; refine focal length in the final LM step. Predict per-pixel ray directions instead of using K, which also absorbs distortion. Or use a minimal solver that estimates pose and focal together. The reported horizontal FoV is then 2·atan(W / 2f). Metric scale follows from where the coordinates come from. If mapping poses are metric, as with visual-inertial odometry or LiDAR, coordinates come out in meters; FastForward normalizes the scene and multiplies the predicted coordinates back by the scene scale s. A single-image map has no scale, so the model must guess from cues such as typical object sizes, and a multi-frame query with known inter-frame distances can use a generalized PnP over the rig to fix it. DSAC's insight is training-time: sample hypotheses by their score, so the expected pose loss is differentiable. At inference plain RANSAC suffices. The abstain rule trades coverage for precision: a stricter rule raises accepted-pose accuracy and the abstain rate together, so Chapter 8's calibration lab shows the curve.",
      jots: ["Filter, cap, RANSAC, refine", "Abstain on weak evidence, not on error", "Inliers alone are not a safety proof", "Focal search recovers unknown FoV"],
      terms: [
        ["PnP", "Camera pose from known 3D points and their 2D projections."],
        ["Inlier", "A correspondence whose reprojection error is under the threshold."],
        ["Abstention", "Returning failure instead of a low-trust pose."],
      ],
      refs: ["e-ff", "e-dsac", "e-vega-loc", "e-ace"],
      check: {
        q: "With 4-point samples and inlier ratio w = 0.10, why is RANSAC for 99 percent confidence impractical?",
        choices: [
          "It needs about 46,000 samples because w⁴ = 0.0001",
          "PnP needs 100 points at least",
          "RANSAC cannot run when the ratio is below 0.5",
        ],
        answer: 0,
        why: "The chance that a 4-point sample is all inliers is w⁴ = 10⁻⁴, so reaching 99 percent takes ln(0.01) / ln(1 − 10⁻⁴) ≈ 46,000 samples. A low ratio is a sign to abstain.",
      },
      ask: [
        "How does Vega say 'I do not know where this is'?",
        "I would run weighted PnP-RANSAC on confident coordinates and return diagnostics with every pose: inlier count, inlier ratio, spatial spread, mean confidence and final reprojection error. The rule abstains when evidence is weak, for example fewer than 40 inliers, a ratio under 0.1 or inliers bunched in one corner, with thresholds calibrated on held-out and wrong-place queries, not training scenes. A learned abstain head can add to it. Inlier count alone is not safe because repeated structure creates large wrong sets. Niantic says Vega reports a localization failure; its actual rule and failure rate are unpublished, so I would present mine as an inferred design and measure precision against abstain rate.",
      ],
    },
    {
      id: "e-moe",
      title: "A mixture of experts probably means task experts reading one shared map, and maybe sparse experts inside layers",
      concept: "Mixture of experts",
      definition:
        "In a **mixture of experts (MoE)**, a **router** chooses which **experts** process an input and combines their outputs. There are two senses. **Sparse token-level MoE**, as in Switch Transformer and Mixtral, replaces each layer's feed-forward block with several experts; a router picks the top k per token. Mixtral has 8 experts per layer, uses 2 per token, holds 47 billion parameters and activates 13 billion. Switch routes each token to 1 expert, sets expert capacity as tokens per batch divided by experts times a capacity factor, and adds a load-balancing loss so experts are used evenly. **Task-level modular MoE** is what Niantic's wording describes: learned sub-modules, each specialized for a spatial task, sharing one unified neural map. For Vega that could be a localization expert (decoder plus solver), a reconstruction expert that decodes Gaussian splats, a semantic expert that answers text queries, and an interface to language models. The map is the shared contract: every expert reads the same compiled tokens. Routing may be explicit, the caller names the task, rather than learned.",
      why:
        "One map for many jobs is the product argument: scan once, ask again. It also drives engineering choices: a stable map format, versioned experts, and a decision about whether sparse layers are worth their cost. Be ready to say which sense of MoE you mean and why.",
      example:
        "Illustrative. One 4.19 MB map feeds three consumers: a localizer that returns a pose, a splat decoder that returns Gaussians, and a semantic head that answers a query like fire extinguisher. With Mixtral's published split, 13B of 47B parameters are active, about 28 percent. Solving 2 × expert size + shared = 13B and 8 × expert size + shared = 47B gives experts of roughly 5.7B each and about 1.7B shared. A pose query in a modular design runs the encoder, the localizer and the solver, and leaves the splat and semantic experts idle in memory or off the device entirely.",
      vega: [
        ["Niantic says", "Vega works as a mixture of experts: learned sub-modules, each specialized for a spatial task. Niantic sees them sharing one unified memory of each place, a compact neural map that any spatial input can feed into, from phone video and drone surveys to LiDAR, satellite imagery and historic maps."],
        ["Niantic says", "Semantic answers come on demand from the neural map itself, so a place is scanned once and queried again as new questions arise. The reconstruction side builds Gaussian splats feed-forward."],
        ["Published research", "Switch Transformer routes each token to one expert with a capacity factor and a load-balancing loss. Mixtral uses top-2 of 8 experts per layer, with 47B total and 13B active parameters."],
        ["Inferred", "Niantic's wording most plausibly describes task-level experts around one map; sparse layers inside an expert may also exist. The post does not say, and the router, expert count and sizes are unpublished."],
      ],
      insider:
        "Define the map interface first: shape, dtype, coordinate frame, version tag. Then add experts as separate heads with their own losses. Train in stages: compile and localize first, freeze the map, then train splat and semantic heads as probes on the frozen map, then fine-tune jointly with loss weights tuned to avoid one task hurting localization. Re-run the localization benchmarks whenever an expert is added. Version everything: a map is readable only by the model that wrote it, so a model upgrade means a recompile or a converter. Ship experts separately so a phone can carry only the localizer.",
      fact:
        "Mixtral 8x7B has 8 feed-forward experts per layer and a router picks 2 per token. Each token sees 47 billion parameters but only 13 billion are active in inference, and it matches or beats Llama 2 70B on the authors' benchmarks.",
      trap:
        "Equating mixture of experts with an ensemble where a router picks one big model per input. Sparse MoE experts share attention and routing happens per token per layer. Niantic's usage is about tasks sharing a map. Neither means that Vega runs several complete localizers and votes.",
      deeper:
        "Sparse MoE routing has failure modes that task-level designs avoid. A router can collapse onto a few experts, so Switch adds an auxiliary load-balancing loss; capacity overflow drops tokens when too many pick one expert, so a capacity factor above 1.0 pads buffers at the cost of compute and communication; and experts spread across devices cause all-to-all traffic. A model with a large total and small active count trades memory for speed: every expert must be resident, so on-device deployment favors a modular system where only the localizer ships. For localization, a learned spatial routing is conceivable, for example experts for indoor, urban canyon and aerial views, but that is a different axis from Niantic's task experts and nothing public supports it. Cross-view localization, street images against aerial-only maps, is a distinct modality and plausibly an expert of its own. The strongest risk of a shared map is the bottleneck: the compiler must keep enough for every expert, and an expert added later may need information that was never stored, forcing a recompile from images. Niantic's claim that semantic queries come from the same map implies the map keeps more than pose cues. How much that costs in bytes is unknown, and the budget lab shows what the numbers could look like.",
      jots: ["Task experts share one map", "Sparse MoE routes tokens per layer", "Total versus active parameters differ", "Version the map with the model"],
      terms: [
        ["Router", "Gate that chooses which experts process an input."],
        ["Expert", "A sub-network specialized by training or by task."],
        ["Capacity factor", "Buffer multiplier on how many tokens an expert accepts."],
      ],
      refs: ["e-switch", "e-mixtral", "e-vega-intro", "e-vega-loc"],
      check: {
        q: "What is the main contract that lets several spatial experts work from one scan?",
        choices: [
          "A shared, versioned neural map that every expert reads",
          "A router that votes among full localizers",
          "Storing the mapping images for each expert",
        ],
        answer: 0,
        why: "Niantic describes experts sharing one unified neural map. A stable map format lets each expert be trained, versioned and shipped on its own, with no stored images.",
      },
      ask: [
        "What does 'mixture of experts' mean for Vega, and how would you build it?",
        "Niantic says Vega is a mixture of experts, learned sub-modules each specialized for a spatial task, sharing one neural map. I would read that as task-level experts: a localizer, a splat reconstructor, a semantic head and a language interface, all reading the same compiled tokens. I would fix the map interface first, train the compiler and localizer, freeze the map, train other experts as probes, then fine-tune jointly while watching localization regress. Sparse token-level MoE as in Switch or Mixtral is a separate lever for scaling parameters at constant compute, and I would add it only if capacity limits show up. The post does not say which sense Vega uses, so I would ask.",
      ],
    },
  ],
  labs: [lab1, attentionLab],
  sources: {
    "e-vega-loc": ["Niantic Spatial · Vega for Localization (Dec 8 2026)", "States the compiled neural map, seconds-scale builds, under-100 ms queries, level-of-detail maps, metric single-image output and failure reporting.", "https://www.nianticspatial.com/blog/vega-localization"],
    "e-vega-charts": ["Niantic Vega localization post, embedded charts (draft)", "Contains the coarse-to-fine LOD chart: 95.3 percent success for Vega against 88.9 percent for MegaLoc retrieval plus Vega on 21 internal test scenes.", "https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html"],
    "e-vega-intro": ["Niantic Spatial · Introducing Vega (Dec 8 2026)", "States the mixture-of-experts framing, the shared neural map, and a street in a few megabytes.", "https://www.nianticspatial.com/blog/vega"],
    "e-ff": ["Barroso-Laguna et al. · A Scene is Worth a Thousand Features (FastForward), ICLR 2026", "Shows a ViT encoder, ray embeddings, cross-attention to a fixed feature budget, coordinate and confidence heads, and PnP-RANSAC with timings.", "https://arxiv.org/abs/2510.00978"],
    "e-ace": ["Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), CVPR 2023", "Frozen backbone plus per-scene head trained in minutes; the conceptual ancestor Niantic names.", "https://arxiv.org/abs/2305.14059"],
    "e-sacreg": ["Revaud et al. · SACReg: Scene-Agnostic Coordinate Regression for Visual Localization (Naver Labs Europe, 2023)", "A query image cross-attends to a database image with sparse 2D-3D annotations and predicts dense coordinates plus confidence; product quantization cuts storage from 3.7 MB to 115 kB per image.", "https://arxiv.org/abs/2307.11702"],
    "e-vit": ["Dosovitskiy et al. · An Image is Worth 16x16 Words", "Defines patch tokenization, sequence length and the position-embedding issue at higher resolution.", "https://arxiv.org/abs/2010.11929"],
    "e-dinov2": ["Oquab et al. · DINOv2: Learning Robust Visual Features without Supervision", "Self-supervised ViT features trained on a curated corpus of 142M images.", "https://arxiv.org/abs/2304.07193"],
    "e-dinov3": ["Siméoni et al. · DINOv3", "Introduces Gram anchoring and a 7B-parameter ViT with strong dense features.", "https://arxiv.org/abs/2508.10104"],
    "e-perceiver": ["Jaegle et al. · Perceiver: General Perception with Iterative Attention", "Cross-attention from a small latent array makes attention linear in the input size.", "https://arxiv.org/abs/2103.03206"],
    "e-perceiverio": ["Jaegle et al. · Perceiver IO: A General Architecture for Structured Inputs & Outputs", "Decodes arbitrary outputs by attending from output queries to the latent array.", "https://arxiv.org/abs/2107.14795"],
    "e-raydiff": ["Zhang et al. · Cameras as Rays: Pose Estimation via Ray Diffusion", "Represents a camera as a bundle of Plücker rays tied to image patches.", "https://arxiv.org/abs/2402.14817"],
    "e-lfn": ["Sitzmann et al. · Light Field Networks", "Uses 6D Plücker coordinates to parameterize 360-degree light fields.", "https://arxiv.org/abs/2106.02634"],
    "e-vggt": ["Wang et al. · VGGT: Visual Geometry Grounded Transformer", "Feed-forward cameras, pointmaps and depth with camera tokens and alternating frame-wise and global attention.", "https://arxiv.org/abs/2503.11651"],
    "e-dust3r": ["Wang et al. · DUSt3R: Geometric 3D Vision Made Easy", "Pointmap regression with a confidence-weighted loss that FastForward adopts.", "https://arxiv.org/abs/2312.14132"],
    "e-mast3r": ["Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R", "Extends DUSt3R pointmaps to matching with 3D grounding.", "https://arxiv.org/abs/2406.09756"],
    "e-dsac": ["Brachmann et al. · DSAC: Differentiable RANSAC for Camera Localization", "Makes RANSAC hypothesis selection probabilistic and differentiable for end-to-end training.", "https://arxiv.org/abs/1611.05705"],
    "e-switch": ["Fedus, Zoph, Shazeer · Switch Transformers", "Top-1 expert routing, capacity factor and load-balancing loss for sparse models.", "https://arxiv.org/abs/2101.03961"],
    "e-mixtral": ["Jiang et al. · Mixtral of Experts", "Top-2 of 8 experts per layer, 47B total and 13B active parameters.", "https://arxiv.org/abs/2401.04088"],
  },
};
