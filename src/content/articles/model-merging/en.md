---
id: model-merging
slug: model-merging
category: optimization
publishedAt: 2026-12-10
updatedAt: 2026-12-23
paperRef: "Ilharco et al. (2023) · Yadav et al. (2023) · Yu et al. (2024)"
authors: "Wortsman, Ilharco, Yadav, Yu et al."
title: "Model Merging"
subtitle: "Fusing multiple specialist models into a single model—without retraining or extra inference cost."
summary: "Suppose you have one AI model that excels at coding and another that shines at math. Traditionally, combining them meant running both side by side at double the cost, or retraining from scratch on all the data. Model Merging proposes combining the weights of models that share a common starting point directly—giving you one model with broader abilities and steadier accuracy at zero extra runtime cost."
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
references:
  - "M. Wortsman et al. | 2022 | Model Soups: Averaging Weights of Multiple Fine-Tuned Models Improves Accuracy Without Increasing Inference Time | ICML 2022 | arXiv:2203.05482"
  - "G. Ilharco et al. | 2023 | Editing Models with Task Arithmetic | ICLR 2023 | arXiv:2212.04089"
  - "P. Yadav et al. | 2023 | TIES-Merging: Resolving Interference When Merging Models | NeurIPS 2023 | arXiv:2306.01708"
  - "L. Yu et al. | 2024 | Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch (DARE) | ICML 2024 | arXiv:2311.03099"
---

## 01. Why Couldn’t We Just Average Models Before? {#weight-space-geometry}

Imagine you want one assistant that combines the strengths of a coding specialist and a writing specialist. In the past, you faced an awkward trade-off: run both models as an ensemble (doubling memory and latency) or pool all datasets and train a fresh model from scratch (burning steep compute budgets).

You might wonder: why not simply average their weights? If two neural networks started from completely different random initializations, averaging their weights collapses accuracy to chance because each network settled into an unrelated valley of the loss landscape.

Fine-tuning changes the picture. When multiple specialist checkpoints branch off from the **same pretrained foundation model `θ₀`**, they usually remain inside the same broad basin—much like two hikers who start at the same trailhead and walk short distances in slightly different directions. This property is called **linear mode connectivity**.

## 02. What Does Model Merging Propose—and Improve? {#model-soups}

Model Merging proposes combining fine-tuned checkpoints **directly in weight space** via simple arithmetic, with zero retraining and zero extra inference overhead.

In practice, it improves three things right away: you keep a single model’s memory footprint and speed, avoid expensive joint retraining, and often get stronger out-of-distribution generalization than picking any single checkpoint.

The simplest version is **Model Soups**: take a set of models fine-tuned from the same base with slightly different hyperparameters or augmentations, and compute their convex weighted average.

$$ label="Linear Interpolation / Model Soup"
θ_merge = ∑_{i=1}^{K} α_i · θ_i,   where  ∑ α_i = 1,  α_i ≥ 0
$$
caption: Uniform averaging uses α_i = 1/K; greedy soups add a candidate only when it improves validation accuracy.

Just as blending several well-balanced ingredients can outperform a single flavor on its own, averaging diverse fine-tuned runs consistently beats choosing only the single best validation model.

## 03. Adding and Subtracting Skills with Task Vectors {#task-arithmetic}

Ilharco et al. pushed the idea further with **Task Arithmetic**. Instead of averaging raw checkpoints, they measured how far each specialist moved from the shared base `θ₀`, calling the difference `τ_i = θ_i − θ₀` a **task vector**.

Think of a task vector like an arrow drawn on a shared map pointing toward a particular skill. Once you isolate those arrows, editing a model starts to look surprisingly like ordinary arithmetic.

$$ label="Task Vector Operations"
τ_i = θ_i − θ₀    |    θ_multi = θ₀ + λ · ∑ τ_i    |    θ_forget = θ₀ − λ · τ_bad
$$
caption: Adding task vectors blends capabilities; subtracting a vector suppresses unwanted behavior or memorized toxicity.

:::diagram model-merging
Fig. 1 — Weight-space merging geometry. Task vectors τ_A and τ_B diverge from pretrained anchor θ₀; linear merging adds scaled deltas directly, SLERP tracks a constant-norm arc, and TIES resolves opposing parameter signs before averaging.
:::

## 04. Why Straight Lines Shrink Weights: SLERP {#slerp}

In high-dimensional space, taking a straight midpoint between two equal-length vectors slightly shrinks the vector’s length—much like tunneling straight from Tokyo to New York dips closer to Earth’s center rather than traveling along the surface.

Because weight scale directly shapes activation variance and LayerNorm behavior in deep Transformers, that shrinkage can quietly hurt reasoning quality. **SLERP (Spherical Linear Interpolation)** walks along the curved great-circle arc instead, keeping tensor norms steady throughout the blend.

$$ label="Spherical Linear Interpolation (Two Models)"
SLERP(θ_A, θ_B; t) = [sin((1 − t)Ω) / sin(Ω)] · θ_A + [sin(tΩ) / sin(Ω)] · θ_B
$$
caption: Ω = arccos((θ_A · θ_B) / (‖θ_A‖ ‖θ_B‖)) is the angle between flattened tensors, and t ∈ [0, 1] controls the blend ratio.

In community LLM merging workflows, practitioners often vary `t` across attention and MLP layers to tilt the merged model toward different traits at different depths.

## 05. Resolving Collisions: TIES-Merging & DARE {#interference-resolution}

What happens when you merge three or more specialists with plain Task Arithmetic? Two kinds of parameter interference creep in: tiny noisy updates dilute strong signals, and opposing signs (`+Δ` vs `−Δ`) cancel each other out on the same parameter.

Two widely used remedies tackle those collisions cleanly:

1. **TIES-Merging (Trim, Elect Sign, Disjoint Merge)**: First trims small-magnitude updates inside each task vector to zero. Next elects one dominant sign (`+` or `−`) per parameter across tasks. Finally averages only the updates that agree with that winning direction—like resolving the direction of a disagreement before averaging the numbers.
2. **DARE (Drop And REscale)**: Uses the fact that fine-tuned LLM deltas are remarkably redundant. It randomly zeros out most entries (`p` is often 80%–95%) and rescales the survivors by `1 / (1 − p)` to preserve expectation before summing.

| Method | Models | Core Mechanism | Primary Strength |
| --- | --- | --- | --- |
| Model Soups | K ≥ 2 | Convex parameter average | Simple and strong variance reduction |
| Task Arithmetic | K ≥ 2 | Scaled sum of `Δ = θ − θ₀` | Supports both addition and negation |
| SLERP | 2 | Great-circle arc blend | Preserves tensor norm geometry |
| TIES-Merging | K ≥ 2 | Trim + sign election + disjoint mean | Eliminates sign cancellation |
| DARE | K ≥ 2 | Random drop `p` + `1/(1−p)` rescale | Sparsifies overlapping LLM deltas |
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

## 06. Conclusion & Practical Limits {#failure-modes}

The core takeaway of Model Merging is surprisingly practical: **you do not always need to retrain from scratch to build a more capable model.** When checkpoints share the same initialization and architecture, direct weight-space operations can fuse skills, stabilize generalization, or dial back unwanted traits at zero inference overhead.

That said, merging has real boundaries. If two models use different tokenizers, mismatched embedding layers, or radically shifted training recipes, linear mode connectivity breaks down quickly.

:::note From manual recipes to automated search
Layer-wise blend weights and scaling factor `λ` often interact in non-linear ways. Newer approaches such as Evolutionary Model Merging search for optimal per-layer recipes automatically against a small target benchmark—still without running a single backpropagation step.
:::

Overall, Model Merging shifts part of AI engineering from expensive ground-up training toward lightweight, composable model editing.
