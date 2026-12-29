---
id: model-merging
slug: model-merging
category: optimization
publishedAt: 2026-12-10
updatedAt: 2026-12-23
paperRef: "Ilharco et al. (2023) · Yadav et al. (2023) · Yu et al. (2024)"
authors: "Wortsman, Ilharco, Yadav, Yu et al."
title: "Model Merging"
subtitle: "追加学習も推論コスト増加も伴わずに、複数の得意分野を持つAIを重み空間で1つに統合する理論と実践です。"
summary: "翻訳が得意なAI、プログラムが得意なAI、数学が得意なAIを1つにまとめられたら便利だと思いませんか？ 以前は別々に動かすか、最初から学び直すしかなく、コストも手間も大きくかかっていました。Model Mergingは、同じ土台から育ったモデル同士の重み（パラメータ）を直接演算して統合する方法を提案しています。この記事では、線形モード接続性の定義から、Model Soups、Task Arithmetic、SLERPのノルム保存の証明、TIES-MergingとDAREの数式・図解まで省略せずに解説します。"
categoryLabel: "最適化・統合"
tags:
  - weight-space
  - geometry
  - interference
  - efficiency
buildsOn:
  - attention-is-all-you-need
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
  - 分散削減
references:
  - "M. Wortsman et al. | 2022 | Model Soups: Averaging Weights of Multiple Fine-Tuned Models Improves Accuracy Without Increasing Inference Time | ICML 2022 | arXiv:2203.05482"
  - "G. Ilharco et al. | 2023 | Editing Models with Task Arithmetic | ICLR 2023 | arXiv:2212.04089"
  - "P. Yadav et al. | 2023 | TIES-Merging: Resolving Interference When Merging Models | NeurIPS 2023 | arXiv:2306.01708"
  - "L. Yu et al. | 2024 | Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch (DARE) | ICML 2024 | arXiv:2311.03099"
---

## 01. 今まで何が問題で、なぜ重みを直接混ぜられるのでしょうか？ {#weight-space-geometry}

たとえば「コードが得意なAI」と「要約が得意なAI」の両方を使いたいとき、これまではどうしていたのでしょうか？ 2つのモデルを並べて動かす（アンサンブル）とメモリ消費も推論待ち時間も単純に2倍になりますし、全データセットをかき集めて最初から学び直すには莫大なGPU費用と時間がかかってしまいます。

では「2つのモデルの重み（数値）をそのまま平均してしまえばいいのではないか？」と考えるのが自然ですが、ゼロから別々の乱数初期値で学習させた2つのニューラルネットワークを平均すると、たいてい予測精度はランダム同然に崩れ落ちます。隠れ層のニューロン同士の並び順（置換対称性）が一致せず、損失関数の景色の中でまったく別の谷（basin）に収束しているためです。

ところが、**同じ事前学習済みモデル $\theta_0$ から微調整（ファインチューニング）で派生したモデル同士** では様子ががらりと変わります。同じスタート地点から小さな学習率で少しずつ歩いた2人は、同じ大きな谷の内部に留まりやすいからです。この幾何学的な性質を、2つの重み $\theta_A, \theta_B$ の間を直線で結んだときの「損失の障壁（loss barrier）」で表します。

$$ label="線形モード接続性（Linear Mode Connectivity）と損失障壁"
\begin{aligned}
\theta(t) &= (1 - t)\,\theta_A + t\,\theta_B \quad (t \in [0, 1]) \\
B(\theta_A, \theta_B) &= \max_{t \in [0, 1]} \Big[\, L\big(\theta(t)\big) - \big((1 - t) L(\theta_A) + t L(\theta_B)\big) \,\Big]
\end{aligned}
$$
caption: $L(\theta)$ は評価データに対する損失関数です。$B(\theta_A, \theta_B) \approx 0$ であれば、直線上のどの点でも性能が落ちずに滑らかにつながっています。

独立に学習した2モデルでは中点 $t = 0.5$ で $B$ が大きく跳ね上がりますが、共通の事前学習重み $\theta_0$ から微調整したモデル同士では $B \approx 0$（あるいは負、すなわち中点のほうがさらに損失が低い）となることが経験的にも理論的にも確認されています。

## 02. 何を提案し、何を改善するのでしょうか？ Model Soups の数理 {#model-soups}

Model Mergingが提案しているのは、**「追加の勾配計算を行わず、同じ土台から育った複数モデルの重み同士を直接演算して単一モデルへ統合する」** というアプローチです。これにより、次の3点が大きく改善されます。

- 推論時のメモリ使用量と応答速度を一切増やさずに、1つのモデルへ複数の強みを統合できます。
- 膨大なデータと計算資源を使った再学習の手間を省けます。
- 単一のベストモデルを選ぶ場合よりも、分布外（未知データ）に対する安定性が向上します。

最も基本的な手法が **Model Soups** です。ハイパーパラメータやデータ拡張、乱数シードを少しずつ変えて微調整した $K$ 個のモデルを、重みの凸結合で平均します。

$$ label="Model Soups（凸結合平均）"
\theta_{\mathrm{merge}} = \sum_{i=1}^{K} \alpha_i\,\theta_i, \quad \text{ただし} \quad \sum_{i=1}^{K} \alpha_i = 1,\; \alpha_i \ge 0
$$
caption: Uniform Soupでは $\alpha_i = 1/K$。Greedy Soupでは検証精度が高い順に候補を並べ、加えたときに検証精度が改善するモデルだけを採用します。

ここで「なぜ平均するだけで未知データへの精度が上がるのか？」を少しだけ数式で確認してみましょう。同じ局所的に凸（丸いお椀型）な谷の内部で、各モデルが理想の重み $\theta^*$ の周りに独立な推定誤差 $\varepsilon_i$（平均 $0$、分散 $\sigma^2$）を持っているとします。$\theta_i = \theta^* + \varepsilon_i$ を $K$ 個平均すると、

$$ label="平均による誤差分散の縮小"
\mathbb{E}\!\left[\frac{1}{K}\sum_{i=1}^{K} \varepsilon_i\right] = 0, \qquad
\operatorname{Var}\!\left[\frac{1}{K}\sum_{i=1}^{K} \varepsilon_i\right] = \frac{\sigma^2}{K}
$$
caption: バイアスを増やさずに、学習のばらつきによる誤差分散だけを $1/K$ へ抑えられます。

まるで異なる調理法で試作したスープを絶妙に合わせることで、極端な味のブレが抑えられ奥行きが出るようなものです。さらに予測値のアンサンブル（出力平均）を1次テイラー展開で近似すると、重み平均 $f(x; \bar{\theta})$ と予測平均 $\frac{1}{K}\sum_{i=1}^{K} f(x; \theta_i)$ が1次の項まで一致することも、Model Soupsが機能する理論的な裏付けになっています。

## 03. 能力を足し引きする「Task Arithmetic」とタスクベクトル {#task-arithmetic}

Model Soupsをさらに一般化したのが、Ilharcoらによる **Task Arithmetic** です。事前学習モデル $\theta_0$ から微調整後のモデル $\theta_i$ への変化量を、**タスクベクトル** $\tau_i$ として切り出しました。

イメージとしては、「土台となる地図の上で、特定のスキルへ向かって伸びる矢印」のようなものです。矢印として分離すると、重み空間で拍子抜けするほど素直な足し算・引き算が通ります。

$$ label="タスクベクトルの基本演算"
\begin{aligned}
\tau_i &= \theta_i - \theta_0 \\
\text{合成（マルチタスク）:} \quad \theta_{\mathrm{multi}} &= \theta_0 + \lambda \sum_{i=1}^{K} \tau_i \\
\text{忘却（抑制）:} \quad \theta_{\mathrm{forget}} &= \theta_0 - \lambda\,\tau_{\mathrm{bad}} \\
\text{類推（アナロジー）:} \quad \tau_D &\approx \tau_C + (\tau_B - \tau_A)
\end{aligned}
$$
caption: $\lambda > 0$ は全体の変化の強さを調整するスケーリング係数です。減算を使うと、有害な傾向や特定の不要知識だけをモデルから和らげることもできます。

:::diagram model-merging
図1 — 重み空間におけるモデル統合の幾何です。事前学習モデル $\theta_0$ を起点に伸びるタスクベクトル $\tau_A, \tau_B$ に対し、単純な線形加算、ノルム（長さ）を保つSLERPの大円弧、そして方向を揃えて干渉を減らす考え方を示しています。
:::

スケーリング係数 $\lambda$ の扱いには少し注意が必要です。$\lambda$ を大きくしすぎると土台モデル $\theta_0$ が持っていた汎用表現が壊れ、逆に小さすぎると追加したタスクの能力が十分に現れません。そのため実践では検証データ上で $\lambda \in [0.2, 1.0]$ あたりを丁寧に探索します。

## 04. 直線平均するとノルムが縮む理由と SLERP の厳密な式 {#slerp}

ここで2つの重みベクトル $\theta_A, \theta_B$ が同じ長さ $\|\theta_A\|_2 = \|\theta_B\|_2 = R$ を持ち、なす角が $\Omega$ だったとします。単純に直線で中点 $\theta_{\mathrm{mid}} = (\theta_A + \theta_B) / 2$ をとると、中点の長さはどうなるでしょうか？ 内積 $\theta_A \cdot \theta_B = R^2 \cos(\Omega)$ を使って正確に計算できます。

$$ label="線形補間の中点におけるノルム縮小の証明"
\left\|\frac{\theta_A + \theta_B}{2}\right\|_2
= \frac{1}{2}\sqrt{R^2 + R^2 + 2R^2 \cos\Omega}
= R \cos\!\left(\frac{\Omega}{2}\right) < R \quad (\Omega > 0)
$$
caption: たとえば 2 つのモデルが直交（$\Omega = 90^\circ$）している場合、中点の長さは $\cos 45^\circ = 1/\sqrt{2} \approx 70.7\%$ まで縮んでしまいます。

地球上の東京とニューヨークを地面の中を真っ直ぐ結ぶと、地球の中心へ少し沈み込んで距離が短くなりますよね。大規模Transformerでは重みのL2ノルムが活性化値の分散やLayerNorm・Attentionのスケールに直結しているため、この「縮み」が原因で表現がぼやけ、推論性能が低下することがあります。

そこで **SLERP（Spherical Linear Interpolation: 球面線形補間）** は、直線ではなく超球面の大円弧に沿って滑らかに補間します。

$$ label="球面線形補間（SLERP）"
\begin{aligned}
\Omega &= \arccos\!\left(\frac{\theta_A \cdot \theta_B}{\|\theta_A\|_2 \|\theta_B\|_2}\right) \\
\operatorname{SLERP}(\theta_A, \theta_B;\, t) &= \frac{\sin\!\big((1 - t)\Omega\big)}{\sin\Omega}\,\theta_A + \frac{\sin(t\Omega)}{\sin\Omega}\,\theta_B
\end{aligned}
$$
caption: $t \in [0, 1]$ は補間比率です。$\Omega$ が極めて小さく $\sin\Omega \approx 0$ になる場合は、ゼロ除算を避けるため線形補間 $(1 - t)\theta_A + t\theta_B$ へ滑らかに切り替えます。

$t = 0.5$ を入れてみると係数は $\frac{\sin(\Omega/2)}{\sin\Omega} = \frac{1}{2\cos(\Omega/2)}$ となり、先ほど縮んでいた分 $\cos(\Omega/2)$ をちょうど打ち消して、長さがピッタリ $R$ に保たれることがわかります。さらに重みの大きさ自体も少し違う場合は、ノルムを $(1 - t)\|\theta_A\|_2 + t\|\theta_B\|_2$ で別途線形補間する実装が一般的です。実践では、構文や注意構造を司るAttention層と知識を蓄えるMLP層で別々の $t$ スケジュールを設定するレイヤー別SLERPも広く使われています。

## 05. 3つ以上混ぜると何がぶつかるのか？ TIES-Merging の詳細 {#ties-merging}

ここまでは主に2モデル、または似た設定同士の話でした。では、性質の異なる3つ・4つ・8つの専門モデルを単純なTask Arithmeticで足し合わせると何が起きるのでしょうか？ 精度を大きく下げる原因は、次の **2つのパラメータ干渉（interference）** に整理できます。

1. **冗長な微小更新による信号の希薄化**: 微調整ではほとんどのパラメータに小さなノイズ様の変化が入ります。多数のモデルを足すと、あるタスクにとって要になる少数の大きな更新が、他のモデルの細かなノイズの山に埋もれて薄まってしまいます。
2. **符号の打ち消し合い（Sign Conflict）**: 同じパラメータ $p$ に対して、モデルAは $+0.6$、モデルBは $-0.5$ の更新を加えたとします。単純平均すると互いに打ち消し合って $+0.05$ に縮んでしまい、どちらの能力も失われます。

**TIES-Merging（Trim, Elect Sign, Disjoint Merge）** は、この2つの干渉を次の3段階の厳密な手順で解消します。

$$ label="TIES-Merging の3段階数式"
\begin{aligned}
\text{1. Trim:} \quad \hat{\tau}_{i,p} &= \begin{cases} \tau_{i,p} & (|\tau_{i,p}| \ge \gamma_i) \\ 0 & (\text{それ以外}) \end{cases} \\
\text{2. Elect Sign:} \quad \gamma_m^p &= \operatorname{sgn}\!\left(\sum_{i=1}^{K} \hat{\tau}_{i,p}\right) \\
\text{3. Disjoint Merge:} \quad \mathcal{A}_p &= \big\{\, i \;\big|\; \operatorname{sgn}(\hat{\tau}_{i,p}) = \gamma_m^p \,\big\} \\
\tau_{m,p} &= \frac{1}{|\mathcal{A}_p|} \sum_{i \in \mathcal{A}_p} \hat{\tau}_{i,p}, \qquad \theta_{\mathrm{merge}} = \theta_0 + \lambda\,\tau_m
\end{aligned}
$$
caption: $\gamma_i$ はタスクベクトル $\tau_i$ の絶対値上位 $k\%$（例: 上位20%）に入るためのしきい値です。$\mathcal{A}_p$ が空のパラメータは $\tau_{m,p} = 0$ とします。

言葉だけで読むと少し抽象的かもしれませんが、図解で具体的な数値の動きを追うとすっと腑に落ちます。

:::diagram ties-merging-steps
図2 — 3つのタスクベクトル（$\tau_1, \tau_2, \tau_3$）を4つのパラメータ（$w_1 \ldots w_4$）に対して統合する具体例です。まずしきい値 $|\tau| \ge 0.4$ で小さなノイズを $0$ に落とし（Trim）、次に各列の合計から支配的な符号を決定し（Elect Sign）、最後にその符号と一致する更新値だけで平均をとります（Disjoint Merge）。$w_1$ では $-0.5$ が逆符号のため除外され、単純平均の $+0.30$ ではなく $+0.70$ と信号がしっかり保存されます。
:::

会議にたとえるなら、「関係のない小さな愚痴はまず脇に置き（Trim）、賛成派と反対派の勢いを合計して方向性を決め（Elect Sign）、最後に同じ方向を向いた意見だけで具体的な数値をまとめる（Disjoint Merge）」ような手続きだと言えます。

## 06. 9割捨てても動く不思議: DARE の期待値と分散 {#dare}

もう1つ、大規模言語モデルの統合でよく使われる少し変わった手法が **DARE（Drop And REscale）** です。Yuらは「LLMのファインチューニング差分 $\tau_i = \theta_i - \theta_0$ はかなり冗長で、大部分の値をゼロに落としても元の性能がほとんど落ちない」という、直感に反する現象を報告しました。

DAREでは、各タスクベクトルの要素を確率 $p$（多くの場合 $0.8 \sim 0.95$、つまり80%〜95%）で独立にゼロへ落とし、残った要素だけを $1 / (1 - p)$ 倍に引き伸ばしてから統合します。少し乱暴に聞こえますよね。

$$ label="DARE（ランダムドロップとリスケール）"
m_{i,p} \sim \operatorname{Bernoulli}(1 - p), \qquad
\tilde{\tau}_{i,p} = \frac{m_{i,p}\,\tau_{i,p}}{1 - p}
$$
caption: $m_{i,p}$ は確率 $1 - p$ で $1$、確率 $p$ で $0$ をとるマスク変数です。ドロップ後に残存値を $1/(1 - p)$ 倍することで、全体のスケールを保ちます。

なぜこんな乱暴に見える操作がうまくいくのでしょうか？ 期待値 $\mathbb{E}$ と分散 $\operatorname{Var}$ を実際に計算してみると、その条件と限界がハッキリ見えてきます。

$$ label="DAREの期待値と分散"
\begin{aligned}
\mathbb{E}\!\left[\tilde{\tau}_{i,p}\right] &= (1 - p) \cdot \frac{\tau_{i,p}}{1 - p} + p \cdot 0 = \tau_{i,p} \\
\operatorname{Var}\!\left[\tilde{\tau}_{i,p}\right] &= \frac{p}{1 - p}\,\tau_{i,p}^2
\end{aligned}
$$
caption: 期待値は元の差分 $\tau_{i,p}$ とぴったり一致（不偏）します。一方で分散は $p/(1 - p)$ 倍に膨らみます。元の差分 $\tau_{i,p}$ が十分小さいことが成立の条件になります。

つまり $p = 0.9$ のとき、残った1割の値は **10倍** に拡大されます。もし元の差分 $\tau_{i,p}$ が非常に小さければ（$0.0001$ のような微調整）、分散の増加もごく小さく収まり、モデル同士が同じパラメータにぶつかる確率だけを大きく減らせます。逆に、フルスクラッチに近い大きな変化を起こしたモデル（$\tau_{i,p}$ が大きい）に高い $p$ をかけると、分散 $9\,\tau_{i,p}^2$ が膨らんで性能が崩れてしまうのです。

| 手法 | 対象数 | 中核の数式・仕組み | 解決する問題 | 主な注意点 |
| --- | --- | --- | --- | --- |
| Model Soups | $K \ge 2$ | 凸結合平均 $\sum \alpha_i \theta_i$ | 推定誤差の分散・汎化性能 | 同じ谷（$B \approx 0$）にあることが前提 |
| Task Arithmetic | $K \ge 2$ | $\theta_0 + \lambda \sum \tau_i$ / $\theta_0 - \lambda \tau_{\mathrm{bad}}$ | 複数タスク合成と不要能力の忘却 | タスク数が増えると干渉が起きやすい |
| SLERP | 2 | 大円弧補間（角 $\Omega$ 保存） | 線形中点のノルム縮小 $\cos(\Omega/2)$ | 原則2モデル専用（逐次適用が必要） |
| TIES-Merging | $K \ge 2$ | Trim + Elect Sign + Disjoint Merge | 微小ノイズ希薄化と符号衝突 | しきい値密度と $\lambda$ の調整が効く |
| DARE | $K \ge 2$ | $\operatorname{Bernoulli}(1-p)$ 間引き + $\frac{1}{1-p}$ 倍 | 重複するLLM差分の疎化 | $\tau_i$ が大きいと分散が膨張する |
caption: 主要なModel Merging手法の数理メカニズム・強み・注意点の比較です。

## 07. 結論と実運用での限界・これからの方向性 {#failure-modes}

Model Mergingの結論はとても明快です。**「同じ土台から派生した専門モデル同士であれば、追加の学習や推論コスト増を一切伴わずに、重み空間の演算だけで1つの汎用モデルへ再編成できる」** ということです。

もちろん万能ではありません。実運用で失敗しやすいのは、次の条件が破られたときです。

- **土台・アーキテクチャの不一致**: 異なる事前学習チェックポイントや異なる構造同士では線形モード接続性が成り立たず、損失障壁 $B$ が跳ね上がります。
- **語彙表・埋め込み層の食い違い**: トークナイザーが変わると同じトークンIDが別の文字を指すため、重み平均が意味を失います。
- **過度に大きな差分・学習率**: $\|\tau_i\|$ が大きくなりすぎると、同じ谷から外れてSLERPやDAREの前提が崩れます。

:::note 手作業の配合レシピから自動最適化へ
スケーリング係数 $\lambda$ や層ごとの配合比は互いに非線形に影響し合います。近年ではEvolutionary Model Mergingのように、逆伝播の勾配計算を一切行わず、評価ベンチマークのスコアを見ながら進化的アルゴリズムで各層の配合重みを自動探索する手法も広がっています。
:::

「新しい能力が欲しくなるたびに1から巨大なモデルを学習し直す」のではなく、「すでにある知性の差分を、数理的に正しく編集・統合する」という発想は、今後のオープンモデル開発においてますます重要になっていくでしょう。
