---
id: model-merging
slug: model-merging
category: optimization
publishedAt: 2026-12-10
updatedAt: 2026-12-15
paperRef: "Ilharco et al. (2023) · Yadav et al. (2023) · Yu et al. (2024)"
authors: "Wortsman, Ilharco, Yadav, Yu et al."
title: "Model Merging"
subtitle: "再学習も推論コスト増加も伴わずに、複数のファインチューニング済みモデルを重み空間で統合する技術。"
summary: "線形モード接続性（Linear Mode Connectivity）を土台に、Model Soups、Task Arithmetic、SLERP、TIES-Merging、DAREまで、重み統合の理論と実践を整理する。"
categoryLabel: "最適化・統合"
readTime: "12分で読了"
keywords:
  - model merging
  - モデルマージ
  - モデル統合
  - タスクベクトル
  - task arithmetic
  - ties-merging
  - dare
  - slerp
  - model soups
  - 重み空間
  - 線形モード接続性
  - パラメータ干渉
references:
  - "M. Wortsman et al. | 2022 | Model Soups: Averaging Weights of Multiple Fine-Tuned Models Improves Accuracy Without Increasing Inference Time | ICML 2022 | arXiv:2203.05482"
  - "G. Ilharco et al. | 2023 | Editing Models with Task Arithmetic | ICLR 2023 | arXiv:2212.04089"
  - "P. Yadav et al. | 2023 | TIES-Merging: Resolving Interference When Merging Models | NeurIPS 2023 | arXiv:2306.01708"
  - "L. Yu et al. | 2024 | Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch (DARE) | ICML 2024 | arXiv:2311.03099"
---

## 01. 線形モード接続性と重み空間の幾何 {#weight-space-geometry}

異なるランダム初期値から別々に学習された2つのニューラルネットワークは、通常まったく異なる損失の谷（basin）に収束する。そのため重みを単純平均しても精度は崩壊する。しかし事前学習済みモデル θ₀ から派生したファインチューニング済みモデル同士は、同じ局所的な谷の内部に留まりやすい。

この性質は線形モード接続性（Linear Mode Connectivity）と呼ばれる。複数の特化モデルの重みを直接演算して統合できるため、アンサンブルのような推論レイテンシやメモリ負荷を増やさず、追加学習なしで単一の汎用モデルを構築できる。

## 02. Model Soups と線形補間 {#model-soups}

最も基本的な手法は、同一の基盤モデルから得られた重みの凸結合平均だ。Model Soupsは、異なるハイパーパラメータやデータ拡張で微調整した複数のチェックポイントを平均化することで、最良の単一モデルよりも分布外汎化性能が一貫して向上することを示した。

$$ label="線形補間 / Model Soup"
θ_merge = ∑_{i=1}^{K} α_i · θ_i,   ここで  ∑ α_i = 1,  α_i ≥ 0
$$
caption: 均等平均では α_i = 1/K。Greedy Soupでは検証スコアを改善するモデルのみを順次加える。

## 03. Task Arithmetic とタスクベクトル {#task-arithmetic}

Ilharcoらは、事前学習重みからの差分 τ_i = θ_i − θ₀ を「タスクベクトル」として定義し、重み空間における直感的な代数操作を体系化した。

$$ label="タスクベクトル演算"
τ_i = θ_i − θ₀    |    θ_multi = θ₀ + λ · ∑ τ_i    |    θ_forget = θ₀ − λ · τ_bad
$$
caption: 加算によって複数タスクの能力を合成し、減算によって不要な振る舞いや有害出力を抑制できる。

:::diagram model-merging
図1 — 重み空間における統合の幾何。事前学習モデル θ₀ を起点に伸びるタスクベクトル τ_A, τ_B に対し、線形加算、ノルムを保つSLERP、符号衝突を解消するTIESの作用方向を示す。
:::

## 04. SLERP（球面線形補間） {#slerp}

高次元空間で2つの重みベクトルを単純に線形補間すると、中間点のL2ノルムが元のベクトルよりも縮小してしまう。重みスケールが活性化分散やLayerNormの挙動に直結する大規模Transformerでは、このノルム縮小が性能劣化を招くことがある。

$$ label="球面線形補間（2モデル）"
SLERP(θ_A, θ_B; t) = [sin((1 − t)Ω) / sin(Ω)] · θ_A + [sin(tΩ) / sin(Ω)] · θ_B
$$
caption: Ω は平坦化した重みテンソル間の角度、t ∈ [0, 1] は補間比率を表す。

SLERPは超球面上の大円弧に沿って補間するため、途中の重みノルムが自然に保存される。実践では、注意層（Attention）とMLP層で異なる t スケジュールを与えるレイヤー別マージがよく用いられる。

## 05. パラメータ干渉の解消: TIES-Merging と DARE {#interference-resolution}

3つ以上の多様なモデルを単純なTask Arithmeticで足し合わせると、精度低下の主な原因である2つの干渉が発生する。すなわち「微小で冗長な更新値による信号の希薄化」と「同一パラメータ上の正負符号の打ち消し合い」である。

1. TIES-Merging（Trim・Elect Sign・Disjoint Merge）: まず各タスクベクトルの絶対値が小さい更新を切り捨てる。次に全タスクの総和から各パラメータの支配的な符号を決定し、最後にその符号と一致する更新値だけを平均化する。
2. DARE（Drop And REscale）: ファインチューニング差分が極めて冗長である性質を利用し、更新値の大半（多くの場合80%〜95%）をランダムにゼロへ落としたうえで、残存値を 1/(1−p) 倍にリスケールしてから統合する。

| 手法 | 対象数 | 中核メカニズム | 主な強み |
| --- | --- | --- | --- |
| Model Soups | K ≥ 2 | パラメータの凸結合平均 | 実装が簡潔で分散低減に有効 |
| Task Arithmetic | K ≥ 2 | 差分 Δ = θ − θ₀ のスカラー加算 | 能力の加算・忘却の両方に対応 |
| SLERP | 2 | 超球面上の大円弧補間 | 重みノルムの幾何構造を保存 |
| TIES-Merging | K ≥ 2 | Trim・符号選択・整合平均 | 正負符号の打ち消し合いを解消 |
| DARE | K ≥ 2 | 確率ドロップ＋1/(1−p)スケーリング | 重複するLLM差分を疎化 |
caption: 主要なModel Merging手法の比較

```python caption="単一テンソルに対するTIES-Mergingのコア処理"
def ties_merge_tensor(base, models, density=0.2, scaling=1.0):
    deltas = torch.stack([m - base for m in models], dim=0)
    # 1. 各タスクベクトルで微小な更新を切り捨て (Trim)
    k = max(1, int(deltas.numel() / len(models) * density))
    trimmed = torch.zeros_like(deltas)
    for i, d in enumerate(deltas):
        thresh = torch.kthvalue(d.abs().flatten(), d.numel() - k).values
        trimmed[i] = torch.where(d.abs() >= thresh, d, torch.zeros_like(d))
    # 2. 総和の大きさに基づき支配的な符号を選択 (Elect Sign)
    elected_sign = torch.sign(trimmed.sum(dim=0))
    # 3. 符号が一致する更新値のみで平均化 (Disjoint Merge)
    mask = (torch.sign(trimmed) == elected_sign.unsqueeze(0)).float()
    denom = mask.sum(dim=0).clamp(min=1.0)
    merged_delta = (trimmed * mask).sum(dim=0) / denom
    return base + scaling * merged_delta
```

## 06. 実運用での注意点と限界 {#failure-modes}

Model Mergingが最も機能するのは、共通の事前学習チェックポイントと同一アーキテクチャを持つモデル同士の統合である。学習率が極端に異なる場合や、埋め込み層・トークナイザーが食い違っている場合には線形モード接続性が失われる。

:::note 手動レシピから進化的探索へ
スケーリング係数 λ や各層の配合比は非線形に相互作用する。近年ではEvolutionary Model Mergingのように、勾配計算を行わずに評価指標から層ごとの混合重みを進化的アルゴリズムで自動最適化する手法も広がっている。
:::
