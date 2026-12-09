import lab1 from "../labs/c-data.mjs";

export default {
  id: "C",
  slug: "data",
  title: "The data engine turns raw scans into co-registered, trustworthy, leakage-free training places",
  topic: "Data engine",
  intro:
    "Geometry told us what a pose is, and the lineage told us how earlier systems found one. Neither matters until there is data to learn from. This chapter builds the data engine that a rebuild of Vega would need before any model code: where captures come from, how their camera poses are made at crowd scale, how independent captures of one place are put into one frame, how metric scale and gravity are kept, how images are cleaned and anonymized, and how the whole corpus is split so a benchmark score means something. It sits here because every later chapter, sampling, architecture and training, can only be as good as these labels.",
  lessons: [
    {
      id: "c-data-sources",
      title: "Where the captures come from decides what Vega can ever learn",
      concept: "Capture sources",
      definition:
        "A localization world model learns from **captures**. A capture is one continuous recording session of one place: a stream of images plus whatever sensor data came with it. A **place** is the physical location that several captures share. The unit that teaches the model how a place changes is the place seen in several independent captures. Candidate sources differ in three ways. **Pose quality**: a phone gives visual-inertial poses that drift, a professional scanner gives LiDAR-aided poses, and internet photos give no poses at all and need structure from motion. **Coverage**: a walking phone scan sees pedestrian viewpoints, a drone sees roofs, a 360° camera sees everything around one path. **Revisit**: how often the same place is recorded again, by different people, in different light, seasons and years. Revisit is the scarce ingredient for time robustness. A rebuild would weigh phone scans from an app, consumer 360° cameras, drones, professional scanners, internet photo collections, and historic photographs, which work better as hard test queries than as mapping data.",
      why:
        "Every later chapter inherits the choices made here. Sampling can only build episodes from places that have more than one capture. The model can only learn that a facade looks different at dusk if some capture shows it at dusk. Pose quality sets the ceiling on every geometric loss, and capture hardware sets the camera models the network will see. A team that starts from the model and treats data as given finds these limits late, when they are expensive to change.",
      example:
        "Niantic's 2024 Large Geospatial Model post reports about 1 million fresh scans per week, each holding hundreds of discrete images, and 10 million scanned locations. Take 300 images per scan as an Illustrative midpoint of hundreds. One week of intake is then roughly 300 million images, already the size of the whole training set that the Vega for Localization post describes as hundreds of millions of images. So either Vega trained on a small, selected slice of the intake, or the intake rate has changed since 2024. Selection, not collection, is the bottleneck. At the other end, the public Map-free dataset has 460 training scenes and 522,921 training frames.",
      vega: [
        ["Niantic says", "The Vega for Localization post says Vega was trained on hundreds of thousands of places and hundreds of millions of geolocated images. Places were recorded multiple times in independent captures, in some cases years apart. Mapping data can come from professional scanning devices, consumer 360° cameras or casual phone captures."],
        ["Niantic says", "The 2024 Large Geospatial Model (LGM) post, which is not a Vega post, says Niantic's VPS is built from user scans taken in its games and Scaniverse, that scanning is optional at publicly accessible locations, and that about 1 million fresh scans arrive per week, each with hundreds of discrete images. The Vega posts do not say where Vega's own training images came from."],
        ["Inferred", "A rebuild should assume the core of such a corpus is crowd-scanned phone video. Why: it is the only source in Niantic's posts that reaches this volume with repeat visits, and the public Map-free dataset was crowdsourced from members of the public who scanned places with phones."],
      ],
      insider:
        "Write one adapter per source that emits the same per-image record: image path, intrinsics K, camera-to-world pose, a pose_source tag (vio, sfm, lidar, gps-only), pose uncertainty, gravity vector, timestamp, GPS fix with its accuracy, device model and licence flag. Keep everything else out of the loader. Publish a data card per source and track four distributions: images per place, independent captures per place, the time gap between captures of the same place, and device mix. The long tails hide in those. A corpus of 300 million images with one capture per place is a single-capture dataset in disguise. Decide early what happens to sources without poses: send them through structure from motion, or park them for pseudo-labelling later.",
      trap:
        "More images always means more data. The unit of information is the independent capture, not the frame. Thousands of frames from one two-minute walk repeat nearly the same view and share lighting, weather and drift. A thousand places each captured twice, months apart, teach more about change than one place captured a thousand times in one afternoon.",
      deeper:
        "Internet photo collections are the established alternative. MegaDepth built 200 landmark reconstructions from Flickr photos with COLMAP, about 150K reconstructed images and 130K after cleaning. MegaScenes reports over 100K SfM reconstructions from Internet photos and names lighting and transient objects as the main challenges. Their strength is free revisit across years and seasons, because people never stop photographing a landmark. Their weaknesses: a bias toward outdoor landmarks, which MegaDepth states itself, no inertial or gravity data, and SfM models with arbitrary scale. Pedestrian phone scans have the opposite profile. They carry metric, gravity-aware poses and reach places cars cannot, as the LGM post notes, but their revisit depends on how many people scan the same spot. Aerial and drone data feed the cross-view localization Niantic describes, and they need paired ground captures that a rebuild would have to find or make. Historic photos have no calibration, so they are better held out as an evaluation set: Niantic localizes 1901 to 1990 postcards against 2026 scans. Whatever the mix, tag every image with its source so that sampling can weight sources later (d-curriculum).",
      jots: ["Capture, not frame, is the unit", "Revisit is the scarce ingredient", "One record format for every source"],
      terms: [
        ["Capture", "One continuous recording session of a place: images plus sensor data."],
        ["Place", "The physical location that several captures share; the unit you split by."],
        ["Pose source", "Which algorithm or sensor produced an image's camera pose."],
        ["Revisit", "How often and how far apart in time the same place is captured again."],
      ],
      refs: ["c-vega-loc", "c-lgm", "c-mapfree", "c-megadepth", "c-megascenes"],
      check: {
        q: "A corpus has 300 million images. Which statistic tells you most about whether it can teach time robustness?",
        choices: [
          "Mean image resolution across the corpus",
          "Median independent captures per place and the time gap between them",
          "The number of distinct phone models in the corpus",
        ],
        answer: 1,
        why: "Time robustness needs the same place seen under different conditions. Independent captures per place and the gaps between them measure exactly that. Resolution and device mix matter, but they do not say whether any place was ever seen twice.",
      },
      ask: [
        "You can collect from phones, 360° cameras, drones and internet photos. Which do you start with for a Vega-style model, and why?",
        "A strong answer starts from the requirement, not the source: repeat visits to the same place under different conditions, with poses good enough to supervise geometry and metric scale. Phone scans from an app give metric, gravity-aware VIO poses and crowd-scale revisit, so they are the core. Internet photos add years of revisit at famous places but need SfM and lack scale. 360° cameras and professional scanners give clean mapping sets for evaluation. Drones are for cross-view later. The answer should name the per-image record, track independent captures per place, and admit what Niantic has not said about its own mix.",
      ],
    },
    {
      id: "c-pseudo-gt",
      title: "Pseudo ground truth is an algorithm's opinion, and each source has its own error budget",
      concept: "Pseudo ground truth",
      predict: {
        q: "You label a dataset by running SfM over every image and train and test on the resulting poses. Which images are quietly missing from the data?",
        choices: [
          "Images that cannot be matched to the rest, such as night or other-season shots",
          "Images that contain blur of any kind",
          "Images that came from phones with GPS",
        ],
        answer: 0,
        why: "SfM can only pose images that share enough matches with others. Sattler and colleagues note that benchmarks built this way tend to contain only images that are easy to localize in the first place, which is why they needed hand labels and LiDAR for night.",
      },
      definition:
        "Real ground truth would be a measurement of where the camera was, made by an instrument far more accurate than anything the model sees. At crowd scale nobody has that, so datasets use **pseudo ground truth**: poses produced by a reference algorithm. Three families matter. **Visual-inertial odometry (VIO)**, the tracking inside ARKit and ARCore, fuses camera frames with the phone's inertial sensors on the device. It gives metric scale and a gravity direction for free, but it drifts, so error grows with path length. **Structure from motion (SfM)**, such as COLMAP, estimates all poses jointly from feature matches and bundle adjustment. It is globally consistent and accurate when matches are good, but its scale is arbitrary and it can only pose images that match other images. **GPS and compass** give an absolute position with no drift, but with errors of meters, which is no use for centimeter labels and is useful for deciding which place an image belongs to. Real pipelines chain them: VIO initializes, SfM refines, GPS anchors. An **error budget** lists each stage's error so you know what accuracy a label can honestly claim.",
      why:
        "A pose loss can never teach more precision than the labels contain. If the labels carry 20 cm of drift, a model trained to the centimeter is memorizing noise, and a benchmark scored against those labels cannot tell a 5 cm method from a 15 cm one. The budget also tells you where to spend effort: improving the weakest stage beats polishing the others, and it sets the thresholds you can honestly evaluate at.",
      example:
        "Published numbers give a feel for scale. In a benchmark of commercial VIO, ARKit on closed loops of 50 to 69 m, checked against an OptiTrack motion-capture system, ended 0.02 to 0.26 m from the start. Over a 3,051 m car drive its final drift was 2.68 m, and ARCore finished 140.08 m off, though ARCore was the best system on a 514 m campus walk at 0.07 m. Loop closure was switched off in that test. Now an Illustrative budget for one phone scan: raw VIO drift 0.20 m, 0.05 m left after per-scan bundle adjustment, 0.05 m added by cross-capture alignment. Independent errors add in quadrature, so the final label is good to about 0.07 m.",
      vega: [
        ["Niantic says", "Mapping poses can come from visual-inertial odometry and SLAM running on the scanning device, or from structure-from-motion preprocessing software. Vega can also build maps from images without known poses. The posts do not say how Vega's training labels were produced."],
        ["Published research", "The Map-free dataset took ARKit or ARCore poses from phone scans, bundle-adjusted each scan from them with COLMAP, merged the scans, and called the result pseudo ground truth whose uncertainty is an open problem. It evaluates at coarse thresholds for that reason."],
        ["Inferred", "A rebuild would likely run tiered labels: a VIO prior, per-capture bundle adjustment, cross-capture registration, then a pose_source tag and an uncertainty on every image. Why: it is the cheapest route that keeps metric scale and gravity, and the Map-free paper shows the pattern at crowd-sourced scale."],
      ],
      insider:
        "Build the label pipeline in stages and keep every stage's output. Stage one is the raw VIO trace. Stage two is bundle adjustment per capture, initialized from VIO, with intrinsics refined. Stage three registers captures to each other. After each stage record the reprojection RMSE, mean track length, fraction of images registered and the pose change against the previous stage. Large jumps flag bad scans. Grade images gold, silver or bronze from those numbers and store a per-image sigma so losses can down-weight weak labels later. Audit a random sample against a hand-checked set at every release. The cost lives in matching, not in the optimizer. Choosing pairs with retrieval, as in b-sfm-maps, keeps matching near-linear in images instead of quadratic.",
      fact: "Aachen Day-Night night queries could not be added to SfM, so their ground truth came from 10 to 30 hand-labelled 2D-3D matches per image, with mean median pose errors of 36 cm and 1 degree.",
      trap:
        "SfM poses are ground truth. They are the output of an algorithm, and the algorithm can only pose images it can match. A dataset labelled this way quietly drops the hard night and season images, and a benchmark scored against it can reward methods that behave like the reference algorithm. Brachmann and colleagues show that rankings of relocalisation methods change with the choice of reference algorithm.",
      deeper:
        "The choice of reference matters in three ways. Bias: SfM-derived benchmarks tend to hold only easy images, so the Aachen night queries needed hand labels and RobotCar's night queries needed LiDAR alignment. RobotCar's INS poses could not serve as ground truth because of GPS drift, while ICP-aligned LiDAR gave median RMS errors below 0.10 m and 0.5 degrees. Cost: incremental SfM is accurate but slow, and GLOMAP reports accuracy on par with or better than COLMAP at orders of magnitude lower runtime, which matters when many captures must be processed. Honest thresholds: Map-free scores at 5 and 10 percent of the image diagonal, and Aachen night relaxes the high-precision bar from 0.25 m to 0.5 m at 2 degrees because its ground truth is less certain. A rebuild should set its thresholds from its own label noise, not from habit. Labels can also be bootstrapped: once a model is good, it can pose captures that SfM could not match, which is the self-training loop of f-teachers. Systematic errors such as a wrong scale or a miscalibrated lens do not average out across images, so audit them apart from random noise.",
      jots: ["Pseudo GT is algorithm output", "VIO drifts, SfM lacks scale", "Store a sigma, not silence"],
      terms: [
        ["VIO", "Visual-inertial odometry: camera plus IMU tracking on the device, metric but drifting."],
        ["Pseudo ground truth", "Poses produced by a reference algorithm instead of an independent instrument."],
        ["Error budget", "The list of per-stage errors that bounds how accurate a label can claim to be."],
        ["Bundle adjustment", "Joint refinement of poses and 3D points by minimizing reprojection error."],
      ],
      refs: ["c-mapfree", "c-vio-bench", "c-aachen", "c-pseudo-gt", "c-glomap", "c-vega-loc"],
      check: {
        q: "A VIO trace and an SfM model disagree by 0.3 m at the far end of one capture. What is the best next step?",
        choices: [
          "Trust VIO, because it is metric",
          "Inspect per-stage residuals and give the capture a larger sigma, since neither source is truth",
          "Average the two poses and move on",
        ],
        answer: 1,
        why: "Neither source is ground truth. The disagreement is evidence about the capture's quality. Residuals per stage show where it came from, and a larger sigma tells the loss to trust the labels less. Averaging hides the problem.",
      },
      ask: [
        "How would you get camera poses for hundreds of millions of images, and how accurate are they?",
        "A strong answer chains sources and states each error: VIO from the phone gives metric scale and gravity with drift that grows over the path, per-capture bundle adjustment removes most drift, cross-capture registration puts captures in one frame, and GPS only decides which place a capture belongs to. It quotes a budget, then tags each image with pose_source and sigma instead of claiming a single accuracy. It mentions that SfM misses hard images, so a hard-case subset needs another route such as hand labels or a teacher model, and that evaluation thresholds follow label noise.",
      ],
    },
    {
      id: "c-co-registration",
      title: "Independent captures become one training place only after a similarity transform aligns them",
      concept: "Co-registration",
      definition:
        "Every capture is reconstructed in its own arbitrary frame: a VIO trace starts at the phone's position when the scan began, and SfM picks its own origin and scale. Two scans of the same bench, years apart, therefore live in two unrelated coordinate systems. **Co-registration** expresses them in one frame so a query from the second scan has a pose relative to the map of the first. The transform is a similarity, **Sim(3)**: scale s, rotation R and translation t, with x' = s R x + t, seven degrees of freedom. The usual recipe has five steps. Retrieve candidate image pairs across the two captures with global descriptors. Match local features. Turn matches into 3D-3D correspondences, for example by localizing one capture's images in the other's SfM model. Fit the transform with the **Umeyama** closed-form least-squares solution, wrapped in **RANSAC** because many correspondences are wrong. Finally refine everything by joint bundle adjustment. The Map-free dataset did exactly this with COLMAP for pairs of phone scans.",
      why:
        "Vega's stated robustness, localizing night images, snowy scenes and photos years later, can only come from training pairs where a query and a map from different times share one pose frame. Within one capture, lighting, weather and clutter barely change, so a model could succeed by matching near-identical appearance. Co-registration is what lets a pair span months or years, with a pose label good enough to supervise. Without it you have many unrelated reconstructions and no cross-time supervision. It converts piles of scans into places, and its errors are the hardest to see in the final dataset.",
      example:
        "Map-free's recipe, as the paper describes it: bundle-adjust each scan from its raw ARKit or ARCore poses, merge the two reconstructions by matching features between scans, robustly align them, then bundle-adjust all frames jointly. Finally compute a scale factor per scan so its frames align with the raw metric poses, and rescale the merged model by the average of the two factors. Each training scene has two such scans, and the paper plots the time between them from under a day to more than six months. An Illustrative failure: a wrong alignment of 0.5 m shifts every label of the second scan by 0.5 m in one direction, which is a bias the model can learn.",
      vega: [
        ["Niantic says", "Places were recorded multiple times in independent captures, in some cases years apart, and Vega has learned how a place looks at sunset and noon, across seasons, and during or after construction work. The posts do not describe how those captures were put into a common frame."],
        ["Published research", "Map-free registers two phone scans per scene with COLMAP: per-scan bundle adjustment from ARKit or ARCore poses, feature matching between scans, robust alignment, joint bundle adjustment, then a scale correction from the raw metric poses."],
        ["Inferred", "A rebuild needs the same step at much larger volume, because queries from a later capture can only be supervised with poses in the map's frame. Why: GPS is meters-level, so it can group candidates but cannot supply centimeter labels."],
      ],
      insider:
        "Treat registration as a graph. Nodes are captures, edges are successful alignments with their inlier counts and transform covariance. Connected components become place ids. Check consistency around every cycle: composing the transforms around a triangle of captures should give the identity, and edges that break it are removed. Verify each edge by the residual of camera centers and by the share of inlier matches on stable structure. Matching dominates cost. Pair selection by retrieval keeps it from growing as the square of the number of captures per place. Register easy captures first and use them as bridges to harder ones, such as night to dusk to day. Keep a hand-checked subset for evaluation only. Measure the share of captures joined, the cycle error and the inlier ratio per edge.",
      code: {
        lang: "python",
        text: `import numpy as np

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
    return s, R, t, best`,
      },
      trap:
        "Alignment errors look like random noise. They are systematic. One bad Sim(3) shifts every label of a capture by the same offset, and repeated structure such as identical windows or arcades can produce a confident wrong alignment with many inliers. The model then learns the offset. Consumer GPS does not rescue this, since Sattler and colleagues note their thresholds are tighter than consumer-grade GPS.",
      deeper:
        "Degenerate geometry is the first failure. Three collinear points, or a nearly planar facade, leave rotation about the line unconstrained, so a minimal RANSAC sample can score well and be wrong. Use more matches spread over the place, and refit on inliers as in the code. Gravity helps: if both captures know the gravity direction, as VIO captures do, pitch and roll are fixed and only yaw and a 3D translation remain, so four unknowns instead of six or seven. Change over time is the second failure. For RobotCar Seasons, Sattler and colleagues aligned LiDAR point clouds across conditions with ICP and report that many alignments had to be adjusted manually because buildings and road layouts changed. Align on stable structure and keep the changed regions as the signal, not the anchor. Scale is the third issue. Metric VIO captures should have s close to 1, so a fitted s far from 1 is a diagnostic, not a parameter: flag the capture. Finally, matching across big appearance gaps is where classical features fail, and it is the case a trained matcher or a bridge capture has to cover. A mature model can then register new captures itself, which is the loop in f-teachers.",
      jots: ["Each capture has its own frame", "Umeyama plus RANSAC fits Sim(3)", "Bad alignment is a systematic bias"],
      terms: [
        ["Co-registration", "Putting independent reconstructions of one place into a single coordinate frame."],
        ["Sim(3)", "Similarity transform: rotation, translation and one uniform scale, seven degrees of freedom."],
        ["Umeyama alignment", "Closed-form least-squares fit of a similarity between two matched 3D point sets."],
        ["Cycle consistency", "Transforms composed around a loop of captures should return to the identity."],
      ],
      refs: ["c-mapfree", "c-umeyama", "c-aachen", "c-vega-loc"],
      check: {
        q: "Two captures are metric and both know gravity. How many unknowns does their alignment have?",
        choices: ["Four: a yaw angle and a 3D translation", "Seven: a full similarity transform", "Two: the horizontal position only"],
        answer: 0,
        why: "Known gravity fixes pitch and roll, known metric scale fixes s, leaving yaw and three translation components. Fitting all seven anyway wastes constraints and lets noise move the scale away from 1.",
      },
      ask: [
        "Two phone scans of one plaza, taken a year apart, have no shared frame. How do you align them and trust the result?",
        "A strong answer retrieves cross-capture pairs, matches features, builds 3D-3D correspondences, fits Sim(3) with Umeyama inside RANSAC using a three-point sample, then refines with joint bundle adjustment. It adds checks: the fitted scale should be near 1 for metric captures, cycle consistency across a graph of captures, residuals of camera centers, and inlier share on stable structure only. It names the failure modes, repeated structure and large appearance gaps, and the remedies: gravity constraints, bridge captures, hand-checked evaluation subsets. It says GPS only proposes candidates.",
      ],
    },
    {
      id: "c-metric-scale",
      title: "Metric scale and gravity are data properties that must be preserved through every stage",
      concept: "Metric scale and gravity",
      definition:
        "A camera image does not contain scale: a small statue near the lens and a large one far away project identically. A model that outputs poses in meters must therefore be supervised with labels in meters, which means **metric scale** has to be carried from the capture device through every processing stage. Sources of scale are inertial sensors in **VIO**, which integrate acceleration, range sensors such as LiDAR or depth cameras, GPS baselines over long tracks, and known object sizes. **Gravity** comes along with the inertial data: the accelerometer gives the down direction, so a captured world frame can be gravity-aligned, which fixes two of the three rotation angles. **Scale drift** is the slow change of scale along a trajectory, typical of monocular odometry. Pure SfM has neither scale nor gravity and needs them added back, usually by aligning to the raw VIO poses. A practical frame convention is a local, gravity-aligned, east-north-up frame per place, linked to the globe by one geo-anchor.",
      why:
        "Niantic says Vega's outputs are metric, including for single-image maps. To train that, the corpus needs consistent meters across captures. Scale errors do not average out: a 3 percent scale error in a capture produces translation errors proportional to distance for every query in it. And mixing scale-correct and arbitrary-scale data without telling the loss corrupts the model's learned sense of size.",
      example:
        "Niantic's own example: a single reference image of a statue. Is the statue 1.5 m or 2 m tall? That ratio is 1.33. If the true camera-to-statue distance is 3 m, an Illustrative scale error of 33 percent moves the estimated camera by about 1 m. A smaller error scales linearly: 3 percent at 20 m from the map origin is 0.6 m. For a coordinate sanity check, float32 numbers near 6.4 million have a spacing of 0.5 m, so Earth-centered coordinates stored as float32 cannot even represent centimeter poses. That is why per-place local frames exist.",
      vega: [
        ["Niantic says", "Vega's outputs are metric. For a single-image map it must infer the scale of the scene from cues such as typical plant or object sizes, and multi-frame queries with known distances between them let it estimate scale more precisely."],
        ["Published research", "Map-free rescales its merged reconstruction using a per-scan scale factor that aligns SfM frames with raw ARKit or ARCore poses. A VIO benchmark found Intel T265 had a scale inconsistency typical of monocular odometry, while ARKit's estimated floor heights matched a building blueprint."],
        ["Inferred", "A rebuild would likely carry a scale_known flag per sample and use metric losses where it is true and scale-invariant losses elsewhere, as MegaDepth did for SfM depth. Why: it lets scaleless internet data contribute without corrupting metric training."],
      ],
      insider:
        "Audit scale as a measurable quantity. For each capture fit the scale between the bundle-adjusted model and the raw VIO trace, and histogram it over the corpus; metric captures should cluster tightly around 1. Cut long trajectories into windows and fit scale per window to catch drift. Flag any capture whose fitted scale sits outside a tolerance, say 5 percent as an Illustrative starting point, and hold it out of metric training until checked. Store gravity per image, and verify it by checking that vertical structures such as walls and poles are vertical after alignment. Keep intrinsics from device metadata, since a wrong focal length also looks like a scale error. Use a local frame per place and keep float64 for coordinates.",
      trap:
        "Scale is only a problem for single-image maps. It is a data problem first. If captures in a corpus carry different, undisclosed scale errors, the model learns a blurred average size and every metric result inherits the noise. Treating all SfM output as metric is the most common way to introduce this, and the damage is silent because the images still look right.",
      deeper:
        "Several strategies coexist. Learned metric priors: Vega's single-image map relies on world knowledge about sizes, which can only be learned from corpora where size is correct. Scale-invariant supervision: MegaDepth works with SfM that is up to an unknown scale by training on depth ratios, and it lists correcting scale as future work, so a rebuild can use the same trick for data without trusted scale. Multi-frame cues: when queries come with known baselines between frames, as in Niantic's multi-frame toggle, scale can be pinned down better than from a single frame. Scale drift: a 1 percent drift over a 100 m path is 1 m, so long captures are best cut into segments and registered separately. VIO reliability is uneven. In the benchmark above, ARCore drifted far less than ARKit on the campus walk (0.07 m against 2.01 m) and far more on the car drive (140.08 m against 2.68 m), so no device should be trusted blindly and device model belongs in the metadata. Aerial data brings a different scale source, GPS baselines and camera metadata, with its own drift. Finally, gravity is a useful prior at test time too: the city-scale outlier rejection that Sattler and colleagues evaluate assumes known gravity and camera height.",
      jots: ["Scale must survive every stage", "Fit and histogram per-capture scale", "Gravity fixes pitch and roll"],
      terms: [
        ["Metric scale", "Poses and depths expressed in real units, meters."],
        ["Gravity alignment", "Choosing the world frame so one axis points along gravity."],
        ["Scale drift", "Slow change of scale along a trajectory, typical of monocular odometry."],
        ["Geo-anchor", "The transform tying a local place frame to global coordinates."],
      ],
      refs: ["c-vega-loc", "c-mapfree", "c-vio-bench", "c-megadepth", "c-aachen"],
      check: {
        q: "A mapping capture has a 3 percent scale error. A query is 20 m from the map origin. What translation error follows, to first order?",
        choices: ["About 3 cm", "About 60 cm", "About 3 m"],
        answer: 1,
        why: "Scale error multiplies distance: 0.03 times 20 m is 0.6 m. That is why a few percent of scale error is a large pose error at room-to-street distances.",
      },
      ask: [
        "Your corpus mixes VIO captures, SfM-only internet photos and drone data. How do you train a model with metric outputs?",
        "A strong answer separates data by scale trust. VIO captures are metric after a scale audit against raw poses, so they get metric losses. Internet SfM is arbitrary scale, so it gets scale-invariant losses or a fitted scale from stronger sources, with a scale_known flag per sample. Drone data gets scale from GPS and camera metadata, checked against ground captures where the two overlap. It mentions per-place gravity-aligned frames with float64 coordinates, per-capture scale histograms, windowed drift checks, and holding out suspect captures instead of averaging away their error.",
      ],
    },
    {
      id: "c-quality-privacy",
      title: "Filtering and anonymization must happen at ingestion, and filters should tag hard images, not delete them",
      concept: "Quality and privacy",
      definition:
        "A crowd-scanned corpus needs three kinds of cleaning. **Quality filtering** removes images and captures that would poison the labels: severe motion blur, lens occlusion, over- or under-exposure, tracking failures flagged by the device, captures whose bundle adjustment did not converge, and near-duplicates. **Deduplication** matters in two places: frames of a stationary phone, removed by pose or overlap thresholds, and repeated uploads of the same scan, removed by hashing or global descriptors. **Anonymization** detects personal data in pixels and removes it. The standard minimum is faces and license plates, blurred automatically; Meta's EgoBlur does this with Gaussian blur and exposes score thresholds and a scale factor to blur extra area. Beyond pixels sit **consent and licensing**: whether the person who captured the data agreed to this use, whether the place was publicly accessible, and what licence an internet photo carries. These are product decisions as much as engineering ones, and they decide what may legally and ethically enter the corpus.",
      why:
        "Dirty labels cost accuracy and privacy failures cost trust. Blurred, duplicated or mis-registered frames inflate the dataset without adding information. A face or license plate left in training data is a liability that is cheap to prevent at ingestion and very expensive to fix after months of training. A team that rebuilds Vega will be judged on both its metric and how it got its data.",
      example:
        "Illustrative privacy arithmetic. Say 300 million images, of which 10 percent show at least one face, so 30 million images. A detector with 99 percent recall leaves 1 percent unblurred, 300,000 images with a visible face. That is why the target is recall first, with box padding to catch partial faces, plus a sampled human audit that measures the true miss rate. Quality filtering has its own numbers: MegaDepth kept 130K of about 150K reconstructed images, and it kept an image for Euclidean depth only if at least 30 percent of its non-sky pixels had valid depth.",
      vega: [
        ["Niantic says", "Scanning is optional and tied to visiting a specific publicly accessible location, and merely walking around while playing its games does not train an AI model (the LGM post's editor's note). The Vega posts add that Vega's maps store only information unique to a place, mapping images are not needed afterward, and a map can be decoded into a 3D point cloud for humans."],
        ["Published research", "Niantic's Map-free dataset used automatic software to blur faces and license plates in all frames. EgoBlur's paper reports a state-of-the-art anonymization system for faces and license plates with a responsible-AI analysis."],
        ["Reported", "TechCrunch (2024) reports that Niantic automatically blurs faces and license plates in all scans it processes for Scaniverse, and that a moving object in frame is averaged out of the final render."],
        ["Inferred", "A rebuild would likely anonymize at the ingestion edge before any image is stored, and would test whether a trained map can leak recognizable content. Why: Niantic has not said what a neural map retains about people, so the claim must be measured rather than assumed."],
      ],
      insider:
        "Run anonymization first and store only blurred pixels, keeping the detection masks as metadata so training can exclude or augment those regions. Pad detected boxes: EgoBlur has a scale-factor option for exactly this. Measure miss rate on a labelled audit set each release, per camera type and lighting, and track it as a release metric. For quality, compute cheap scores per frame: variance of the Laplacian for blur, saturation fractions, feature count and registered fraction. Score captures too: parallax, fraction of images registered, bundle-adjustment residual. Do not delete low scores. Write them as tags so sampling can choose. Keep capture ids on every derived shard so a deletion request can remove a capture and trigger a manifest rebuild. Strip EXIF GPS from anything that leaves the pipeline.",
      trap:
        "Blur the faces and privacy is done. Pixels are one channel. Consent, the sensitivity of the place, indoor or private-property captures, location metadata and the purpose the data may be used for all matter, and so does what the trained model can reveal. Niantic's own framing makes scanning optional at public places, which is a consent and location rule, not only a detector.",
      deeper:
        "Filtering strength is a trade-off, and for localization it should lean toward keeping hard data. MegaDepth's authors chose less data over bad data and show the payoff: training on cleaned depth cut Make3D RMS error from 11.41 to 5.322 compared with raw MVS depth. That argument is about wrong labels, not hard images. A night image with verified poses is exactly the signal Vega's robustness claims depend on, so a blur or darkness filter that deletes it undoes the point of the data. Tag by difficulty and let the sampler decide (d-hard-cases). Dynamic objects deserve similar care. MegaDepth uses semantic segmentation and discards foreground components whose reconstructed depth covers less than 50 percent, and Scaniverse averages moving objects out of its splats. For a localization model, people and cars are nuisances at test time too, so masks are useful as metadata rather than as a reason to drop images. Anonymization quality is not uniform: EgoBlur's paper evaluates on Casual Conversations V2 for responsible-AI analysis, which is the right habit, since detectors can behave differently across skin tones, ages and cameras. Finally, licensing differs by source: crowd scans come with an app agreement, internet photos carry per-photo licences, and a data card per source should say which.",
      jots: ["Blur at ingestion, not later", "Tag hard images, never delete", "Privacy is consent plus pixels"],
      terms: [
        ["Anonymization", "Detecting and blurring faces and license plates before storing images."],
        ["Near-duplicate", "A frame so similar to another, by pose or appearance, that it adds no information."],
        ["Detection recall", "Share of true faces or plates the detector finds; the key privacy metric."],
        ["Data card", "A short document per data source: origin, consent, licence, known biases."],
      ],
      refs: ["c-lgm", "c-vega-loc", "c-mapfree", "c-scaniverse", "c-egoblur", "c-egoblur-repo", "c-megadepth"],
      check: {
        q: "Which filtering rule most directly damages a localization model's robustness?",
        choices: [
          "Dropping every image darker than a brightness threshold",
          "Blurring faces and license plates before storage",
          "Removing frames of a stationary phone that repeat one view",
        ],
        answer: 0,
        why: "Night and dusk images with verified poses are the signal that teaches time robustness. A brightness filter deletes them wholesale. Anonymization and deduplication remove personal data or redundancy, not the hard conditions.",
      },
      ask: [
        "Design the cleaning and privacy pipeline for a hundred-million-image scan corpus.",
        "A strong answer orders the stages: anonymize at ingestion and store only blurred pixels, then per-frame and per-capture quality scores, deduplicate by pose and descriptor, then register. It keeps scores as tags, because hard but correctly posed images are the point of the data. It sets recall targets for face and plate detection, pads boxes, audits miss rates on a labelled sample, strips EXIF location, records consent and licence per source, and keeps capture ids on every shard so deletions can propagate. It notes that Niantic has not said what a neural map retains and proposes testing it.",
      ],
    },
    {
      id: "c-splits",
      title: "Split by place, hash the place id, and freeze the manifest so a benchmark score means something",
      concept: "Data splits",
      predict: {
        q: "You hold out 5 percent of images at random. Validation recall at (25 cm, 2°) is 99 percent, but on unseen places it is 60 percent. What happened?",
        choices: [
          "Validation images shared places and captures with training, so it measured memorization",
          "The test places are mislabelled",
          "The model is underfitting the training set",
        ],
        answer: 0,
        why: "Random image splits put near-identical neighbouring frames on both sides. The validation score then measures recall of seen views, not generalization to a new place or time. A place-level split removes that overlap.",
      },
      definition:
        "A split decides which data is used to train, tune and report. For localization the unit of splitting is the **place**, not the image or even the capture: neighbouring frames are almost the same picture, and two captures of one plaza share structure. A place-level split guarantees that test places were never seen in training. Three levels of generalization can be separated. Unseen images from a seen capture measure nothing useful. Unseen captures of a seen place measure **time robustness**, the same place later. Unseen places measure **world knowledge**. A **hash split** assigns each place to a split by hashing its id with a salt: the result is deterministic, needs no stored list, and a place never changes split when new data arrives. A **manifest** is the versioned file that lists every capture, its place id, its split and its provenance, with a checksum, so any experiment can be reproduced. Public benchmarks add a further rule: places that appear in an evaluation set must be kept out of training.",
      why:
        "Vega's headline claim is a ranking against public benchmarks. A score is only meaningful if the training corpus did not contain the benchmark's places, and a validation curve is only useful if it predicts deployment. Both depend on split discipline that is trivial to set up on day one and impossible to repair afterward without retraining and re-evaluating everything.",
      example:
        "Map-free splits 655 places into 460 training, 65 validation and 130 test scenes, about 70, 10 and 20 percent, and keeps test ground truth private behind an evaluation service. MegaDepth holds out 46 of its 200 models as unseen places, and splits the remaining 154 models' images 96 and 4 percent, so its validation images share places with training. Illustrative hash split of 300,000 places at 2 percent test: 6,000 test places. Add 10,000 new places next month and about 200 more land in test, while every old place keeps its split. A shuffled file list would have moved everything.",
      vega: [
        ["Niantic says", "Vega was compared with eight relocalization methods on five public datasets and ranks first on the Map-free leaderboard. It was trained on hundreds of thousands of places. The posts do not say how splits were built or whether benchmark places were excluded from training."],
        ["Published research", "Map-free uses a place-level split with private test ground truth. MegaDepth holds out whole landmarks for testing. Brachmann and colleagues show that rankings depend on the reference algorithm that produced the labels."],
        ["Inferred", "A rebuild would split by place and held-out time, exclude the places of every public benchmark from training, and publish manifest hashes. Why: Niantic's Map-free data is public and its places could otherwise leak into a corpus that is crowd-scanned from the same kind of sites."],
      ],
      insider:
        "Make the manifest a table with one row per capture: capture_id, place_key, split, time, device, country, number of images, pose_source, source, license. Compute the split from the place key alone with a hash and a salt, record the salt, and never reuse it for a different purpose. Build the place key from the co-registration components, plus a geographic cell so that neighbouring places do not straddle splits. Run leakage tests on every build: no place key in two splits, a minimum distance between test and training places, and a retrieval check that finds no near-duplicate test image in training. Intersect with the coordinates of every public benchmark you care about and drop those places from training. Freeze the test split. Changing it is a major version bump, and every reported number carries the manifest hash.",
      code: {
        lang: "python",
        text: `import hashlib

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
        assert seen.setdefault(r["place_key"], r["split"]) == r["split"], r["place_key"]`,
      },
      trap:
        "A random 95 and 5 percent split of images is fine because the test images are new. They are new pixels of the same places. The model has seen those walls from a step to the left. Episodic training makes this worse, since an episode's mapping set and query set can then come from one capture. The score looks excellent and predicts nothing about a customer's unseen site.",
      deeper:
        "Deployment decides the test. A Vega customer maps a site and localizes against it. The foundation model may never have seen that site, so the unseen-place split is the primary measure, with the map compiled fresh from mapping images at test time. Time robustness needs its own test: hold out the latest captures of each place, or only pairs with a long gap, and report by gap bucket. Geography matters too. A split by country or city tests whether architecture and street layout generalize, since a European old town differs from a campus. Stratify the test set by difficulty, device, country and time gap, and report per-stratum numbers. Leakage also arrives through benchmarks. The 2024 LGM post says MicKey was trained on a tiny fraction of Niantic's data, data it released to the academic community, which is the Map-free dataset. Vega's ranking on that benchmark is only convincing if the corpus excluded those places or the test ground truth stayed private, which the posts do not state. Pretrained encoders add another path: web-scale self-supervised backbones have seen famous landmarks, so an evaluation on landmarks overstates generalization (Inferred). Finally, never tune on the test split, and keep a separate validation split for model selection, so the final number is read once.",
      jots: ["Split by place, not by image", "Hash the place id with a salt", "Freeze and checksum the manifest"],
      terms: [
        ["Place-level split", "Assigning whole places to train, validation or test so none are shared."],
        ["Hash split", "Deterministic split from a hash of the place id and a salt."],
        ["Manifest", "Versioned table listing every capture, place, split and provenance."],
        ["Leakage", "Information from test data reaching training, directly or through near-duplicates."],
      ],
      refs: ["c-mapfree", "c-megadepth", "c-pseudo-gt", "c-vega-loc", "c-lgm"],
      check: {
        q: "A new batch of places arrives next month. Which splitting method keeps every existing place in its current split without any stored list?",
        choices: [
          "Shuffle the full file list with a fixed seed and cut it again",
          "Hash each place key with a fixed salt and threshold the result",
          "Take the newest 2 percent of captures as test",
        ],
        answer: 1,
        why: "A hash of the place key plus a fixed salt depends only on that place, so existing places never move. Reshuffling a list changes everything when the list grows, and a newest-captures rule changes every month.",
      },
      ask: [
        "How do you split a corpus of hundreds of thousands of places so a benchmark number is trustworthy?",
        "A strong answer splits by place using a hash of a canonical place key with a recorded salt, built from co-registration components plus a geographic cell. It adds a held-out time split for time robustness, a country or city split for geography, and removes every public benchmark's places from training. It lists leakage tests: no place in two splits, a minimum test-to-train distance, and a retrieval check for near-duplicates. It freezes and checksums a manifest, stratifies reporting by difficulty and time gap, never tunes on test, and says what it cannot know about Niantic's own splits.",
      ],
    },
  ],
  labs: [lab1],
  sources: {
    "c-vega-loc": ["Niantic Spatial · Vega for Localization", "States Vega's training scale (hundreds of thousands of places, hundreds of millions of geolocated images, independent captures years apart), metric outputs, pose-free mapping, and the Map-free and public-benchmark results.", "https://www.nianticspatial.com/blog/vega-localization"],
    "c-lgm": ["Niantic · Large Geospatial Model (2024)", "Niantic's 2024 LGM post (not a Vega post): VPS built from optional player and Scaniverse scans, 10 million scanned locations, about 1 million fresh scans per week with hundreds of images each, and MicKey trained on a tiny fraction of Niantic's data, released for research.", "https://www.nianticspatial.com/blog/largegeospatialmodel"],
    "c-mapfree": ["Arnold et al. · Map-free Visual Relocalization (ECCV 2022)", "Documents how Niantic crowdsourced phone scans with ARKit/ARCore poses, anonymized and registered them with COLMAP, and split 655 places into 460/65/130.", "https://arxiv.org/abs/2210.05494"],
    "c-pseudo-gt": ["Brachmann et al. · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021)", "Shows relocalization rankings depend on the reference algorithm that produced the pseudo ground truth.", "https://arxiv.org/abs/2109.00524"],
    "c-aachen": ["Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)", "Explains how Aachen Day-Night, RobotCar Seasons and CMU Seasons ground truth was built with hand labels, ICP-aligned LiDAR and bundle adjustment, and its accuracy.", "https://arxiv.org/abs/1707.09092"],
    "c-vio-bench": ["Kim et al. · A Benchmark Comparison of Four Off-the-Shelf Proprietary Visual-Inertial Odometry Systems (Sensors 2022)", "Measures drift of ARKit, ARCore, RealSense T265 and ZED 2 indoors and outdoors, including against OptiTrack.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9785098"],
    "c-glomap": ["Pan et al. · Global Structure-from-Motion Revisited (GLOMAP, 2024)", "Reports a global SfM system on par with or better than COLMAP in accuracy and orders of magnitude faster.", "https://arxiv.org/abs/2407.20219"],
    "c-umeyama": ["Umeyama · Least-squares estimation of transformation parameters between two point patterns (TPAMI 1991)", "Gives the closed-form similarity (rotation, translation, scale) between matched point sets, correct even for noisy data.", "https://ieeexplore.ieee.org/document/88573"],
    "c-megadepth": ["Li and Snavely · MegaDepth (CVPR 2018)", "Shows how Internet photos become training data through SfM, MVS and cleaning, and how cleaning improved generalization.", "https://arxiv.org/abs/1804.00607"],
    "c-megascenes": ["Tung et al. · MegaScenes (ECCV 2024)", "Describes a dataset of over 100K SfM reconstructions from Internet photo collections and its lighting and transient-object challenges.", "https://arxiv.org/abs/2406.11819"],
    "c-egoblur": ["Raina et al. · EgoBlur: Responsible Innovation in Aria (2023)", "Presents Meta's face and license plate anonymization system with Gaussian blur and a responsible-AI analysis.", "https://arxiv.org/abs/2308.13093"],
    "c-egoblur-repo": ["Meta · EgoBlur (GitHub)", "Open-source CLI with detection score thresholds and a scale factor to blur extra area around faces and plates.", "https://github.com/facebookresearch/EgoBlur"],
    "c-scaniverse": ["TechCrunch · Niantic aims to build a richer 3D map of the world with a new version of Scaniverse app (2024)", "Reports that Niantic blurs faces and license plates in scans it processes and averages moving objects out of splats.", "https://techcrunch.com/2024/08/26/niantic-aims-to-build-a-richer-3d-map-of-the-world-with-a-new-version-of-scanniverse-app/"],
  },
};
