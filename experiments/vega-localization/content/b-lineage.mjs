import lab1 from "../labs/b-lineage.mjs";

export default {
  id: "B",
  slug: "lineage",
  title: "Every idea Vega inherits: from point-cloud maps to a world model",
  topic: "Lineage",
  intro:
    "Vega did not appear from nowhere. This chapter walks the ideas it inherits in the order they arrived: classical structure-from-motion point-cloud maps, image retrieval, direct pose regression, scene coordinate regression and Niantic's own ACE line, feed-forward 3D models, scene-agnostic localizers such as FastForward, and finally Niantic's Large Geospatial Model plan. Each lesson says what the method stores as a map, what it costs to build, where it breaks, and what Niantic has or has not said about Vega's relation to it. It follows geometry because every method here is an answer to the pose problem from Chapter 1, and it precedes data because the later chapters assume you know what Vega replaces.",
  lessons: [
    {
      id: "b-sfm-maps",
      title: "Classical maps are sparse 3D point clouds built by matching local features: precise and readable, but slow to build and bulky to store",
      concept: "SfM point-cloud maps",
      definition:
        "**Structure from Motion (SfM)** recovers camera poses and a sparse 3D point cloud from overlapping images. The pipeline detects **local features** (keypoints with descriptors) in every image, matches them across pairs, verifies matches with epipolar geometry and RANSAC, then grows a model incrementally. Each new image is registered with PnP against points already triangulated, new points are triangulated, and **bundle adjustment** jointly refines all poses and points by minimizing reprojection error. COLMAP is the standard open-source implementation. Features moved from hand-crafted SIFT to learned **SuperPoint**, a fully convolutional network that finds keypoints and descriptors in one pass over a full-size image and was trained self-supervised with Homographic Adaptation. Matching moved to learned matchers: **LightGlue** predicts correspondences between two feature sets and runs faster on easy pairs. The **hloc** toolbox glues the pieces together: extract features, choose covisible pairs by retrieval, match, triangulate with COLMAP to build the reference map, then for each query retrieve, match and run PnP. The map is a set of 3D points with descriptors, often plus the images. A human can look at it.",
      why:
        "Vega's own announcement defines itself against this baseline, so you need to know exactly what it replaces. A rebuild would also likely lean on SfM for ground-truth poses when training and scoring a learned map, and would need to explain where a point-cloud map breaks: cost, size, and queries that share no visible points with the mapping images.",
      example:
        "The ACE paper tabulates what classical maps cost on 7-Scenes, using estimates it asks readers to treat with a grain of salt. The feature-matching group is listed at about 1.5 hours of mapping. Map sizes are about 200 MB for a SIFT-based method and about 2 GB for hLoc with SuperPoint and SuperGlue; on Cambridge Landmarks hLoc is listed at about 800 MB. ACE, the learned alternative, is listed at 5 minutes and 4 MB. Accuracy is not the problem: hLoc reaches 95.7 percent of 7-Scenes queries within 5 cm and 5 degrees against SfM ground truth. The costs are build time, bytes, and the need for shared visible points between map and query.",
      vega: [
        ["Niantic says", "Classical visual maps are sparse 3D point clouds, interpretable by humans to some extent but expensive to compute and bulky to store, and approaches built on them struggle when the viewpoint changes too much."],
        ["Niantic says", "Its earlier Visual Positioning System builds classical structure-from-motion maps and, alongside them, a neural map for each place (Large Geospatial Model post, 2024)."],
        ["Inferred", "A rebuild would likely still run SfM offline for ground-truth poses and as a comparison baseline, because a trusted pose source has to exist before any learned map can be trained or scored."],
      ],
      insider:
        "Do not match all pairs. Exhaustive matching grows as N(N-1)/2: 1,000 images give 499,500 pairs, and Niantic's half-million-image district would give about 125 billion. Teams pick pairs from capture order, GPS proximity, known poses or retrieval shortlists, as hloc's pair scripts do. Check every model with numbers: fraction of images registered, mean track length, mean reprojection error, triangulation angle. Repetitive facades and symmetric buildings can fold a model onto itself with a low reprojection error, so also compare against a GPS or VIO trajectory. Bundle adjustment memory is the usual wall at scale; split big sites into submaps and merge them.",
      fact: "COLMAP's own page shows a sparse model of central Rome built from 21,000 photos by its SfM pipeline.",
      trap:
        "Believing a better matcher fixes classical localization. Better features and matchers raise inlier counts when views overlap, but a point-cloud map can only localize a query that sees some of the same points. Stand behind a building that was mapped only from the front and nothing is co-visible, however good the matcher is.",
      deeper:
        "Three design choices set the cost. First, incremental versus global SfM: COLMAP's incremental pipeline repeats triangulation, registration and bundle adjustment, and its page also lists a global pipeline, GLOMAP. Second, what the map stores. A localization map needs 3D points and descriptors, not necessarily the images, which is why the ACE table's hLoc sizes run from hundreds of megabytes to gigabytes depending on what is kept. Third, which ground truth you trust. In the ACE paper 7-Scenes has two sets of reference poses. Against SfM poses hLoc scores 95.7 percent and ACE 97.1 percent at 5 cm and 5 degrees. Against poses from a depth-based SLAM system the same methods fall to 76.8 and 80.8 percent. A swing of 16 to 19 points from the choice of reference means agreement with SfM labels may partly reflect shared error rather than true accuracy. For a rebuild this matters twice: training labels and test labels carry the error budget of whatever produced them, and an SfM-based system will look best on SfM-labeled benchmarks. Chapter 3 covers pseudo ground truth and Chapter 8 covers how to read benchmark tables with this in mind.",
      jots: ["Features, matches, triangulation, bundle adjustment", "Map equals sparse points plus descriptors", "Cost: hours and hundreds of MB", "Fails without co-visible points"],
      terms: [
        ["Structure from Motion", "Recovering camera poses and sparse 3D points from overlapping images."],
        ["Bundle adjustment", "Joint refinement of poses and points that minimizes reprojection error."],
        ["Local feature", "A keypoint with a descriptor that can be matched between images."],
        ["hloc", "A toolbox for hierarchical localization: features, retrieval, matching, SfM and PnP."],
      ],
      refs: ["b-colmap", "b-superpoint", "b-lightglue", "b-hloc", "b-ace", "b-vega-loc", "b-lgm-blog"],
      check: {
        q: "Why can a better matcher not localize a query taken from behind a building that was mapped only from the front?",
        choices: [
          "Matchers only work on images from the same camera.",
          "A point-cloud map has no points visible from the new side, so there is nothing to match.",
          "Matchers cannot run on images larger than the mapping images.",
        ],
        answer: 1,
        why: "Localization with a point-cloud map needs 2D-3D correspondences. If the query sees none of the mapped points, no matcher can create them; the fix has to come from understanding of the scene, not sharper matching.",
      },
      ask: [
        "Walk me through how a classical visual localization map is built and what it costs.",
        "A strong answer lists the stages in order: feature extraction, pair selection (retrieval or covisibility, not all pairs), matching with geometric verification, incremental or global SfM with triangulation, bundle adjustment. It then gives costs: hours of mapping and hundreds of megabytes to gigabytes of storage in the ACE paper's estimates, versus 5 minutes and 4 MB for ACE. It names the failure that matters for Vega: queries from viewpoints with no co-visible points. It adds that SfM poses also serve as ground truth, with the caveat that benchmark scores depend on which reference poses are used.",
      ],
    },
    {
      id: "b-retrieval",
      title: "Retrieval shortlists mapping images with one global descriptor per image, then matching and PnP do the precise work",
      concept: "Global descriptors and retrieval",
      definition:
        "**Image retrieval**, also called visual place recognition, maps every image to one **global descriptor**, a single vector, so that images of the same place sit close together. Localization becomes a two-stage hierarchy: find the top-k mapping images by nearest-neighbor search, match local features only against those, and solve for pose. This coarse-to-fine design, known from HF-Net and hloc, avoids matching against the whole map. **NetVLAD** made the aggregation layer learnable and trained it on Street View images of the same places over time. **AnyLoc** showed that off-the-shelf self-supervised features with unsupervised aggregation work across urban, indoor, aerial and underwater scenes without retraining. **SALAD** recasts NetVLAD's soft assignment as optimal transport, with a dustbin that drops uninformative features, on a fine-tuned DINOv2 backbone. **MegaLoc** combines existing methods, training techniques and datasets into one model aimed at place recognition, landmark retrieval and visual localization alike. Retrieval answers fast, but it only finds images that look similar. It has no geometry, so it can return a wrong place that looks alike and miss a right place seen from far away.",
      why:
        "Retrieval is what Niantic compared Vega's coarse localization against, and it is the stage FastForward-style systems still depend on. It is also the clearest place to see the cost of keeping images: the corpus must stay available for every query. A rebuild needs retrieval both as a baseline to beat and as a possible fallback.",
      example:
        "hloc's README lists the retrieval depth used for each result: SuperPoint with SuperGlue uses NetVLAD top 50 on Aachen and top 40 on InLoc, while the cheaper nearest-neighbor matcher uses top 30 and top 20. The shortlist length k is a knob between recall and cost, since every extra mapping image is one more matching job per query. Memory is the other bill. Illustrative: 500,000 mapping images with a 1,024-dimension float16 global descriptor each need about 1 GB for descriptors alone (500,000 x 1,024 x 2 bytes), before storing a single image or local feature.",
      vega: [
        ["Niantic says", "The other fast mapping methods in its comparison are built on image retrieval: a shortlist is made on the fly from the complete corpus of mapping images, which must be kept in memory. Vega compiles a neural map once and the mapping images are no longer needed."],
        ["Niantic says", "In a coarse-to-fine test it compared Vega's coarse localization with MegaLoc and found Vega more likely to return a correct approximate position."],
        ["Inferred", "A rebuild would keep a MegaLoc-class retriever as a baseline for coarse localization and perhaps as a fallback where no neural map exists. Niantic does not say how Vega's coarse level is built."],
      ],
      insider:
        "Build the index once per map version: encode every mapping image in GPU batches, L2-normalize, store a float16 matrix, and search by brute-force matrix multiply up to a few million vectors, with an approximate index beyond that. Measure recall@k of the correct place at k = 1, 5 and 20 on held-out time gaps such as night versus day and years apart, because the shortlist caps everything after it. Add geometric verification so a similar but wrong place is rejected for low inliers. Diversify the shortlist so ten near-duplicate frames of one wall do not crowd out a second viewpoint. Log the solver's inlier count per query: it is the cheapest failure signal.",
      code: {
        lang: "python",
        text: `import torch, torch.nn.functional as F, cv2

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
    return rvec, tvec`,
      },
      trap:
        "Treating retrieval as localization. Retrieval returns a similar mapping image, whose pose is only as precise as the spacing of the mapping views. Precision comes from the matching and PnP that follow, and recall is capped by retrieval: if the right mapping image is not in the top k, no matcher can recover.",
      deeper:
        "Retrieval research moved along three axes. Aggregation: from NetVLAD's soft assignment to SALAD's optimal-transport assignment with a dustbin. Backbone: from CNNs to self-supervised vision transformers, where AnyLoc shows frozen general-purpose features already generalize across environments and SALAD fine-tunes DINOv2. Training data: MegaLoc's contribution is mixing datasets and objectives so one model serves several tasks, and its abstract reports a new state of the art for visual localization on the LaMAR datasets by swapping in its retrieval alone. The lesson is that coarse place recognition improved mostly through pretraining and data mixing, not new geometry. Cost structure matters too. The FastForward paper reports computing a retrieval index for the Cambridge scenes in 30 seconds, so retrieval is cheap to build, yet every query touches stored images. Retrieval-based maps therefore trade low build cost for storage and per-query cost, whereas a compiled map pays once. The same paper estimates that ACE overtakes FastForward after about 600 relocalizations of one scene. Privacy also differs: a retrieval map keeps the original photos, which Niantic says a Vega map does not need.",
      jots: ["One vector per image, nearest neighbor", "Top-k shortlist caps final recall", "Keeps all mapping images in memory", "Precision still comes from geometry"],
      terms: [
        ["Global descriptor", "One fixed-size vector that summarizes a whole image for place matching."],
        ["Visual place recognition", "Finding the place an image shows by retrieving similar database images."],
        ["Recall@k", "Share of queries whose correct place appears in the top k results."],
        ["Hierarchical localization", "Coarse retrieval first, fine matching and pose solving second."],
      ],
      refs: ["b-netvlad", "b-anyloc", "b-salad", "b-megaloc", "b-hloc", "b-hfnet", "b-fastforward", "b-vega-loc"],
      check: {
        q: "A query's correct mapping image is not in the retrieval top-k. What happens to the final pose?",
        choices: [
          "The matcher finds it anyway because it searches the whole map.",
          "Localization fails or is wrong, because matching and PnP only see the shortlist.",
          "PnP corrects the retrieval error by running more RANSAC iterations.",
        ],
        answer: 1,
        why: "In a retrieve-then-match pipeline the matcher only sees the shortlisted images. If none shows the query's surroundings there are no valid correspondences, so recall at retrieval is a ceiling on the whole system.",
      },
      ask: [
        "Why is retrieval a poor fit for a very large, frequently updated map, and what does a compiled map change?",
        "A strong answer says retrieval keeps every mapping image (or its features) available at query time, so storage and memory grow with image count, and a shortlist is searched per query. It caps recall: the right image must be in the top k. It also keeps raw photos around, which raises privacy questions. A compiled map such as Niantic describes pays one build cost, stores only what is needed, and drops the images. Mention that retrieval is still the baseline to beat, and quote the Niantic comparison with MegaLoc for coarse localization.",
      ],
    },
    {
      id: "b-apr",
      title: "Absolute pose regression looks elegant, but it behaves like image retrieval and does not generalize to new views",
      concept: "Absolute pose regression",
      predict: {
        q: "Sattler et al. (CVPR 2019) tested what pose regression networks actually learn. Which classical method do they behave most like?",
        choices: [
          "Triangulating 3D points from feature matches",
          "Image retrieval that returns the pose of a similar training image",
          "Bundle adjustment over all mapping images",
        ],
        answer: 1,
        why: "Their theoretical model and experiments show pose regression is closer to pose approximation via image retrieval than to accurate estimation from 3D structure. Current approaches did not consistently beat a handcrafted retrieval baseline.",
      },
      definition:
        "**Absolute pose regression (APR)** trains a network to map an image directly to a camera pose: a position vector and an orientation, usually a quaternion, in the map's coordinate frame. **PoseNet** (2015) was the first widely known version: a 23-layer convolutional network, using transfer learning from large-scale classification data, trained on images with known poses. At query time there is one forward pass, with no matching and no solver, and the map is the weights. The appeal is speed and tiny storage: the PoseNet abstract reports 5 ms per frame. The catch is what the network learns. It must memorize a function from appearance to pose for one scene. In 2019 Sattler, Zhou, Pollefeys and Leal-Taixe built a theoretical model of pose regression and showed it is closer to **image retrieval**, which approximates the pose of a similar training image, than to geometric pose estimation. Later variants such as PoseNet17 and MS-Transformer improved results, but the structural issue remains: no explicit geometry links a new view to the map.",
      why:
        "APR is the clean end-to-end baseline an interviewer has in mind when asking why a system predicts something richer than a pose. Knowing precisely why it fails, by interpolating between training views with no geometric constraint and no confidence, motivates predicting correspondences or scene coordinates and letting a solver recover the pose.",
      example:
        "PoseNet's abstract reports about 2 m and 6 degrees on large outdoor scenes and 0.5 m and 10 degrees indoors, at 5 ms per frame. The ACE paper's Cambridge Landmarks table lists a PoseNet variant, PoseNet17, with median errors averaging 267 cm and 3.0 degrees over five scenes, 4 to 24 hours of training and 50 MB of weights, while ACE averages 25 cm and 0.4 degrees with 5 minutes of training and 4 MB. On the Court scene PoseNet17 is at 683 cm. Averaged over the five scenes that is roughly ten times worse in position, with the training cost of a day against minutes.",
      vega: [
        ["Published research", "Sattler et al. (CVPR 2019): pose regression is closer to pose approximation via image retrieval than to accurate estimation via 3D structure, and current approaches did not consistently outperform a handcrafted retrieval baseline."],
        ["Niantic says", "In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure."],
        ["Inferred", "A bare regressor always emits a pose and has no natural way to say it does not know. A design that predicts correspondences and runs a robust solver gets a confidence signal from the inlier count, which fits Niantic's failure reporting. Niantic does not say how Vega computes it."],
      ],
      insider:
        "Teams use APR mostly as a diagnostic. Train it on one scene, then bin test queries by distance to the nearest mapping image: error grows with that distance, which exposes the interpolation behavior. Run nearest-neighbor retrieval of the best mapping image on the same bins; if the regressor barely beats it, the network has not learned geometry. Keep both as a regression test. Watch for leakage: consecutive video frames make train and test near duplicates. Log rotation and translation error separately, and report the median and a tail percentile, because APR's mean is dominated by catastrophic outliers.",
      trap:
        "Believing end-to-end must beat a pipeline because it has no hand-built parts. For pose regression the evidence points the other way: networks that map pixels directly to poses learn to interpolate between training views, while explicit 2D-3D correspondences plus a robust solver impose geometry that also holds for new views.",
      deeper:
        "Why does regression behave like retrieval? A network that regresses pose from a single image can only use what is in its weights. For a new view it effectively finds training images that look similar and blends their poses. Between training views the learned function is smooth, so error rises with distance from the training poses, and far away it has no constraint at all. Sattler et al. turn this into a model that predicts failure cases and confirm the predictions experimentally. Two further limits matter for Vega's design. First, per-scene training: the 4 to 24 hours for PoseNet17 in the ACE table is map-building cost, which ACE cut to minutes by changing what the network outputs. Second, there is no explicit confidence, so the network always answers. The structural alternatives keep geometry outside the weights. Relative pose regression predicts the pose between the query and a mapping image, so the network sees two images and can generalize across scenes, as Reloc3r does later in this chapter. Scene coordinate regression predicts a 3D point per pixel and leaves the pose to a solver, which is the next lesson. APR can still suit a budget of a few milliseconds where approximate position is enough, but it is not the route to centimeter accuracy under viewpoint change.",
      jots: ["Image in, pose out, one pass", "Behaves like retrieval, not geometry", "No confidence, always answers", "Per-scene training, hours"],
      terms: [
        ["Absolute pose regression", "A network that outputs a camera pose in the map frame directly from an image."],
        ["PoseNet", "The first widely known CNN for 6-DoF pose regression from one image."],
        ["Pose approximation", "Reporting the pose of a similar known image instead of computing the query's own pose."],
      ],
      refs: ["b-posenet", "b-sattler", "b-ace", "b-vega-loc"],
      check: {
        q: "Why does a pose-regression network struggle with a query far from every training view?",
        choices: [
          "Its weights map appearance to pose with no geometry tying a new view to the map, so it can only interpolate.",
          "Its input resolution is too low to see distant views.",
          "It cannot run on a GPU at query time.",
        ],
        answer: 0,
        why: "Nothing in the network enforces projective geometry. Between and beyond the training views its output is a smooth guess from similar-looking training images, which is why error grows with distance from them.",
      },
      ask: [
        "Why not just regress the pose end to end?",
        "A strong answer cites Sattler et al.: pose regression behaves like image retrieval and did not consistently beat a handcrafted retrieval baseline. It gives the mechanism: the network memorizes appearance-to-pose for one scene and interpolates, with no geometric constraint for new views and no confidence output. It quotes numbers from the ACE paper, such as PoseNet17 averaging 267 cm on Cambridge against ACE's 25 cm. It then names what to do instead: predict correspondences or scene coordinates and let PnP-RANSAC enforce geometry and provide an abstention signal.",
      ],
    },
    {
      id: "b-scr",
      title: "Scene coordinate regression makes a per-scene network the map, and ACE cut its training from hours to minutes",
      concept: "Scene coordinate regression and ACE",
      predict: {
        q: "How long does ACE take to train a map of a 7-Scenes scene on a single GPU, according to the ACE paper?",
        choices: ["About 5 seconds", "About 5 minutes", "About 15 hours"],
        answer: 1,
        why: "ACE's table lists 5 minutes of mapping and a 4 MB map; DSAC* needs 15 hours. The headline is up to 300 times faster mapping than state-of-the-art scene coordinate regression at similar accuracy.",
      },
      definition:
        "**Scene coordinate regression (SCR)** trains a network to predict, for each pixel or patch of an image, its 3D coordinate in the map frame. The 2D-3D pairs go to PnP inside RANSAC to get the pose, so geometry stays outside the network. **DSAC*** trains end to end through a differentiable RANSAC, needs only RGB images and ground-truth poses in the minimal case, and takes hours. **ACE** (Accelerated Coordinate Encoding, Niantic, 2023) splits the network. A **scene-agnostic backbone**, pretrained once, turns patches into feature vectors. A **scene-specific head**, a small MLP, maps features to 3D. Because the head is tiny, ACE runs every mapping image through the frozen backbone once, fills a buffer with millions of features, and trains the head on random batches spanning thousands of viewpoints. In place of the slow end-to-end solver it uses a reprojection loss whose inlier threshold tightens during training, a curriculum. **ACE0** removes the pose requirement: start from one image, train, relocalize more images, retrain, repeat. **GLACE** adds global encodings and co-visibility so a single small network scales to large scenes.",
      why:
        "ACE is the paper Niantic names as Vega's conceptual ancestor. It makes the same promise, a compact learned map that needs no images at query time, but trains per scene. If you can explain what ACE's head, buffer and loss do and where it breaks, you can explain what Vega had to change: amortize that per-scene training into one foundation model.",
      example:
        "Numbers from the ACE paper: mapping a 7-Scenes scene takes 5 minutes and yields a 4 MB map, where DSAC* full needs 15 hours and 28 MB. ACE trains in 291 s on a V100 and 327 s on a T4, only about 10 percent slower, because only a small head trains. The buffer holds 8 million features, built in 1 minute; 4 minutes of training make 16 passes at batch size 5,120. On 7-Scenes ACE reaches 97.1 percent of queries within 5 cm and 5 degrees. The ACE0 paper poses 10,000 images in roughly one hour on one GPU. FastForward's paper lists GLACE at 25 minutes of training on Wayspots against ACE's 5, with a 9 MB map.",
      vega: [
        ["Niantic says", "ACE is the conceptual ancestor of Vega's neural map. Where ACE created neural maps in minutes, Vega needs seconds; where ACE struggled with large viewpoint changes, Vega solves even the most extreme cases."],
        ["Niantic says", "ACE was trained for one scene using only that scene's data, so it could not handle what the mapping data did not show. If the data lacked night images, ACE would likely fail on night queries. Vega is a foundation model trained across hundreds of thousands of places."],
        ["Inferred", "A rebuild would use ACE and ACE0 as baselines and perhaps as data tools: per-scene maps and ACE0's unposed poses could label places for a foundation model. Niantic does not say whether Vega's training does this."],
      ],
      insider:
        "To reproduce ACE-style mapping, freeze the backbone, run all mapping images once with strong augmentation, and store features, pixel coordinates, poses and intrinsics in one flat GPU buffer; then loop on random indices. Track buffer size, batch size, the threshold schedule from 50 px down to 1 px, the learning-rate schedule and head width. Evaluate on held-out queries at (5 cm, 5 degrees) and (25 cm, 2 degrees). Expect failures in scenes with little parallax, where reprojection loss cannot fix depth, in symmetric scenes, and for queries outside the mapped views. Keep the loop short enough to rerun on every capture.",
      code: {
        lang: "python",
        text: `# ACE-style head training. Backbone is frozen and scene-agnostic; the head is the map.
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
    opt.zero_grad(); loss.backward(); opt.step(); sched.step()`,
      },
      fact: "The ACE paper reports mapping in about 5 minutes with a 4 MB map and describes it as up to 300 times faster than state-of-the-art scene coordinate regression, at accuracy on par.",
      trap:
        "Thinking the network learns the whole world. An SCR head learns one scene: it is invariant to appearance only for the views and conditions in its mapping data. Query from behind a building, or at night when mapping was by day, and the regressed coordinates are unconstrained, which is the failure Niantic says ACE had.",
      deeper:
        "Four ideas to carry out of ACE. First, splitting backbone and head moves nearly all compute into a one-time pretraining, so mapping is cheap. Second, an MLP head sees individual patches rather than whole images, so one batch can cover thousands of viewpoints; that decorrelation, not network size, gives stable fast convergence. Third, the reprojection loss needs no depth or 3D model, so any posed RGB collection works, and the curriculum replaces differentiable RANSAC. Fourth, map size is set by the head: 4 MB as the standard, and a four-head ensemble called Poker at 16 MB and 20 minutes that improves Cambridge results. ACE0 shows the same relocalizer can replace SfM: seed image at the identity pose, a depth estimate to initialize, then iterate registration and retraining. It tries 5 random seed images and keeps the one that relocalizes the most of 1,000 other images. GLACE targets the large-scene problem: the network must be invariant to the same landmark across views yet separate similar-looking places, so it adds pretrained global features and co-visibility, and reports 17 percent lower median position error than Poker on Cambridge with a single model. All of these still train one network per scene, so coverage of places and conditions is bounded by that scene's data. That bound is the room a foundation model has to improve on.",
      jots: ["Network predicts a 3D point per pixel", "Frozen backbone plus tiny per-scene head", "Reprojection loss, threshold tightens over time", "ACE0 builds the map without poses"],
      terms: [
        ["Scene coordinates", "Per-pixel 3D positions in the map frame, predicted by a network."],
        ["ACE", "Niantic's method: frozen backbone plus a per-scene MLP head, trained in minutes."],
        ["ACE0", "ACE extended to build maps and camera poses from unposed images."],
        ["Reprojection loss", "Pixel distance between a predicted 3D point projected into the image and its true pixel."],
      ],
      refs: ["b-dsac", "b-ace", "b-acezero", "b-glace", "b-fastforward", "b-vega-loc"],
      check: {
        q: "Why can ACE train its head in minutes when DSAC* needs hours?",
        choices: [
          "It freezes a pretrained backbone, trains only a small MLP head on a buffer of features, and uses a reprojection loss with a curriculum instead of end-to-end RANSAC.",
          "It uses a much larger network that converges in fewer iterations.",
          "It requires depth maps and a 3D model as supervision.",
        ],
        answer: 0,
        why: "ACE's speed comes from what trains (a small head), how batches are built (thousands of viewpoints from a feature buffer) and the loss. It needs no depth or 3D model.",
      },
      ask: [
        "Explain ACE and why Niantic calls it the ancestor of Vega's neural map.",
        "A strong answer describes the split: scene-agnostic backbone, scene-specific MLP head predicting 3D scene coordinates, PnP-RANSAC at query time. It gives the numbers: 5 minutes and 4 MB per scene, versus hours for DSAC*. It explains the training trick: a feature buffer with batches across thousands of views and a reprojection loss with a tightening threshold. It then states the limit Niantic names: one scene, only that scene's data, no night or unseen viewpoints, minutes not seconds. Vega keeps the idea of a compact learned map and amortizes training into a foundation model.",
      ],
    },
    {
      id: "b-feedforward-3d",
      title: "Feed-forward 3D models replace per-scene optimization with one pass of a pretrained network",
      concept: "Feed-forward 3D reconstruction",
      definition:
        "A **feed-forward** model reconstructs geometry in a single network pass, with no per-scene optimization. **DUSt3R** takes two images and regresses a **pointmap** for each: a 3D point for every pixel, both maps expressed in the first camera's frame. It needs no camera calibration or poses, and intrinsics, relative pose and pixel matches can be read out of the pointmaps. For more than two images it aligns the pairwise pointmaps in a common frame with a global alignment step over a graph of image pairs. **MASt3R** adds a head that outputs dense local features trained with a matching loss, plus a fast reciprocal matching scheme, to get accurate matches while keeping DUSt3R's robustness to extreme viewpoint change. **VGGT** moves from pairs to many views: one transformer infers camera parameters, point maps, depth maps and 3D tracks from one, a few or hundreds of views, without post-processing optimization. **MapAnything** accepts images plus optional intrinsics, poses or depth and regresses metric geometry and cameras, including camera localization. The trade is a fixed pretrained model and no scene-specific training, against limits on memory and quality as the image count grows.",
      why:
        "These models are the nearest published cousins of what Vega describes: a pretrained network that works out geometry without per-scene training. They are also plausible teachers and baselines for a rebuild. You need to know what they provide (unposed, uncalibrated, viewpoint robust) and what they do not provide: a compact, reusable map.",
      example:
        "The MASt3R paper reports on the Map-free test set more than 93 percent VCRE AUC, about 30 points above the second best published method, LoFTR plus KBR at 63.4 percent, and a median translation error of 36 cm against about 2 m for earlier state of the art. It also keeps at most k = 3,000 reciprocal matches, which speeds matching by a factor of 64 while improving results. VGGT's abstract says it reconstructs images in under one second. Niantic's Vega post says feed-forward models had been limited to a handful of low-resolution images, and that on its HorizonGS benchmark no other feed-forward method finished: all ran out of memory.",
      vega: [
        ["Niantic says", "Vega's reconstruction half is feed-forward: it predicts a scene in a single pass, and its compute cost scales with the size and detail of the place, not the number of images. Its depth estimation builds on seven years of research."],
        ["Niantic says", "Earlier feed-forward models were limited to a handful of low-resolution images; on its large-scale benchmark no other feed-forward method successfully ran, because all ran out of memory."],
        ["Inferred", "A rebuild would likely start from or distill a DUSt3R or VGGT class model instead of learning geometry from scratch, as FastForward's authors do with DUSt3R weights. Niantic does not publish Vega's architecture or initialization."],
      ],
      insider:
        "In practice you serve these models as a batch service: fixed input resolution (these models work with images of about 512 pixels), a cap on images per forward pass, and chunking for larger sets. For a pairwise model, N images imply up to N(N-1)/2 pairs, so choose pairs by retrieval or covisibility, as SfM does. Always check output against SfM or LiDAR on your own data: pointmaps are smooth and can be confidently wrong on glass, sky and repeated structure, so filter with the model's confidence maps. Metric scale depends on training data, so measure scale error separately from shape error.",
      trap:
        "Assuming a pointmap model is a map. It reconstructs the images you give it. Without the images, or some compiled form of them, at query time there is nothing to localize against, and its memory and compute grow with the image count, which is the part Niantic says Vega changed.",
      deeper:
        "Per-scene optimization, from SfM and bundle adjustment to ACE and Gaussian splatting, fits parameters to one scene at map time. Feed-forward models move that fitting into training: the weights absorb priors from many scenes, so a new scene costs one forward pass. DUSt3R's training drew on 8.5 million image pairs, which shows the data appetite. The cost shows up elsewhere. Pairwise models need a global alignment optimization to combine many views, which is why later models such as VGGT process many views in one pass. Dense matching is quadratic, which MASt3R's reciprocal scheme with subsampling addresses. Memory grows with the number of tokens, which is the limit Niantic points to when it says other feed-forward methods ran out of memory at scale. For localization specifically, DUSt3R-family models give robustness to extreme viewpoints because they reason about 3D rather than 2D appearance, and FastForward reuses DUSt3R's encoder and decoder weights for localization. The open design question for a rebuild is how to keep that robustness while storing something much smaller than the images, which is the step from these models to a neural map.",
      jots: ["Pointmap: a 3D point per pixel", "No calibration or poses needed", "One pass instead of scene optimization", "Memory grows with image count"],
      terms: [
        ["Pointmap", "A per-pixel 3D point image, in a shared coordinate frame."],
        ["Feed-forward", "Predicting the result in one network pass, without per-scene optimization."],
        ["VCRE", "Reprojection error of virtual objects, used by the Map-free benchmark."],
        ["Global alignment", "Optimizing pairwise predictions into one consistent frame."],
      ],
      refs: ["b-dust3r", "b-mast3r", "b-vggt", "b-mapanything", "b-fastforward", "b-vega-intro"],
      check: {
        q: "What does a DUSt3R pointmap give for each pixel?",
        choices: [
          "A 3D point in a shared frame, without needing calibration or poses as input.",
          "A 2D keypoint descriptor only.",
          "A global descriptor of the whole image.",
        ],
        answer: 0,
        why: "DUSt3R regresses a 3D point per pixel for both images of a pair, in the first camera's frame. Calibration, relative pose and matches can be derived from those maps.",
      },
      ask: [
        "How are DUSt3R, MASt3R and VGGT relevant to rebuilding a localization world model?",
        "A strong answer says they show geometry can be predicted feed-forward with no calibration or poses, and are robust to extreme viewpoints; MASt3R topped Map-free by about 30 VCRE AUC points at the time of its paper. They are plausible initializers and teachers. But they reconstruct the images supplied, so memory and compute grow with image count and they provide no compact stored map. The step beyond them is compiling mapping images into a small representation the model can query later, which Niantic says Vega does.",
      ],
    },
    {
      id: "b-scene-agnostic",
      title: "Scene-agnostic localizers pretrain on many places so a new map needs no training; FastForward fixes the map budget",
      concept: "Map-free benchmark, Reloc3r and FastForward",
      definition:
        "A **scene-agnostic** localizer is trained once on many scenes and applied to a new place with no per-scene training. The **Map-free relocalization** benchmark (Niantic, ECCV 2022) pushed this to the extreme: 655 places collected worldwide, each with one reference image and dozens of query images with metric poses, some with little or no visual overlap. Methods must output metric scale and a trustworthy confidence, and the metric is **VCRE**, the reprojection error of virtual objects. The baselines were two families: relative pose regression, and feature matching with single-image depth. **Reloc3r** (CVPR 2025) is a relative pose regression network trained on about eight million posed image pairs, plus a minimal motion-averaging step that turns relative poses to several mapping images into an absolute pose. **FastForward** (Niantic, ICLR 2026) adds a real map. It samples a fixed number N of features from the mapping images, adds to each a ray embedding encoding the position and viewing direction of its camera, and a transformer decoder with cross-attention to the query predicts the query's 3D coordinates in one forward pass; PnP gives the pose. Because N is fixed, query time and GPU memory stay roughly constant as mapping images are added.",
      why:
        "FastForward is the closest published statement of Vega's central bet: replace per-scene training with a pretrained network that takes the map as input. It shows what such a design needs, a ray embedding, a fixed feature budget and scale normalization, and what it still lacks relative to Vega: a compact stored map that does not depend on keeping images.",
      example:
        "From the FastForward paper: on Wayspots, ACE needs 5 minutes and GLACE 25 minutes to train their scene networks, while FastForward prepares maps in seconds, sampling N = 3,000 mapping features, which the paper puts at 20 percent of the features in its map representation. All unseen-scene baselines share a top-20 retrieval whose index takes 3 seconds in that setup. The project page uses 20 mapping images for outdoor scenes and 10 for indoor, sampling 20 percent of each image's features. The paper estimates ACE's cheaper queries overtake FastForward after about 600 relocalizations of one scene. Storage differs too: 4 MB for ACE and 9 MB for GLACE, while unseen-scene methods store images and global descriptors.",
      vega: [
        ["Niantic says", "Vega ranks first on the Map-free leaderboard with 0.29 m, ahead of MASt3R (Ess.Mat + D.Scale) at 0.37 m, and reports a failure when it cannot determine the pose. Its output is metric, so with a single reference image it must infer scale; multi-frame queries with known distances improve it: the embedded charts show a 9-frame burst at a median 0.23 m against 0.29 m for a single image."],
        ["Published research", "FastForward, from Niantic Spatial authors, keeps images and global descriptors rather than a compiled map, and recovers scale from the known poses of the mapping images."],
        ["Inferred", "Vega seems to go further than FastForward by compiling the map so that mapping images are unneeded afterwards. That suggests a compression stage between mapping images and the query decoder. Niantic gives no architecture, so treat this as a design option."],
      ],
      insider:
        "Building this kind of system means training on episodes: mapping images plus a query from the same place. FastForward samples mapping images that overlap the query by at least 20 and at most 85 percent, so the map covers varied viewpoints. Normalize scene scale from the mapping cameras so the model sees one scale range, then multiply back to metric at the end. Fix the feature budget for constant cost and couple the model with retrieval for large areas. Track the median error and the share under 10 cm and 10 degrees per dataset, plus latency and GPU memory at the chosen N. Ablate N, the number of mapping images, and whether the encoder is frozen.",
      trap:
        "Equating scene-agnostic with map-free. Scene-agnostic only means no per-scene training. FastForward still needs mapping images, their poses and a retrieval index at query time, and the Map-free task still needs one reference image. The map moved from trained weights into the inputs.",
      deeper:
        "Relative versus absolute is the key split. Relative pose regression, as in Reloc3r, answers where the query is with respect to one mapping image, which generalizes well because a network sees two images and a local problem; turning that into a map-frame pose needs several mapping images and motion averaging. FastForward instead predicts query coordinates in the map frame directly from a set of mapping features, closer to scene coordinate regression, so a standard PnP solver finishes the job. Scale normalization matters: the paper normalizes by the mapping cameras and multiplies back, which lets it generalize to scene scales not seen in training. It initializes its encoder from DUSt3R, frozen, and fine-tunes decoder blocks initialized from DUSt3R, so it inherits viewpoint robustness. Failure modes are instructive: pure 2D matching plus solver does well with good coverage but fails on opposite viewpoints, and the project page highlights opposing shots and symmetric scenes. The remaining gap to Vega, as Niantic describes it, is storage and fidelity: a retrieval index plus images versus a compiled neural map, and a model trained on hundreds of millions of images.",
      jots: ["Pretrained once, no per-scene training", "Fixed feature budget, constant query cost", "Ray embeddings carry known mapping poses", "Still stores images, not a compiled map"],
      terms: [
        ["Map-free relocalization", "Metric pose relative to a single reference image, with no map."],
        ["Relative pose regression", "A network that predicts the pose between two images."],
        ["Ray embedding", "A vector encoding a feature's camera position and viewing direction."],
        ["Feature budget", "A fixed number of map features, which fixes cost regardless of image count."],
      ],
      refs: ["b-mapfree", "b-reloc3r", "b-fastforward", "b-fastforward-page", "b-vega-intro", "b-vega-loc", "b-vega-charts"],
      check: {
        q: "In FastForward, why do query time and GPU memory stay roughly constant as mapping images grow?",
        choices: [
          "It samples a fixed number N of mapping features into the map representation.",
          "It discards the query image's features before matching.",
          "It trains a new small head for each scene.",
        ],
        answer: 0,
        why: "The map representation is a fixed-size random sample of mapping features fused with ray embeddings, so the transformer always sees N map tokens however many mapping images contributed.",
      },
      ask: [
        "What does FastForward do that ACE cannot, and what does it still not do that Vega claims?",
        "A strong answer: FastForward needs no per-scene training, so map preparation takes seconds instead of ACE's 5 minutes, and a fixed feature budget keeps query cost constant. It uses ray embeddings to inject mapping poses and recovers metric scale from them. It still depends on a retrieval stage and on keeping mapping images and global descriptors, so storage and privacy resemble retrieval systems. Vega, as Niantic describes it, compiles a neural map and discards the images, handles unknown poses and calibration, and was trained on hundreds of millions of images. Label this comparison inferred.",
      ],
    },
    {
      id: "b-lgm",
      title: "The Large Geospatial Model idea was one shared model that extrapolates locally by interpolating globally; Vega is Niantic's shipped step in that direction",
      concept: "Large Geospatial Model to Vega",
      definition:
        "In November 2024 Niantic described a **Large Geospatial Model (LGM)**: a model distilled from billions of images anchored to locations on the globe, which understands how a place relates to millions of others and is bound to metric space. The starting point was the Visual Positioning System, with more than 50 million neural networks, over 150 trillion parameters in total, serving over a million locations. Each is an ACE-style local map. Their weakness is that a local model can only position views like the ones it has seen. If the nearest network saw only the front of a church, it cannot localize you behind it. The LGM idea was to distill knowledge shared across places so the model can make an intelligent guess about unseen sides, summarized as extrapolating locally by interpolating globally. MicKey, a two-view pose model trained on a tiny fraction of the data, was offered as a proof of concept. Niantic also named its data advantage: about one million fresh scans a week, each with hundreds of images, from pedestrian viewpoints. Vega, announced in December 2026, is described as trained on hundreds of millions of geolocated images across hundreds of thousands of places.",
      why:
        "The LGM post is the clearest statement of why Vega exists, and it frames the interview: not build a better localizer, but replace a million per-scene models with one. It tells you the target failure case (unseen viewpoints and conditions), the data engine (pedestrian scans repeated over time) and the product form (metric, geo-anchored).",
      example:
        "Naive arithmetic on the 2024 numbers: 50 million networks over about a million activated locations is roughly 50 networks per location if spread evenly, which fits Niantic's note that several networks can contribute to one place. The post also reports 10 million scanned locations and about a million fresh scans a week, each with hundreds of images. Compare the ACE era, a 4 MB network trained for minutes per place, with the Vega post: maps for thousands of images in seconds, a street in a few megabytes, a district of more than 100,000 square meters from half a million images in under 5 minutes. The claim is that the cost moved from per-place training into one pretrained model.",
      vega: [
        ["Niantic says", "The 2024 LGM post: 10 million scanned locations, over 1 million activated for VPS, about 1 million fresh scans a week with hundreds of images each, neural maps based on the ACE and ACE0 papers, and more than 50 million neural networks trained to date."],
        ["Niantic says", "Vega (December 2026) is a foundation model trained on hundreds of thousands of places and hundreds of millions of images. Each map stores only information unique to its location; world knowledge shared across places lives in the model."],
        ["Niantic says", "A January 2026 Niantic Spatial post describes Large Geospatial Models as AI-native 3D models of the real world rooted in georeferenced data, complementary to language models and world foundation models."],
        ["Inferred", "The Vega posts do not use the name LGM in their text. Reading Vega as the first concrete step toward the LGM plan is our inference, supported by shared claims: world knowledge shared across places and a compact per-place map."],
      ],
      insider:
        "The practical lesson of the LGM framing is to build evaluation around the failure the model should fix. Make a held-out set where query viewpoint or time differs most from the mapping data (the back of the church, night, years apart) and report error against distance and time gap. Keep the old per-scene system as a baseline and show where the foundation model wins and where it loses; a densely mapped scene may still favor a per-scene network on easy queries. Plan a migration: run both, compare on live traffic by agreement rate, and review disagreements. Treat map storage per area and rebuild time as first-class metrics.",
      trap:
        "Reading large as many parameters. In Niantic's framing the large number came first from how many local networks existed, over 150 trillion parameters across 50 million of them, and the aim is a shared model that generalizes across them. More parameters without knowledge shared across places would extrapolate no better than a local model.",
      deeper:
        "What changed from the LGM plan to Vega, as Niantic describes it. The unit of training: from one network per scene to one model for the world. The map: from network weights to a compiled code that the model decodes. Build time: from minutes to seconds. Viewpoint coverage: from bounded by the scene's own data to supported by world knowledge, with behind-the-object and night cases claimed. Outputs: from pose to pose plus reconstruction and early semantic queries, organized as a mixture of experts around one shared map. Failure handling: Vega reports when it cannot localize. Inputs: unknown poses and missing intrinsics are handled. What stays the same: metric output, geo-anchoring, and a data advantage from repeated pedestrian scans of the same places. What Niantic has not published: architecture, parameter count, training data origin for Vega, exact map size per area, failure rate and independent evaluation. The rest of this book fills those gaps with labeled design options: Chapter 3 for data, 4 for sampling, 5 for architecture, 6 for training, 7 for systems, 8 for evaluation and the interview answer. When an interviewer asks what you would build, you are filling exactly these blanks.",
      jots: ["Million local maps, one shared model", "Extrapolate locally by interpolating globally", "Per-scene weights become compiled maps", "Architecture still unpublished"],
      terms: [
        ["Large Geospatial Model", "Niantic's term for one large model of how places look and relate, anchored to the globe."],
        ["VPS", "Niantic's Visual Positioning System, which localizes a phone image against scanned maps."],
        ["MicKey", "A Niantic two-view relative pose network cited as an LGM proof of concept."],
      ],
      refs: ["b-lgm-blog", "b-lgm-2026", "b-vega-loc", "b-vega-intro", "b-ace"],
      check: {
        q: "Which limit of per-location neural maps did the Large Geospatial Model aim to fix?",
        choices: [
          "A local model can only position views similar to those it saw, such as failing behind a church mapped only from the front.",
          "Local models need GPS at query time.",
          "Local models cannot output metric poses.",
        ],
        answer: 0,
        why: "Niantic's post says the main failure mode of a local model is inability to extrapolate beyond what it has seen and from where. A global model shares knowledge across places so it can guess unseen sides.",
      },
      ask: [
        "How does Vega relate to Niantic's earlier Large Geospatial Model plan and to ACE?",
        "A strong answer states the lineage with evidence labels. ACE (2023) and ACE0 gave per-scene neural maps, and Niantic's VPS ran more than 50 million of them. The 2024 LGM post named their failure, no extrapolation beyond seen views, and proposed one shared model. Vega, per the December 2026 posts, is a foundation model trained on hundreds of millions of images that compiles maps in seconds and stores only place-unique information. State what changed (training unit, build time, viewpoint robustness, outputs) and what is unpublished (architecture, size, failure rate). Say plainly that the LGM-to-Vega link is inferred.",
      ],
    },
  ],
  labs: [lab1],
  sources: {
    "b-colmap": ["COLMAP · Structure-from-Motion and Multi-View Stereo", "Describes COLMAP's incremental SfM pipeline and shows a sparse model of central Rome from 21K photos; lists GLOMAP as a global pipeline.", "https://colmap.github.io/"],
    "b-hloc": ["cvg/Hierarchical-Localization (hloc) README", "Lists the hloc pipeline steps, supported features, matchers and retrievers, and the retrieval depths used in its Aachen and InLoc results.", "https://github.com/cvg/Hierarchical-Localization"],
    "b-superpoint": ["DeTone et al. · SuperPoint: Self-Supervised Interest Point Detection and Description", "Fully convolutional keypoint and descriptor network trained self-supervised with Homographic Adaptation.", "https://arxiv.org/abs/1712.07629"],
    "b-lightglue": ["Lindenberger et al. · LightGlue: Local Feature Matching at Light Speed", "Learned sparse matcher that is more efficient than SuperGlue and adapts its work to the difficulty of the pair.", "https://arxiv.org/abs/2306.13643"],
    "b-hfnet": ["Sarlin et al. · From Coarse to Fine: Robust Hierarchical Localization at Large Scale", "Introduces coarse-to-fine localization with global retrieval first and local matching second.", "https://arxiv.org/abs/1812.03506"],
    "b-netvlad": ["Arandjelovic et al. · NetVLAD: CNN architecture for weakly supervised place recognition", "Learnable VLAD layer trained from Street View Time Machine images of the same places over time.", "https://arxiv.org/abs/1511.07247"],
    "b-anyloc": ["Keetha et al. · AnyLoc: Towards Universal Visual Place Recognition", "Self-supervised foundation features with unsupervised aggregation give place recognition across many environments without retraining.", "https://arxiv.org/abs/2308.00688"],
    "b-salad": ["Izquierdo and Civera · Optimal Transport Aggregation for Visual Place Recognition (SALAD)", "Optimal-transport reformulation of NetVLAD assignment with a dustbin cluster, on a fine-tuned DINOv2 backbone.", "https://arxiv.org/abs/2311.15937"],
    "b-megaloc": ["Berton and Masone · MegaLoc: One Retrieval to Place Them All", "One retrieval model for place recognition, landmark retrieval and localization, with new state of the art on the LaMAR datasets.", "https://arxiv.org/abs/2502.17237"],
    "b-posenet": ["Kendall et al. · PoseNet: A Convolutional Network for Real-Time 6-DOF Camera Relocalization", "Pose regression CNN with 5 ms per frame, about 2 m and 6 degrees outdoors, 0.5 m and 10 degrees indoors.", "https://arxiv.org/abs/1505.07427"],
    "b-sattler": ["Sattler et al. · Understanding the Limitations of CNN-based Absolute Camera Pose Regression (CVPR 2019)", "Shows pose regression is closer to image retrieval than to 3D structure-based estimation and does not consistently beat a retrieval baseline.", "https://arxiv.org/abs/1903.07504"],
    "b-dsac": ["Brachmann and Rother · Visual Camera Re-Localization from RGB and RGB-D Images Using DSAC (DSAC*)", "Scene coordinate network with differentiable RANSAC; needs only RGB images and poses in the minimal case.", "https://arxiv.org/abs/2002.12324"],
    "b-ace": ["Brachmann et al. · Accelerated Coordinate Encoding: Learning to Relocalize in Minutes using RGB and Poses", "ACE mapping times, 4 MB maps, backbone and head split, loss and tables comparing classical, APR and SCR methods.", "https://arxiv.org/abs/2305.14059"],
    "b-acezero": ["Brachmann et al. · Scene Coordinate Reconstruction: Posing of Image Collections via Incremental Learning of a Relocalizer (ACE0)", "Builds scene representations and poses from unposed images; 10k images posed in about an hour on one GPU.", "https://arxiv.org/abs/2404.14351"],
    "b-glace": ["Wang et al. · GLACE: Global Local Accelerated Coordinate Encoding", "Adds global features and co-visibility so one small SCR network scales to large scenes.", "https://arxiv.org/abs/2406.04340"],
    "b-dust3r": ["Wang et al. · DUSt3R: Geometric 3D Vision Made Easy", "Pointmap regression from uncalibrated, unposed image pairs plus global alignment for more images.", "https://arxiv.org/abs/2312.14132"],
    "b-mast3r": ["Leroy et al. · Grounding Image Matching in 3D with MASt3R", "Adds dense matching features and fast reciprocal matching; reports over 93 percent VCRE AUC on the Map-free test set.", "https://arxiv.org/abs/2406.09756"],
    "b-vggt": ["Wang et al. · VGGT: Visual Geometry Grounded Transformer", "Feed-forward transformer inferring cameras, point maps, depth and tracks from one to hundreds of views in under a second.", "https://arxiv.org/abs/2503.11651"],
    "b-mapanything": ["Keetha et al. · MapAnything: Universal Feed-Forward Metric 3D Reconstruction", "Unified feed-forward model that accepts optional intrinsics, poses and depth and regresses metric geometry and cameras.", "https://arxiv.org/abs/2509.13414"],
    "b-mapfree": ["Niantic Spatial · Map-free Visual Relocalization (ECCV 2022)", "Benchmark of 655 places with one reference image each, metric poses and a VCRE-based metric with public leaderboard.", "https://nianticspatial.com/research/map-free"],
    "b-reloc3r": ["Dong et al. · Reloc3r: Large-Scale Training of Relative Camera Pose Regression (CVPR 2025)", "Relative pose regression trained on about eight million posed pairs, with motion averaging for absolute pose.", "https://arxiv.org/abs/2412.08376"],
    "b-fastforward": ["Barroso-Laguna et al. · A Scene is Worth a Thousand Features: Feed-Forward Camera Localization from a Collection of Image Features (ICLR 2026)", "Architecture, fixed feature budget, Wayspots timings versus ACE and GLACE, storage and break-even discussion.", "https://arxiv.org/abs/2510.00978"],
    "b-fastforward-page": ["Niantic Spatial · FastForward project page", "Describes the ray embedding, ViT features, DPT head and the 20 and 10 mapping image settings with 20 percent of features.", "https://nianticspatial.github.io/fastforward/"],
    "b-lgm-blog": ["Niantic Spatial · Large Geospatial Model (Nov 2024)", "Defines the LGM idea, the 50 million networks and 150 trillion parameters of VPS, scan volumes, the church example and MicKey.", "https://www.nianticspatial.com/blog/largegeospatialmodel"],
    "b-lgm-2026": ["Niantic Spatial · Niantic Spatial and the Large Geospatial Model (Jan 2026)", "Frames LGMs as AI-native 3D models of the real world, complementary to language and world foundation models.", "https://www.nianticspatial.com/blog/world-models-2026"],
    "b-vega-loc": ["Niantic Spatial · Vega for Localization (Dec 2026)", "Neural map compiled in seconds, comparisons with ACE, retrieval and MegaLoc, single-image maps, failure reporting and the Map-free result.", "https://www.nianticspatial.com/blog/vega-localization"],
    "b-vega-charts": ["Niantic Vega localization post, embedded charts (draft)", "Embedded chart page of the localization post with the Map-free single-image and 9-frame results; its title says draft.", "https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html"],
    "b-vega-intro": ["Niantic Spatial · Introducing Vega (Dec 2026)", "Feed-forward reconstruction, mixture of experts, neural maps, Map-free leaderboard figures and what Niantic does and does not state.", "https://www.nianticspatial.com/blog/vega"],
  },
};
