---
id: attention-is-all-you-need
slug: attention-is-all-you-need
category: architecture
publishedAt: 2026-12-01
updatedAt: 2026-12-08
paperRef: "Vaswani et al. (2017) · arXiv:1706.03762"
authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al."
title: "Attention Is All You Need"
subtitle: "再帰構造を並列化可能な自己注意へと置き換え、現代の基盤モデル時代を切り開いたTransformerの解説。"
summary: "Scaled Dot-Product Attentionの数理、マルチヘッドによる表現部分空間、位置エンコーディング、計算量比較、そして現在のLLMに至る改良点を体系的に紐解く。"
categoryLabel: "アーキテクチャ"
readTime: "13分で読了"
keywords:
  - attention is all you need
  - transformer
  - トランスフォーマー
  - 自己注意
  - self-attention
  - アテンション
  - scaled dot-product
  - マルチヘッド
  - softmax
  - 位置エンコーディング
  - positional encoding
  - rope
  - flashattention
references:
  - "A. Vaswani et al. | 2017 | Attention Is All You Need | NeurIPS 2017 | arXiv:1706.03762"
  - "J. Su et al. | 2021 | RoFormer: Enhanced Transformer with Rotary Position Embedding | arXiv preprint | arXiv:2104.09864"
  - "T. Dao et al. | 2022 | FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness | NeurIPS 2022 | arXiv:2205.14135"
---

## 01. なぜ再帰構造（RNN）がボトルネックだったのか {#recurrence-bottleneck}

2017年以前、系列変換モデルの主流はLSTMやGRUといった再帰型ニューラルネットワークだった。時刻 t の隠れ状態 h_t が h_{t−1} に依存するため、学習時にも時間方向の逐次計算が避けられず、GPUによる並列化が阻害されていた。さらに離れたトークン間の信号経路は O(n) となり、長期依存の学習が困難だった。

Transformerは再帰も畳み込みも完全に排除し、自己注意機構（Self-Attention）のみで全トークン間の関係を直接計算する。逐次ステップ数を O(1) に短縮することで、大規模データとハードウェア性能を最大限に引き出せる構造を実現した。

## 02. Scaled Dot-Product Attention の数理 {#scaled-dot-product}

各トークンの表現は、線形射影によって3つの役割へ変換される。必要な情報を尋ねる Query（Q）、自身が持つ特徴を提示する Key（K）、集約される実情報 Value（V）である。Q と K の内積で関連度を測り、softmaxで正規化した重みによって V を加重平均する。

$$ label="Scaled Dot-Product Attention"
Attention(Q, K, V) = softmax( (Q · Kᵀ) / √d_k ) · V
$$
caption: 自己回帰デコーダでは、未来のトークンを参照しないよう上三角マスクで −∞ を加えてからsoftmaxを通す。

:::note なぜ √d_k で割るのか？
q と k の各成分が平均0・分散1で独立なら、内積 q · k の分散は d_k に比例して膨張する。次元が大きいと値が極端になり、softmaxの勾配がほぼゼロになる飽和領域に陥る。1 / √d_k でスケーリングすることで分散を1に保つ。
:::

:::diagram attention-flow
図1 — Multi-Head Attentionブロック内部の計算フロー。射影されたQ, K, Vが複数ヘッドで並列計算され、スケーリング・マスク・softmaxを経て結合され、W^Oで出力空間へ戻る。
:::

## 03. Multi-Head Attention と表現部分空間 {#multi-head-attention}

単一の注意重みでは、構文的な依存や意味的な類似など性質の異なる関係が平均化されてしまう。Multi-Head Attentionはモデル次元 d_model を h 個のヘッド（各次元 d_k = d_model / h）に分割して並列計算し、複数の表現部分空間を同時に参照可能にする。

$$ label="マルチヘッド射影"
MultiHead(Q, K, V) = Concat(head_1, …, head_h) · W^O,   head_i = Attention(Q W_i^Q, K W_i^K, V W_i^V)
$$
caption: 原論文のBaseモデルでは d_model = 512、ヘッド数 h = 8（d_k = 64）を採用した。

```python caption="最小構成のCausal Multi-Head Self-Attention"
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

## 04. 位置エンコーディングによる順序情報の付与 {#positional-encoding}

自己注意は本来、入力の順序を入れ替えても出力が同じように入れ替わる性質（置換同変性）を持つ。再帰なしに語順を識別するため、原論文では周波数の異なる正弦波・余弦波をトークン埋め込みに加算した。

$$ label="正弦波位置エンコーディング"
PE(pos, 2i) = sin(pos / 10000^(2i / d_model)),   PE(pos, 2i+1) = cos(pos / 10000^(2i / d_model))
$$
caption: 任意の相対距離 k に対し、PE(pos + k) が PE(pos) の線形変換（回転）で表せる。

近年のLLMでは絶対位置の加算ではなく、QとKへ直接回転行列を適用するRoPE（Rotary Position Embedding）が主流となり、相対距離を内積計算へ自然に組み込んでいる。

## 05. 層あたりの計算量とトレードオフ {#complexity-comparison}

系列長 n と隠れ次元 d の関係を見ると、n が d より小さい一般的な言語タスクでは、自己注意はRNNよりも1層あたりの計算量で優位かつ長距離経路が最短である。

| 層タイプ | 1層あたりの計算量 | 逐次演算数 | 最大経路長 |
| --- | --- | --- | --- |
| Self-Attention | O(n² · d) | O(1) | O(1) |
| Recurrent (RNN) | O(n · d²) | O(n) | O(n) |
| Convolutional | O(k · n · d²) | O(1) | O(log_k(n)) |
| Restricted Attention | O(r · n · d) | O(1) | O(n / r) |
caption: Vaswani et al. (2017) による系列層アーキテクチャの比較

## 06. 2017年から現代の基盤モデルへの進化 {#modern-refinements}

原論文は機械翻訳向けのEncoder-Decoder構成だったが、その中核ブロックは驚くほど長く生き残っている。現代のフロンティアLLMは同じ骨格の上で以下の改良を組み合わせている。

- Decoder-onlyへの統一: 自己回帰型次トークン予測に最適化し、大規模スケーリングを簡潔化。
- Pre-Norm と RMSNorm: 残差加算の前に正規化を置くことで、深層モデルの学習安定性を劇的に改善。
- SwiGLU FFN: ゲート付き活性化関数により、同計算量でより低いPerplexityを達成。
- FlashAttention と GQA / MLA: HBMへの巨大な O(n²) 行列書き出しを避けるタイリング計算と、KVキャッシュ共有による推論メモリ削減。
