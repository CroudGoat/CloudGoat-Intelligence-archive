---
id: h-net
slug: h-net
category: sequence-modeling
publishedAt: 2026-12-18
updatedAt: 2026-12-23
paperRef: "Hwang, Wang & Gu (2025) · arXiv:2507.07955"
authors: "Sukjun Hwang, Brandon Wang, Albert Gu"
title: "H-Net"
subtitle: "A sequence model that drops fixed tokenizers and learns how to chunk raw bytes on its own."
summary: "Most language models slice text into fixed pieces using a separate tool called a tokenizer before the model ever reads a word. While fast, that rigid step treats non-English languages unfairly and breaks easily on typos. H-Net removes the tokenizer altogether and learns where meaningful boundaries belong directly from raw bytes—matching larger tokenized Transformers while staying far more robust across languages, code, and DNA."
categoryLabel: "Sequence Modeling"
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

## 01. What Was the Problem with Fixed Tokenizers? {#cost-of-tokenizers}

When you send a prompt to a modern large language model (LLM), the model does not read raw characters right away. First, an external preprocessing step—a tokenizer such as Byte-Pair Encoding (BPE) or SentencePiece—chops your text into a fixed list of subword IDs using frequency rules computed before training even starts.

That shortcut saves compute, yet it is worth pausing to ask: should a rigid, context-blind rule really decide how every sentence gets sliced up? In practice, fixed tokenizers create several frustrating bottlenecks.

- **Language bias**: Because vocabularies lean heavily toward English, the same meaning in Japanese, Chinese, or morphologically rich languages often takes two to five times more tokens, inflating both cost and context usage.
- **Fragility to typos**: One stray space or misspelled letter can completely reshuffle subword boundaries, undermining character-level reasoning.
- **Frozen granularity**: Offline merge rules cannot adapt on the fly when the input shifts between prose, source code, formulas, or DNA sequences.

## 02. What Does H-Net Propose—and What Does It Improve? {#hierarchical-architecture}

H-Net proposes a clean, ambitious alternative: **remove the external tokenizer completely and train a hierarchical network to learn variable-length semantic chunks directly from raw bytes.**

Think of it less like handing the model pre-cut index cards, and more like letting the model draw its own pencil marks wherever a meaningful unit starts and ends. Compared with BPE-based pipelines, H-Net improves three things at once: it treats scripts and non-linguistic data fairly, resists typos and formatting quirks, and achieves stronger accuracy under the same compute budget.

Structurally, H-Net resembles a U-Net for sequences. A lightweight outer encoder reads raw bytes, a Dynamic Chunking (DC) layer bundles neighboring bytes into compressed vectors, a deeper main network reasons over the shorter sequence, and a dechunking stage restores byte-level resolution for the decoder.

:::diagram h-net-pipeline
Fig. 1 — Single-stage H-Net pipeline. Raw bytes pass through a lightweight encoder, get grouped dynamically via cosine-similarity routing, flow through the main network at a shorter sequence length, and are smoothed back to byte resolution.
:::

Even better, the hierarchy nests recursively. Place a second H-Net inside the main network and a multi-scale division of labor emerges naturally: the first stage gathers UTF-8 bytes into character- or morpheme-like pieces, while the second stage groups those into word- or phrase-like chunks.

## 03. How Does It Spot Meaningful Boundaries? {#routing-module}

Without a hand-built dictionary, how does the model know where to cut? The routing module relies on an intuition that feels remarkably human: **when the meaning or local predictability shifts from one position to the next, consecutive contextual vectors point in different directions.**

The router projects each encoder output into a query `q` and a key `k`, then measures how dissimilar position `t` is from position `t−1` using cosine similarity.

$$ label="Boundary Probability"
p_t = ½ · (1 − (q_tᵀ k_{t−1}) / (‖q_t‖ · ‖k_{t−1}‖)),   where  q_t = W_q x̂_t,  k_t = W_k x̂_t
$$
caption: The opening position is fixed at p_1 = 1.0 so every sequence starts with an active chunk boundary.

In plain terms, a small `p_t` says "this byte belongs with the previous one," while a large `p_t` says "something new just started." Positions crossing `p_t ≥ 0.5` become discrete boundaries (`b_t = 1`) and move forward into the main network—naturally clustering around word gaps, syntax delimiters in code, or motif shifts in DNA.

## 04. Keeping Learning Smooth and Differentiable {#smoothing-module}

Here is the catch: hard yes-or-no selection (`b_t ∈ {0, 1}`) cuts off the backward flow of gradients that training depends on. Without a smooth bridge, the router would never learn which cuts actually helped downstream prediction.

H-Net solves this by placing an exponential moving average (EMA) smoothing module right after the main network outputs are upsampled.

$$ label="Exponential Moving Average Smoothing"
z̄_t = p_t · ẑ_t + (1 − p_t) · z̄_{t−1}
$$
caption: Continuous weighting by boundary probability p_t blends the new chunk state ẑ_t with the running state z̄_{t−1}.

It works a bit like a crossfade fader rather than a harsh light switch. When the router is confident (`p_t ≈ 1`), the state snaps straight to the new chunk; when it is unsure (`p_t ≈ 0.5`), gradients slip smoothly back through the blend, nudging `q_t` and `k_{t−1}` toward boundaries that actually lower prediction loss.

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

Given total freedom over chunking, a router might get lazy and collapse into an extreme: either keeping every single byte (no compute savings at all) or crushing the whole sequence into one blob. Borrowing an idea from Mixture-of-Experts load balancing, H-Net adds a Ratio Loss that gently pulls the average boundary rate toward a target compression factor.

$$ label="Joint Training Objective"
L = L_AR + α · ∑_{s=0}^{S−1} L_ratio^(s)
$$
caption: Experiments set the balancing coefficient α near 0.03 across each hierarchy stage s.

:::note Why soft averages beat rigid budgets
Constraining only the batch average keeps the router nimble—just like a good editor skimming boilerplate prose quickly while slowing down over dense equations, rare names, or tricky code.
:::

## 06. Results & Conclusion {#empirical-results}

Under compute- and data-matched training budgets, even a single-stage byte-level H-Net edges out a strong BPE Transformer. Going to two nested stages accelerates scaling even further, matching BPE Transformers with roughly twice as many parameters while posting big gains in character-level robustness.

| Dimension | BPE Transformer | H-Net (Byte-Level) |
| --- | --- | --- |
| Segmentation rule | Static offline frequency table | Learned end-to-end from context |
| Input unit | Subword token ID | Raw UTF-8 byte / low-level unit |
| Gradient flow | Blocked before embedding | Differentiable through boundaries |
| Multilingual parity | Biased toward English | Adapts per script and language |
| Noise robustness | Brittle under typos | Strong character awareness |
| Non-text data (DNA/Code) | Needs custom heuristics | Up to 4× data efficiency |
caption: Trade-offs between static BPE tokenization and H-Net

In short, H-Net turns tokenization from a brittle, hand-crafted prerequisite into something a model learns organically. Questions remain about how smoothly deeply nested dynamic chunking scales to frontier production systems, yet H-Net offers a compelling answer to a foundational question: what happens when we let sequence models decide for themselves where meaning begins and ends?
