---
id: attention-is-all-you-need
slug: attention-is-all-you-need
category: architecture
publishedAt: 2026-12-01
updatedAt: 2026-12-23
paperRef: "Vaswani et al. (2017) · arXiv:1706.03762"
authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al."
title: "Attention Is All You Need"
subtitle: "The paper that moved past reading one word at a time and laid the foundation for modern AI."
summary: "Before 2017, language models had to read sentences step by step, which made long passages easy to forget and slowed GPU training to a crawl. Attention Is All You Need proposed the Transformer—replacing step-by-step recurrence with self-attention so every word can look at every other word in parallel. That shift unlocked faster training, stronger long-range understanding, and the era of large language models."
categoryLabel: "Architecture"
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

## 01. Why Were Older Models (RNNs) Stuck in Traffic? {#recurrence-bottleneck}

Before 2017, translation and text-generation models mostly relied on recurrent neural networks (RNNs) like LSTMs and GRUs. They worked like someone reading a book one word at a time while continuously updating a small notepad.

So what was the catch? Two bottlenecks got in the way. First, because step `t` had to wait for step `t−1` to finish, GPUs could not easily process a sentence in parallel. Second, connecting two distant words required passing signals through `O(n)` sequential steps, making long-range dependencies surprisingly hard to retain.

## 02. What Did the Transformer Propose—and Improve? {#scaled-dot-product}

The Transformer made a bold bet: **drop both recurrence and convolution completely, and let self-attention connect every token directly to every other token.**

Think of it less like passing a message down a long relay line, and more like spreading the whole page out on a desk so you can see how every phrase relates to every other phrase at once. That change improved two fundamental things: sequential operations dropped to `O(1)` for massive GPU parallelism, and distant words could communicate in a single hop.

Inside **Scaled Dot-Product Attention**, every token takes on three roles: a **Query (`Q`)** asking what it needs, a **Key (`K`)** advertising what it holds, and a **Value (`V`)** carrying the actual content. It behaves much like searching a library—comparing your search query against book labels and taking a weighted summary of the best matches.

$$ label="Scaled Dot-Product Attention"
Attention(Q, K, V) = softmax( (Q · Kᵀ) / √d_k ) · V
$$
caption: In autoregressive decoders, an upper-triangular causal mask fills future positions with −∞ before softmax so the model cannot peek ahead.

:::note Why divide by √d_k?
That `1 / √d_k` term looks intimidating, but the intuition is simple. When `q` and `k` have large dimension `d_k` (say 64 or 128), their dot products swing wildly in magnitude, pushing softmax into flat corners where gradients nearly vanish. Dividing by `√d_k` keeps the variance calm and training steady.
:::

:::diagram attention-flow
Fig. 1 — Scaled Dot-Product Attention inside a Multi-Head block. Projections feed parallel heads, scaled similarity scores pass through masking and softmax, and concatenated outputs project back through W^O.
:::

## 03. Looking from Multiple Angles: Multi-Head Attention {#multi-head-attention}

When you read a sentence, you rarely track just one relationship at a time. You notice grammar, figure out what a pronoun refers to, and pick up tone all at once. Using only one attention distribution forces all of those clues to blend together.

**Multi-Head Attention** avoids that bottleneck by splitting the model dimension `d_model` into `h` parallel heads of size `d_k = d_v = d_model / h`. Picture a small team of readers each watching for a different clue and combining their notes at the end—at nearly the same compute cost as a single head.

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

## 04. Teaching Word Order with Positional Encoding {#positional-encoding}

Reading everything at once introduces an obvious quirk: pure self-attention cannot tell "the dog chased the cat" apart from "the cat chased the dog." Order disappears unless we explicitly stamp it in.

The original paper solves this by adding smooth sine and cosine waves of different wavelengths to each token embedding—a bit like attaching a subtle timestamp to every word in the sentence.

$$ label="Sinusoidal Positional Encoding"
PE(pos, 2i) = sin(pos / 10000^(2i / d_model)),   PE(pos, 2i+1) = cos(pos / 10000^(2i / d_model))
$$
caption: Any fixed distance k maps PE(pos + k) to a linear rotation of PE(pos).

Most modern LLMs build on this insight with **RoPE (Rotary Position Embedding)**, which rotates `Q` and `K` directly so attention scores capture relative word distance naturally.

## 05. Complexity & Trade-offs {#complexity-comparison}

Comparing sequence layer types side by side explains why Transformers scaled so well. Whenever sequence length `n` is smaller than hidden dimension `d`, self-attention is actually lighter per layer than an RNN while keeping every pair of words a single step apart.

| Layer Type | Complexity / Layer | Sequential Ops | Max Path Length |
| --- | --- | --- | --- |
| Self-Attention | O(n² · d) | O(1) | O(1) |
| Recurrent (RNN) | O(n · d²) | O(n) | O(n) |
| Convolutional | O(k · n · d²) | O(1) | O(log_k(n)) |
| Restricted Attention | O(r · n · d) | O(1) | O(n / r) |
caption: Per-layer complexity comparison from Vaswani et al. (2017)

The main trade-off is quadratic growth: as sentences stretch longer, naive attention cost and memory scale with `O(n²)`.

## 06. Conclusion & How It Lives On Today {#modern-refinements}

Although the original Transformer was built for machine translation, its takeaway reshaped the entire field: **trading sequential recurrence for parallelizable self-attention lets models turn massive datasets and hardware directly into better understanding.**

Today’s frontier LLMs still stand on that 2017 blueprint, paired with practical refinements for stability and speed:

- **Decoder-only unification**: Focusing on causal next-token prediction simplified scaling.
- **Pre-Norm & RMSNorm**: Normalizing before each sublayer keeps deep training noticeably steadier.
- **SwiGLU feed-forward networks**: Gated activations yield stronger perplexity per parameter than classic ReLU layers.
- **FlashAttention & GQA/MLA**: IO-aware tiling avoids storing huge `O(n²)` attention matrices in slow memory, while key-value sharing shrinks KV-cache usage at inference time.

Even with its quadratic scaling limits, it is remarkable how a single clean idea from 2017 still anchors nearly every modern foundation model.
