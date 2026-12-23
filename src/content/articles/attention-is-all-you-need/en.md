---
id: attention-is-all-you-need
slug: attention-is-all-you-need
category: architecture
publishedAt: 2026-12-01
updatedAt: 2026-12-08
paperRef: "Vaswani et al. (2017) · arXiv:1706.03762"
authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al."
title: "Attention Is All You Need"
subtitle: "The Transformer architecture that replaced recurrence with parallelizable self-attention and defined modern foundation models."
summary: "A structural breakdown of Scaled Dot-Product Attention, Multi-Head subspaces, sinusoidal positional encodings, complexity trade-offs, and the refinements powering today’s LLMs."
categoryLabel: "Architecture"
readTime: "13 min read"
keywords:
  - attention is all you need
  - transformer
  - self-attention
  - scaled dot-product attention
  - multi-head attention
  - softmax
  - positional encoding
  - query key value
  - qkv
  - scaling
  - rope
  - flashattention
references:
  - "A. Vaswani et al. | 2017 | Attention Is All You Need | NeurIPS 2017 | arXiv:1706.03762"
  - "J. Su et al. | 2021 | RoFormer: Enhanced Transformer with Rotary Position Embedding | arXiv preprint | arXiv:2104.09864"
  - "T. Dao et al. | 2022 | FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness | NeurIPS 2022 | arXiv:2205.14135"
---

## 01. Why Recurrence Became a Bottleneck {#recurrence-bottleneck}

Before 2017, dominant sequence transduction systems relied on recurrent neural networks such as LSTMs and GRUs. Hidden state h_t depended strictly on h_{t−1}, forcing computation to march token by token along the time axis. That sequential dependency blocked parallelization across GPU cores during training and lengthened the gradient path between distant tokens to O(n).

The Transformer eliminated both recurrence and convolution entirely. Every token interacts directly with every other token in a constant O(1) number of sequential operations via self-attention—trading quadratic sequence-length memory for massive matrix-multiplication throughput.

## 02. Scaled Dot-Product Attention {#scaled-dot-product}

Each token representation is linearly projected into three roles: a Query (Q) asking what information is needed, a Key (K) advertising what each position contains, and a Value (V) carrying the actual content to aggregate. Similarity scores come from dot products between queries and keys, normalized into probability weights via softmax.

$$ label="Scaled Dot-Product Attention"
Attention(Q, K, V) = softmax( (Q · Kᵀ) / √d_k ) · V
$$
caption: For decoder autoregression, an upper-triangular causal mask sets future logits to −∞ before softmax.

:::note Why divide by √d_k?
If components of q and k are independent with mean 0 and variance 1, their dot product q · k has variance d_k. For large head dimensions such as d_k = 64 or 128, large logits push softmax into flat saturation zones where gradients vanish. Scaling by 1 / √d_k restores unit variance.
:::

:::diagram attention-flow
Fig. 1 — Scaled Dot-Product Attention inside a Multi-Head block. Projections feed parallel heads, scaled similarity scores pass through masking and softmax, and concatenated values project back through W^O.
:::

## 03. Multi-Head Attention & Representation Subspaces {#multi-head-attention}

Running a single attention distribution averages together all relationships between words. Multi-Head Attention splits the model dimension d_model into h parallel heads of dimension d_k = d_v = d_model / h, allowing different heads to specialize in distinct syntactic, semantic, or positional patterns simultaneously at nearly identical FLOPs.

$$ label="Multi-Head Projection"
MultiHead(Q, K, V) = Concat(head_1, …, head_h) · W^O,   head_i = Attention(Q W_i^Q, K W_i^K, V W_i^V)
$$
caption: The original base Transformer used d_model = 512 with h = 8 heads (d_k = 64).

```python caption="Minimal causal Multi-Head Self-Attention module"
class MultiHeadSelfAttention(nn.Module):
    def __init__(self, d_model=512, num_heads=8):
        super().__init__()
        self.h = num_heads
        self.d_k = d_model // num_heads
        self.qkv = nn.Linear(d_model, d_model * 3, bias=False)
        self.out = nn.Linear(d_model, d_model, bias=False)

    def forward(self, x, causal=True):
        B, T, C = x.shape
        q, k, v = self.qkv(x).chunk(3, dim=-1)
        q = q.view(B, T, self.h, self.d_k).transpose(1, 2)
        k = k.view(B, T, self.h, self.d_k).transpose(1, 2)
        v = v.view(B, T, self.h, self.d_k).transpose(1, 2)
        scores = (q @ k.transpose(-2, -1)) / math.sqrt(self.d_k)
        if causal:
            mask = torch.triu(torch.ones(T, T, device=x.device), diagonal=1).bool()
            scores = scores.masked_fill(mask, float('-inf'))
        attn = F.softmax(scores, dim=-1)
        y = (attn @ v).transpose(1, 2).contiguous().view(B, T, C)
        return self.out(y)
```

## 04. Positional Encoding & Order Injection {#positional-encoding}

Self-attention is inherently permutation-equivariant: shuffling the input tokens simply shuffles the output vectors identically. To make word order visible without recurrence, the original paper adds sinusoidal signals of geometrically increasing wavelengths to each token embedding.

$$ label="Sinusoidal Positional Encoding"
PE(pos, 2i) = sin(pos / 10000^(2i / d_model)),   PE(pos, 2i+1) = cos(pos / 10000^(2i / d_model))
$$
caption: For any fixed offset k, PE(pos + k) can be expressed as a linear rotation of PE(pos).

Modern LLMs largely evolved from additive absolute encodings toward Rotary Position Embeddings (RoPE), which apply angle-dependent rotations directly to Q and K so attention scores depend natively on relative distance.

## 05. Layer Complexity & Architecture Trade-offs {#complexity-comparison}

Comparing sequence layer families clarifies why Transformers thrived at scale. When sequence length n is smaller than hidden dimension d, self-attention is actually faster per layer than recurrent layers while keeping maximum path length constant.

| Layer Type | Complexity / Layer | Sequential Ops | Max Path Length |
| --- | --- | --- | --- |
| Self-Attention | O(n² · d) | O(1) | O(1) |
| Recurrent (RNN) | O(n · d²) | O(n) | O(n) |
| Convolutional | O(k · n · d²) | O(1) | O(log_k(n)) |
| Restricted Attention | O(r · n · d) | O(1) | O(n / r) |
caption: Per-layer complexity comparison from Vaswani et al. (2017)

## 06. From 2017 to Modern Foundation Models {#modern-refinements}

Although the original Transformer paired an encoder and decoder for machine translation, the core block has remained remarkably durable. Most contemporary frontier LLMs keep the same skeleton while swapping in key stability and efficiency upgrades:

- Decoder-only unification: Replacing cross-attention with causal self-attention simplifies scaling for next-token pretraining.
- Pre-Norm & RMSNorm: Normalizing before sublayers rather than after residual addition drastically stabilizes deep training.
- SwiGLU feed-forward networks: Gated activations deliver better perplexity per parameter than classic ReLU MLPs.
- FlashAttention & GQA/MLA: IO-aware tiling avoids materializing the O(n²) attention matrix in slow HBM, while sharing keys and values slashes KV-cache memory during inference.
