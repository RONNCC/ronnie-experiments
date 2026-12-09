import ransacLab, { scaleLab } from "../labs/a-geometry.mjs";

export default {
  id: "A",
  slug: "geometry",
  title: "Everything in Vega starts as one question: where is this camera, in meters and degrees?",
  topic: "Geometry",
  intro:
    "Before any neural network, a localization system has to say what it is computing. This chapter fixes the target: a 6-DoF camera pose in a map frame, produced from pixels by a camera model, represented as a rigid transform, and recovered from noisy matches with a robust solver. It also shows the one thing images alone cannot give you, which is metric scale, and how a team measures whether a pose is good. It sits first because every later chapter, from data to architecture to evaluation, is a way of producing or checking these few numbers.",
  lessons: [
    {
      id: "a-what-localization",
      title: "Localization means recovering a 6-DoF camera pose inside a map, and nothing vaguer",
      concept: "6-DoF pose against a map",
      definition:
        "**Visual localization** answers one question: given a photo, where was the camera when it took it? Mathematically the answer is a **6-DoF pose**, six degrees of freedom: three numbers for position and three for orientation, expressed in the coordinate frame of a **map**. The map is whatever was built earlier from **mapping images**, photos whose poses are known or recoverable. The photo you want to place is the **query image**. The output is a rigid transform between the map frame and the camera, ideally with a confidence. Four neighbors get confused with it. **SLAM** builds a map while moving and tracks pose frame to frame, so every pose starts from a good prior. **Relocalization** has no prior: the pose must come from one image and a finished map, as when a robot is picked up and put down somewhere else. **VPS**, a visual positioning system, is the product name for this service, often helped by a GPS hint. **GPS** gives a coarse position from satellites, no reliable orientation, and degrades indoors and between tall buildings. **Place recognition** names the place a photo belongs to, but not the pose inside it.",
      why:
        "Everything downstream in a Vega rebuild is a means to this output. The model, the map format and the training data are all judged by whether the pose they produce is right to centimeters and fractions of a degree, and by whether the system admits when it cannot tell. Pinning the problem down first fixes the interface: what goes in, what comes out, which frame the answer lives in, and what counts as failure. Teams that skip this step end up arguing about metrics after the model exists.",
      example:
        "Illustrative scenario. A phone is held up at a museum entrance. GPS says the user is somewhere inside a circle about 30 m wide. The map holds 2,000 mapping images of the plaza, each with a pose. A retrieval step finds the 10 mapping images that look most like the query. That narrows the search to a few meters but still does not say where the phone is. Localization matches the stone lion at the left edge of the query to the same lion in map image 1,204 and computes a full pose: 2.1 m left of the lion, 1.5 m above the ground, facing 20 degrees right of the steps. Now AR content can sit on the lion to within a few centimeters instead of floating somewhere inside a 30 m circle.",
      vega: [
        ["Niantic says", "Visual localization is the task of estimating an image's camera position and orientation relative to mapping images captured earlier, ideally to the centimeter and a fraction of a degree. Vega handles known camera poses, unknown camera poses, and estimates calibration parameters if they are missing."],
        ["Niantic says", "In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure. The announcement also pitches positioning in places where GPS is weak, such as urban canyons, and localizing street-level images against aerial-only maps."],
        ["Inferred", "Vega's neural map replaces the stored mapping images and the point cloud, so the map in this definition is a learned object, not a set of photos. From outside, the contract still has to look the same: a pose in the map frame plus a failure signal. Niantic has not published the interface."],
      ],
      insider:
        "A team starts by writing the contract as types, not prose. A map record holds a map id, a gravity direction if known, a metric flag, and per-image entries of pose, intrinsics and timestamp. A query record holds the image, optional intrinsics, and optional priors such as a GPS cell or a previous pose. A result holds a pose, a confidence or covariance, and a status: ok, low confidence or failed. Then build the evaluation harness before any model: a script that takes ground-truth poses and any predictor and prints errors. Split the product into three modes early, posed mapping images, unposed mapping images and a single reference image, because each one stresses a different part of the system.",
      trap:
        "The trap is to treat localization as place recognition with a better dataset. Retrieving the most similar image tells you which place you are near, not where the camera is inside it, and two photos of one facade taken from 5 m and 50 m can look alike. Interviewers also probe the SLAM mix-up: SLAM tracks with a prior from the previous frame, while relocalization must work from a single image with no prior.",
      deeper:
        "Counting degrees of freedom shows where the difficulty sits. Position and orientation are six continuous unknowns, but one image constrains them only through correspondences between pixels and the map, so the search is over a six dimensional space with many look-alike local optima. Knowing gravity shrinks it: if the inertial sensor says which way is down, roll and pitch are known and only yaw and three position numbers remain. The map type decides the solver. A map of posed images supports retrieval plus relative pose estimation. A 3D point map supports 2D-3D matching and a perspective-n-point solver. A learned map supports direct prediction of scene coordinates or poses. All of them must cope with appearance change: lighting, seasons, moved objects, years of aging. The hardest cases have no co-visible structure at all. Niantic's post gives the example of standing behind a structure that was mapped only from the front: there are no shared points to match, so the system needs a semantic understanding that this is the same object seen from behind. Finally there is the metric question. A pose in a map without metric scale is only defined up to a unit, which is the topic of the scale lesson in this chapter.",
      jots: ["Pose: 3 position plus 3 orientation numbers", "Query image versus earlier mapping images", "Relocalization starts with no prior", "Retrieval names the place, not the pose"],
      terms: [
        ["6-DoF pose", "Position (3 numbers) plus orientation (3 numbers) of a camera in a map frame."],
        ["Mapping image", "A photo, with known or recoverable pose, used to build the map."],
        ["Query image", "The new photo whose pose the system must estimate."],
        ["Relocalization", "Estimating pose from one image against an existing map, with no prior pose."],
        ["VPS", "Visual positioning system: a service that localizes camera images against a visual map."],
        ["SLAM", "Simultaneous localization and mapping: tracking pose while building the map."],
      ],
      refs: ["a-niantic-loc", "a-niantic-vega"],
      check: {
        q: "A robot is lifted and set down somewhere in a mapped building, with no idea where it is. Which task is it solving?",
        choices: [
          "Relocalization against the map, from the current image with no prior pose",
          "SLAM tracking, using the previous frame's pose as a starting guess",
          "Place recognition only, since the exact pose is not needed",
        ],
        answer: 0,
        why: "Lifting the robot destroys the prior from the last frame, so tracking cannot be used. It must recover a full pose from the current image and the finished map. Place recognition alone would not give the pose the robot needs to navigate.",
      },
      ask: [
        "Define visual localization precisely, and say how it differs from SLAM, place recognition and GPS.",
        "A strong answer gives the output as a 6-DoF pose in the map frame, from a query image against earlier mapping images. It says SLAM builds the map and tracks with a prior from the previous frame, while relocalization has no prior. It says place recognition returns a place or a similar image, not a pose, and GPS is coarse, has no good orientation and fails in canyons and indoors. Then it adds the product-level requirements: a confidence or failure signal, metric units, and a frame that is consistent across sessions.",
      ],
    },
    {
      id: "a-camera-model",
      title: "A pixel is a ray: the pinhole model reduces a camera to a focal length and a principal point",
      concept: "Pinhole model and intrinsics",
      definition:
        "The **pinhole camera model** says a 3D point (X, Y, Z) in the camera frame lands at pixel u = fx * X / Z + cx, v = fy * Y / Z + cy. The four numbers fx, fy, cx, cy form the **intrinsic matrix** K. The **focal length** in pixels, fx, is the physical focal length divided by the pixel pitch, and it sets the **field of view**: horizontal FoV = 2 * atan(W / (2 * fx)) for an image W pixels wide. The **principal point** (cx, cy) is where the optical axis meets the image, usually near the center. Dividing by Z throws depth away: every point along one ray lands on the same pixel. That is why a pixel is a ray, and why 2D-3D matching needs K to turn pixels into directions. Real lenses add **distortion**. Radial terms k1, k2 bend straight lines into barrel or pincushion shapes, and tangential terms p1, p2 model a slightly misaligned lens. The usual model multiplies normalized coordinates by 1 + k1 r^2 + k2 r^4 before applying K. Resizing or cropping an image changes K, so scale the focal lengths and principal point with the image and leave the distortion coefficients alone.",
      why:
        "Every geometric step after matching, PnP, triangulation, the essential matrix, assumes you can turn a pixel into a direction. Wrong intrinsics put a systematic error into all of them at once, and an optimizer can hide it by moving the camera. A rebuild must either carry K with every image or estimate it. Niantic's description of localizing photos with no metadata makes this a first-class capability, not a preprocessing detail.",
      example:
        "Illustrative phone numbers. A 4032 px wide photo with a 69 degree horizontal FoV has fx = 2016 / tan(34.5 degrees), about 2933 px. A point 10 m ahead and 1 m to the right lands at u = 2933 * 0.1 + 2016, about 2309. Suppose a system without metadata guesses fx = 3226, ten percent too long. The same pixel now back-projects to a ray about 0.5 degrees off, which is roughly 29 px at this point. Across many matches this looks like a consistent pull on the pose, and in a nearby scene it trades off against distance: a longer assumed focal length is partly absorbed by placing the camera farther back. This is the dolly-zoom effect, and it is why a bad focal guess shows up as a wrong position, not only a wrong angle.",
      vega: [
        ["Niantic says", "Most modern devices include camera calibration in the image metadata. When it is unknown, as for historical photographs, Vega estimates it. Postcards and photographs from 1901 to 1990 are localized in maps built from scans made in 2026, and the page reports the horizontal field of view Vega estimated for each."],
        ["Published research", "GeoCalib (2024) deduces focal length and gravity direction from a single image by combining a neural network with geometric optimization. It is evidence that single-image calibration is learnable. Niantic does not say how Vega estimates calibration."],
        ["Inferred", "Niantic says Vega accepts mapping data from consumer 360 degree cameras as well as phones. A rebuild would therefore treat a pixel as a ray, with a per-camera model mapping pixels to rays, so that pinhole, fisheye and spherical cameras share every later stage. Niantic has not described its camera abstraction."],
      ],
      insider:
        "In practice K arrives from three places: per-frame values from the device AR framework, EXIF metadata (the focal length is often a 35 mm equivalent that you must convert), or a checkerboard calibration done once per camera. Store K with every image, because zoom, crop, digital stabilization and sensor mode changes alter it between frames of one video. Decide early whether to undistort once at ingestion or to keep distortion inside the projection function. Undistorting keeps every solver pure pinhole but loses border pixels on strong wide-angle lenses. Write a round-trip test that projects random 3D points and unprojects them, with error below 0.01 px, and log estimated versus metadata focal length per dataset to catch bad metadata.",
      code: {
        lang: "python",
        text: `import numpy as np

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
    return np.degrees(2 * np.arctan(width / (2 * K[0, 0])))`,
      },
      trap:
        "People assume intrinsics only matter in a calibration lab and that a network can ignore them. They matter in every geometric step. A second error is to reuse K after resizing or cropping an image: K must be scaled with the image while the distortion coefficients stay the same. A third is to apply a pinhole model to a fisheye or 360 degree capture, which is wrong at the edges, so the camera type has to be a field of the data.",
      deeper:
        "Field of view and focal length are one number once the sensor width is fixed. A 90 degree horizontal FoV means fx equals W / 2. A 60 degree FoV means fx = W / (2 * tan 30 degrees), about 0.87 W. Wide-angle phone lenses show strong distortion that pinhole plus two radial terms models poorly, and OpenCV carries a separate fisheye model for that reason. Principal point offsets of a few tens of pixels matter less than the focal length. Rolling shutter exposes image rows at different times, so fast motion adds a pose error that no static intrinsic matrix can express. Zoom lenses change f between frames. Single-image calibration works by reading cues such as vertical lines and the horizon, which is how methods like GeoCalib recover focal length and gravity together. For a scanned postcard the lens is unknown, the crop is arbitrary and the borders are vignetted, so the pose solver has to treat focal length as an extra unknown. One option is a minimal solver with unknown focal length, which needs more correspondences and becomes unstable at narrow fields of view, where focal length and distance are nearly interchangeable.",
      jots: ["Pixel = ray, depth is lost", "K: fx, fy, cx, cy", "Resize the image, rescale K", "Unknown focal length biases position"],
      terms: [
        ["Intrinsic matrix K", "The 3x3 matrix of focal lengths and principal point that maps camera-frame points to pixels."],
        ["Focal length (pixels)", "Physical focal length divided by pixel pitch; sets the field of view."],
        ["Principal point", "The pixel where the optical axis hits the image, near the center."],
        ["Field of view", "The angle the image spans: 2 * atan(W / (2 * fx)) horizontally."],
        ["Radial distortion", "Lens effect that bends lines by a factor depending on distance from the center."],
        ["Normalized image coordinates", "The ratios X/Z and Y/Z, before K is applied."],
      ],
      refs: ["a-opencv", "a-niantic-loc", "a-geocalib", "a-hz"],
      check: {
        q: "You downscale a photo to half its width and height. What must you do to K?",
        choices: [
          "Halve fx, fy, cx and cy; keep the distortion coefficients",
          "Halve only fx and fy; the principal point stays",
          "Nothing, because K does not depend on image resolution",
        ],
        answer: 0,
        why: "Focal length in pixels and the principal point are measured in pixels, so they shrink with the image. The distortion coefficients act on normalized coordinates, which do not change with resolution.",
      },
      ask: [
        "What are camera intrinsics, what goes wrong when they are unknown, and how would you localize a photo with no metadata?",
        "A strong answer defines K as focal lengths and principal point, plus distortion, and says a pixel is only a ray once K is known. It explains that a wrong focal length biases angles and, in nearby scenes, trades off against distance. For metadata-free photos it proposes estimating focal length or field of view, either from single-image cues such as vanishing lines and gravity, or jointly with the pose using more correspondences, and reporting the estimate. It also says to store K per image, rescale on resize, and use a ray-based camera abstraction for fisheye and 360 cameras.",
      ],
    },
    {
      id: "a-poses-se3",
      title: "A pose is a rotation plus a translation, and the direction you store it in causes half of all bugs",
      concept: "Rotations and SE(3)",
      definition:
        "A **rotation** can be written four ways. A 3x3 **rotation matrix** R has nine entries but three degrees of freedom: its columns are orthonormal and det(R) = +1. An **axis-angle** vector has three numbers: its direction is the axis and its length is the angle. A **unit quaternion** has four numbers of norm one, and q and -q give the same rotation. **Euler angles** are three numbers that suffer **gimbal lock**. Adding a translation t gives a rigid transform, an element of **SE(3)**, written as the 4x4 matrix [R t; 0 1]. Two directions exist. **T_cw** maps world points into the camera frame: X_c = R X_w + t. **T_wc** is its inverse, with rotation R^T and translation -R^T t, and the camera center in the world is C = -R^T t. Codebases differ on which they store and on the camera axes: OpenCV uses x right, y down, z forward, while many graphics stacks use y up and a camera looking down the negative z axis. Two more ideas matter. **Gravity**: an inertial sensor reveals which way is down, fixing roll and pitch and leaving four unknowns. **Metric frame**: if the units are meters, the pose carries real distances.",
      why:
        "A localizer that is right but stored in the wrong convention is wrong. Mapping poses arrive from different devices and tools, each with its own direction and axes, and a rebuild trains on hundreds of millions of such images. One silent flip in a data source poisons the labels for that source. Gravity and metric units are not details either: they decide how many unknowns remain and whether the output means anything in meters.",
      example:
        "Illustrative numbers. A camera stands at world position C = (4, 0, 2) and is turned 90 degrees about the vertical axis. Its world-to-camera rotation is R = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], so R C = (2, 0, -4) and the stored translation is t = -R C = (-2, 0, 4). A data loader that reads t as the camera position puts the camera at (-2, 0, 4), which is sqrt(36 + 4), about 6.3 m from the real position. The images and the 3D points are perfect and the pose is still wrong. This is the standard failure, and it is invisible in aggregate statistics until the whole source is checked against a reprojection test.",
      vega: [
        ["Niantic says", "Vega's outputs are metric: it estimates the relative position between map and query images in meters. Mapping image poses are often reported by visual-inertial odometry and SLAM systems running on the scanning device, or provided by structure-from-motion preprocessing software."],
        ["Inferred", "A rebuild would fix one convention at the data boundary: one pose direction, one camera axis convention, meters, gravity-aligned where gravity is known. Every source is converted on ingestion and checked by projecting known 3D points. Niantic has not described its conventions."],
      ],
      insider:
        "Write a small, tested pose library and ban raw 4x4 matrices in feature code. Name every variable with its direction, for example T_cam_from_world, and fail loudly on a mismatch. Unit tests: T times its inverse is the identity, composition order is right, and a synthetic 3D point projects to the expected pixel under both directions. For data sources, add an automatic check that reprojects a few triangulated points and flags a source whose error jumps. For learning, do not regress quaternions or Euler angles directly as network outputs; use a continuous representation such as the 6D one from Zhou et al., or predict scene coordinates and let a solver produce the pose. For interpolation use spherical interpolation, never elementwise matrix averaging.",
      trap:
        "The trap is to treat the translation part of a world-to-camera matrix as the camera position, or to average or interpolate rotation matrices entry by entry. The first moves every camera to the wrong place, as the example shows. The second produces a matrix that is not a rotation. Quaternions also double-cover: q and -q are the same rotation, so a naive loss can punish a correct answer.",
      deeper:
        "SE(3) is a group, not a vector space, so you cannot add poses. Optimizers such as Levenberg-Marquardt update a pose by a small step in the tangent space, a six-vector called a twist (three rotation, three translation), then map it back with the exponential map. Sola's tutorial is a compact reference. Composition chains transforms: T_a_from_c = T_a_from_b * T_b_from_c, and errors in a chain add up, which is why pose graphs exist. If scale is unknown the group grows to Sim(3), seven degrees of freedom, which is what monocular reconstruction gives you before scale is fixed. Rotation error should be measured as the angle of R_gt^T R_est, which is invariant to the frame, and not as a difference of Euler angles. For learning, Zhou et al. show that for 3D rotations every representation in four or fewer real dimensions is discontinuous, which explains why direct regression of quaternions and Euler angles is hard, while 5D and 6D representations are continuous. Gravity-aligned frames also help augmentation: if roll and pitch are known and small, a model needs to cover far less orientation variation.",
      jots: ["Rotation: 3 DoF, many encodings", "T_cw and T_wc are inverses", "Camera center C = -R^T t", "Gravity removes roll and pitch"],
      terms: [
        ["SO(3)", "The group of 3D rotations: orthonormal 3x3 matrices with determinant +1."],
        ["SE(3)", "The group of rigid transforms: a rotation plus a translation."],
        ["Quaternion", "A 4-number, unit-norm rotation encoding; q and -q are the same rotation."],
        ["Axis-angle", "A 3-vector whose direction is the rotation axis and whose length is the angle."],
        ["T_cw", "World-to-camera transform; its inverse T_wc places the camera in the world."],
        ["Gravity direction", "The down vector from an inertial sensor; fixes roll and pitch."],
        ["Gimbal lock", "Loss of a degree of freedom in Euler angles at certain orientations."],
      ],
      refs: ["a-opencv", "a-sola", "a-zhou", "a-niantic-loc"],
      check: {
        q: "You hold T_cw = [R | t], the world-to-camera transform. Where is the camera center in the world frame?",
        choices: ["C = -R^T t", "C = t", "C = R t"],
        answer: 0,
        why: "The camera center is the world point that maps to the camera origin: R C + t = 0, so C = -R^T t. Reading t itself as the position is the classic bug.",
      },
      ask: [
        "A teammate loads mapping poses from a new device and localization accuracy collapses. What would you check?",
        "A strong answer starts with convention mismatches: world-to-camera versus camera-to-world, camera axes (y down versus y up, z forward versus backward), quaternion order, and units. It proposes a reprojection test: triangulate or project known 3D points with the new poses and look at pixel error. It mentions gravity alignment, scale and units, and checks that the rotation matrices are orthonormal. It says to fix the conversion at ingestion with named transforms such as T_cam_from_world, add a unit test per source, and report the check in the data manifest.",
      ],
    },
    {
      id: "a-pnp-ransac",
      title: "PnP finds the pose from 2D-3D matches, and RANSAC makes it survive the wrong ones",
      concept: "PnP and RANSAC",
      predict: {
        q: "Only 20 percent of your matches are correct and each RANSAC sample uses 3 matches. About how many iterations give 99 percent confidence of one clean sample?",
        choices: ["About 35", "About 570", "About 46,000"],
        answer: 1,
        why: "N = log(0.01) / log(1 - 0.2^3) = log(0.01) / log(0.992), about 574. The cost grows with the inverse of w to the power s, so a low inlier ratio and a larger sample size multiply quickly.",
      },
      definition:
        "Suppose the map gives n 3D points X_i and the query image shows their pixels u_i. **Perspective-n-Point (PnP)** finds the pose (R, t) that minimizes the **reprojection error**: the pixel distance between u_i and the projection of R X_i + t through K. The minimal case is **P3P**: three correspondences, up to four solutions, with a fourth point to choose between them. **EPnP** handles n points in O(n) time by writing every point as a weighted sum of four control points. Matches come from descriptors or a network, and some are wrong. Least squares averages everything and has no way to reject gross errors. **RANSAC**, random sample consensus, fixes that. Repeatedly draw a minimal random sample, solve for a pose, count the correspondences whose reprojection error is below a pixel **threshold** (the inliers), and keep the pose with the largest **consensus set**. With inlier ratio w and sample size s, drawing at least one all-inlier sample with probability p takes N = log(1 - p) / log(1 - w^s) iterations. A final **refinement** minimizes a robust reprojection error over all inliers with Levenberg-Marquardt, a damped Gauss-Newton method.",
      why:
        "In a feature-matching localizer, PnP-RANSAC is the stage that turns noisy matches into one pose and an inlier count that doubles as a confidence. In a scene-coordinate localizer such as ACE, the network predicts a 3D point per pixel and the same solver finishes the job. Even if Vega's last stage is learned, a rebuild needs this solver as the baseline to test against, as the definition of an inlier, and as the source of the abstain signal: too few inliers means do not answer.",
      example:
        "Illustrative scenario with p = 0.99 and P3P, so s = 3. If half the matches are correct, N = log(0.01) / log(1 - 0.125) = 35 iterations. At 20 percent correct, w^3 = 0.008 and N = 574. At 10 percent, N = 4,603. A 4-point sample at 10 percent needs 46,050. Each iteration costs one minimal solve plus n reprojections, so with 2,000 matches and 4,603 iterations the loop evaluates about 9 million point reprojections for one query. That is a visible slice of a 100 ms budget. Niantic says localizing against a Vega neural map takes under 100 ms on average, and a solver loop like this one is why match quality, not solver speed, is the first lever: better matches raise w and cut N by orders of magnitude.",
      vega: [
        ["Published research", "ACE (2023), the neural-map ancestor Niantic names, finishes with a robust pose solver: a PnP minimal solver in a RANSAC loop, then Levenberg-Marquardt refinement over the inliers. For its experiments it reuses the DSAC* estimator with 64 RANSAC hypotheses and a 10 px inlier threshold."],
        ["Niantic says", "When Vega cannot determine the query pose, it reports a localization failure instead of returning a wrong pose."],
        ["Inferred", "Niantic has not said what Vega's last stage is. If a rebuild predicts dense correspondences or scene coordinates, a robust solver is the natural final stage. If it regresses a pose directly, a solver would only act as a verifier. Chapter E treats both options."],
      ],
      insider:
        "Use a tested library first. OpenCV exposes solvePnPRansac with P3P, EPnP and SQPnP solvers, and its USAC modes list PROSAC sampling and MAGSAC scoring. Set the threshold in pixels at the resolution you ran, and keep it a config value that you tune on validation data, never on the test set. Guard degenerate samples such as collinear points or points that are almost the same pixel. Cap iterations by a time budget and fix the random seed so tests are reproducible. Log inlier count, inlier ratio and reprojection RMSE for every query: they become confidence features and the first thing you read when debugging a failure. Build a synthetic test with random 3D points, a random pose and a chosen outlier fraction, and assert the recovered pose.",
      code: {
        lang: "python",
        text: `import math, random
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
    return refine_lm(best_T, X[best], u[best], K), best`,
      },
      fact: "A P3P problem can have as many as four solutions, and Fischler and Bolles showed that bound is attainable, so a fourth point is used to choose among them.",
      trap:
        "The trap is believing that more iterations or a tighter threshold always improves the answer. Iterations only raise the chance that one sample is outlier-free, and a clean minimal sample of noisy points can still give a poor pose, which is why the refit on all inliers matters. A threshold that is too tight throws away true inliers under noise or distortion, and one that is too loose lets wrong matches in. RANSAC maximizes the count, not correctness, so repeated structure can win with a wrong pose.",
      deeper:
        "The formula assumes independent samples and that an all-inlier minimal sample yields a good model, which noise breaks, so practical systems add local optimization: refit on the current inliers whenever a new best appears (LO-RANSAC). The inlier ratio w is unknown, so the budget is updated as the best consensus grows, as in the code above. PROSAC sorts matches by quality and samples from the best first, so early samples are cleaner. MAGSAC-style scoring avoids a fixed threshold, and MSAC scores by a truncated squared error instead of a count. The cost grows like 1 / w^s, so a smaller sample is worth a lot. If gravity is known, only yaw and three position numbers remain: four unknowns, and each 2D-3D match supplies two equations, so two matches are a minimal sample. At w = 0.1 that cuts N from 4,603 to 459. Finally, learned correspondences with confidence weights raise w and let you sample from the most confident ones, which is the main way a learned front end makes the solver cheaper. Differentiable variants, such as the DSAC family, let the loss flow through the solver during training, which chapter F covers.",
      jots: ["PnP minimizes reprojection error", "RANSAC: sample, fit, count inliers", "N = log(1-p) / log(1-w^s)", "Refit on inliers, then abstain if few"],
      terms: [
        ["PnP", "Perspective-n-Point: pose from n 2D-3D correspondences and known K."],
        ["P3P", "Minimal PnP with 3 points; up to 4 solutions."],
        ["EPnP", "O(n) PnP solver using four virtual control points."],
        ["Reprojection error", "Pixel distance between an observed point and the projection of its 3D point."],
        ["RANSAC", "Random sample consensus: fit minimal samples, keep the model with most inliers."],
        ["Consensus set", "The correspondences that agree with a candidate model within the threshold."],
        ["Levenberg-Marquardt", "A damped Gauss-Newton optimizer used to refine the pose on inliers."],
      ],
      refs: ["a-fischler", "a-kneip", "a-epnp", "a-opencv", "a-ace", "a-niantic-loc"],
      check: {
        q: "Why does a RANSAC localizer refit the pose on all inliers after the sampling loop?",
        choices: [
          "A pose from a minimal sample is exact for those points but noisy overall, so using every inlier averages the noise",
          "The minimal solver only returns rotations, so translation must be added afterward",
          "To raise the number of iterations so the success probability formula holds",
        ],
        answer: 0,
        why: "A minimal sample has no redundancy, so measurement noise in its few points goes straight into the pose. Fitting all inliers uses the redundancy and gives a much more accurate pose.",
      },
      ask: [
        "Your localizer returns a wrong pose on 3 percent of queries. How do you tell whether PnP-RANSAC is at fault?",
        "A strong answer logs per-query inlier count, inlier ratio and reprojection error, and compares failures to successes. Few inliers or low w points to matching, not the solver. A high inlier count with a wrong pose points to repeated structure or symmetric scenes, where RANSAC maximizes the count on the wrong consensus. It checks the iteration budget against N for the observed w, the threshold against pixel noise, and degenerate samples. It proposes a synthetic outlier test of the solver alone, and an abstain rule based on inliers tuned on validation data.",
      ],
    },
    {
      id: "a-scale-ambiguity",
      title: "Images alone cannot tell you the size of the world, so every metric system gets scale from somewhere else",
      concept: "Scale ambiguity",
      predict: {
        q: "You double every 3D point in a scene and also double the distance the camera moved between two photos. What happens to the pixels in the two images?",
        choices: [
          "They are exactly the same as before",
          "Everything appears twice as large in both images",
          "Only the second image changes, by a factor of two",
        ],
        answer: 0,
        why: "Projection divides by depth. Doubling every X, Y, Z and every camera position leaves the ratios X/Z and Y/Z unchanged, so the pixels are identical. That is the scale ambiguity.",
      },
      definition:
        "Take two calibrated views of one scene. Corresponding normalized image points x1 and x2 satisfy x2^T E x1 = 0, where **E = [t]x R** is the **essential matrix**, R is the rotation between the cameras and [t]x is the cross-product matrix of the translation. E has five degrees of freedom: three for R and only two for the direction of t. Nistér's **five-point algorithm** solves for E from five correspondences by finding the roots of a tenth-degree polynomial, which gives up to ten candidates and is usually run inside RANSAC. An SVD of E gives four candidate (R, t) pairs, and **cheirality**, the requirement that triangulated points lie in front of both cameras, picks one. What you get is t only up to scale, with unit length. This is not a weakness of the solver. If you multiply every 3D point and every camera position by s, the projection u = f X / Z is unchanged, so the images are identical. That freedom is the **scale ambiguity**. Scale has to come from outside: metric mapping poses from VIO, LiDAR or GPS, a known distance between two views, a stereo baseline, an inertial sensor, or a learned prior such as a door is about 2 m tall.",
      why:
        "A metric answer is the product promise: put a virtual object 2 m in front of the user, not some units away. With posed, metric mapping images the map carries the scale and PnP returns meters for free. The hard case is the single reference image, where Niantic says Vega must infer scale from image cues. Knowing where scale enters tells a rebuild which inputs to demand, which errors to expect, multiplicative and not additive, and how to evaluate scale separately from direction.",
      example:
        "Illustrative numbers. With fx = 2933 px, a 2 m tall statue seen from 6 m is 2933 * 2 / 6, about 977 px tall in the image. A 1 m statue seen from 3 m is 2933 * 1 / 3, also about 977 px. The pixels cannot tell them apart. Now a system that guesses 1.5 m for the 2 m statue shrinks every translation it reports by a factor of 0.75. A query that is truly 2.0 m to the side comes out as 1.5 m. That is a 0.5 m error from a perfect geometry pipeline, and it grows in proportion to the distance, which is why single-image localization is judged with metrics that treat scale errors explicitly.",
      vega: [
        ["Niantic says", "With a single reference image the map has no information about scale: is the statue 1.5 m or 2 m tall? Vega, whose outputs are metric, has to infer the scale from image cues, such as the typical size of plants or objects in the background. Giving it multiple query images with known distances between them lets it estimate the scale more precisely."],
        ["Published research", "The Map-free relocalization paper (ECCV 2022) notes that feature matching between two images gives relative pose with no absolute scale and calls resolving it the key problem. Its two baseline families are relative pose regression, and feature matching combined with single-image depth prediction."],
        ["Inferred", "When mapping poses are metric, a rebuild gets its scale from the map, and the ambiguity returns only for single-image maps and unposed mapping. Niantic has not described how Vega represents scale internally."],
      ],
      insider:
        "A classical map-free pipeline is a matcher, an essential matrix from 5-point RANSAC for rotation and translation direction, and a monocular depth network that sets the scale: choose the scale that makes the matched points' depths in the two images agree. For metric maps, none of this is needed because PnP against metric 3D points gives meters directly. For multi-frame queries, device VIO supplies the distance between frames, which fixes scale in one step. Evaluate scale separately: report the median ratio of estimated to true scale on a log axis, and the share of queries within 25 percent. Data must have metric ground truth, which means LiDAR, calibrated rigs or VIO-quality poses.",
      code: {
        lang: "python",
        text: `import numpy as np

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
    return t_unit * known_baseline_m`,
      },
      trap:
        "The trap is to think scale is just a missing parameter that more correspondences or a better solver will find. It is a gauge freedom: no number of points in calibrated images fixes it, because all of them are consistent with every scale. A second wrong belief is that a depth network removes the ambiguity. It replaces it with a prior, and a prior that is 25 percent off gives a 25 percent translation error.",
      deeper:
        "Several degenerate cases sit next to scale. With a pure rotation the baseline is zero, E is undefined and the images relate by a homography. For a planar scene the homography decomposition gives two solutions. With a small baseline, triangulation is poorly conditioned. The five-point solver needs fewer points than the eight-point algorithm, which matters inside RANSAC because N grows with the sample size. In monocular SLAM, scale is chosen at start and drifts, which is why loop closures and inertial data matter. Visual-inertial odometry gets metric scale because an accelerometer measures real acceleration, and Niantic notes that mapping poses often come from such systems. Learned metric depth effectively memorizes size priors by category, so its errors tend to be multiplicative and correlated across a scene. That is also why Niantic frames world knowledge, such as objects having a front and a back of similar size, as something the model learns from many places. Multi-frame queries help twice: they give a baseline for scale and more views for matching. A rebuild should track scale error as its own metric and not hide it inside a translation average.",
      jots: ["Projection divides by depth", "E gives rotation and direction only", "Scale needs an outside signal", "Depth priors turn into scale errors"],
      terms: [
        ["Essential matrix", "E = [t]x R: relates normalized points between two calibrated views."],
        ["Five-point algorithm", "Nistér's solver for E from 5 correspondences, with up to 10 candidates."],
        ["Cheirality", "The check that triangulated points lie in front of both cameras."],
        ["Scale ambiguity", "Images are unchanged if the scene and camera motion are scaled together."],
        ["Baseline", "The distance between two camera centers."],
        ["Sim(3)", "Similarity transforms: rotation, translation and a scale, 7 degrees of freedom."],
      ],
      refs: ["a-hz", "a-nister", "a-mapfree", "a-niantic-loc"],
      check: {
        q: "Which of these actually fixes the metric scale of a two-view reconstruction?",
        choices: [
          "A known distance between the two camera positions",
          "More correspondences between the two images",
          "A more accurate essential matrix solver",
        ],
        answer: 0,
        why: "Scale is not observable from image measurements, so extra points or a better solver change nothing. A known distance, a metric map, an inertial sensor or a learned size prior provides it from outside.",
      },
      ask: [
        "Why can't a monocular system know the scale of the scene, and how would you get metric poses for a single-image map?",
        "A strong answer shows that projection divides by depth, so scaling the scene and camera translation together leaves the image unchanged, and that the essential matrix only gives translation direction. It lists the scale sources: metric mapping poses, known baselines between frames, inertial data, stereo, and learned size or depth priors. For a single-image map it says the prior is the only source, so errors are multiplicative and should be evaluated separately, and multi-frame queries with known motion can tighten the estimate. It adds a confidence output so the product can abstain when the scale is uncertain.",
      ],
    },
    {
      id: "a-metrics",
      title: "Report translation and rotation error separately, and pick thresholds that match the product",
      concept: "Pose error metrics",
      definition:
        "Pose error splits into two numbers. **Translation error** is the Euclidean distance between estimated and true camera centers, in meters. **Rotation error** is the angle of the rotation that aligns the two orientations, from 2 cos(alpha) = trace(R_gt^-1 R_est) - 1, in degrees. Benchmarks then report **recall at a threshold**: the share of queries with both errors below (X m, Y degrees). Common operating points are (5 cm, 5 degrees) on the indoor 7-Scenes dataset, used by ACE, and (0.25 m, 2 degrees), (0.5 m, 5 degrees) and (5 m, 10 degrees) for outdoor changing-condition benchmarks. Aachen night queries use looser values because their ground truth is less certain. Statistics matter: the **median** error is robust and shows typical quality, while the **mean** is dragged up by catastrophic failures and shows whether any exist. Map-free relocalization adds the **Virtual Correspondence Reprojection Error (VCRE)**: project a 3D grid of virtual points, 4 by 7 by 7 at 30 cm spacing and 1.8 m in front of the camera, with the true and the estimated pose, and average the pixel distance. A pose counts as acceptable under 5 or 10 percent of the image diagonal, and a confidence lets a system abstain.",
      why:
        "A metric you choose now steers every later decision: which model wins, which data to collect, when a map is good enough. A single median hides the failures users remember, and a single mean is dominated by a few wild outliers. A rebuild needs a small panel of metrics, recall at several thresholds, median, mean and failure rate, computed from raw per-query errors so any slice can be recomputed.",
      example:
        "Illustrative: 1,000 queries. 800 are off by 4 cm, 100 by 20 cm, 60 by 1.5 m and 40 by 30 m. The median is 4 cm, which sounds excellent. The mean is (32 + 20 + 90 + 1,200) / 1,000, about 1.34 m, which sounds terrible and is driven by 40 failures. Recall tells the real story: 80 percent are within 5 cm, 90 percent within 25 cm and 96 percent within 5 m. Both facts are true, and a product team needs both: typical accuracy and how often a user gets thrown 30 m away. If those 40 queries had been flagged as failures, the user would see an honest no answer instead.",
      vega: [
        ["Niantic says", "Vega ranks first on average over five public datasets against eight relocalization methods. Niantic reports a mean position error of 17 cm and a median of 11 cm averaged over those datasets, with failures falling back to image retrieval, and says the low mean shows there are no outlier estimates with extreme errors."],
        ["Niantic says", "On the Map-free leaderboard, Niantic reports a median position error of 0.29 m for a single reference image and 0.23 m for a 9-frame burst. In the chart, the nearest entries are MASt3R (Ess.Mat + D.Scale) at 0.37 m and DUNE (ViT-Base) + MASt3R at 0.39 m, and Niantic says Vega ranks first, ahead of 35 other entries on the public leaderboard."],
        ["Reported", "MIT Technology Review reports an average error of about 17 cm inside a built map. The test behind that number is not specified there, so treat it as a headline and not as a benchmark."],
        ["Published research", "The Map-free paper defines VCRE and a confidence-aware precision curve: models that cannot estimate a confidence have a flat precision curve. Niantic's chart uses the area under the VCRE curve with a 45 px threshold."],
      ],
      insider:
        "Store the raw per-query errors, never only the aggregates. Treat a failed or abstained query as an infinite error in recall and report the abstain rate next to it, so a model cannot look good by refusing hard cases. Clamp the argument of arccos to [-1, 1] before computing rotation error, or you get NaNs from rounding. Stratify results by difficulty bucket, time gap between mapping and query, map size and place type, and add bootstrap confidence intervals so a 1 point gain is not chased. Remember the ground truth has its own error, often from SfM, so differences below that noise floor are not measurable. Unit-test the metric code with synthetic rotations of known angle.",
      code: {
        lang: "python",
        text: `import numpy as np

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
}`,
      },
      trap:
        "The trap is quoting one median as accuracy. A median says nothing about the worst 5 percent, and a model can improve its median while getting worse on failures. Another is comparing numbers across benchmarks as if they were the same test: 17 cm on one dataset mix, 0.29 m on Map-free and a press figure with no stated test measure different things, and each depends on its ground truth, thresholds and failure handling.",
      deeper:
        "Rotation and translation errors couple in the image: a 1 degree rotation error moves a point 20 m away by about 0.35 m, so a pose that looks good by translation can misplace distant AR content. VCRE folds both into pixels at an assumed content distance, which is why it suits AR, and the 5 percent and 10 percent diagonal thresholds are deliberately generous for single-image scale guessing. Recall at a threshold is a coarse view of the error cumulative distribution, so plot the whole CDF when you can. Thresholds should come from the product: 5 cm and 5 degrees is tight AR on a desk, 25 cm is room scale, and 5 m is a navigation hint. Confidence turns a pose estimator into a decision system, and the evaluation becomes a trade-off curve of coverage versus precision, which chapter H builds. Be careful with averages over datasets: Niantic's headline figure is an average over five datasets of different size and difficulty, so it is not a per-frame mean. Finally, ground truth from SfM or VIO has its own centimeter-level error, so the best possible score is bounded and a method can look equal to it without being equal to the truth.",
      jots: ["Translation in meters, rotation in degrees", "Recall needs both thresholds met", "Median shows typical, mean shows failures", "Failures count as misses, not as gaps"],
      terms: [
        ["Translation error", "Distance between estimated and true camera centers."],
        ["Rotation error", "Angle of the rotation between estimated and true orientation."],
        ["Recall at threshold", "Share of queries with translation and rotation error both under the limits."],
        ["VCRE", "Virtual Correspondence Reprojection Error: pixel error of virtual 3D points under the true and estimated pose."],
        ["Precision curve", "Accuracy of accepted queries as the confidence threshold rises."],
      ],
      refs: ["a-sattler", "a-ace", "a-mapfree", "a-niantic-loc", "a-niantic-embed", "a-mit-tr"],
      check: {
        q: "A localizer has a median error of 3 cm and a mean error of 40 cm. What does the gap most likely mean?",
        choices: [
          "A small share of queries have very large errors that drag the mean up",
          "The median is wrong, because the mean is always the better summary",
          "The translation and rotation thresholds were set too tight",
        ],
        answer: 0,
        why: "The median ignores how bad the worst cases are, while the mean is sensitive to them. A big gap means most queries are accurate and a few are far off, which calls for recall at several thresholds and a look at the failures.",
      },
      ask: [
        "How would you evaluate a Vega-like localizer, and why not just report the median error?",
        "A strong answer reports translation and rotation separately, recall at several (meters, degrees) thresholds that match product use, median and mean, and the failure and abstain rate, with failures counted as misses. It stratifies by difficulty, time gap and map size, uses bootstrap intervals, and notes the ground truth noise floor. It mentions VCRE and confidence-aware precision for the map-free setting where scale is guessed. It explains that the median hides catastrophic failures while the mean exposes them, and that cross-benchmark numbers are not comparable without the same protocol.",
      ],
    },
  ],
  labs: [ransacLab, scaleLab],
  sources: {
    "a-niantic-loc": ["Niantic Spatial · Vega for Localization", "Source for the localization task definition, neural maps, metric single-image maps, calibration estimation, failure reporting and the Map-free ranking.", "https://www.nianticspatial.com/blog/vega-localization"],
    "a-niantic-embed": ["Niantic Spatial · Vega localization post, embedded charts", "The benchmark and Map-free charts embedded in the localization post: mean and median errors, baselines and AUC; the page's title says draft.", "https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html"],
    "a-niantic-vega": ["Niantic Spatial · Introducing Vega", "Source for the announcement: envisioned inputs, cross-view localization and positioning where GPS is weak.", "https://www.nianticspatial.com/blog/vega"],
    "a-mit-tr": ["MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world", "Press report of an average error of about 17 cm inside a built map; the test is not specified.", "https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/"],
    "a-hz": ["Hartley and Zisserman · Multiple View Geometry in Computer Vision", "Standard reference for the pinhole model, epipolar geometry, the essential matrix and its decomposition.", "https://www.robots.ox.ac.uk/~vgg/hzbook/"],
    "a-fischler": ["Fischler and Bolles · Random Sample Consensus (CACM 1981)", "Original RANSAC paper: the iteration formula, and the result that P3P has at most four solutions.", "https://www.cs.ait.ac.th/~mdailey/cvreadings/Fischler-RANSAC.pdf"],
    "a-kneip": ["Kneip, Scaramuzza and Siegwart · A novel parametrization of the P3P problem (CVPR 2011)", "Direct P3P solver, up to four solutions disambiguated by a fourth point, suited to RANSAC.", "https://rpg.ifi.uzh.ch/docs/CVPR11_kneip.pdf"],
    "a-epnp": ["Lepetit, Moreno-Noguer and Fua · EPnP: an accurate O(n) solution to the PnP problem", "Non-iterative O(n) PnP solver for many points.", "https://www.epfl.ch/labs/cvlab/software/multi-view-stereo/epnp/"],
    "a-nister": ["Nister · An efficient solution to the five-point relative pose problem (PAMI 2004)", "Five-point solver for the essential matrix via a tenth-degree polynomial.", "https://www-users.cse.umn.edu/~hspark/CSci5980/nister.pdf"],
    "a-opencv": ["OpenCV · Camera calibration and 3D reconstruction (calib3d)", "Pinhole and distortion model, K, scaling K with the image, the world-to-camera transform and its inverse, and the PnP and RANSAC options.", "https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html"],
    "a-sola": ["Sola, Deray and Atchuthan · A micro Lie theory for state estimation in robotics", "Compact reference for SO(3), SE(3), the exponential map and tangent-space updates.", "https://arxiv.org/abs/1812.01537"],
    "a-zhou": ["Zhou et al. · On the continuity of rotation representations in neural networks", "Shows quaternions and Euler angles are discontinuous targets for networks, and 5D and 6D representations are continuous.", "https://arxiv.org/abs/1812.07035"],
    "a-geocalib": ["GeoCalib · Learning single-image calibration with geometric optimization", "Research on deducing focal length and gravity direction from a single image.", "https://arxiv.org/abs/2409.06704"],
    "a-ace": ["Brachmann et al. · Accelerated Coordinate Encoding (ACE), CVPR 2023", "Neural-map ancestor: PnP-RANSAC on predicted scene coordinates, 4 MB maps, and the 5 cm 5 degree metric on 7-Scenes.", "https://arxiv.org/abs/2305.14059"],
    "a-mapfree": ["Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022)", "Defines the single-image task, the scale problem and the VCRE metric with confidence-aware precision.", "https://arxiv.org/abs/2210.05494"],
    "a-sattler": ["Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018)", "Rotation error formula and the (0.25 m, 2 deg), (0.5 m, 5 deg), (5 m, 10 deg) recall thresholds.", "https://arxiv.org/abs/1707.09092"],
  },
};
