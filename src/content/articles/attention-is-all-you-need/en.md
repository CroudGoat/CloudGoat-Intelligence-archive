---
id: attention-is-all-you-need
slug: attention-is-all-you-need
category: architecture
publishedAt: 2026-12-01
updatedAt: 2026-12-23
paperRef: "Vaswani et al. (2017) · arXiv:1706.03762"
authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al."
title: "Attention Is All You Need"
subtitle: "The Transformer architecture, with variance proofs, matrix shapes, positional rotations, and modern LLM upgrades."
summary: "Before 2017, language models read text strictly one word at a time, which slowed GPU training and made long passages hard to remember. Attention Is All You Need replaced step-by-step recurrence with the Transformer, letting every token inspect every other token in parallel through self-attention. This guide walks through the full math: tensor dimensions, the √d_k variance proof, causal masking, Multi-Head scaling, sinusoidal rotation matrices, RoPE, and today’s LLM refinements."
categoryLabel: "Architecture"
tags:
  - architecture
  - self-attention
  - positional-encoding
  - geometry
  - efficiency
  - gradient-flow
keywords:
  - attention is all you need
  - transformer
  - self-attention
  - scaled dot-product attention
  - multi-head attention
  - softmax
  - causal mask
  - positional encoding
  - query key value
  - qkv
  - scaling
  - rope
  - swiglu
  - rmsnorm
  - flashattention
references:
  - "A. Vaswani et al. | 2017 | Attention Is All You Need | NeurIPS 2017 | arXiv:1706.03762"
  - "J. Su et al. | 2021 | RoFormer: Enhanced Transformer with Rotary Position Embedding | arXiv preprint | arXiv:2104.09864"
  - "T. Dao et al. | 2022 | FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness | NeurIPS 2022 | arXiv:2205.14135"
---

## 01. Why Were Older Models (RNNs) Stuck? {#recurrence-bottleneck}

Before 2017, sequence transduction systems relied on recurrent neural networks (RNNs) such as LSTMs and GRUs. Each hidden state $h_t$ depended strictly on $h_{t-1}$ and the current input $x_t$—like reading a book word by word while rewriting a small notepad.

That setup created two severe bottlenecks:

1. **Sequential bottleneck ($O(n)$ ops)**: Because step $t$ had to wait for step $t-1$, a 1,000-token sentence forced 1,000 serial steps, leaving thousands of GPU cores idle during training.
2. **Long-range path bottleneck ($O(n)$ path length)**: Connecting two distant tokens meant pushing signals and gradients across $n$ sequential state updates, inviting compression loss and vanishing gradients.

## 02. What Did the Transformer Change? {#scaled-dot-product}

The Transformer dropped both recurrence and convolution, pairing **self-attention** with position-wise feed-forward blocks. Instead of passing notes down a bucket brigade word by word, every token looks across the whole sequence in $O(1)$ sequential steps and $O(1)$ path length.

### Scaled Dot-Product Attention & Matrix Dimensions
Given query length $n$, key/value length $m$ ($m = n$ in self-attention), key dimension $d_k$, and value dimension $d_v$, we have $Q \in \mathbb{R}^{n \times d_k}$, $K \in \mathbb{R}^{m \times d_k}$, and $V \in \mathbb{R}^{m \times d_v}$. Like matching a search query ($Q$) against book labels ($K$) to read a weighted blend of contents ($V$):

$$ label="Scaled Dot-Product Attention with Causal Mask"
\begin{aligned}
S &= \frac{Q K^{\top}}{\sqrt{d_k}} + M \;\in \mathbb{R}^{n \times m} \\
A_{ij} &= \operatorname{softmax}(S_i)_j = \frac{\exp(S_{ij})}{\sum_{l=1}^{m} \exp(S_{il})} \\
\operatorname{Attention}(Q, K, V) &= A V \;\in \mathbb{R}^{n \times d_v}
\end{aligned}
$$
caption: For causal decoding, mask $M_{ij} = 0$ when $j \le i$ and $-\infty$ when $j > i$. Because $\exp(-\infty) = 0$, future positions receive strictly zero weight.

:::note Why divide by $\sqrt{d_k}$? (Variance Proof)
Suppose components $q_r, k_r$ are independent with mean $0$ and variance $1$. Each product satisfies $\mathbb{E}[q_r k_r] = 0$ and $\operatorname{Var}(q_r k_r) = \mathbb{E}[q_r^2]\mathbb{E}[k_r^2] = 1$. Summing across $d_k$ terms gives **$\operatorname{Var}(q \cdot k) = d_k$** (standard deviation $\sqrt{d_k}$). At $d_k = 64$, logits routinely swing to $\pm 20$, saturating softmax where outputs flatten near $0$ or $1$ and derivatives $A_{ij}(\delta_{jk} - A_{ik})$ vanish. Scaling by **$1 / \sqrt{d_k}$ restores $\operatorname{Var}\!\left(\frac{q \cdot k}{\sqrt{d_k}}\right) = 1$**, keeping gradients alive and balanced.
:::

:::diagram attention-flow
Fig. 1 — Scaled Dot-Product Attention dataflow. Projections $Q$ and $K$ compute similarity scores $Q K^{\top}$, scale by $1/\sqrt{d_k}$, apply optional causal masking and softmax normalization into weights $A$, and multiply by $V$.
:::

## 03. Multi-Head Attention & Representation Subspaces {#multi-head-attention}

A single attention distribution averages together syntax, coreference, and local context into one set of weights. **Multi-Head Attention** splits $d_{\mathrm{model}}$ into $h$ parallel heads ($d_{\mathrm{model}} = 512, h = 8 \Rightarrow d_k = d_v = 64$ in the original base model) so distinct heads specialize in distinct relationships simultaneously:

$$ label="Multi-Head Attention & Weight Shapes"
\begin{aligned}
\mathrm{head}_i &= \operatorname{Attention}\!\left(Q W_i^Q,\; K W_i^K,\; V W_i^V\right) \;\in \mathbb{R}^{n \times d_v} \\
\operatorname{MultiHead}(Q, K, V) &= \operatorname{Concat}(\mathrm{head}_1, \ldots, \mathrm{head}_h)\, W^O \;\in \mathbb{R}^{n \times d_{\mathrm{model}}} \\
W_i^Q, W_i^K &\in \mathbb{R}^{d_{\mathrm{model}} \times d_k}, \quad W_i^V \in \mathbb{R}^{d_{\mathrm{model}} \times d_v}, \quad W^O \in \mathbb{R}^{(h d_v) \times d_{\mathrm{model}}}
\end{aligned}
$$
caption: Because each head uses $d_k = d_{\mathrm{model}} / h$, total FLOPs $h \cdot O(n^2 d_k) = O(n^2 d_{\mathrm{model}})$ match a single full-width head.

:::diagram multi-head-split
Fig. 2 — Tensor flow through Multi-Head Attention: input $X$ ($[B, T, 512]$) is linearly projected with $W^Q$, $W^K$, and $W^V$, then split across 8 parallel heads of size $d_k = 64$. Each head masks future positions ($j > i$) with $-\infty$ in the $T \times T$ causal matrix, after which the heads are concatenated and projected through $W^O$ back to $[B, T, 512]$.
:::

Think of it as eight specialists reading the same passage through different lenses and pooling their notes through $W^O$, at roughly the same compute cost as one broad pass.

## 04. Positional Encoding: The Rotation-Matrix Proof {#positional-encoding}

Pure self-attention is permutation-equivariant: shuffling the input tokens merely shuffles the output vectors, making it blind to word order ("dog chased cat" vs "cat chased dog"). To inject order without recurrence, the original paper adds sinusoidal signals of geometrically spaced frequencies:

$$ label="Sinusoidal Positional Encoding"
\begin{aligned}
\omega_i &= \frac{1}{10000^{2i / d_{\mathrm{model}}}} \\
PE(\mathrm{pos}, 2i) &= \sin(\omega_i \cdot \mathrm{pos}) \\
PE(\mathrm{pos}, 2i + 1) &= \cos(\omega_i \cdot \mathrm{pos})
\end{aligned}
$$
caption: Small indices $i$ oscillate rapidly to distinguish neighbors; large indices vary slowly across long contexts.

Using standard angle-addition identities reveals a neat trick behind sine and cosine pairs: shifting forward by any fixed distance $k$ equals multiplying by a $2 \times 2$ rotation matrix independent of $\mathrm{pos}$:

$$ label="Relative Offset k as a Linear Rotation"
\begin{bmatrix}
\sin\!\big(\omega_i (\mathrm{pos} + k)\big) \\
\cos\!\big(\omega_i (\mathrm{pos} + k)\big)
\end{bmatrix}
=
\begin{bmatrix}
\cos(\omega_i k) & \sin(\omega_i k) \\
-\sin(\omega_i k) & \cos(\omega_i k)
\end{bmatrix}
\begin{bmatrix}
\sin(\omega_i \mathrm{pos}) \\
\cos(\omega_i \mathrm{pos})
\end{bmatrix}
$$
caption: Because the rotation matrix depends only on offset $k$, downstream linear projections can read relative distances off it.

Modern LLMs push this geometry one step further with **RoPE (Rotary Position Embedding)**. Instead of adding encodings to embeddings, RoPE rotates queries at position $m$ and keys at position $n$ by $R_\theta(m)$ and $R_\theta(n)$. Inside the dot product, $R_\theta(m)^{\top} R_\theta(n) = R_\theta(n - m)$, so attention logits depend intrinsically on the gap $n - m$.

## 05. Block Structure, Norms, FFNs & Complexity {#complexity-comparison}

Each Transformer layer pairs token mixing (Attention) with per-token computation (a position-wise Feed-Forward Network). The 2017 base model expands from $d_{\mathrm{model}} = 512$ to $d_{\mathrm{ff}} = 2048$ and projects back down:

$$ label="2017 Post-Norm vs Modern Pre-Norm & SwiGLU"
\begin{aligned}
\text{Post-Norm (2017):} \quad X' &= \operatorname{LayerNorm}\!\big(X + \operatorname{Sublayer}(X)\big) \\
\text{Pre-Norm (Modern):} \quad X' &= X + \operatorname{Sublayer}\!\big(\operatorname{RMSNorm}(X)\big) \\
\text{FFN (2017):} \quad \operatorname{FFN}(x) &= \max(0,\, x W_1 + b_1)\, W_2 + b_2 \\
\text{SwiGLU (Modern):} \quad \operatorname{SwiGLU}(x) &= \big(\operatorname{Swish}(x W_{\mathrm{gate}}) \odot (x W_{\mathrm{up}})\big)\, W_{\mathrm{down}}
\end{aligned}
$$
caption: Pre-Norm leaves an unobstructed residual highway for gradients, making very deep stacks far steadier to train.

Comparing layer families across sequence length $n$, hidden dimension $d$, and kernel width $k$ shows why Transformers dominated scale:

| Layer Type | Complexity / Layer | Sequential Ops | Max Path Length | Primary Trade-off |
| --- | --- | --- | --- | --- |
| Self-Attention | $O(n^2 \cdot d)$ | $O(1)$ | $O(1)$ | Faster than RNN when $n < d$; heavy at ultra-long $n$ |
| Recurrent (RNN) | $O(n \cdot d^2)$ | $O(n)$ | $O(n)$ | Linear in $n$, but poor parallelism & long-range flow |
| Convolutional | $O(k \cdot n \cdot d^2)$ | $O(1)$ | $O(\log_k(n))$ | Strong locality; needs depth for full context |
| Restricted Attention | $O(r \cdot n \cdot d)$ | $O(1)$ | $O(n / r)$ | Limits context window to width $r$ for speed |
caption: Per-layer complexity comparison from Vaswani et al. (2017).

## 06. Conclusion & How the Blueprint Evolved {#modern-refinements}

Though originally built for machine translation as an Encoder-Decoder stack, *Attention Is All You Need* made a lasting bet: **trading sequential recurrence for parallel self-attention lets more data and compute translate smoothly into capability.**

Today’s frontier LLMs keep that 2017 core intact while refining its bottlenecks:

- **Decoder-only unification**: Dropping cross-attention simplified large-scale causal next-token pretraining.
- **Pre-Norm & RMSNorm**: Root-mean-square normalization before sublayers removes mean-centering overhead and stabilizes very deep networks.
- **SwiGLU FFNs**: Gated activations consistently yield stronger perplexity per parameter than classic ReLU layers.
- **FlashAttention & GQA/MLA**: IO-aware tiling keeps $O(n^2)$ attention intermediates inside fast on-chip SRAM rather than writing them to slow HBM, while sharing key/value projections cuts KV-cache memory during long-context inference.

Even as linear-attention and state-space alternatives push against quadratic $O(n^2)$ scaling, this clean equation from 2017 continues to anchor modern foundation models.
