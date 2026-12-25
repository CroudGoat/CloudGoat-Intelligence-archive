---
id: model-merging
slug: model-merging
category: optimization
publishedAt: 2026-12-10
updatedAt: 2026-12-23
paperRef: "Ilharco et al. (2023) · Yadav et al. (2023) · Yu et al. (2024)"
authors: "Wortsman, Ilharco, Yadav, Yu et al."
title: "Model Merging"
subtitle: "Fusing multiple specialist models directly in weight space—with exact geometry, norm proofs, and interference-resolution math."
summary: "Suppose you have one model trained for coding and another for math. Historically, combining them meant running an ensemble at double the cost or retraining from scratch. Model Merging combines checkpoints derived from the same foundation model directly in weight space, delivering broader capabilities with zero extra inference overhead. This monograph walks rigorously through linear mode connectivity, Model Soups variance reduction, Task Arithmetic, SLERP’s norm-shrinkage proof, TIES-Merging, and DARE."
categoryLabel: "Optimization"
keywords:
  - model merging
  - task arithmetic
  - task vector
  - ties-merging
  - dare
  - slerp
  - model soups
  - weight space
  - linear mode connectivity
  - fine-tuning
  - parameter interference
  - variance reduction
references:
  - "M. Wortsman et al. | 2022 | Model Soups: Averaging Weights of Multiple Fine-Tuned Models Improves Accuracy Without Increasing Inference Time | ICML 2022 | arXiv:2203.05482"
  - "G. Ilharco et al. | 2023 | Editing Models with Task Arithmetic | ICLR 2023 | arXiv:2212.04089"
  - "P. Yadav et al. | 2023 | TIES-Merging: Resolving Interference When Merging Models | NeurIPS 2023 | arXiv:2306.01708"
  - "L. Yu et al. | 2024 | Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch (DARE) | ICML 2024 | arXiv:2311.03099"
---

## 01. Why Couldn’t We Average Arbitrary Models Before? {#weight-space-geometry}

Imagine combining a coding specialist with a summarization specialist. Traditionally, you had two costly choices: run both models side by side as an ensemble (doubling memory and latency) or pool every dataset and retrain from scratch.

Averaging their weights seems tempting, yet doing so across two networks trained from independent random seeds collapses accuracy to chance. Permutation symmetry sends their hidden neurons into completely unrelated valleys of the loss landscape.

Fine-tuning from a **shared pretrained foundation model $\theta_0$** changes everything. Two checkpoints that walk modest distances from the same trailhead typically remain connected through a low-loss region. We quantify that connectivity using the **loss barrier** along the straight segment between $\theta_A$ and $\theta_B$:

$$ label="Linear Mode Connectivity & Loss Barrier"
\begin{aligned}
\theta(t) &= (1 - t)\,\theta_A + t\,\theta_B \quad (t \in [0, 1]) \\
B(\theta_A, \theta_B) &= \max_{t \in [0, 1]} \Big[\, L\big(\theta(t)\big) - \big((1 - t) L(\theta_A) + t L(\theta_B)\big) \,\Big]
\end{aligned}
$$
caption: $L(\theta)$ is the evaluation loss. When $B(\theta_A, \theta_B) \approx 0$, every point along the linear segment retains strong accuracy without hitting a high-loss ridge.

Independent training produces a towering spike in $B$ near $t = 0.5$. Shared pretraining keeps $B \approx 0$; the midpoint can even have lower loss than both endpoints, although $B$ itself cannot be negative under this definition.

## 02. Model Soups & Why Averaging Cuts Variance {#model-soups}

Model Merging proposes fusing checkpoints **directly in weight space** without additional gradient steps or extra runtime overhead. The simplest recipe is **Model Soups**: taking a convex weighted average of $K$ checkpoints fine-tuned from $\theta_0$ across varied hyperparameters, augmentations, or random seeds.

$$ label="Model Soups (Convex Average)"
\theta_{\mathrm{merge}} = \sum_{i=1}^{K} \alpha_i\,\theta_i, \quad \text{where} \quad \sum_{i=1}^{K} \alpha_i = 1,\; \alpha_i \ge 0
$$
caption: Uniform soups set $\alpha_i = 1/K$; greedy soups sort checkpoints by validation score and add a model only when it improves validation accuracy.

Why does averaging outperform choosing the single best run? Inside a shared locally convex basin centered on an ideal solution $\theta^*$, write each fine-tuned run as $\theta_i = \theta^* + \varepsilon_i$ with zero-mean, independent estimation noise $\varepsilon_i$ of variance $\sigma^2$:

$$ label="Variance Reduction by Weight Averaging"
\mathbb{E}\!\left[\frac{1}{K}\sum_{i=1}^{K} \varepsilon_i\right] = 0, \qquad
\operatorname{Var}\!\left[\frac{1}{K}\sum_{i=1}^{K} \varepsilon_i\right] = \frac{\sigma^2}{K}
$$
caption: Averaging adds zero bias while shrinking estimation variance by a factor of $K$.

To first order in a Taylor expansion around $\bar{\theta}$, the weight-averaged model $f(x; \bar{\theta})$ also matches the prediction ensemble $\frac{1}{K}\sum_{i=1}^{K} f(x; \theta_i)$—explaining why Model Soups captures ensemble-like generalization at single-model cost.

## 03. Task Arithmetic & Task Vectors {#task-arithmetic}

Ilharco et al. generalized soups into **Task Arithmetic** by isolating each specialist’s displacement from the shared anchor $\theta_0$ as a **task vector** $\tau_i = \theta_i - \theta_0$. Think of $\tau_i$ as a directional arrow drawn on a shared map pointing toward a skill.

$$ label="Task Vector Algebra"
\begin{aligned}
\tau_i &= \theta_i - \theta_0 \\
\text{Composition:} \quad \theta_{\mathrm{multi}} &= \theta_0 + \lambda \sum_{i=1}^{K} \tau_i \\
\text{Negation:} \quad \theta_{\mathrm{forget}} &= \theta_0 - \lambda\,\tau_{\mathrm{bad}} \\
\text{Analogy:} \quad \tau_D &\approx \tau_C + (\tau_B - \tau_A)
\end{aligned}
$$
caption: Scaling factor $\lambda > 0$ tunes edit strength. Negating a vector suppresses undesirable behavior or memorized artifacts without retraining.

:::diagram model-merging
Fig. 1 — Weight-space merging geometry. Task vectors $\tau_A$ and $\tau_B$ diverge from pretrained base $\theta_0$; linear merging adds scaled deltas directly, SLERP follows a constant-norm great-circle arc, and TIES aligns parameter signs prior to aggregation.
:::

Choosing $\lambda$ balances plasticity against preservation: too large and general knowledge from $\theta_0$ degrades; too small and the new capability barely surfaces. Practitioners typically sweep $\lambda \in [0.2, 1.0]$ on a small validation set.

## 04. Norm Shrinkage Proof & SLERP {#slerp}

Consider two equal-norm weight tensors $\|\theta_A\|_2 = \|\theta_B\|_2 = R$ separated by angle $\Omega$. What happens to the L2 norm of their straight linear midpoint $(\theta_A + \theta_B) / 2$? Using $\theta_A \cdot \theta_B = R^2 \cos\Omega$:

$$ label="Midpoint Norm Shrinkage Proof"
\left\|\frac{\theta_A + \theta_B}{2}\right\|_2
= \frac{1}{2}\sqrt{R^2 + R^2 + 2R^2 \cos\Omega}
= R \cos\!\left(\frac{\Omega}{2}\right) < R \quad (\Omega > 0)
$$
caption: When two tensors are orthogonal ($\Omega = 90^\circ$), the midpoint shrinks to $\cos 45^\circ = 1/\sqrt{2} \approx 70.7\%$ of its original length.

Just as tunneling straight between Tokyo and New York dips below Earth’s surface, linear chords cut inside the hypersphere. Because weight norms shape activation variance and LayerNorm behavior in deep Transformers, shrinkage can subtly impair fluency and reasoning.

**SLERP (Spherical Linear Interpolation)** travels along the great-circle arc on the hypersphere instead:

$$ label="Spherical Linear Interpolation (SLERP)"
\begin{aligned}
\Omega &= \arccos\!\left(\frac{\theta_A \cdot \theta_B}{\|\theta_A\|_2 \|\theta_B\|_2}\right) \\
\operatorname{SLERP}(\theta_A, \theta_B;\, t) &= \frac{\sin\!\big((1 - t)\Omega\big)}{\sin\Omega}\,\theta_A + \frac{\sin(t\Omega)}{\sin\Omega}\,\theta_B
\end{aligned}
$$
caption: Here $t \in [0, 1]$ is the blend ratio. When $\Omega$ is near zero ($\sin\Omega \approx 0$), implementations fall back smoothly to linear interpolation to avoid division by zero.

Evaluate $t = 0.5$: each coefficient equals $\frac{\sin(\Omega/2)}{\sin\Omega} = \frac{1}{2\cos(\Omega/2)}$, canceling the $\cos(\Omega/2)$ shrinkage exactly and preserving length $R$. When endpoints differ in magnitude, their norms are linearly interpolated separately. Practitioners often apply distinct $t$ curves to attention versus MLP layers.

## 05. Resolving Multi-Model Collisions: TIES-Merging {#ties-merging}

When combining three or more diverse specialists with plain Task Arithmetic, two kinds of **parameter interference** erode accuracy:

1. **Redundant noise dilution**: Fine-tuning updates nearly every parameter slightly, so summing many deltas lets tiny irrelevant changes drown out decisive large updates.
2. **Sign cancellation**: If task A shifts parameter $p$ by $+0.6$ and task B shifts it by $-0.5$, naive averaging collapses both signals to $+0.05$.

**TIES-Merging (Trim, Elect Sign, Disjoint Merge)** resolves both conflicts in three exact steps:

$$ label="TIES-Merging Equations"
\begin{aligned}
\text{1. Trim:} \quad \hat{\tau}_{i,p} &= \begin{cases} \tau_{i,p} & (|\tau_{i,p}| \ge \gamma_i) \\ 0 & \text{otherwise} \end{cases} \\
\text{2. Elect Sign:} \quad \gamma_m^p &= \operatorname{sgn}\!\left(\sum_{i=1}^{K} \hat{\tau}_{i,p}\right) \\
\text{3. Disjoint Merge:} \quad \mathcal{A}_p &= \big\{\, i \;\big|\; \operatorname{sgn}(\hat{\tau}_{i,p}) = \gamma_m^p \,\big\} \\
\tau_{m,p} &= \frac{1}{|\mathcal{A}_p|} \sum_{i \in \mathcal{A}_p} \hat{\tau}_{i,p}, \qquad \theta_{\mathrm{merge}} = \theta_0 + \lambda\,\tau_m
\end{aligned}
$$
caption: $\gamma_i$ is the magnitude threshold retaining the top $k\%$ (commonly 20%) of entries inside task vector $\tau_i$. If $\mathcal{A}_p$ is empty, $\tau_{m,p} = 0$.

Seeing concrete numbers flow through the three steps makes the mechanism unmistakable:

:::diagram ties-merging-steps
Fig. 2 — Concrete TIES-Merging walkthrough for three task vectors ($\tau_1, \tau_2, \tau_3$) across four parameters ($w_1 \ldots w_4$) with threshold $|\tau| \ge 0.4$. Step 1 zeroes small noise (Trim); Step 2 sums magnitudes to elect each parameter’s dominant sign (Elect Sign); Step 3 averages only agreeing entries (Disjoint Merge). In $w_1$, $-0.5$ opposes the elected $+$ sign and is excluded—yielding $+0.70$ rather than the diluted plain mean of $+0.30$.
:::

## 06. Why Dropping 90% Works: DARE Expectation & Variance {#dare}

**DARE (Drop And REscale)** exploits a remarkable empirical observation: fine-tuned LLM deltas $\tau_i = \theta_i - \theta_0$ are overwhelmingly redundant. Zeroing out a large random fraction $p$ (often 80%–95%) and rescaling the survivors by $1 / (1 - p)$ before merging keeps performance intact while sharply reducing parameter overlap.

$$ label="DARE Drop & Rescale Operator"
m_{i,p} \sim \operatorname{Bernoulli}(1 - p), \qquad
\tilde{\tau}_{i,p} = \frac{m_{i,p}\,\tau_{i,p}}{1 - p}
$$
caption: Mask $m_{i,p}$ equals $1$ with probability $1 - p$ and $0$ with probability $p$.

Computing the exact mean and variance reveals both why DARE works and when it fails:

$$ label="DARE Expectation & Variance"
\begin{aligned}
\mathbb{E}\!\left[\tilde{\tau}_{i,p}\right] &= (1 - p) \cdot \frac{\tau_{i,p}}{1 - p} + p \cdot 0 = \tau_{i,p} \\
\operatorname{Var}\!\left[\tilde{\tau}_{i,p}\right] &= \frac{p}{1 - p}\,\tau_{i,p}^2
\end{aligned}
$$
caption: The estimator is unbiased (mean equals $\tau_{i,p}$), yet variance scales by $p / (1 - p)$—so small fine-tuned deltas are essential.

At $p = 0.9$, surviving entries scale by $10\times$ and variance grows by $9\times$. That stays harmless when $\tau_{i,p}$ is tiny (standard instruction fine-tuning), yet breaks rapidly if a checkpoint moved far from $\theta_0$ during heavy continued pretraining.

| Method | Models | Core Mechanism | Problem Solved | Key Caveat |
| --- | --- | --- | --- | --- |
| Model Soups | $K \ge 2$ | Convex average $\sum \alpha_i \theta_i$ | Estimation variance | Requires shared basin ($B \approx 0$) |
| Task Arithmetic | $K \ge 2$ | $\theta_0 + \lambda \sum \tau_i$ / $\theta_0 - \lambda \tau_{\mathrm{bad}}$ | Skill fusion & forgetting | Interference grows with $K$ |
| SLERP | 2 | Great-circle arc (angle $\Omega$) | Midpoint shrinkage $\cos(\Omega/2)$ | Pairwise (needs chaining for $K > 2$) |
| TIES-Merging | $K \ge 2$ | Trim + Elect Sign + Disjoint | Noise dilution & sign conflict | Sensitive to density & $\lambda$ |
| DARE | $K \ge 2$ | $\operatorname{Bernoulli}(1-p)$ + $\frac{1}{1-p}$ | Overlapping LLM deltas | Variance explodes if $\lvert\tau_i\rvert$ is large |
caption: Mathematical comparison of major weight-space model merging methods.

## 07. Conclusion & Practical Failure Modes {#failure-modes}

The central lesson of Model Merging is crisp: **when checkpoints share an identical pretrained anchor and architecture, weight-space arithmetic can reorganize specialist intelligence into one generalist model with zero extra inference cost.**

Merging breaks down predictably when those assumptions fail: mismatched architectures or base checkpoints destroy linear mode connectivity ($B \gg 0$), divergent tokenizers misalign embedding rows, and overly aggressive fine-tuning pushes checkpoints outside the shared basin.

:::note From hand-tuned recipes to automated search
Because scaling factor $\lambda$ and per-layer mix weights interact non-linearly across depth, newer methods like Evolutionary Model Merging search for optimal layer-wise blend ratios automatically against a small target benchmark—without ever computing gradients.
:::

Rather than retraining from zero every time a new skill is needed, Model Merging turns fine-tuned models into composable building blocks we can edit mathematically.
