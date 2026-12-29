---
id: attention-is-all-you-need
slug: attention-is-all-you-need
category: architecture
publishedAt: 2026-12-01
updatedAt: 2026-12-23
paperRef: "Vaswani et al. (2017) · arXiv:1706.03762"
authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al."
title: "Attention Is All You Need"
subtitle: "文章を1語ずつ順に読む常識を手放し、現代の生成AIの土台を作ったTransformerの数理と構造を徹底解説します。"
summary: "以前のAIは文章を先頭から1語ずつ順番に読むしかなく、長い文章になると途中の情報を忘れやすかったり、GPUで並列計算できず学習に時間がかかったりしていました。『Attention Is All You Need』は、その順番待ちをやめ、文章のどの言葉同士が強く関係するかを一度に見渡す「Transformer（自己注意機構）」を提案しています。この記事では、内積の分散証明、Causalマスク、マルチヘッドの計算量、位置エンコーディングの回転行列、さらに現代LLMへの進化まで一切省略せずに解説します。"
categoryLabel: "アーキテクチャ"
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
  - トランスフォーマー
  - 自己注意
  - self-attention
  - アテンション
  - scaled dot-product
  - マルチヘッド
  - softmax
  - causal mask
  - 位置エンコーディング
  - positional encoding
  - rope
  - swiglu
  - rmsnorm
  - flashattention
references:
  - "A. Vaswani et al. | 2017 | Attention Is All You Need | NeurIPS 2017 | arXiv:1706.03762"
  - "J. Su et al. | 2021 | RoFormer: Enhanced Transformer with Rotary Position Embedding | arXiv preprint | arXiv:2104.09864"
  - "T. Dao et al. | 2022 | FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness | NeurIPS 2022 | arXiv:2205.14135"
---

## 01. なぜこれまでの仕組み（RNN）は限界だったのか？ {#recurrence-bottleneck}

2017年より前、機械翻訳や文章生成の主役はLSTMやGRUといった再帰型ニューラルネットワーク（RNN）でした。RNNは時刻 $t$ の隠れ状態 $h_t$ を、1つ前の状態 $h_{t-1}$ と現在の入力 $x_t$ から計算します。つまり、文章を先頭から1語ずつ読み込みながら小さなメモ帳を書き換えていくような仕組みです。

では、そのやり方のどこに限界があったのでしょうか？ 大きな壁が2つありました。

1. **並列化の壁（逐次演算数 $O(n)$）**: $h_t$ の計算には必ず $h_{t-1}$ が完了している必要があります。長さ $n = 1{,}000$ の文なら1,000回の順番待ちが発生し、せっかく何千コアものGPUがあっても時間軸方向に並列化できませんでした。
2. **長距離依存の壁（信号経路長 $O(n)$）**: 文頭の単語から文末の単語へ情報や勾配を伝えるには、途中の $n$ 個の再帰ステップをすべて通過する必要がありました。その間に情報が何度も上書き・圧縮され、勾配消失や記憶の劣化が起きやすかったのです。

## 02. この論文は何を提案し、何を改善したのでしょうか？ {#scaled-dot-product}

『Attention Is All You Need』は、再帰も畳み込みも完全に排除し、**自己注意機構（Self-Attention）と全結合層だけで構成された「Transformer」** を提案しました。

イメージとしては、長い本を1文字ずつバケツリレーで読んでいくのではなく、ページ全体を机の上に広げて「どの単語とどの単語が関係しているか」を一度に見渡すようなものです。この見方の転換で、次の2点が変わりました。

- 逐次ステップ数が $O(1)$ になり、大量のデータをGPUで並列に学習できるようになりました。
- どれだけ離れた2語であっても1回の行列積で直接つながるため（経路長 $O(1)$）、長い文脈の関係性を拾いやすくなりました。

### Scaled Dot-Product Attention の正確な数式と次元
入力系列の長さを $n$（参照される側を $m$、自己注意では $m = n$）、クエリとキーの次元を $d_k$、値の次元を $d_v$ とすると、各行列は $Q \in \mathbb{R}^{n \times d_k}$, $K \in \mathbb{R}^{m \times d_k}$, $V \in \mathbb{R}^{m \times d_v}$ になります。3つの役割をたとえると、図書館で「検索キーワード（$Q$）」と「本の見出し（$K$）」の相性を比べ、よく合う本ほど重みをつけて「本文（$V$）」を足し合わせるような操作です。

$$ label="Scaled Dot-Product Attention と softmax・Causalマスク"
\begin{aligned}
S &= \frac{Q K^{\top}}{\sqrt{d_k}} + M \;\in \mathbb{R}^{n \times m} \\
A_{ij} &= \operatorname{softmax}(S_i)_j = \frac{\exp(S_{ij})}{\sum_{l=1}^{m} \exp(S_{il})} \\
\operatorname{Attention}(Q, K, V) &= A V \;\in \mathbb{R}^{n \times d_v}
\end{aligned}
$$
caption: 自己回帰デコーダでは、未来のトークンを参照しないようマスク行列 $M$ を $M_{ij} = 0$（$j \le i$）、$-\infty$（$j > i$）と定義します。$\exp(-\infty) = 0$ となるため、未来の位置の重みが厳密にゼロになります。

:::note なぜ $1 / \sqrt{d_k}$ で割るのか？（分散の厳密な証明）
難しそうに見える $\sqrt{d_k}$ ですが、実際に分散を計算すると理由が一目瞭然になります。$q, k \in \mathbb{R}^{d_k}$ の各成分 $q_r, k_r$ が互いに独立で平均 $0$・分散 $1$ だと仮定します。すると $\mathbb{E}[q_r k_r] = 0$、$\operatorname{Var}(q_r k_r) = \mathbb{E}[q_r^2]\mathbb{E}[k_r^2] = 1$ です。したがって内積 $q \cdot k = \sum_{r=1}^{d_k} q_r k_r$ の分散は **$\operatorname{Var}(q \cdot k) = d_k$** へ膨張します（標準偏差は $\sqrt{d_k}$）。たとえば $d_k = 64$ なら標準偏差 $8$ にもなり、softmaxの入力に $+20$ や $-20$ のような極端な値が現れます。softmaxは値が極端に開くと出力がほぼ $0$ か $1$ に張り付き、微分 $A_{ij}(\delta_{jk} - A_{ik})$ がゼロに近づいて学習が止まってしまいます。そこで **$\sqrt{d_k}$ で割ることで $\operatorname{Var}\!\left(\frac{q \cdot k}{\sqrt{d_k}}\right) = \frac{1}{d_k} \cdot d_k = 1$ に戻し**、安定した勾配を保っているのです。
:::

:::diagram attention-flow
図1 — Scaled Dot-Product Attentionの計算フローです。射影された $Q$ と $K$ の行列積 $Q K^{\top}$ を $\sqrt{d_k}$ でスケーリングし、必要に応じてCausalマスクを加えたあと softmax で確率重み $A$ に変換し、$V$ との加重和 $A V$ を出力します。
:::

## 03. 複数の視点で同時に読む: Multi-Head Attention の構造 {#multi-head-attention}

私たちが1つの文を読むとき、「文法上の主語と述語の関係」「代名詞が指す対象」「前後の単語との局所的なつながり」を同時に見ていますよね。もし注意の重みが1組しかなかったら、性質の異なる関係性が1つの確率分布に混ぜ合わされ、細かな特徴が平均化されてぼやけてしまいます。

そこで **Multi-Head Attention** では、モデル次元 $d_{\mathrm{model}}$ を $h$ 個のヘッドに分割し、それぞれ異なる学習可能な射影行列で並列にAttentionを計算します。原論文のBaseモデルでは $d_{\mathrm{model}} = 512$, $h = 8$ なので、各ヘッドの次元は $d_k = d_v = d_{\mathrm{model}} / h = 64$ です。

$$ label="Multi-Head Attention と行列サイズ"
\begin{aligned}
\mathrm{head}_i &= \operatorname{Attention}\!\left(Q W_i^Q,\; K W_i^K,\; V W_i^V\right) \;\in \mathbb{R}^{n \times d_v} \\
\operatorname{MultiHead}(Q, K, V) &= \operatorname{Concat}(\mathrm{head}_1, \ldots, \mathrm{head}_h)\, W^O \;\in \mathbb{R}^{n \times d_{\mathrm{model}}} \\
W_i^Q, W_i^K &\in \mathbb{R}^{d_{\mathrm{model}} \times d_k}, \quad W_i^V \in \mathbb{R}^{d_{\mathrm{model}} \times d_v}, \quad W^O \in \mathbb{R}^{(h d_v) \times d_{\mathrm{model}}}
\end{aligned}
$$
caption: 各ヘッドで $d_k$ を $1/h$ に細くしているため、$h$ 個すべて合わせた計算量 $h \cdot O(n^2 d_k) = O(n^2 d_{\mathrm{model}})$ は、1ヘッドでフル次元計算する場合とほぼ同じです。

:::diagram multi-head-split
図2 — 入力テンソル $X$ ($[B, T, 512]$) をまず $W^Q$, $W^K$, $W^V$ で線形射影し、8 個の並列ヘッド（各 $d_k = 64$）に分割します。各ヘッド内で上三角のCausalマスク（未来 $j > i$ を $-\infty$ で遮断）を適用して softmax を通したあと、再び Concat と出力射影 $W^O$ で $[B, T, 512]$ へ戻る流れです。
:::

つまり、**追加の計算コストをほとんど払わずに、「8人の専門家がそれぞれ別の注目ポイントを担当し、最後に全員のメモを $W^O$ で統合する」** という豊かな表現空間を手に入れているのです。

## 04. 位置エンコーディング（なぜ三角関数で順序を保てるのか？） {#positional-encoding}

自己注意はそのままでは「置換同変（permutation-equivariant）」という性質を持っています。つまり入力単語の順番をシャッフルすると、出力ベクトルもそのままシャッフルされるだけで、**「犬が人を噛んだ」と「人が犬を噛んだ」を区別できません。** そこで原論文では、位置 $\mathrm{pos}$ と次元インデックス $i$ に応じた正弦波・余弦波をトークン埋め込みへ加算しました。

$$ label="正弦波位置エンコーディング（Sinusoidal Positional Encoding）"
\begin{aligned}
\omega_i &= \frac{1}{10000^{2i / d_{\mathrm{model}}}} \\
PE(\mathrm{pos}, 2i) &= \sin(\omega_i \cdot \mathrm{pos}) \\
PE(\mathrm{pos}, 2i + 1) &= \cos(\omega_i \cdot \mathrm{pos})
\end{aligned}
$$
caption: 低次元のペア（$i$ が小さい）は細かく速く振動して隣接語の差を捉え、高次元のペア（$i$ が大きい）は長い周期で文全体の位置を捉えます。

なぜわざわざ $\sin$ と $\cos$ のペアを使うのでしょうか？ 三角関数の加法定理を使って $\mathrm{pos}$ から一定距離 $k$ だけ進んだ $\mathrm{pos} + k$ を展開すると、ちょっとしゃれた理由が出てきます。

$$ label="相対距離 k が 2×2 の回転行列になる証明"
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
caption: この $2 \times 2$ 行列は $\mathrm{pos}$ に依存せず相対距離 $k$ だけで決まる回転行列です。したがって線形変換だけで相対位置関係を扱えます。

さらに近年のLLMでは、この「回転」のアイデアをもっと直接的に活かした **RoPE（Rotary Position Embedding）** が主流になっています。RoPEは埋め込みに位置を足し算するのではなく、Attention内部の **$Q$ の位置 $m$ と $K$ の位置 $n$ に直接回転行列 $R_\theta(m)$, $R_\theta(n)$ を掛けます。** すると内積をとったとき、$R_\theta(m)^{\top} R_\theta(n) = R_\theta(n - m)$ が成立し、**相対距離 $n - m$ だけに依存する注意スコア** が数式上ぴったり現れるのです。

## 05. ブロック全体の構成: 残差接続・正規化・FFN・計算量 {#complexity-comparison}

Transformerの1層は、実はAttentionだけで完結しているわけではありません。Attentionが「単語同士の情報のやりとり」を担当したあと、各単語の位置ごとに独立した **Feed-Forward Network（FFN）** が「受け取った情報の深い加工」を行います。原論文のFFNは、$d_{\mathrm{ff}} = 4 \cdot d_{\mathrm{model}} = 2048$ へ一度4倍に広げてReLUを通し、再び $d_{\mathrm{model}} = 512$ へ戻す構造です。

$$ label="原論文ブロック（Post-Norm）と現代LLM（Pre-Norm + SwiGLU）"
\begin{aligned}
\text{Post-Norm (2017):} \quad X' &= \operatorname{LayerNorm}\!\big(X + \operatorname{Sublayer}(X)\big) \\
\text{Pre-Norm (現代):} \quad X' &= X + \operatorname{Sublayer}\!\big(\operatorname{RMSNorm}(X)\big) \\
\text{FFN (2017):} \quad \operatorname{FFN}(x) &= \max(0,\, x W_1 + b_1)\, W_2 + b_2 \\
\text{SwiGLU (現代):} \quad \operatorname{SwiGLU}(x) &= \big(\operatorname{Swish}(x W_{\mathrm{gate}}) \odot (x W_{\mathrm{up}})\big)\, W_{\mathrm{down}}
\end{aligned}
$$
caption: Pre-Normは残差の幹線道路 $X$ へそのまま勾配が真っ直ぐ流れるため、数十〜百層以上の深いモデルでもウォームアップに過敏になりにくく学習が安定します。

次に、原論文（Vaswani et al., 2017）による系列長 $n$・次元 $d$・畳み込み幅 $k$ での層あたり比較を見てみましょう。

| 層タイプ | 1層あたりの計算量 | 逐次演算数 | 最大経路長 | 主なトレードオフ |
| --- | --- | --- | --- | --- |
| Self-Attention | $O(n^2 \cdot d)$ | $O(1)$ | $O(1)$ | $n < d$ でRNNより高速だが、超長文で $n^2$ が重い |
| Recurrent (RNN) | $O(n \cdot d^2)$ | $O(n)$ | $O(n)$ | 長さに線形だが並列化と長距離伝播が不利 |
| Convolutional | $O(k \cdot n \cdot d^2)$ | $O(1)$ | $O(\log_k(n))$ | 局所に強いが遠距離接続に複数層が必要 |
| Restricted Attention | $O(r \cdot n \cdot d)$ | $O(1)$ | $O(n / r)$ | 近傍幅 $r$ に絞って軽量化する代わりに視野が制限 |
caption: Vaswani et al. (2017) による系列層アーキテクチャの計算量・並列性・経路長の比較です。

一般的な文章タスクでは隠れ次元 $d$（数千〜1万超）が系列長 $n$ と同程度以上になることも多く、$O(n^2 \cdot d)$ がRNNの $O(n \cdot d^2)$ より有利に働きました。一方で、数十万〜数百万トークンの超長文では $n^2$ のメモリと計算量がボトルネックになります。

## 06. 結論と現代の基盤モデルへの進化 {#modern-refinements}

『Attention Is All You Need』はもともと機械翻訳のためのEncoder-Decoder構成として発表されましたが、その結論はAIの歴史を塗り替えました。**「順番待ちを強いる再帰を手放し、並列計算しやすい自己注意を軸に据えることで、データ量と計算資源の増加がそのまま知能のスケールにつながる」** という普遍的な設計原理を証明したのです。

今日の最先端LLMも、実は2017年のこの骨格の上に、実用上の弱点を補う改良を積み重ねています。

- **Decoder-only構成への統一**: クロスアテンションを省き、Causal Self-Attentionによる次トークン予測へ一本化することでスケーリングと学習パイプラインを単純化しました。
- **Pre-Norm と RMSNorm**: 平均引き算を省略して二乗平均平方根（RMS）だけで正規化する軽量なRMSNormを残差の手前に置き、超深層モデルの学習安定性と速度を改善しています。
- **SwiGLU FFN**: ゲート付き活性化関数により、同計算量でより低いパープレキシティ（高い予測精度）を達成しています。
- **FlashAttention と GQA / MLA**: 巨大な $O(n^2)$ の注意行列を遅い外部メモリ（HBM）に書き出さず、高速なオンチップSRAM上でタイル分割計算するFlashAttentionと、複数クエリヘッドでK/Vを共有してKVキャッシュメモリを削減するGQA/MLAによって、長文推論の現実的な壁を押し広げています。

$O(n^2)$ のコストをめぐる線形アテンションや状態空間モデル（Mamba系）との競争は今も続いていますが、1つの明快な数式と並列化の美学から始まったTransformerが、現在も世界中の基盤モデルを支える共通言語であり続けていることは、改めて見事な達成だと言えます。
