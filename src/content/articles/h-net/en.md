---
id: h-net
slug: h-net
category: sequence-modeling
publishedAt: 2026-12-18
updatedAt: 2026-12-22
paperRef: "Hwang, Wang & Gu (2025) · arXiv:2507.07955"
authors: "Sukjun Hwang, Brandon Wang, Albert Gu"
title: "H-Net"
subtitle: "Dynamic chunking for end-to-end hierarchical sequence modeling without fixed tokenizers."
summary: "How H-Net replaces hand-crafted BPE tokenizers with a differentiable dynamic chunking pipeline that learns variable-length semantic boundaries directly from raw bytes."
categoryLabel: "Sequence Modeling"
readTime: "11 min read"
keywords:
  - h-net
  - dynamic chunking
  - tokenizer-free
  - byte-level
  - hierarchical
  - routing module
  - smoothing module
  - ratio loss
  - cosine similarity
  - bpe
  - mamba
  - albert gu
references:
  - "S. Hwang, B. Wang, and A. Gu | 2025 | Dynamic Chunking for End-to-End Hierarchical Sequence Modeling | arXiv preprint | arXiv:2507.07955"
  - "A. Gu and T. Dao | 2023 | Mamba: Linear-Time Sequence Modeling with Selective State Spaces | arXiv preprint | arXiv:2312.00752"
  - "R. Sennrich, B. Haddow, and A. Birch | 2016 | Neural Machine Translation of Rare Words with Subword Units | ACL 2016 | arXiv:1508.07909"
---

## 01. The Hidden Cost of Fixed Tokenizers {#cost-of-tokenizers}

Modern large language models operate in a rigid three-step pipeline: static tokenization, sequence modeling, and detokenization. Algorithms such as Byte-Pair Encoding (BPE) and SentencePiece compress raw text into discrete subword indices before a single learned parameter sees the input.

While computationally convenient, fixed tokenizers are linguistically naive heuristics. They systematically favor high-resource Latin-script languages like English, shatter morphologically rich languages or Chinese characters unevenly, struggle with spelling perturbations, and transfer poorly to continuous or non-linguistic modalities such as source code and DNA sequences.

- Language bias: Equal byte strings often require two to five times more tokens in non-English scripts, inflating both training cost and context consumption.
- Brittle boundaries: A single leading space or typo can completely reshape subword splits, breaking character-level reasoning.
- Frozen abstraction: Because tokenizer merges are computed offline from corpus frequency statistics, the model can never adjust segmentation to fit local context.

## 02. End-to-End Hierarchical Architecture {#hierarchical-architecture}

H-Net replaces external tokenization with a U-Net-like hierarchical sequence model trained entirely end-to-end on raw bytes. An isotropic outer encoder processes fine-grained byte embeddings, a Dynamic Chunking (DC) layer compresses adjacent bytes into higher-level representations, a deep main network reasons over the shorter chunked sequence, and a dechunking stage restores byte-level resolution for the decoder.

:::diagram h-net-pipeline
Fig. 1 — Single-stage H-Net pipeline. Raw bytes flow through a lightweight encoder, are segmented dynamically by cosine-similarity routing, processed by the main network at reduced sequence length, and upsampled back through a differentiable smoothing module.
:::

Crucially, the hierarchy is recursive. By nesting another H-Net inside the main network, a two-stage model naturally learns multi-scale abstractions—first grouping UTF-8 bytes into character-like or morpheme-like spans, and then aggregating those spans into word- or phrase-level latent vectors.

## 03. The Routing Module: Detecting Semantic Boundaries {#routing-module}

Instead of predicting arbitrary boundary tokens, the routing module introduces a clean geometric inductive bias: when meaning or local predictability shifts between consecutive positions, their contextual encoder vectors diverge. It projects each encoder output into query and key vectors and measures the cosine similarity between position t and the preceding position t−1.

$$ label="Boundary Probability"
p_t = ½ · (1 − (q_tᵀ k_{t−1}) / (‖q_t‖ · ‖k_{t−1}‖)),   where  q_t = W_q x̂_t,  k_t = W_k x̂_t
$$
caption: The first position is fixed at p_1 = 1.0 to guarantee the sequence starts with an active chunk boundary.

A discrete boundary indicator b_t ∈ {0, 1} is selected whenever p_t ≥ 0.5. Only representations marked with b_t = 1 are passed forward into the compressed main network. Low-similarity transitions—such as spaces after complete words, syntax delimiters in code, or motif boundaries in DNA—naturally become chunk borders.

## 04. Differentiability via the Smoothing Module {#smoothing-module}

Discrete selection cuts off standard gradient flow from the main network back into the routing projections. To stabilize training and keep boundary placement end-to-end differentiable, H-Net places a smoothing module directly after the main network before upsampling.

$$ label="Exponential Moving Average Smoothing"
z̄_t = p_t · ẑ_t + (1 − p_t) · z̄_{t−1}
$$
caption: Continuous weighting by boundary probability p_t interpolates between the newly emitted chunk state ẑ_t and the running chunk state z̄_{t−1}.

When the router is confident about a boundary (p_t ≈ 1), the representation snaps cleanly to the new chunk. When confidence is uncertain (p_t ≈ 0.5), gradients smoothly flow backward through the interpolation, nudging q_t and k_{t−1} toward boundaries that actually reduce downstream autoregressive loss.

```python caption="Simplified Dynamic Chunking router and smoothing pass"
def dynamic_chunk_route(x, w_q, w_k):
    # x: [batch, seq_len, dim]
    q = F.normalize(x @ w_q, dim=-1)
    k = F.normalize(x @ w_k, dim=-1)
    cos_sim = (q[:, 1:] * k[:, :-1]).sum(dim=-1)
    p = 0.5 * (1.0 - cos_sim)
    p = torch.cat([torch.ones_like(p[:, :1]), p], dim=1)
    boundaries = (p >= 0.5)
    return p, boundaries

def ema_smooth(z_hat, p):
    # z_hat: upsampled main-network states [batch, seq_len, dim]
    z_bar = torch.zeros_like(z_hat)
    z_bar[:, 0] = z_hat[:, 0]
    for t in range(1, z_hat.size(1)):
        pt = p[:, t].unsqueeze(-1)
        z_bar[:, t] = pt * z_hat[:, t] + (1.0 - pt) * z_bar[:, t - 1]
    return z_bar
```

## 05. Preventing Collapse with Ratio Loss {#ratio-loss}

Left unconstrained, a learned router can collapse into trivial extremes: keeping every byte (maximizing capacity while losing all compute savings) or compressing everything into a single chunk. Inspired by Mixture-of-Experts load-balancing losses, H-Net adds a ratio loss that steers the average fraction of selected boundaries toward a target compression factor.

$$ label="Joint Training Objective"
L = L_AR + α · ∑_{s=0}^{S−1} L_ratio^(s)
$$
caption: In the paper’s experiments, the balancing coefficient α is set around 0.03 across hierarchy stages s.

:::note Why soft targets beat hard budgets
Because ratio loss constrains only the average boundary rate across a batch, the router remains free to allocate dense boundaries to unpredictable, information-rich spans (rare names, math formulas, nested code) while heavily compressing repetitive boilerplate.
:::

## 06. Empirical Findings & Comparison with BPE {#empirical-results}

Under compute- and data-matched training budgets, even a single-stage byte-level H-Net outperforms a strong BPE-tokenized Transformer baseline. Extending to two hierarchical stages unlocks noticeably steeper scaling curves—matching BPE Transformers with roughly twice the parameter count while dramatically improving character-level robustness.

| Dimension | BPE Transformer | H-Net (Byte-Level) |
| --- | --- | --- |
| Segmentation rule | Static frequency table | Learned, context-dependent |
| Input unit | Subword token ID | Raw UTF-8 byte / unit |
| Gradient flow | Blocked before embedding | End-to-end differentiable |
| Multilingual parity | Biased toward English | Adaptive per script |
| Noise robustness | Brittle under typos | Strong character awareness |
| Non-text data (DNA/Code) | Requires custom heuristics | Up to 4× data efficiency |
caption: Architectural trade-offs between static BPE tokenization and H-Net
