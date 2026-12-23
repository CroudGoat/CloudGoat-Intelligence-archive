---
id: model-merging
slug: model-merging
category: optimization
publishedAt: 2026-12-10
updatedAt: 2026-12-15
paperRef: "Ilharco et al. (2023) · Yadav et al. (2023) · Yu et al. (2024)"
authors: "Wortsman, Ilharco, Yadav, Yu et al."
title: "Model Merging"
subtitle: "Combining fine-tuned neural networks directly in weight space without retraining or extra inference cost."
summary: "A guide to linear mode connectivity, Model Soups, Task Arithmetic, SLERP, TIES-Merging, and DARE—how multiple specialist checkpoints fuse into one generalist model."
categoryLabel: "Optimization"
readTime: "12 min read"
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
references:
  - "M. Wortsman et al. | 2022 | Model Soups: Averaging Weights of Multiple Fine-Tuned Models Improves Accuracy Without Increasing Inference Time | ICML 2022 | arXiv:2203.05482"
  - "G. Ilharco et al. | 2023 | Editing Models with Task Arithmetic | ICLR 2023 | arXiv:2212.04089"
  - "P. Yadav et al. | 2023 | TIES-Merging: Resolving Interference When Merging Models | NeurIPS 2023 | arXiv:2306.01708"
  - "L. Yu et al. | 2024 | Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch (DARE) | ICML 2024 | arXiv:2311.03099"
---

## 01. Linear Mode Connectivity & Weight-Space Geometry {#weight-space-geometry}

Two neural networks trained from completely different random initializations usually sit in incompatible loss basins: averaging their weights collapses accuracy to chance. Fine-tuning changes that picture dramatically. When multiple specialist checkpoints branch off from the same pretrained foundation model θ₀, they tend to stay within the same locally convex basin.

This property—linear mode connectivity—means that direct arithmetic over weight tensors can combine distinct capabilities into a single model with zero extra inference latency, no ensemble memory footprint, and no additional gradient steps.

## 02. Model Soups & Linear Interpolation {#model-soups}

The simplest merging rule is a convex weighted average of parameters sharing a common backbone. Model Soups demonstrated that averaging checkpoints fine-tuned with diverse hyperparameters, augmentations, or seeds consistently improves out-of-distribution generalization compared to selecting the single best validation run.

$$ label="Linear Interpolation / Model Soup"
θ_merge = ∑_{i=1}^{K} α_i · θ_i,   where  ∑ α_i = 1,  α_i ≥ 0
$$
caption: Uniform averaging sets α_i = 1/K; greedy soups add a candidate only if it improves validation score.

## 03. Task Arithmetic & Task Vectors {#task-arithmetic}

Ilharco et al. reframed fine-tuning as moving through weight space along a directional offset called a task vector: τ_i = θ_i − θ₀. Separating the base model from the delta unlocked surprisingly interpretable linear algebra.

$$ label="Task Vector Operations"
τ_i = θ_i − θ₀    |    θ_multi = θ₀ + λ · ∑ τ_i    |    θ_forget = θ₀ − λ · τ_bad
$$
caption: Adding vectors composes skills; subtracting a vector suppresses unwanted behavior or memorized toxicity.

:::diagram model-merging
Fig. 1 — Weight-space merging geometry. Task vectors τ_A and τ_B diverge from pretrained anchor θ₀; linear merging adds scaled deltas directly, SLERP tracks the constant-norm arc, and TIES resolves conflicting parameter signs before aggregation.
:::

## 04. SLERP: Spherical Linear Interpolation {#slerp}

In high-dimensional Euclidean space, naive linear interpolation between two weight vectors of equal radius shrinks the norm of the midpoint. For deep transformer layers whose scale affects activation variance and LayerNorm behavior, shrinking weight norms can subtly degrade reasoning fluency.

$$ label="Spherical Linear Interpolation (Two Models)"
SLERP(θ_A, θ_B; t) = [sin((1 − t)Ω) / sin(Ω)] · θ_A + [sin(tΩ) / sin(Ω)] · θ_B
$$
caption: Here Ω = arccos((θ_A · θ_B) / (‖θ_A‖ ‖θ_B‖)) is the angle between flattened weight tensors, and t ∈ [0, 1].

SLERP travels along the great-circle arc on the hypersphere, preserving geometric norm throughout the blend. In community LLM merging workflows, practitioners often apply varying t schedules across attention versus MLP layers to favor different traits at different depths.

## 05. Resolving Parameter Interference: TIES & DARE {#interference-resolution}

When merging three or more diverse specialists via plain task arithmetic, two sources of interference erode accuracy: redundant small updates dilute strong signals during averaging, and opposing signs (+Δ versus −Δ on the same parameter) cancel each other out.

1. TIES-Merging (Trim, Elect Sign, Disjoint Merge): First trims the smallest-magnitude deltas inside each task vector to zero. Next elects a dominant sign (+ or −) per parameter based on total magnitude across tasks. Finally averages only those task updates agreeing with the elected sign.
2. DARE (Drop And REscale): Exploits the high redundancy of fine-tuned LLM deltas by randomly zeroing out a large fraction p (often 80%–95%) of each task vector and rescaling the surviving entries by 1 / (1 − p) to preserve expectation before summing.

| Method | Models | Key Mechanism | Primary Strength |
| --- | --- | --- | --- |
| Model Soups | K ≥ 2 | Convex parameter average | Simple, strong variance reduction |
| Task Arithmetic | K ≥ 2 | Scaled sum of Δ = θ − θ₀ | Supports addition and negation |
| SLERP | 2 | Great-circle arc blend | Preserves tensor norm geometry |
| TIES-Merging | K ≥ 2 | Trim + sign election + disjoint mean | Eliminates sign cancellation |
| DARE | K ≥ 2 | Random drop p + 1/(1−p) rescale | Sparsifies overlapping LLM deltas |
caption: Comparison of widely used weight-space model merging techniques

```python caption="Core TIES-Merging step for a single parameter tensor"
def ties_merge_tensor(base, models, density=0.2, scaling=1.0):
    deltas = torch.stack([m - base for m in models], dim=0)
    # 1. Trim low-magnitude updates per task vector
    k = max(1, int(deltas.numel() / len(models) * density))
    trimmed = torch.zeros_like(deltas)
    for i, d in enumerate(deltas):
        thresh = torch.kthvalue(d.abs().flatten(), d.numel() - k).values
        trimmed[i] = torch.where(d.abs() >= thresh, d, torch.zeros_like(d))
    # 2. Elect dominant sign by total magnitude
    elected_sign = torch.sign(trimmed.sum(dim=0))
    # 3. Disjoint merge across agreeing updates
    mask = (torch.sign(trimmed) == elected_sign.unsqueeze(0)).float()
    denom = mask.sum(dim=0).clamp(min=1.0)
    merged_delta = (trimmed * mask).sum(dim=0) / denom
    return base + scaling * merged_delta
```

## 06. Practical Considerations & Failure Modes {#failure-modes}

Model merging shines when candidates share an identical initialization and architecture, such as domain specialists derived from the same instruction-tuned LLM. Merging models trained on drastically different objectives, heavily shifted learning rates, or unaligned embedding tables quickly breaks linear mode connectivity.

:::note Beyond hand-tuned recipes
Scaling factor λ and layer-wise blend weights often interact non-linearly across depth. Recent work such as Evolutionary Model Merging optimizes per-layer coefficients automatically against a small target benchmark without ever computing backpropagation gradients.
:::
