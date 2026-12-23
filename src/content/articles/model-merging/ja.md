---
id: model-merging
slug: model-merging
category: optimization
publishedAt: 2026-12-10
updatedAt: 2026-12-23
paperRef: "Ilharco et al. (2023) · Yadav et al. (2023) · Yu et al. (2024)"
authors: "Wortsman, Ilharco, Yadav, Yu et al."
title: "Model Merging"
subtitle: "追加の学習も推論コスト増加もなしに、複数の得意分野を持つAIを1つに合わせる技術です。"
summary: "翻訳が得意なAI、プログラムが得意なAI、数学が得意なAIがそれぞれ手元にあるとき、すべてを混ぜて1つにできたら便利だと思いませんか？ 以前は別々に動かすか、最初から学び直すしかなく、コストも手間も大きくかかっていました。Model Mergingは、同じ土台から育ったAI同士の「中身の数（重み）」を直接足したり平均したりして統合する方法を提案しています。これにより、動かす際の計算コストを増やさずに、複数の能力や安定した精度を1つのモデルにまとめられるようになりました。"
categoryLabel: "最適化・統合"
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

## 01. 今まで何が問題で、なぜ統合できるのでしょうか？ {#weight-space-geometry}

たとえば「コードが得意なAI」と「文章要約が得意なAI」の両方を使いたいとき、これまではどうしていたのでしょうか？ 2つのモデルを並べて動かす（アンサンブル）とメモリも待ち時間も2倍になってしまいますし、全データを集めて1から再学習するのは膨大な計算コストがかかります。

では、モデルの中身である数値（重み）を単純に平均してしまえばいいのではないか――と考えるかもしれませんが、実はゼロから別々に学習させた2つのAIは、たいてい中身がバラバラで、混ぜると精度が崩れてしまいます。

ところが、**同じ事前学習済みモデル `θ₀` から微調整（ファインチューニング）で派生したAI同士** なら話がまったく変わります。たとえるなら、まったく別の場所から山を下り始めた2人は別の谷に着きますが、同じスタート地点から少しだけ歩いた2人は、同じ大きな谷（basin）の中にいるようなものです。この性質は **線形モード接続性（Linear Mode Connectivity）** と呼ばれます。

## 02. 何を提案し、何を改善するのでしょうか？ {#model-soups}

Model Mergingが提案しているのは、**「追加学習を行わずに、同じ土台から育った複数モデルの重み同士を直接演算して1つのモデルへ統合する」** というアプローチです。

これによって、次の点が大きく改善されます。

- 推論時のメモリ使用量や応答速度を増やさずに、1つのモデルで複数の強みを活かせます。
- 膨大なデータやGPU時間をかけて再学習し直す手間を減らせます。
- 単一のベストモデルを選ぶよりも、未知のデータに対する安定感（汎化性能）が高まりやすくなります。

最もシンプルな代表例が **Model Soups** です。これは設定やデータ拡張を少しずつ変えて微調整した複数のモデルを、そのまま重み平均する手法です。

$$ label="線形補間 / Model Soup"
θ_merge = ∑_{i=1}^{K} α_i · θ_i,   ここで  ∑ α_i = 1,  α_i ≥ 0
$$
caption: 均等平均では α_i = 1/K を使います。Greedy Soupでは検証スコアが上がるモデルだけを順番に加えます。

「いろいろな調味料を少しずつ合わせたスープのほうが、どれか1つだけの味より奥行きが出る」という発想そのままです。意外に思えるかもしれませんが、最もスコアが高かった1本を選ぶよりも、平均したモデルのほうが安定して良い結果を出しました。

## 03. 能力を足し引きする「タスクベクトル」 {#task-arithmetic}

さらに踏み込んだ考え方が、Ilharcoらによる **Task Arithmetic** です。元の土台モデル `θ₀` から「どの方向にどれだけ調整されたか」という差分 `τ_i = θ_i − θ₀` を取り出し、これを **タスクベクトル** と名付けました。

イメージとしては、「土台となる地図の上で、特定のスキルへ向かう矢印」のようなものです。矢印として取り出してしまうと、まるで普通の足し算や引き算のように能力を編集できるようになります。

$$ label="タスクベクトル演算"
τ_i = θ_i − θ₀    |    θ_multi = θ₀ + λ · ∑ τ_i    |    θ_forget = θ₀ − λ · τ_bad
$$
caption: 矢印を足せば複数の能力を合成でき、引けば不要な癖や望ましくない振る舞いを弱めることができます。

:::diagram model-merging
図1 — 重み空間でのモデル統合のイメージです。事前学習モデル θ₀ を起点に伸びるタスクベクトル τ_A と τ_B に対し、単純な足し算、長さを保つSLERP、符号の衝突を整えるTIESがそれぞれ異なる方向へ作用します。
:::

## 04. まっすぐ足すと縮む問題と SLERP {#slerp}

ただし、高次元空間で2つの重みを単純に直線で平均すると、少し厄介な現象が起きます。地球上の東京とニューヨークを地面の中を真っ直ぐ結ぶと、地球の中心へ少し沈み込んで距離（ベクトルの長さ）が短くなってしまいますよね。

大規模Transformerでは重みの大きさ（L2ノルム）が信号のバランスに直結しているため、この「縮み」が原因で性能が落ちることがあります。そこで **SLERP（球面線形補間）** は、真っ直ぐではなく球の表面（大円弧）に沿って2つのモデルの間を滑らかに移動します。

$$ label="球面線形補間（2モデル）"
SLERP(θ_A, θ_B; t) = [sin((1 − t)Ω) / sin(Ω)] · θ_A + [sin(tΩ) / sin(Ω)] · θ_B
$$
caption: Ω は平坦化した重みベクトル同士の角度、t ∈ [0, 1] はどちらにどれくらい寄せるかの比率を表します。

こうすれば途中の長さが自然に保たれるため、2つのモデルの良さを崩さずに混ぜやすくなります。実際の現場では、Attention層とMLP層で配合比 `t` を変える工夫もよく使われます。

## 05. 3つ以上混ぜるとぶつかる問題: TIES と DARE {#interference-resolution}

では、3つ・4つと多様な専門モデルをそのまま足し合わせるとどうなるのでしょうか？ ここで「パラメータ干渉」という2つの衝突が起きます。1つは細かな不要な変化が混ざって大事な信号が薄まること、もう1つは同じ場所に対して「＋」と「−」の更新がぶつかり合って打ち消し合ってしまうことです。

この衝突をほぐす代表手法が次の2つです。

1. **TIES-Merging（Trim・Elect Sign・Disjoint Merge）**: まず各モデルの小さすぎる更新を切り捨ててノイズを減らします。次に全員の合計からそのパラメータの多数派の符号（＋か−か）を決め、最後にその符号と方向が合っている更新だけを平均します。会議で「意見が割れたまま無理に足さず、まず方向性をそろえてからまとめる」ようなものです。
2. **DARE（Drop And REscale）**: 微調整の差分にはかなり冗長な部分が含まれるという性質を活かし、更新値の大半（多くの場合80%〜95%）をあえてランダムにゼロへ間引きます。そして残った値を `1/(1−p)` 倍に強めて期待値を保ってから統合する、ユニークな手法です。

| 手法 | 対象数 | 中核の仕組み | 主な強み |
| --- | --- | --- | --- |
| Model Soups | K ≥ 2 | 重みの凸結合平均 | 実装が簡単で精度が安定しやすい |
| Task Arithmetic | K ≥ 2 | 差分 `Δ = θ − θ₀` の加算・減算 | 能力の合成にも忘却にも使える |
| SLERP | 2 | 球面上の大円弧補間 | 重みの大きさ（ノルム）を保てる |
| TIES-Merging | K ≥ 2 | 間引き・符号決定・整合平均 | プラスとマイナスの打ち消し合いを防ぐ |
| DARE | K ≥ 2 | ランダムに落として `1/(1−p)` 倍 | 重複の多いLLMの差分を整理しやすい |
caption: 代表的なModel Merging手法の特徴を比較した表です。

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

## 06. 結論と実運用での注意点 {#failure-modes}

Model Mergingの最大の価値は、**「すでに手元にある専門モデルたちを、追加学習や推論コスト増なしに1つの汎用モデルへ再編成できる」** 点にあります。

ただし、どんなモデル同士でも自由に混ぜられるわけではありません。最も効果を発揮するのは、共通の事前学習チェックポイントと同一のアーキテクチャから派生したモデル同士です。学習条件が極端に違ったり、埋め込み層やトークナイザーが異なったりすると、同じ谷にいる前提（線形モード接続性）が崩れてしまいます。

:::note 手作業のレシピから自動探索へ
配合比やスケーリング係数 `λ` は層ごとに複雑に影響し合います。近年ではEvolutionary Model Mergingのように、勾配計算を使わず評価スコアを見ながら進化的アルゴリズムで最適な配合を自動探索する研究も広がっています。
:::

結論として、Model Mergingは「新しいAIを1から作り直す」のではなく「すでにある知性を上手に編集・統合する」という実用的な道を開いた技術だと言えます。
