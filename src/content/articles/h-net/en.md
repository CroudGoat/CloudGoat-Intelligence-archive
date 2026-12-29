---
id: h-net
slug: h-net
category: sequence-modeling
publishedAt: 2026-12-18
updatedAt: 2026-12-23
paperRef: "Hwang, Wang & Gu (2025) · arXiv:2507.07955"
authors: "Sukjun Hwang, Brandon Wang, Albert Gu"
title: "H-Net"
subtitle: "A hierarchical sequence model that drops fixed tokenizers and learns variable-length semantic boundaries directly from raw bytes."
summary: "Most language models slice text into fixed pieces using an external tokenizer before reading a single character. That shortcut biases models toward English, breaks easily on typos, and blocks gradient flow to segmentation itself. H-Net removes the tokenizer and learns where meaningful boundaries belong from raw bytes, using cosine-similarity routing, causal EMA smoothing, straight-through scaling, and a clean Ratio Loss derivation."
categoryLabel: "Sequence Modeling"
tags:
  - architecture
  - tokenizer-free
  - hierarchy
  - multilingual
  - geometry
  - gradient-flow
  - efficiency
buildsOn:
  - attention-is-all-you-need
keywords:
  - h-net
  - dynamic chunking
  - tokenizer-free
  - byte-level
  - hierarchical
  - routing module
  - smoothing module
  - ratio loss
  - straight-through estimator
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

When you prompt a modern large language model (LLM), it does not actually read raw characters first. An external preprocessor (usually Byte-Pair Encoding or SentencePiece) chops your string into discrete subword IDs using static frequency tables built before training ever starts.

That three-stage pipeline (tokenize → model → detokenize) made early scaling affordable, yet it is worth pausing to ask: should a context-blind rule really decide how every sentence gets carved up? Fixed tokenizers bring three structural flaws:

- **English-centric bias**: Vocabularies lean heavily toward Latin-script English corpora. The same meaning in Japanese, Chinese, or morphologically rich languages often takes two to five times more tokens, draining both training FLOPs and context window capacity.
- **Brittle boundaries**: One leading space or a single typo can reshuffle subword merges wholesale, eroding character-level reasoning and spelling robustness.
- **Frozen abstraction and broken gradients**: Because segmentation happens before the embedding lookup, backpropagation never reaches the boundary decisions. The model cannot adapt chunk granularity when moving between prose, source code, formulas, or DNA sequences.

## 02. What Does H-Net Change? {#hierarchical-architecture}

H-Net drops the external tokenizer and trains a **hierarchical, U-Net-like sequence model that learns variable-length chunks from raw bytes end-to-end.**

Think of it less like handing the model pre-cut index cards and more like letting the model place its own pencil marks wherever a meaningful unit starts and ends. Compared with BPE pipelines, H-Net improves language and modality parity, preserves character-level robustness under noise, and delivers stronger scaling curves under matched compute budgets.

For a single stage operating on an input byte sequence $x$ of length $T$, the pipeline follows a clean downsample–process–upsample rhythm with a residual skip:

$$ label="Single-Stage H-Net Pipeline"
\hat{x} = \operatorname{Encoder}(x), \qquad
z = \operatorname{Main}\!\big(\operatorname{Downsample}(\hat{x}, b)\big), \qquad
y = \operatorname{Decoder}\!\big(\hat{x} + \operatorname{Upsample}(z, p)\big)
$$
caption: Sequence $x$ has length $T$; the compressed main network runs on $M < T$ chunks. The residual skip carries fine-grained byte information directly past compression into the decoder.

:::diagram h-net-pipeline
Fig. 1 — Single-stage H-Net pipeline. Raw bytes pass through a lightweight encoder, are dynamically segmented by cosine-similarity routing, processed by the main network at reduced sequence length $M$, and restored to length $T$ via causal EMA smoothing alongside a byte-level residual skip.
:::

What makes this blueprint especially fun is that it nests recursively across $S$ hierarchy stages. Replace `Main` with another H-Net and a two-stage hierarchy emerges on its own: stage $s = 0$ groups raw UTF-8 bytes into character- or morpheme-like spans, and stage $s = 1$ aggregates those into word- or phrase-like chunks. Pairing fast linear-time layers (such as Mamba) in the outer byte stages with a deep Transformer or hybrid stack in the compressed main network keeps total compute economical.

## 03. The Routing Module: Detecting Boundaries Geometrically {#routing-module}

Without a hand-built dictionary, how does the model know where to cut? The routing module rests on a clean geometric intuition: **when meaning or local predictability shifts between consecutive positions, their contextual encoder vectors point in different directions.**

Each encoder state $\hat{x}_t \in \mathbb{R}^D$ is projected through learned matrices $W_q, W_k \in \mathbb{R}^{D \times D}$ into a query $q_t$ and a key $k_t$, and compared causally against the immediately preceding position $t - 1$:

$$ label="Boundary Probability & Discrete Selection"
\begin{aligned}
q_t &= W_q \hat{x}_t, \qquad k_t = W_k \hat{x}_t \\
p_t &= \frac{1}{2}\left(1 - \frac{q_t^{\top} k_{t-1}}{\|q_t\|_2 \|k_{t-1}\|_2}\right) \;\in [0, 1] \\
b_t &= \begin{cases} 1 & \text{if } p_t \ge 0.5 \\ 0 & \text{otherwise} \end{cases}
\end{aligned}
$$
caption: The first position is fixed at $p_1 = 1.0$ and $b_1 = 1$ so every sequence begins with an active chunk boundary. $\|\cdot\|_2$ denotes the L2 norm.

Walking through the extremes makes the behavior transparent:

- Identical local direction (cosine similarity $\approx +1$): $p_t \approx 0$, so position $t$ merges into the running chunk ($b_t = 0$).
- Orthogonal transition (cosine similarity $= 0$): $p_t = 0.5$, right at the boundary decision threshold.
- Sharp semantic reversal (cosine similarity $\approx -1$): $p_t \approx 1$, strongly triggering a new chunk ($b_t = 1$).

The router compares only $t$ with $t - 1$ and never peeks ahead to $t + 1$. That strict causality keeps autoregressive inference identical to training, with zero future leakage.

## 04. Smoothing & Straight-Through Gradients in Detail {#smoothing-module}

Here lies the core optimization obstacle: the threshold $b_t \in \{0, 1\}$ is a step function whose derivative is zero almost everywhere. Left alone, gradients from the main network cannot reach $W_q$ or $W_k$. H-Net bridges that gap with two complementary differentiable mechanisms.

### Causal EMA Smoothing Module
Selected chunk vectors ($b_t = 1$) run through the main network, then get duplicated back to the full byte length $T$ as $\hat{z}_t$. Immediately afterward, an exponential moving average (EMA) blends consecutive states using the continuous boundary probability **$p_t$**:

$$ label="Causal EMA Smoothing"
\bar{z}_t = p_t\,\hat{z}_t + (1 - p_t)\,\bar{z}_{t-1} \qquad (\text{with } \bar{z}_1 = \hat{z}_1)
$$
caption: Continuous probability $p_t$ interpolates between the newly emitted chunk representation $\hat{z}_t$ and the previous smoothed state $\bar{z}_{t-1}$.

Differentiating $\bar{z}_t$ with respect to $p_t$ shows how the router receives learning signals:

$$ label="Gradient with Respect to Boundary Probability"
\frac{\partial \bar{z}_t}{\partial p_t} = \hat{z}_t - \bar{z}_{t-1}
$$
caption: The larger the shift between the new chunk state and the prior running state, the stronger the gradient signal adjusting $p_t$.

When snapping to a new chunk helps lower language modeling loss, gradients push $p_t$ upward; when staying inside the previous chunk is better, gradients pull $p_t$ downward, training $q_t$ and $k_{t-1}$ end-to-end.

:::diagram h-net-routing-smoothing
Fig. 2 — Top: cosine-similarity boundary probabilities $p_t$ and thresholded selection $b_t$ at $0.5$. Bottom: causal EMA smoothing interpolates continuously using $p_t$, allowing gradients to flow smoothly back to the routing projections without stalling at discrete decisions.
:::

### Confidence-Weighted Straight-Through Estimator (STE)
On the dechunking path, H-Net also weights residual reconstruction confidence $c_t$ through a straight-through estimator so the forward pass stays exact while gradients carry awareness of how confident each routing decision was:

$$ label="Confidence Scaling & STE"
\begin{aligned}
c_t &= p_t^{b_t}\,(1 - p_t)^{1 - b_t} \\
\operatorname{ste}(c_t) &= c_t + \operatorname{stop\_gradient}(1 - c_t)
\end{aligned}
$$
caption: Forward evaluation yields $\operatorname{ste}(c_t) = 1$ exactly; backward differentiation passes $\frac{\partial\,\operatorname{ste}(c_t)}{\partial c_t} = 1$ directly into $p_t$.

When $b_t = 1$, $c_t = p_t$; when $b_t = 0$, $c_t = 1 - p_t$. No bias corrupts the forward activations, yet uncertain boundaries naturally expose richer gradient signals to the router.

## 05. Ratio Loss: Deriving Why Collapse Is Prevented {#ratio-loss}

Given total freedom, a learned router can collapse into trivial extremes: selecting every byte ($b_t = 1$ everywhere, destroying compute savings) or compressing everything into one chunk ($b_t = 0$ everywhere, destroying information). Drawing on Mixture-of-Experts load balancing, H-Net introduces **Ratio Loss** to guide the average boundary rate toward a target compression factor $N$ (target boundary density $1/N$).

$$ label="Ratio Loss & Joint Training Objective"
\begin{aligned}
F &= \frac{1}{L}\sum_{t=1}^{L} b_t, \qquad G = \frac{1}{L}\sum_{t=1}^{L} p_t \\
\mathcal{L}_{\mathrm{ratio}} &= \frac{N}{N - 1}\Big((N - 1)\,F\,G + (1 - F)(1 - G)\Big) \\
\mathcal{L} &= \mathcal{L}_{\mathrm{AR}} + \alpha \sum_{s=0}^{S-1} \mathcal{L}_{\mathrm{ratio}}^{(s)}
\end{aligned}
$$
caption: $L$ is the total number of positions in the batch, $F$ is the actual fraction of selected discrete boundaries, $G$ is the mean boundary probability, and $\alpha$ is set near $0.03$ across stages $s$.

Let us verify mathematically why this objective pins the router cleanly at $1/N$:

1. **Why multiply $F$ and $G$ together?** Penalizing $G$ alone lets the router disguise skewed discrete selections $b_t$ behind a balanced mean probability $p_t$. Coupling $F G$ with $(1 - F)(1 - G)$ ties the differentiable probability average $G$ tightly to the actual selection rate $F$.
2. Setting $F \approx G = r$ reduces the core bracket to $(N - 1)r^2 + (1 - r)^2 = N r^2 - 2r + 1$.
3. Taking the derivative $2Nr - 2 = 0$ yields a unique global minimum at **$r^* = \frac{1}{N}$**.
4. At $r^* = \frac{1}{N}$, the normalized prefactor $\frac{N}{N - 1}$ makes $\mathcal{L}_{\mathrm{ratio}} = 1.0$. Collapse to $r = 0$ drives the loss up to $\frac{N}{N - 1} > 1$, and collapse to $r = 1$ drives it all the way up to $N > 1$.

:::note Why batch averages beat hard per-sentence budgets
Ratio loss never forces every sentence to cut at rigid intervals. By regulating only the batch-wide average rate, the model merges predictable boilerplate heavily while spending fine-grained boundaries on rare names, formulas, and tricky syntax, much like a seasoned editor skimming repetition and reading dense passages closely.
:::

## 06. Empirical Findings, Limits & Conclusion {#empirical-results}

Under compute- and data-matched comparisons, **even a single-stage byte-level H-Net outperforms a strong BPE Transformer baseline.** Extending to two nested stages steepens the scaling curve further, matching BPE Transformers with roughly twice as many parameters while staying far steadier on typos and character-level edits.

| Dimension | Static BPE Transformer | H-Net (Raw Byte Input) |
| --- | --- | --- |
| Segmentation rule | Offline frequency table | Learned end-to-end from context |
| Input unit | Subword token ID | Raw UTF-8 bytes / low-level units |
| Gradient flow | Blocked before embedding | End-to-end via EMA + STE |
| Multilingual parity | Biased toward English | Adapts per script automatically |
| Typo robustness | Brittle under single edits | Preserves byte/character detail |
| Compression control | Fixed by vocabulary size | Tuned via Ratio Loss target $N$ |
| Non-text data (DNA) | Needs custom heuristics | Up to ~4× data efficiency |
caption: Structural and empirical comparison between static BPE tokenization and H-Net.

In short, H-Net reframes tokenization from a brittle, hand-engineered prerequisite into a differentiable piece learned jointly with the model, improving scaling efficiency, cross-lingual fairness, and noise resilience at once.

Practical engineering questions remain: variable chunk counts $M$ per sequence complicate batched kernel efficiency at frontier cluster scale, and selecting optimal compression ratios $N$ and weights $\alpha$ for three or more stages remains an active area of study. Still, H-Net provides a rigorous, mathematically grounded answer to one of sequence modeling’s oldest assumptions: we may not need fixed tokenizers at all.
