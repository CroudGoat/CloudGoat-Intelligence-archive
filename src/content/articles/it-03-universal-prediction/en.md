---
id: it-03-universal-prediction
slug: it-03-universal-prediction
category: information-theory
seriesOrder: 3
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Ziv & Lempel (1977) · Willems et al. (1995) · Townsend et al. (2019)"
authors: "Jacob Ziv, Abraham Lempel, Frans M. J. Willems, Jorma Rissanen, Geoffrey E. Hinton, James Townsend"
title: "Universal Prediction & MDL — LZ, PPM, CTW, BPE, and Bits-Back Coding"
subtitle: "Compressing without knowing the distribution, and telling transmission cost apart from adaptive compute."
summary: "No one knows the true probability distribution behind novels or Python code, yet gzip, zstd, and LLMs compress them smoothly. This notebook covers universal redundancy, LZ77/78/LZW (and induction heads), PPM, Context Tree Weighting's recursive Bayesian mixture, BPE as two-part MDL codebook learning, Bits-Back coding (which sounds cheeky until the accounting checks out), and transmission vs. compute cost."
categoryLabel: "Information Theory"
tags:
  - coding
  - entropy
  - tokenizer-free
  - hierarchy
  - efficiency
buildsOn:
  - it-02-source-coding
related:
  - h-net
keywords:
  - universal compression
  - sequential prediction
  - LZ77
  - LZ78
  - LZW
  - PPM
  - CTW
  - context tree weighting
  - Krichevsky-Trofimov
  - context mixing
  - BPE
  - Bits-Back
  - MDL
  - minimum description length
  - redundancy
references:
  - "Ziv, J. & Lempel, A. | 1977 | A Universal Algorithm for Sequential Data Compression | IEEE Trans. Information Theory"
  - "Willems, F. M. J., Shtarkov, Y. M. & Tjalkens, T. J. | 1995 | The Context-Tree Weighting Method: Basic Properties | IEEE Trans. Information Theory"
  - "Rissanen, J. | 1978 | Modeling by Shortest Data Description | Automatica"
  - "Townsend, J., Bird, T. & Barber, D. | 2019 | Practical Lossless Compression with Latent Variables Using Bits-Back Coding | ICLR"
---

## 01. How Can We Compress Without Knowing $p$? {#problem}

Arithmetic coding and rANS approach $H(\mathcal{X})$ once the true distribution $p$ sits on the table. Real data refuses to hand us $p$. You do not know ahead of time whether the next file is a Japanese novel, a C header, or a binary crash dump. A **universal code** assigns probabilities $q(x^n)$ whose average redundancy (regret) per symbol fades toward zero for *every* stationary ergodic source $p$:

$$ label="Universal Coding Redundancy"
R_n(q, p) = \frac{1}{n} D_{\mathrm{KL}}\!\left(p(X^n) \parallel q(X^n)\right) \xrightarrow{n \to \infty} 0
$$
caption: Given enough symbols, the per-symbol overhead versus an oracle who knew $p$ vanishes. **In-context learning (ICL)** in LLMs behaves much the same way: without modifying weights, showing a few examples in the prompt bends the predictive distribution toward a new task distribution and pulls excess loss downward.

## 02. Dictionary Methods (LZ) vs. Adaptive Predictors (PPM / CTW) {#lz-ppm}

Two broad families solve the unknown-$p$ problem: copying repeated phrases out of a dictionary, or updating next-symbol probabilities on the fly.

| Method | Core Idea | Strength | Limitation |
| --- | --- | --- | --- |
| **LZ77** | Emit `(offset, length)` back-references in a sliding window | Foundation of gzip/zstd; very fast decode | Coarse probability modeling |
| **LZ78 / LZW** | Incrementally grow a dynamic phrase dictionary | Simple, asymptotically optimal | Dictionary bloat / reset heuristics |
| **PPM** | Predict from longest matching context; escape down orders | Strong text compression | Heuristic escape estimation |
| **Context Mixing** | Combine diverse context models via logistic weights | Top generic compression ratios | Compute-intensive |
| **CTW** | Exact Bayesian average over *all* context trees of depth $\le D$ | $O(D)$ updates & provable MDL regret | Tree growth on large alphabets |
caption: Comparison of major universal compression paradigms.

:::note A familiar face inside Transformers
Think of LZ77 as copy-pasting an earlier paragraph and jotting down the page number. Inside Transformers, **induction heads** (`[A][B] ... [A] -> [B]`) act very much like differentiable LZ77 matchers over the context window. Meanwhile, **context mixing** shares its spirit with **MoE routing, ensembling, and Model Soups**.
:::

## 03. Context Tree Weighting (CTW): Exact Recursive Mixture {#ctw}

Not knowing how much history to look back is a classic model-selection headache. CTW dodges guessing by averaging over *every* context tree $T$ of depth $\le D$ simultaneously in $O(D)$ time per bit.

At each binary context node $s$ with observed counts $(a, b)$ of zeros and ones, the **Krichevsky–Trofimov (KT)** estimator integrates out the unknown Bernoulli coin bias under a $\mathrm{Beta}(1/2, 1/2)$ prior:

$$ label="Krichevsky–Trofimov Sequential Estimator"
P_e(a, b) = \frac{\prod_{i=0}^{a-1}(i + \frac{1}{2})\prod_{j=0}^{b-1}(j + \frac{1}{2})}{(a + b)!}, \qquad
P_e(0 \mid a, b) = \frac{a + \frac{1}{2}}{a + b + 1}
$$
caption: Its worst-case redundancy stays within $\frac{1}{2}\log_2(a+b) + O(1)$ bits per context node, hitting the MDL sweet spot of $\frac{1}{2}\log n$ per parameter.

Each node then hedges 50/50 between stopping right there and splitting into children `0s` and `1s`:

$$ label="CTW Recursive Weighting Rule"
P_w(s) = \begin{cases}
P_e(s) & (|s| = D) \\
\frac{1}{2} P_e(s) + \frac{1}{2} P_w(0s)\,P_w(1s) & (|s| < D)
\end{cases}
$$
caption: Unrolling from the empty root $\lambda$ equals the weighted sum $\sum_T 2^{-\Gamma_D(T)} \prod_{s \in \text{leaves}(T)} P_e(s)$ across more than $2^{2^D}$ binary context trees, weighted exponentially by each tree's description length $\Gamma_D(T)$.

:::diagram it-ctw-bitsback
Fig. 1 — Left: CTW recursive node averaging across all context trees. Right: Bits-Back coding recycling latent randomness through an rANS LIFO stack so net codelength equals the negative ELBO.
:::

## 04. BPE Reinterpreted as Two-Part MDL Codebook Learning {#bpe}

Viewed through Minimum Description Length (MDL), building a BPE vocabulary $\mathcal{V}$ trades off dictionary size against encoded sequence length:

$$ label="Two-Part MDL Codebook Trade-off"
L_{\text{total}}(\mathcal{V}) = L_{\text{codebook}}(\mathcal{V}) + L_{\text{data}}(\mathcal{D} \mid \mathcal{V})
$$
caption: Merging frequent pairs shrinks the corpus length while inflating the dictionary and parameter variance.

In modern LLMs, that same trade-off turns into three everyday headaches: **embedding-table budgets** (giant $|V|$ leaves rare tokens under-trained), **multilingual fertility gaps** (scripts scarce in BPE training pay several times more tokens and compute per unit of meaning), and **tokenization quirks** that make arithmetic or indentation unexpectedly awkward.

## 05. Bits-Back Coding: Borrowing Bits from a Stack {#bits-back}

The first time you hear **Bits-Back coding**, it sounds mildly like cheating. With a latent-variable model $p(x, z) = p(z)p(x\mid z)$, sampling $z \sim q(z\mid x)$ and coding both $(z, x)$ normally costs $-\mathrm{ELBO}(x) + H(q(z\mid x))$. You overpay by $H(q(z\mid x))$ bits simply because many latents could have explained the same $x$, and you picked one arbitrarily.

Because rANS behaves as a **LIFO stack**, you can borrow those stray bits right back:
1. **Decode** $z$ from bits already sitting on the stack using $q(z\mid x)$ (shrinking the stack by $H(q(z\mid x))$ bits).
2. **Encode** observation $x$ using $p(x\mid z)$ ($+\mathbb{E}[-\log_2 p(x\mid z)]$).
3. **Encode** latent $z$ back using prior $p(z)$ ($+\mathbb{E}[-\log_2 p(z)]$).

$$ label="Bits-Back Net Expected Codelength"
L_{\text{net}}(x) = \mathbb{E}_{q(z\mid x)}[-\log_2 p(x \mid z)] + D_{\mathrm{KL}}\!\left(q(z \mid x) \parallel p(z)\right) = -\mathrm{ELBO}(x)
$$
caption: Decoding runs in reverse order (`p(z)` then `p(x|z)` then re-encode `z` under `q(z|x)`), keeping everything lossless while turning the negative ELBO into real file size.

That equation also clarifies **posterior collapse** in VAEs: if $D_{\mathrm{KL}}(q(z\mid x) \parallel p(z)) \to 0$, the latent variable $z$ carries zero bits and the decoder is working alone. Similarly, **VQ-VAE** codebooks and **diffusion variational lower bounds (VLB)** read as layered latent compression rates.

## 06. Transmission Cost vs. Internal Compute Allocation {#conclusion}

In adaptive compression and variable-length sequence modeling, **boundary sequences mean two different things depending on who needs to see them**:
- **Transmitted boundaries (two-part side information)**: If a decoder must receive the boundary bits explicitly, boundary rate $r$ costs at least $h_2(r)$ bits/symbol on top of the data (at $r=0.25$, that is already $0.811$ bits/symbol).
- **Causal internal compute allocation**: If boundaries depend strictly on past observations $x_{<t}$, extra transmission cost is zero. The question shifts from file size to **rate-distortion and representation efficiency per FLOP**.

Part 04 picks up that exact trade-off with differential entropy, Gaussian water-filling, $R(D)$, and the Information Bottleneck.
