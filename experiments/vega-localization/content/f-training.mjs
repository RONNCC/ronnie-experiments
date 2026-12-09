import robustLoss from "../labs/f-training.mjs";

export default {
  id: "F",
  slug: "training",
  title: "Train on reprojection, learn your own confidence, and keep the GPUs fed",
  topic: "Training",
  intro:
    "The architecture in chapter 5 says what the model can express. Training decides what it actually learns. This chapter follows the recipe in the order a team would build it: the loss that ties a prediction to a camera pose, the confidence that says which predictions to trust, the extra heads that give the encoder more to learn from, the teacher models that supply labels the data engine lacks, the scaling choices that set the budget, and the infrastructure that keeps a 100-million-image job running. Niantic has published no Vega training recipe, so most of it rests on the research Vega descends from.",
  lessons: [
    {
      id: "f-objectives",
      title: "Train on reprojection error, and cap what a hopeless pixel can cost",
      concept: "Reprojection and robust losses",
      predict: {
        q: "A coordinate head predicts a point 400 pixels off in the image for a pixel on the sky. The loss is plain squared reprojection error. How does that pixel's gradient compare with a good pixel that is 2 pixels off?",
        choices: [
          "About the same, because gradients are normalized per pixel",
          "About 200 times larger, so it dominates the batch",
          "Zero, because the point is invalid",
        ],
        answer: 1,
        why: "For squared error the gradient equals the error itself, so a 400 px miss pulls 200 times harder than a 2 px miss. That is the case robust kernels exist for: they cap or flatten the influence of pixels a solver would discard anyway.",
      },
      definition:
        "Training a localization model means choosing what the network is punished for. Four families exist. A **3D coordinate loss** compares each predicted scene point with a ground-truth point, and needs depth or a mesh for every training image. A **reprojection loss** projects the predicted 3D point through the known camera pose and intrinsics and compares the landing pixel with the pixel that was asked about. It needs only posed RGB images, which is why scene coordinate regression (SCR) systems such as DSAC* and ACE use it. A **pose loss through a differentiable solver** runs a RANSAC pose solver on the predictions, compares the pose with ground truth and backpropagates through the solver. DSAC makes this possible with soft inlier counting and approximate gradients for PnP and refinement. Finally, **pointmap regression**, used by DUSt3R and MASt3R, regresses 3D points directly with a scale-normalized Euclidean loss. Whatever the family, a **robust kernel** ρ(r) sets how much a residual r costs. Squared error (L2) has influence ρ'(r) = r, so one wild prediction dominates. L1 caps the influence at a constant. **Huber** is quadratic below a knee and linear above it. **Geman-McClure** and tanh clamps flatten out, so a hopeless pixel stops pulling.",
      why:
        "Mapping images are full of pixels no network can predict: sky, glass, moving people, regions seen once. A loss that charges them in full wrecks the pixels that matter, and at query time a RANSAC solver ignores those pixels anyway. The training loss should mirror that: spend gradient on the points the solver will keep. The loss family also fixes your data bill. Per-pixel depth is rare at the scale of hundreds of millions of images, while camera poses are usually cheaper to obtain.",
      example:
        "Illustrative numbers, one image with 10,000 predicted pixels. 8,000 are within 2 px. 2,000 sit on sky, glass or a passing car and miss by 100 to 600 px. Under squared error the bad pixels carry gradients 50 to 300 times the good ones, so a fifth of the pixels supply most of the gradient. Cap the pixel error with a tanh clamp at a threshold of 10 px and the gradient of a 3 px error is about 0.92 of full strength, while a 40 px error keeps about 0.001. The bad pixels fall silent. The good pixels keep learning.",
      vega: [
        ["Niantic says", "Vega was trained on hundreds of thousands of places and hundreds of millions of images, and it reports a failure when it cannot determine a pose. The training objective itself is not published."],
        ["Published research", "ACE, which Niantic names as Vega's conceptual ancestor, trains a scene head with a pixel reprojection loss clamped by tanh. Its threshold shrinks from 50 px to 1 px over training."],
        ["Inferred", "A model that takes posed mapping images could pair a reprojection term, which needs only poses, with a metric 3D term where depth exists. This is a design option, because the Vega loss is unpublished."],
      ],
      insider:
        "Write the loss as a pure function and test it on a synthetic camera before any training run. Project known 3D points with a known pose and check the loss is exactly zero. Move the pose by a known amount and check the loss grows as expected. Run a numerical gradient check, because the clamp and the invalid-point branch are where sign errors hide. In training, log the share of pixels under the current threshold, per place and per capture condition. A flat share means the schedule is too fast or the data labels are noisy. Predictions behind the camera or absurdly far make the projection undefined, so give them a separate fallback target, as ACE does with a dummy point at 10 m depth.",
      code: {
        lang: "python",
        text: `def reproj_loss(Y, T_wc, K, x, tau):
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
    return (1.0 - t * t) ** 0.5 * tau_max + tau_min  # circular: starts near 51, ends at 1`,
      },
      fact:
        "ACE builds a buffer of 8 million backbone features in one minute, then trains four minutes with batch size 5,120 and ends with a 4 MB map.",
      trap:
        "The trap is to train on the metric you are scored on: pose error after RANSAC. It is sparse, noisy and slow. The ACE paper reports that end-to-end training through the solver in DSAC* used half the training time for about 10% of the parameter updates. ACE replaced it with a pixel loss whose threshold tightens over training, and kept the accuracy.",
      deeper:
        "Barron's general robust loss puts the kernels on one dial. A shape parameter α gives L2 at 2, Charbonnier at 1, Cauchy at 0 and Geman-McClure at −2, with a scale c setting the width of the quadratic bowl near zero. Lowering α makes the kernel more forgiving of outliers and also less convex, which means gradient descent can settle on the wrong answer. That is why recipes start soft and tighten. ACE's circular schedule is exactly this: a loose threshold early lets the network find the global layout, and a tight one later makes it spend capacity on points RANSAC would keep. Lab f-robust-loss shows the same effect in a toy: Geman-McClure, started from the L1 solution, ignores 30% outliers, and degrades sharply by 50%, where outliers are half the data. Pointmap losses add a scale issue. DUSt3R divides prediction and ground truth by their mean distance to the origin, which makes outputs scale-free. MASt3R drops the normalization for the predictions when the ground truth is metric, so outputs become metric, which map-free relocalization needs. A rebuild chooses per dataset whether labels are metric.",
      jots: ["Reprojection loss needs only poses", "Robust kernel caps outlier influence", "Tighten threshold over training", "Geman-McClure needs a good start"],
      terms: [
        ["Reprojection error", "Pixel distance between where a predicted 3D point lands under the true pose and where it should land."],
        ["Robust kernel", "A loss shape that stops large residuals from dominating, such as L1, Huber or Geman-McClure."],
        ["Influence function", "The derivative of the loss with respect to the residual: how hard one residual pulls."],
        ["Differentiable RANSAC (DSAC)", "A RANSAC variant with soft scoring so a pose loss can backpropagate to the network."],
      ],
      refs: ["f-ace", "f-dsacstar", "f-dust3r", "f-mast3r", "f-barron", "f-vega"],
      check: {
        q: "ACE shrinks a tanh clamp threshold from 50 px to 1 px during training. What does that schedule do?",
        choices: [
          "It makes the loss convex so training cannot get stuck",
          "It lets early training explore with a loose kernel, then focuses on points RANSAC would keep",
          "It raises the learning rate in the second half of training",
        ],
        answer: 1,
        why: "The threshold decides which predictions still receive meaningful gradient. Loose early, the network learns the global layout. Tight late, it refines the points a solver would keep and ignores the rest. The kernel is not convex at any setting.",
      },
      ask: [
        "Why train a coordinate regressor with a reprojection loss instead of a 3D distance loss, and what does a robust kernel add?",
        "A strong answer says reprojection needs only posed RGB, while a 3D loss needs depth or a mesh for every image, which does not scale to a data engine of hundreds of millions of images. Then it names the failure of L2: pixels that cannot be predicted, such as sky, glass or moving objects, produce huge residuals and dominate the gradient. A robust kernel caps or flattens their influence, matching what RANSAC does at test time. It mentions the tightening schedule from ACE, from 50 px to 1 px, as a cheap stand-in for end-to-end training through the solver. It also admits the trade-off: non-convex kernels need a soft start, and the loss should be unit-tested on a synthetic camera.",
      ],
    },

    {
      id: "f-confidence",
      title: "Make the model say how sure it is, trained by the same loss",
      concept: "Confidence and calibration",
      predict: {
        q: "A DUSt3R-style loss multiplies each pixel's error by a confidence C and subtracts α log C. One pixel's error is always about 10 times larger than the others. Where does its confidence settle?",
        choices: [
          "About 10 times higher, because it needs more weight",
          "About the same as the others",
          "About 10 times lower, because the optimum is inversely proportional to the error",
        ],
        answer: 2,
        why: "For a fixed error ℓ the loss Cℓ − α log C is minimized at C = α/ℓ. A pixel with ten times the error gets one tenth the confidence, so the network pays less for being wrong where it cannot be right.",
      },
      definition:
        "A model that outputs a pose should also output how much to trust it. **Aleatoric uncertainty** is noise in the observation itself: a blurred frame, a textureless wall, a view of the sky. **Epistemic uncertainty** is the model's own ignorance, which more data could remove (Kendall and Gal). A **confidence-weighted loss** learns aleatoric uncertainty with no extra labels. Kendall and Gal train the network to predict a log variance s per output and minimize ½·exp(−s)·error² + ½·s: the first term discounts hard pixels, the second stops the network from calling everything hard. DUSt3R writes the same idea as a per-pixel loss C·ℓ − α·log C, with C = 1 + exp(C̃) kept above 1 and α a regularization weight. The result is a **confidence map**. A confidence is only useful if it is **calibrated**: among predictions at 80% confidence, about 80% should be right. **Expected calibration error (ECE)** bins predictions by confidence and averages the gap between accuracy and mean confidence, weighted by bin size. Guo and colleagues found modern networks poorly calibrated and showed that **temperature scaling**, one scalar fitted on held-out data, often fixes it.",
      why:
        "Vega must localize and also know when it cannot. A per-point confidence feeds a weighted pose solver, filters image pairs when mapping without poses, and gives the abstention signal for a failure report. Training it jointly costs one extra output channel. Getting it calibrated costs a held-out set that the model never trained on.",
      example:
        "Illustrative numbers. Take α = 1. A pixel with typical error 0.05 m settles near C = α/ℓ = 20. A pixel with error 0.2 m settles near 5. A pixel with error 2 m would want 0.5, but C stays above 1, so it sits at the floor and its error barely counts. Now the calibration check. Of 1,000 localizations, 600 have confidence near 0.95 and 540 are right (accuracy 0.90). 300 sit near 0.75 and 186 are right (0.62). 100 sit near 0.30 and 20 are right (0.20). ECE = 0.6 × 0.05 + 0.3 × 0.13 + 0.1 × 0.10 = 0.079, so the model is overconfident by about 8 points.",
      vega: [
        ["Niantic says", "Vega reports a localization failure when it cannot determine the pose. How that decision is made is not published."],
        ["Published research", "DUSt3R and MASt3R train a confidence map with C·ℓ − α·log C, and VGGT predicts aleatoric uncertainty for its depth and point maps and uses it in the loss."],
        ["Inferred", "One plausible abstention rule combines inlier count from the solver with the mean confidence of the inliers, thresholded on held-out places. This is a design option, not a Vega fact."],
      ],
      insider:
        "Initialize the confidence head so C starts near 1, otherwise early training chases a moving weight. Clamp the log-variance or use the 1 + exp form so the loss cannot blow up. Do not trust confidence on the training distribution: fit the calibration, for example temperature scaling, on places held out of training, and re-fit when the data mix changes. Report reliability diagrams per condition, such as day against night or indoor against outdoor, because a good global ECE can hide a bad slice. For the abstention decision, define the event explicitly, for example pose within 25 cm and 2 degrees, label it on held-out queries and fit a small classifier on solver outputs and confidences.",
      code: {
        lang: "python",
        text: `def confidence_loss(pred, gt, conf_raw, valid, alpha=0.2):
    """pred, gt: (N,3) points in a common frame. conf_raw: (N,) raw head output.
    Normalization by scene scale is assumed done upstream (DUSt3R), or skipped if metric (MASt3R)."""
    C = 1.0 + torch.exp(conf_raw)                  # strictly above 1, as in DUSt3R
    ell = (pred - gt).norm(dim=-1)                 # per-pixel regression error
    per_pixel = C * ell - alpha * torch.log(C)     # hard pixels pay less, but C cannot run to infinity
    return per_pixel[valid].mean()

# At the optimum C* = alpha / ell, so the loss behaves like alpha * (1 + log(ell / alpha)):
# it grows only logarithmically in the error, a learned heavy-tailed kernel.`,
      },
      trap:
        "The trap is to read the confidence head as a probability. It is a loss-balancing weight whose scale comes from α and the error scale, so it ranks pixels but does not tell you the chance of being right. It also measures only noise the model has learned to recognize. A place unlike any in training can produce confident wrong answers, which is epistemic uncertainty and needs held-out checks.",
      deeper:
        "The confidence-weighted loss is secretly a robust loss. Put the optimum C* = α/ℓ back into C·ℓ − α·log C and you get α(1 + log(ℓ/α)): the cost of an error grows only as its logarithm, which is the Cauchy end of Barron's family and far gentler than L2. The network learns a kernel per pixel instead of a fixed one. The two failure modes sit on either side. With α too large, confidence stays high and the loss reverts toward plain regression. With α too small, the network learns to give up and lets hard regions go unlearned. Confidence also travels downstream. DUSt3R scores image pairs by mean confidence to drop weak edges before global alignment, and weights each pointmap point by confidence in the alignment objective. In a Vega-style pipeline the same score could weight PnP residuals or gate map tokens. Two cautions apply. A confidence trained on pixel error says nothing about scale errors that shift all points together. And ECE, being an average over bins, can hide a tail of confident failures, so chapter 8 adds abstain-rate against accuracy curves.",
      jots: ["Confidence learned from the loss alone", "Optimum confidence is alpha over error", "Calibrate on held-out places", "ECE can hide confident tail failures"],
      terms: [
        ["Aleatoric uncertainty", "Noise inherent in the observation, which more data cannot remove."],
        ["Epistemic uncertainty", "Model ignorance that more or different data could reduce."],
        ["ECE", "Expected calibration error: bin-weighted gap between accuracy and mean confidence."],
        ["Temperature scaling", "Dividing logits by one fitted scalar so confidences match accuracy on held-out data."],
      ],
      refs: ["f-kendall", "f-dust3r", "f-mast3r", "f-vggt", "f-guo", "f-barron", "f-vega"],
      check: {
        q: "What does Expected Calibration Error measure?",
        choices: [
          "The average pose error of the most confident predictions",
          "The bin-weighted gap between how confident predictions are and how often they are right",
          "How many pixels the confidence head marks as invalid",
        ],
        answer: 1,
        why: "ECE groups predictions by confidence and averages |accuracy − mean confidence| over the groups, weighted by how many predictions each holds. It says nothing about accuracy itself, only whether the stated confidence matches it.",
      },
      ask: [
        "How would you give the model a confidence output and make sure it is trustworthy for abstaining?",
        "A strong answer starts with a learned confidence trained by the same loss, using the Kendall-style log variance or the DUSt3R form C·ℓ − α·log C, and notes that the optimum is inversely proportional to error. It then separates ranking from calibration: the raw head ranks predictions, but probabilities need fitting on held-out places, for example with temperature scaling, and checking with reliability diagrams and ECE per condition. It defines the abstention event as a pose within explicit thresholds, labels it on held-out queries, and thresholds a score built from solver inliers and confidences. It flags the limits: epistemic uncertainty on unseen place types, scale errors, and ECE hiding tails, so it also reports the abstain-rate and accuracy trade-off.",
      ],
    },

    {
      id: "f-aux-tasks",
      title: "Extra heads give the encoder signals the pose loss never would",
      concept: "Auxiliary heads",
      definition:
        "An **auxiliary task** is an extra output trained alongside the main one, so the shared encoder must serve both. Four kinds matter here. A **pointmap or depth head** regresses a dense 3D point for every pixel. DUSt3R makes this its main output, and VGGT predicts cameras, depth maps, point maps and 3D point tracks together. It teaches geometry that a sparse pose loss barely touches, and it is the natural route to decoding a map into a point cloud. A **matching head** outputs a feature per pixel and is trained with a contrastive loss. MASt3R uses **InfoNCE**: for each ground-truth correspondence the true partner must score higher than all other pixels, so the loss is a classification, and only the exactly right pixel is rewarded. A **retrieval head** outputs one global descriptor per image. MegaLoc trains it with a multi-similarity loss on batches built from many places. A **semantic head** aligns map features with language or labels. All are summed with weights. VGGT sums its camera, depth and point-map losses unweighted because their ranges are similar, and weights tracking by 0.05.",
      why:
        "A single pose loss gives a thin training signal: one 6-DoF target per image. Dense heads give thousands of supervised values per image and force the encoder to learn geometry, correspondence and place identity. Niantic describes Vega's map as decodable into a 3D point cloud, as searchable by early semantic queries, and as compared with a retrieval baseline for coarse localization. Each of those is a head a rebuild would have to train.",
      example:
        "MASt3R reports an ablation on the validation set of the Map-free benchmark. Trained with only the matching loss, the median rotation error is 10.8 degrees. Trained with the 3D regression loss as well, it falls to 3.0 degrees. That is a worse-looking, narrower objective winning only when it is paired with a geometric one. MegaLoc's retrieval batches show the sampling side: each sub-batch holds 128 images, four images from each of 32 places, and six sub-batches per iteration come from five datasets, two of them from SF-XL.",
      vega: [
        ["Niantic says", "Vega can decode its neural map into a 3D point cloud for humans. Early results return what is at any point in the map and support text queries such as fire extinguisher. Its coarse localization compared favorably against MegaLoc retrieval."],
        ["Niantic says", "Vega is described as a mixture of experts, learned sub-modules each specialized for a spatial task, sharing one unified neural map of each place."],
        ["Published research", "MASt3R pairs a 3D regression loss with an InfoNCE matching loss, and VGGT trains cameras, depth, point maps and tracks jointly. Neither is stated to be inside Vega."],
        ["Inferred", "A rebuild would likely train the point-cloud decoder and the semantic head as auxiliary losses on the map tokens, so the compact map stays decodable. This is a design guess."],
      ],
      insider:
        "Treat each head as a product with its own metric. Log the loss and a task metric per head per place type, because a head can improve while the pose head quietly regresses. Watch gradient conflict: if cosine similarity between two heads' gradients on the encoder is negative for long stretches, lower one weight, add a stop-gradient on the auxiliary branch, or alternate heads between steps. Give heads a warm-up so a noisy head cannot damage the encoder in the first thousand steps. Build negatives for contrastive losses from the same place and the neighboring place, not only random ones, because easy negatives teach nothing. Keep an ablation switch for every head, since chapter 8 needs to show each one earns its compute.",
      trap:
        "The trap is to assume more heads always help and that they are free. Each head costs decoder compute at training time and competes for encoder capacity. The MASt3R ablation cuts the other way too: matching alone was worse for pose than matching with 3D regression. Add a head only when you can name the capability it unlocks and the ablation that proves it.",
      deeper:
        "Matching loss and regression loss fail differently. Regression is a smooth objective that rewards being near the right answer, which suits getting the geometry roughly right and is robust to viewpoint change, but it is noisy at pixel scale. InfoNCE rewards being exactly right and punishes near misses, which gives high-precision matches but needs the geometry to organize the feature space. MASt3R keeps both with a weight β of 1 and builds ground-truth correspondences from the 3D pointmaps, sampling 4,096 per pair. The retrieval head has a different job: it must group images of one place across years while separating similar places, which is why MegaLoc builds batches by place and draws from several datasets at once. For a Vega-like model the open design question is where the heads attach. Heads on the query side reuse the localization features. Heads on the map side, such as the point-cloud decoder and semantic queries, read from the compiled neural map, which couples their quality to the map's token budget from chapter 5. A semantic head also needs labels or language pairs that the data engine in chapter 3 may not carry, so it is likely the last head added.",
      jots: ["Dense heads add training signal", "InfoNCE rewards exact correspondence only", "Pair matching with 3D regression", "Log metrics per head"],
      terms: [
        ["Pointmap", "A dense image-sized field of 3D points, one per pixel."],
        ["InfoNCE", "A contrastive loss that asks the true match to outscore all other candidates."],
        ["Multi-similarity loss", "A retrieval loss that weights positive and negative pairs by how informative they are."],
        ["Auxiliary task", "An extra training output that shapes a shared encoder."],
      ],
      refs: ["f-dust3r", "f-mast3r", "f-vggt", "f-megaloc", "f-vega", "f-vega-intro"],
      check: {
        q: "In the MASt3R ablation, what happened when the model was trained with only the matching loss?",
        choices: [
          "Median rotation error rose from 3.0 to 10.8 degrees compared with adding the 3D loss",
          "Median rotation error fell below 1 degree",
          "Training no longer converged",
        ],
        answer: 0,
        why: "MASt3R reports 10.8 degrees median rotation with the matching loss alone against 3.0 degrees with matching plus 3D regression on the Map-free validation set. Grounding matching in 3D helped pose.",
      },
      ask: [
        "Which auxiliary heads would you add to a localization model, and how do you stop them hurting the main task?",
        "A strong answer names the heads and the capability each unlocks: a pointmap or depth head for geometry and for decoding the map to a point cloud, an InfoNCE matching head for precise correspondence, a retrieval head for coarse localization, and a semantic head for language queries. It cites the MASt3R result that matching improved when paired with 3D regression. It then covers the controls: per-head metrics, loss weights set so ranges match, gradient-conflict checks and stop-gradients, warm-up for noisy heads, hard negatives from neighboring places, and ablation switches so every head must earn its compute. It adds that map-side heads depend on the compiled map's token budget.",
      ],
    },

    {
      id: "f-teachers",
      title: "Bootstrap labels from stronger models, then let the student catch up",
      concept: "Distillation and pseudo-labels",
      definition:
        "Real ground truth is scarce, so a team borrows labels from models. In **knowledge distillation**, a large teacher produces soft targets and a smaller student is trained to match them. Hinton and colleagues raise the softmax temperature so the teacher's output is soft enough to carry information about wrong classes, and note that the transfer set can be unlabeled. A **pseudo-label** is a teacher's prediction used as if it were ground truth. **Self-training** repeats the loop: Noisy Student trains a teacher on labeled images, labels 300 million unlabeled images with it, trains an equal-or-larger student on both with noise added, then makes the student the next teacher. In geometry the teacher can be a feed-forward 3D model such as MASt3R or VGGT, which outputs pointmaps and poses for images that have none. ACE0 shows another route without any teacher network: it registers a subset of images, treats their estimated poses as pseudo ground truth, trains a scene coordinate model on them with a reprojection loss, registers more images, and repeats. Every such loop needs a filter, because errors in the labels become errors in the student.",
      why:
        "A data engine of hundreds of millions of images cannot have surveyed poses for all of them. Teachers turn unposed or weakly posed captures into training pairs, and they let a model that is slow but accurate pass its skill to a fast one. The risk is confirmation bias: a student trained on a teacher's errors reproduces them and becomes confident about them.",
      example:
        "Illustrative numbers. A teacher registers 10 million unposed images from 20,000 places. Keep only registrations with at least 200 solver inliers and a mean confidence above a threshold, plus agreement with a second teacher within 0.5 degrees and 10 percent in scale. Suppose that keeps 6 million. A 1 percent sample of the rejects, about 40,000 images, is checked against GPS and surveyed poses to estimate how many good labels the filter threw away. Published anchors: Noisy Student labeled 300 million unlabeled images, and ACE0 reconstructs poses for a collection starting with no ground-truth poses.",
      vega: [
        ["Niantic says", "Vega can map without camera poses, estimating poses for thousands of images in under a minute at inference. Where Vega's training data and labels come from is not published."],
        ["Published research", "ACE0 trains from its own estimated poses used as pseudo ground truth, Noisy Student iterates teacher and student on unlabeled images, and MASt3R and VGGT can serve as feed-forward geometry teachers. None is stated to be used for Vega."],
        ["Inferred", "A rebuild would likely start from labeled, posed captures, then extend to unposed data with a teacher plus filters. Niantic's posted pose-free mapping suggests the model could eventually become its own teacher, which is a guess."],
      ],
      insider:
        "Make the label provenance a column in the data manifest: which teacher, which version, which filter threshold. That lets you retrain without a teacher's known bad batch. Filter on several independent signals: solver inlier count, mean confidence, agreement between two teachers, and cycle consistency across views. Always keep a clean evaluation set whose labels come from a different process, for example surveyed or sensor poses, so the student is never graded by its teacher's opinion. Cap the share of pseudo-labeled data per place and per capture condition to avoid one teacher bias dominating. Start from real labels, then widen the pseudo-label share in stages and watch the clean metric after each stage.",
      trap:
        "The trap is to believe a student can only be as good as its teacher. Noisy Student shows students that match or exceed the teacher by adding noise and more data, and distillation can compress a slow model into a fast one. The opposite trap is worse: a student graded on the teacher's own pseudo-labels looks perfect and has learned nothing about the teacher's blind spots.",
      deeper:
        "Three design choices shape a teacher loop. First, which signal is distilled: soft logits in Hinton's sense, pointmaps and confidences as in DUSt3R-style outputs, or full poses. Dense outputs carry more information per image but are only as accurate as the teacher's geometry, and feed-forward models can be off in scale. Second, how the student differs from the teacher. Noisy Student found value in noise, such as augmentation and dropout, applied only to the student, so the student must match the teacher on harder inputs than the teacher saw. Third, how the loop is gated: ACE0's incremental registration uses a relocalizer's success or failure to decide which images join, which is a built-in filter. For a Vega-style system the sharpest test is time. Teachers see one capture at a time, while independent captures years apart supply the supervision that no single capture does. A rebuild could use the teacher inside each capture and rely on co-registration across captures for the cross-time signal. Finally, watch for scale. A teacher with no metric prior gives labels up to an unknown scale, which a metric student cannot learn from without a rescale step.",
      jots: ["Teachers label what data lacks", "Filter pseudo-labels on independent signals", "Never grade a student by its teacher", "Track label provenance in manifests"],
      terms: [
        ["Knowledge distillation", "Training a student to match a teacher's soft outputs."],
        ["Pseudo-label", "A model prediction used as a training target."],
        ["Self-training", "Iterating pseudo-labeling, with the student becoming the next teacher."],
        ["Confirmation bias", "A student learning and then trusting its teacher's mistakes."],
      ],
      refs: ["f-hinton", "f-noisy", "f-ace0", "f-mast3r", "f-vggt", "f-vega"],
      check: {
        q: "Why keep an evaluation set whose labels come from a different process than the teacher?",
        choices: [
          "Because pseudo-labels are never accurate enough to train on",
          "Because a student graded on its teacher's labels hides the teacher's blind spots",
          "Because evaluation sets must be smaller than training sets",
        ],
        answer: 1,
        why: "If the student is scored against the same teacher that labeled its training data, shared errors count as correct. Independent labels such as surveyed poses reveal where teacher and student are both wrong.",
      },
      ask: [
        "How would you bootstrap training labels for hundreds of millions of images with few surveyed poses?",
        "A strong answer layers the sources. Start from the posed, high-trust captures. Add unposed captures through a teacher, either a feed-forward 3D model for dense pointmaps and poses, or an ACE0-style incremental relocalizer. Then gate the pseudo-labels with independent signals: inlier counts, confidence, agreement between teachers and cycle consistency. Record provenance in the manifest, cap the pseudo-labeled share per place, and widen it in stages while watching a clean evaluation set built from surveyed or sensor poses. It cites Noisy Student for noised students and distillation for compression, and it flags scale: a teacher without a metric prior needs a rescale before a metric student can learn from it.",
      ],
    },

    {
      id: "f-scaling",
      title: "Scale data diversity first, and treat experts as capacity at fixed per-query cost",
      concept: "Scaling and mixture of experts",
      definition:
        "A training budget is compute C, set by model size N and data size D: C is roughly proportional to N times D. The Chinchilla study trained over 400 language models from 70 million to over 16 billion parameters and found that for compute-optimal training, model size and training tokens should scale equally: double N, double D. Models then in use were undertrained. Chinchilla matched Gopher's compute with 70 billion parameters and four times more data. That result is for language tokens. For geometry, D is not a token count: ten thousand images of one street teach less than ten images each of a thousand streets, so a rebuild should count **places** and **capture conditions** as the scarce resource. A **mixture of experts (MoE)** adds parameters without adding per-input compute: a router sends each input to a few of many expert sub-networks. The Switch Transformer routes each token to one expert and adds an auxiliary loss α·N·Σ f_i·P_i, where f_i is the fraction of tokens sent to expert i and P_i is the router probability given to it, to keep load balanced. It used α = 0.01.",
      why:
        "Niantic says Vega's capabilities will scale with training and compute, and describes it as a mixture of experts. Any rebuild plan needs a rule for spending a fixed budget: more places, a bigger encoder, more map tokens, or more experts. A wrong order wastes months of GPU time on a model that was starved of the one resource that mattered.",
      example:
        "Published anchors for scale, none of them Vega. VGGT trained on 64 A100 GPUs for nine days, which is 64 × 9 × 24 = 13,824 GPU-hours. DUSt3R extracted 8.5 million image pairs. MASt3R sampled 650,000 pairs per epoch for 35 epochs, 22.75 million pair samples, starting from DUSt3R weights. Illustrative planning split for a Vega-like run: first fix the token budget and resolution, then grow the number of places before the encoder, because a larger encoder on few places overfits. A router with 8 experts and perfect balance gives each expert one eighth of the traffic, and the balance loss then equals α exactly.",
      vega: [
        ["Niantic says", "Vega's performance and capabilities will scale with training and compute. It is a mixture of experts of learned sub-modules specialized for spatial tasks, trained on hundreds of thousands of places and hundreds of millions of images."],
        ["Published research", "Chinchilla's equal scaling of parameters and tokens and the Switch Transformer's load-balancing loss are results for language models. Their transfer to 3D vision is untested here."],
        ["Inferred", "Niantic's mixture of experts is described by task, not by routing tokens. A rebuild could implement it as task-specific heads over a shared backbone, or add token-routed experts inside the backbone. These are different designs."],
      ],
      insider:
        "Run scaling studies small before spending big. Train three or four sizes on the same data at the same recipe, fit loss against compute, and extrapolate before committing a large run. Plot against places, not images, and against the hard-case share from chapter 4, because diversity buckets move metrics more than raw counts. If you add token-routed experts, log per-expert load, dropped tokens and router entropy every few hundred steps. Switch Transformer reports typically under 1 percent dropped tokens when the balance loss is strong enough. Keep a dense baseline with the same active parameters, so you can prove the experts earn their added memory and communication.",
      fact:
        "Chinchilla used the same compute budget as Gopher but 70 billion parameters and four times more data, found by training over 400 models from 70 million to over 16 billion parameters.",
      trap:
        "The trap is to carry language scaling laws into 3D vision unchanged, or to hear mixture of experts and assume token-routed MoE. Niantic's wording describes task-specialized sub-modules. The Switch-style router is a different mechanism. Neither the data-versus-parameter ratio nor the routing design for Vega is published.",
      deeper:
        "Three kinds of scaling interact. Data scaling has two axes: the number of places and the number of independent captures per place, and Niantic's emphasis on repeated captures years apart suggests the second axis matters as much as the first. Resolution and tokens scale cost quadratically in attention, so a token budget is both a quality and a cost dial. Model scaling raises encoder and decoder capacity. MoE trades a larger parameter count for communication and memory, and its failure modes are specific: unbalanced experts waste capacity, and a router can collapse onto a few experts if the balance loss is too small. The Switch paper swept α from 0.1 to 0.00001 and settled on 0.01 as large enough to balance load yet small enough not to overwhelm the main objective. Compute also hides inside the training recipe: ACE trains its backbone on 100 ScanNet scenes for a week but its per-scene head in minutes, a reminder that the cheap stage and the expensive stage can differ by orders of magnitude. For a rebuild, the practical order is a clean data manifest, a small fast baseline, scaling curves on places, then the encoder, then experts if curves show the dense model saturating.",
      jots: ["Count places, not just images", "Scale data before model size", "Balance loss keeps experts used", "Task experts differ from token routing"],
      terms: [
        ["Compute-optimal", "The split of a fixed compute budget between model size and data that minimizes loss."],
        ["Mixture of experts", "A model with many sub-networks, where each input uses only a few."],
        ["Router", "The small network that picks which experts handle an input."],
        ["Load-balancing loss", "An auxiliary loss that discourages routing everything to a few experts."],
      ],
      refs: ["f-chinchilla", "f-switch", "f-vggt", "f-dust3r", "f-mast3r", "f-ace", "f-vega-intro"],
      check: {
        q: "In the Switch Transformer, what does the auxiliary balance loss α·N·Σ f_i·P_i discourage?",
        choices: [
          "Using more than one expert per token",
          "Sending most tokens to a few experts",
          "Training with mixed precision",
        ],
        answer: 1,
        why: "The loss is smallest when the fraction of tokens f_i and the router probability P_i are spread evenly across experts. Heavy use of a few experts makes both large for those experts and raises the loss.",
      },
      ask: [
        "You have a fixed GPU budget to rebuild Vega. What do you scale first, and how do you decide?",
        "A strong answer orders the choices and justifies each. First clean data and a fixed token budget and resolution. Then scale the number of places and independent captures, because diversity drives robustness more than image count. Then the encoder, using small scaling studies that fit loss against compute before any large run. Experts come last, and only if dense curves saturate, with per-expert load, dropped-token and router-entropy logging and a same-active-parameter dense baseline. It cites Chinchilla for equal scaling of model and data and Switch for the balance loss, while stating that both are language results, and it distinguishes task-level experts, which Niantic describes, from token-routed experts.",
      ],
    },

    {
      id: "f-infra",
      title: "At 100 million images, the data loader decides whether GPUs stay busy",
      concept: "Training infrastructure",
      definition:
        "Three systems problems dominate a run this size. First, **data loading**. Millions of tiny image files crush a file system, so samples are packed into large tar **shards**. The WebDataset format keeps files that belong together under one basename inside a tar and numbers shards like something-000000.tar. A loader reads each shard sequentially, which is fast, and recovers randomness by shuffling shard order and keeping a shuffle buffer. Each data-parallel rank must read a disjoint slice of shards. Second, **memory and parallelism**. **FSDP** (fully sharded data parallel) shards parameters, gradients and optimizer state across GPUs. Before a layer group's forward pass it gathers the full parameters from peers, runs the computation, frees the peer shards, and after backward it reduce-scatters gradients so each rank keeps only its shard. Third, **numerics**. Mixed-precision training keeps an FP32 master copy of weights, scales the loss so small FP16 gradients do not vanish, and accumulates in FP32. Add **checkpointing**, for model and loader state, and **evaluation during training** on held-out places.",
      why:
        "A GPU that waits on data is wasted money, and a run that cannot resume loses days. For a model trained on hundreds of millions of images, the loader and the checkpoint design are part of the model. They also decide whether chapter 8's evaluation can run on every checkpoint instead of at the end.",
      example:
        "Illustrative numbers. 100 million images at about 150 KB each is 15 TB. Pack them into shards of about 1 GB, which gives 15,000 shards. Suppose 64 GPUs each consume 100 images a second, 6,400 per second in total. One pass over the data takes 100,000,000 / 6,400 ≈ 15,600 seconds, about 4.3 hours, and the loader must decode 6,400 JPEG images a second without stalling. If a rank runs out of shards one step before the others, a collective hangs, so shard counts per rank are made equal. A sourced anchor: VGGT trained with bfloat16, gradient checkpointing and gradient clipping at 1.0 on 64 GPUs.",
      vega: [
        ["Niantic says", "Vega was trained on hundreds of millions of images from hundreds of thousands of places. Niantic has not published hardware, framework, data-format or training-time details."],
        ["Published research", "FSDP, mixed-precision training and WebDataset-style shards are public tools. VGGT reports nine days on 64 A100 GPUs with bfloat16, gradient checkpointing and gradient clipping."],
        ["Inferred", "A rebuild at this scale would likely use sharded archives built from the data manifest, one episode set per shard, so that an episode stays together. This is a design option."],
      ],
      insider:
        "Build shards from the chapter 4 episode manifest so that an episode and its mapping and query images land in the same shard, and so the split by place is enforced at shard level. Shuffle at three levels: shard order per epoch, a buffer within a worker, and episode composition upstream. Make the loader checkpointable: store epoch, shard index and buffer seed, so resume does not repeat or skip data. Equalize samples per rank, or drop the final partial batch. Checkpoint sharded state asynchronously, keep several, and verify a restore in a test. Run evaluation on a small held-out slice per checkpoint and a full benchmark suite on a schedule. Watch GPU utilization and loader wait time: if loader wait exceeds a few percent of step time, add workers or pre-decode.",
      code: {
        lang: "python",
        text: `class ShardedEpisodes(IterableDataset):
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
        yield from pool`,
      },
      fact:
        "VGGT trained on 64 A100 GPUs over nine days, using bfloat16 precision, gradient checkpointing and gradient-norm clipping at a threshold of 1.0.",
      trap:
        "The trap is to think a faster model fixes slow training. When GPUs idle, the cause is often the loader: small random file reads, JPEG decode on too few cores, or one slow shard. Profile loader wait time first. The second trap is to shuffle only inside a worker, which leaves every worker seeing the same few places per epoch.",
      deeper:
        "Sharded archives trade random access for throughput. You cannot fetch image number 42 million cheaply, so everything that wants random access, such as episode sampling by co-visibility in chapter 4, must happen at manifest-build time, which writes episodes into shards. Shuffling becomes a hierarchy: shard order, buffer, and the episodes themselves. FSDP trades memory for communication: each unit gathers parameters before use and frees them afterward, so unit size matters, since many tiny all-gathers are inefficient and the FSDP paper shows communication efficiency depends on input size. Mixed precision has two schools. The original recipe uses FP16 with an FP32 master copy and loss scaling to keep small gradients from rounding to zero. bfloat16, used by VGGT, widens the dynamic range and removes most of the need for loss scaling. Either way, keep sensitive pieces, such as the confidence head's log term and the reprojection projection, in full precision. Gradient checkpointing recomputes activations to save memory at the price of extra compute. Finally, preemption: a run that survives restarts needs deterministic seeds, loader state and sharded checkpoints, and a restore test in CI.",
      jots: ["Pack samples into large tar shards", "Disjoint shards per rank and worker", "FSDP shards weights, grads, optimizer", "Checkpoint loader state too"],
      terms: [
        ["Shard", "A large archive holding many samples, read sequentially."],
        ["FSDP", "Fully sharded data parallelism: parameters, gradients and optimizer state split across GPUs."],
        ["Loss scaling", "Multiplying the loss so small FP16 gradients do not underflow."],
        ["Gradient checkpointing", "Recomputing activations in the backward pass to save memory."],
      ],
      refs: ["f-webdataset", "f-fsdp", "f-amp", "f-vggt"],
      check: {
        q: "What does FSDP do just before a layer group's forward computation?",
        choices: [
          "It gathers the full parameters from the other ranks, then frees them after use",
          "It copies the whole model to every GPU permanently",
          "It reduces the precision of the weights to FP16",
        ],
        answer: 0,
        why: "FSDP keeps parameters sharded between uses. It all-gathers the shards needed for a unit, computes, frees the peer shards, and reduce-scatters gradients after backward so memory stays low.",
      },
      ask: [
        "How would you set up training infrastructure for a 100-million-image run?",
        "A strong answer covers four layers. Data: tar shards built from the episode manifest, disjoint reads per rank and worker, multi-level shuffling, equal samples per rank, and a checkpointable loader. Parallelism: FSDP to shard parameters, gradients and optimizer state, with sensible unit sizes. Numerics: mixed precision, either FP16 with an FP32 master copy and loss scaling, or bfloat16 as VGGT used, with gradient clipping, and sensitive terms in full precision. Operations: asynchronous sharded checkpoints, restore tests, and evaluation on held-out places at every checkpoint. It adds how to diagnose slowness: profile loader wait time and GPU utilization before touching the model, and compute throughput from images per second against pass time.",
      ],
    },
  ],
  labs: [robustLoss],
  sources: {
    "f-ace": ["Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (ACE), 2023", "Supports the tanh-clamped reprojection loss with a 50 px to 1 px curriculum, the 8M-feature training buffer, half-precision training and 4 MB maps.", "https://arxiv.org/abs/2305.14059"],
    "f-ace0": ["Brachmann et al. · Scene Coordinate Reconstruction (ACE0), 2024", "Supports incremental training of a relocalizer from its own estimated poses as pseudo ground truth.", "https://arxiv.org/abs/2404.14351"],
    "f-dsacstar": ["Brachmann, Rother · Visual Camera Re-Localization from RGB and RGB-D Images Using DSAC", "Supports differentiable RANSAC with soft inlier counting and the reprojection objective with a soft clamp beyond 100 px for RGB.", "https://arxiv.org/abs/2002.12324"],
    "f-dust3r": ["Wang et al. · DUSt3R: Geometric 3D Vision Made Easy, 2023", "Supports the scale-normalized pointmap regression loss and the confidence-aware loss C·ℓ − α·log C with C = 1 + exp(C̃).", "https://arxiv.org/abs/2312.14132"],
    "f-mast3r": ["Leroy, Cabon, Revaud · Grounding Image Matching in 3D with MASt3R, 2024", "Supports the InfoNCE matching loss, metric-scale regression when ground truth is metric, and the matching-only versus matching-plus-3D ablation.", "https://arxiv.org/abs/2406.09756"],
    "f-vggt": ["Wang et al. · VGGT: Visual Geometry Grounded Transformer, 2025", "Supports the multi-task loss with Huber camera loss, aleatoric-uncertainty depth loss, tracking weight 0.05 and nine days on 64 A100 GPUs with bfloat16.", "https://arxiv.org/abs/2503.11651"],
    "f-kendall": ["Kendall, Gal · What Uncertainties Do We Need in Bayesian Deep Learning for Computer Vision?, 2017", "Supports aleatoric versus epistemic uncertainty and the log-variance heteroscedastic loss.", "https://arxiv.org/abs/1703.04977"],
    "f-barron": ["Barron · A General and Adaptive Robust Loss Function, 2017", "Supports the shape parameter that spans L2, Charbonnier, Cauchy and Geman-McClure losses.", "https://arxiv.org/abs/1701.03077"],
    "f-guo": ["Guo, Pleiss, Sun, Weinberger · On Calibration of Modern Neural Networks, 2017", "Supports the ECE definition and temperature scaling as a simple calibration fix.", "https://arxiv.org/abs/1706.04599"],
    "f-megaloc": ["Berton, Masone · MegaLoc: One Retrieval to Place Them All, 2025", "Supports training a retrieval model with a multi-similarity loss on place-based sub-batches from several datasets.", "https://arxiv.org/abs/2502.17237"],
    "f-hinton": ["Hinton, Vinyals, Dean · Distilling the Knowledge in a Neural Network, 2015", "Supports distillation with softened teacher outputs at raised temperature and an unlabeled transfer set.", "https://arxiv.org/abs/1503.02531"],
    "f-noisy": ["Xie et al. · Self-training with Noisy Student improves ImageNet classification, 2019", "Supports iterated self-training with pseudo-labels on 300M unlabeled images and a noised, equal-or-larger student.", "https://arxiv.org/abs/1911.04252"],
    "f-chinchilla": ["Hoffmann et al. · Training Compute-Optimal Large Language Models, 2022", "Supports scaling model size and training tokens equally and the Chinchilla result against Gopher.", "https://arxiv.org/abs/2203.15556"],
    "f-switch": ["Fedus, Zoph, Shazeer · Switch Transformers, 2021", "Supports token routing to one expert and the auxiliary load-balancing loss with coefficient 0.01.", "https://arxiv.org/abs/2101.03961"],
    "f-fsdp": ["Zhao et al. · PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel, 2023", "Supports parameter gathering before forward, freeing after use and reduce-scatter of gradients.", "https://arxiv.org/abs/2304.11277"],
    "f-amp": ["Micikevicius et al. · Mixed Precision Training, 2017", "Supports FP32 master weights, loss scaling and FP32 accumulation for half-precision training.", "https://arxiv.org/abs/1710.03740"],
    "f-webdataset": ["WebDataset · format and README", "Supports tar shards where files sharing a basename form a sample and shards are numbered with brace notation.", "https://github.com/webdataset/webdataset"],
    "f-vega": ["Niantic Spatial · Vega for Localization, Dec 8 2026", "Supports Vega's training scale, repeated captures years apart, ACE comparison and failure reporting.", "https://www.nianticspatial.com/blog/vega-localization"],
    "f-vega-intro": ["Niantic Spatial · Introducing Vega, Dec 8 2026", "Supports the mixture-of-experts description, scaling with training and compute, and map decoding and semantic queries.", "https://www.nianticspatial.com/blog/vega"],
  },
};
