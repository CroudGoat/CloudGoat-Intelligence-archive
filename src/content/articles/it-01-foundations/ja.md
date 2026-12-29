---
id: it-01-foundations
slug: it-01-foundations
category: information-theory
seriesOrder: 1
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Shannon (1948) · Cover & Thomas (2006) Ch. 2"
authors: "Claude E. Shannon, Thomas M. Cover, Joy A. Thomas"
title: "情報量とダイバージェンスの基礎 — KL非負・交差エントロピー・DPI・Fano不等式の証明"
subtitle: "「驚き」に数値を当てるところから、BPBの意味、KLの非対称性、情報が増えない定理までを手でたどります。"
summary: "情報理論の出発点は、めったに起きない出来事ほど驚く、という素朴な感覚です。その感覚からエントロピー・相互情報量・KLダイバージェンス・交差エントロピーを定義し、Jensenの不等式による非負証明、Forward/Reverse KLの違い、データ処理不等式（DPI）、Fanoの不等式、さらにLLMのPPL・温度・RLHFとの結びつきまでを省かずに書きます。"
categoryLabel: "情報理論"
tags:
  - entropy
  - divergence
  - statistical-inference
  - efficiency
buildsOn:
  - it-00-roadmap
related:
  - attention-is-all-you-need
keywords:
  - エントロピー
  - 自己情報量
  - 相互情報量
  - KLダイバージェンス
  - 交差エントロピー
  - BPB
  - データ処理不等式
  - DPI
  - Fanoの不等式
  - 適正スコア規則
  - Jensenの不等式
  - 塔性質
  - 十分統計量
  - plug-in推定量
references:
  - "Shannon, C. E. | 1948 | A Mathematical Theory of Communication | Bell System Technical Journal"
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 2 | Wiley-Interscience"
  - "Gneiting, T. & Raftery, A. E. | 2007 | Strictly Proper Scoring Rules, Prediction, and Estimation | JASA"
  - "Paninski, L. | 2003 | Estimation of Entropy and Mutual Information | Neural Computation"
---

## 01. そもそも「情報量」とは何でしょうか？ {#problem}

普段私たちが「情報」と言うとき、そこにはニュースの内容や感情、役に立つかどうか、といった**意味**がたっぷり含まれています。ところが1948年、Claude Shannonは思い切ってその「意味」を脇へ置きました。そして、もっと素朴で測れる問いだけに絞ったのです。

それは、**「それを知る前に、どれだけ迷っていたか（あるいは、どれだけ起きにくい出来事だったか）」**です。

まずは「**1ビット（1 bit）**」という単位を、はい／いいえの質問（2択）で思い浮かべてみてください。

- 表と裏が半々のコインを1回投げて、「表でした」と教えてもらう。知る前は2択の迷いがあり、1回の質問で決着するので、これが **1ビット** です。
- 8つの候補から等確率で1つ選ばれた答えを当てるとき、半分ずつ絞り込む質問を3回（$8 \to 4 \to 2 \to 1$）すれば必ず決着します。よって **3ビット**（$\log_2 8 = 3$）です。
- 一方、99%の確率で表が出るインチキコインで「表でした」と言われても、最初から分かっていたのでほとんど新しく知りません。逆に1%しかない「裏」が出たら、それだけで大きく認識がひっくり返ります。

つまり、「東京で夏に雨が降る」と聞くより、「真夏の東京で雪が降る」と聞くほうがはるかに大きな情報を受け取ることになります。**確率が小さい出来事ほど驚きが大きく、受け取る情報量も多い**のです。

この感覚をそのまま数式に落とすため、確率 $p \in (0, 1]$ の出来事が起きたときの情報量 $I(p)$ に、次の3つの性質を求めてみます。

1. 確実に起きる出来事（$p = 1$）では何も新しく分からないので、$I(1) = 0$。
2. 起きやすい出来事ほど驚きは小さいので、単調減少。
3. 互いに独立な2つの出来事 $A, B$ が同時に起きたときの情報量は、それぞれの和 $I(p_A p_B) = I(p_A) + I(p_B)$ になってほしい（加法性）。

これらをすべて満たす連続関数は、定数倍を除いて **対数しかありません**。これが**自己情報量（self-information / surprisal）**を次のように定義する理由です。

$$ label="自己情報量（Self-Information / Surprisal）"
I(x) = -\log p(x)
$$
caption: 底が $2$ なら単位は **bits**（2択の質問何回分か）、自然対数 $\ln$ なら **nats**（微分しやすい単位）になり、両者は $\mathrm{bits} = \mathrm{nats} / \ln 2$ で行き来します。

具体的な確率を入れてみると、対数の手触りがつかみやすくなります。

| 起きる確率 $p(x)$ | たとえ | 自己情報量（bits） | 自己情報量（nats） |
| --- | --- | --- | --- |
| $1$ | 最初から確定していること | $0$ | $0$ |
| $1/2$ | 公平なコイン1回の結果 | $1$ | $0.693$ |
| $1/4$ | 公平なコイン2回・トランプのスート | $2$ | $1.386$ |
| $1/8$ | 8択からの1つ | $3$ | $2.079$ |
| $1/100$ | 100回に1回の出来事 | $6.644$ | $4.605$ |
| $1/1000$ | 1000回に1回の出来事 | $9.966$ | $6.908$ |
caption: 確率が半分になるたびに情報量は1ビット増え、確率が1/1000になっても約10ビットで収まります。

ここまで分かると、LLMの学習ともすぐにつながります。事前学習で最小化している **トークンごとの損失 $-\ln q(x_t \mid x_{<t})$ は、この自己情報量（surprisal）そのもの** です。モデルが予想しきれなかった珍しい事実やコードの分岐点ほど損失が大きく、勾配も強く入ります。逆に「`the` の後の `of`」のようなありふれた続きでは驚きが小さく、早々に落ち着きます。よく目にする **Perplexity（PPL）** は平均自己情報量を指数に戻した $\mathrm{PPL} = \exp(H_{\mathrm{nats}}) = 2^{H_{\mathrm{bits}}}$ で、ざっくり「次の1語を選ぶときの**実質的な迷いの選択肢数**」です。

## 02. 前提道具の確認（塔性質とJensenの不等式） {#proposal}

本題の証明に入る前に、第01部のすべての不等式を支える2つの武器を手元に置いておきましょう。

### 条件付き期待値の塔性質（Tower Property）

確率変数 $X, Y, Z$ に対して、まず $Y$ で平均し、次に $Z$ で平均するとき、$Z$ の情報が $Y$ の一部（あるいは $Y$ の関数）であれば、外側の $Z$ の平均が勝ちます。

$$ label="塔性質（繰り返し期待値の法則）"
\mathbb{E}\!\left[\mathbb{E}[X \mid Y]\right] = \mathbb{E}[X], \qquad
\mathbb{E}\!\left[\mathbb{E}[X \mid Y, Z] \mid Z\right] = \mathbb{E}[X \mid Z]
$$
caption: 離散の場合、$\sum_y p(y) \sum_x x\, p(x\mid y) = \sum_x x \sum_y p(x,y) = \sum_x x\, p(x)$ と和の順序を入れ替えるだけで成り立ちます。

### 凸関数とJensenの不等式

関数 $f(u)$ が下に凸（$f''(u) \ge 0$、厳密に凸なら $f''(u) > 0$）であるとき、確率変数 $U$ に対して「平均の関数値 $\le$ 関数値の平均」が成り立ちます。

$$ label="Jensenの不等式"
f(\mathbb{E}[U]) \le \mathbb{E}[f(U)]
$$
caption: 厳密凸な関数（例: $f(u) = -\ln u$ や $f(u) = u\ln u$）では、等号は $U$ が確率1で定数のときに限って成立します。

イメージとしては、お椀（凸関数）の上に重り付きの玉をいくつか置いたとき、重心の下にあるお椀の床（$f(\mathbb{E}[U])$）は、玉の高さの加重平均（$\mathbb{E}[f(U)]$）より必ず低いか等しい、という幾何学そのままです。

## 03. エントロピー・条件付きエントロピー・相互情報量 {#entropy-defs}

離散確率変数 $X \in \mathcal{X}$（確率質量関数 $p(x)$）の**エントロピー**は、自己情報量の期待値として定義します（規約として $0\log 0 = \lim_{u \to 0^+} u\log u = 0$）。

$$ label="Shannonエントロピー・同時・条件付きエントロピー"
\begin{aligned}
H(X) &= -\sum_{x \in \mathcal{X}} p(x) \log_2 p(x) = \mathbb{E}_{p}\!\left[-\log_2 p(X)\right] \\
H(X, Y) &= -\sum_{x, y} p(x, y) \log_2 p(x, y) \\
H(Y \mid X) &= \sum_{x} p(x) H(Y \mid X=x) = -\sum_{x, y} p(x, y) \log_2 p(y \mid x)
\end{aligned}
$$
caption: $H(Y \mid X)$ は「$X$ を知った後で、なお残っている $Y$ の平均的な不確実さ」を表します。$0 \le H(X) \le \log_2 |\mathcal{X}|$ です。

### Bernoulliエントロピーが $p=1/2$ で最大になる確認

2値分布 $p \in [0, 1]$ のエントロピー $h_2(p) = -p\ln p - (1-p)\ln(1-p)$ を微分すると、$h_2'(p) = \ln\frac{1-p}{p}$、$h_2''(p) = -\frac{1}{p} - \frac{1}{1-p} < 0$ です。$h_2'(p) = 0$ から唯一の停留点 $p = 1/2$ が求まり、2階微分が常に負（厳密凹関数）なので、$p = 1/2$ が大域的最大値 $h_2(1/2) = 1\,\mathrm{bit}$ になります。

### チェイン則（連鎖律）

確率の乗法定理 $p(x, y) = p(x)\,p(y \mid x)$ の対数を取って期待値をとるだけで、素直な足し算の法則が現れます。

$$ label="エントロピーのチェイン則"
H(X_1, X_2, \dots, X_n) = \sum_{i=1}^{n} H(X_i \mid X_1, \dots, X_{i-1})
$$
caption: 自己回帰型言語モデルが文章全体の対数確率を $\sum_i \log q(x_i \mid x_{<i})$ に分解し、過去の計算をKVキャッシュに置いておけるのと、同じ形をしています。

### 生成時のエントロピー制御（温度・Top-$p$ サンプリング）

LLMから文章を生成するとき、出力ロジット $z_i$ を温度 $T > 0$ で割ったソフトマックス $p_T(i) = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}}$ のエントロピー $H(p_T)$ が「生成の多様性」を直接制御します。$T \to 0$ では分布が最大値1点に潰れて $H(p_T) \to 0$（貪欲探索）、$T \to \infty$ では一様分布へ近づき $H(p_T) \to \log_2 |V|$ となります。また、累積確率が閾値 $p$ に達するまでの上位候補だけを残す **Nucleus（Top-$p$）サンプリング** は、文脈によってエントロピーが低い場面では候補を1〜2語に絞り、エントロピーが高い自由な場面では語彙を広げる「適応的なエントロピー切り詰め」と言えます。

### 相互情報量（Mutual Information）

$Y$ を観測することで $X$ の不確実さがどれだけ減ったかを表すのが相互情報量 $I(X; Y)$ です。

$$ label="相互情報量の定義と対称性"
I(X; Y) = H(X) - H(X \mid Y) = H(Y) - H(Y \mid X) = \sum_{x, y} p(x, y) \log_2 \frac{p(x, y)}{p(x) p(y)}
$$
caption: $I(X; Y)$ は「同時分布 $p(x, y)$ と独立とみなした積分布 $p(x)p(y)$ のKLダイバージェンス」であり、$X$ と $Y$ を入れ替えても値が変わらないのが少し不思議なところです。

:::diagram it-entropy-venn-dpi
図1 — 左は $H(X), H(Y), H(X\mid Y), H(Y\mid X), I(X;Y)$ の関係を表すI-図です。右上はMarkov連鎖におけるデータ処理不等式（DPI）、右下はForward KLとReverse KLの振る舞いの違いです。
:::

## 04. KLダイバージェンスの非負証明と非対称性の罠 {#kl-and-ce}

2つの確率分布 $p, q$（同じ台 $\mathcal{X}$ 上）の**KLダイバージェンス**（相対エントロピー）を次のように定義します。

$$ label="KLダイバージェンスとGibbsの不等式"
D_{\mathrm{KL}}(p \parallel q) = \sum_{x \in \mathcal{X}} p(x) \ln \frac{p(x)}{q(x)} \ge 0
$$
caption: $p(x) > 0$ なのに $q(x) = 0$ となる点があれば $+\infty$ と定義します。等号はすべての $x$ で $p(x) = q(x)$ のときのみ成り立ちます。

### 証明（Jensenの不等式による導出）

$A = \{x \in \mathcal{X} : p(x) > 0\}$ とおきます。$-\ln u$ は $u > 0$ で厳密に凸関数（2階微分 $1/u^2 > 0$）です。したがって、確率変数 $U = q(X) / p(X)$（$X \sim p$）にJensenの不等式を適用すると、次のように一直線で示せます。

$$ label="KL非負性の証明"
\begin{aligned}
D_{\mathrm{KL}}(p \parallel q)
&= \sum_{x \in A} p(x) \left( -\ln \frac{q(x)}{p(x)} \right) \\
&\ge -\ln \left( \sum_{x \in A} p(x) \frac{q(x)}{p(x)} \right)
= -\ln \left( \sum_{x \in A} q(x) \right)
\ge -\ln \left( \sum_{x \in \mathcal{X}} q(x) \right)
= -\ln 1 = 0
\end{aligned}
$$
caption: 1つ目の不等号が等号になるには $A$ 上で $q(x)/p(x) = c$（定数）が必要で、2つ目の不等号が等号になるには $\sum_{x \in A} q(x) = 1$ すなわち $c = 1$ が必要です。よって $p = q$ が等号条件です。

### この一つの定理から芋づる式に出る大事な系

- **相互情報量の非負性**: $I(X; Y) = D_{\mathrm{KL}}(p(x,y) \parallel p(x)p(y)) \ge 0$。等号は $X \perp Y$（独立）のときのみ。
- **条件付けはエントロピーを増やさない**: $H(X \mid Y) = H(X) - I(X; Y) \le H(X)$。等号は独立時のみ。
- **エントロピーの最大値**: 一様分布 $u(x) = 1/|\mathcal{X}|$ に対して $0 \le D_{\mathrm{KL}}(p \parallel u) = \log_2 |\mathcal{X}| - H(p)$ ゆえ $H(p) \le \log_2 |\mathcal{X}|$。
- **エントロピーの凹性**: $p_\lambda = \lambda p_1 + (1-\lambda) p_2$ とすると、$I(X; \Lambda) = H(X) - H(X \mid \Lambda) \ge 0$（$\Lambda \sim \mathrm{Bernoulli}(\lambda)$）より $H(p_\lambda) \ge \lambda H(p_1) + (1-\lambda) H(p_2)$ が一行で言えます。

### 交差エントロピー・適正スコア規則・BPBの意味

真の分布 $p$ から出るデータを、モデル分布 $q$ で評価するときの**交差エントロピー**は次のようにすっきりと分かれます。

$$ label="交差エントロピーの分解とBPB換算"
H(p, q) = -\sum_x p(x) \ln q(x) = H(p) + D_{\mathrm{KL}}(p \parallel q), \qquad
\mathrm{BPB} = \frac{\mathrm{CE}_{\mathrm{nats/byte}}}{\ln 2}
$$
caption: 真の分布 $p$ が固定されていれば、交差エントロピーを最小化する $q$ はただ一つ $q = p$ です。こうした「真の分布を正直に出したとき期待損失が最小になる損失」を厳密適正スコア規則（strictly proper scoring rule）と呼びます。

ここを具体的な数字で身体に入れておきましょう。たとえばあるモデルのBPBが他より **$0.448$ 悪い**とします。これは1バイトごとに、真の続きに対してモデルが割り当てている幾何平均確率が

$$ label="BPB差と確率比の関係"
\frac{q_{\mathrm{worse}}}{q_{\mathrm{better}}} \approx 2^{-0.448} \approx 0.733
$$
caption: たかが $0.45$ に見える差でも、10バイト先では $0.733^{10} \approx 0.045$（約22倍の尤度差）、100バイトでは約 $10^{14}$ 倍もの差に膨れ上がります。

### 忘れてはいけないKLの非対称性（Forward vs Reverse）

$D_{\mathrm{KL}}(p \parallel q) \neq D_{\mathrm{KL}}(q \parallel p)$ であることは、機械学習の損失設計で思った以上に効いてきます。最初に眺めたときは単なる書き順の違いに見えるのですが、振る舞いはまるで別人です。

- **Forward KL $D_{\mathrm{KL}}(p \parallel q)$（Mass-covering）**: $p(x) > 0$ の場所で $q(x) \to 0$ にすると $\ln(p/q) \to +\infty$ と罰則が発散します。そのため最尤推定（MLE / 交差エントロピー学習）や教師あり知識蒸留は、真の分布（または教師モデル）のすべての山を「広く覆う」傾向があります。
- **Reverse KL $D_{\mathrm{KL}}(q \parallel p)$（Mode-seeking）**: $q(x) = 0$ の領域は無視されるため、表現力の足りない $q$ は真の分布のどれか1つの高い山に鋭く張り付きます。変分推論や **RLHF / PPO のKL正則化** $\beta D_{\mathrm{KL}}(\pi_\theta \parallel \pi_{\mathrm{ref}})$、さらに自身の出力サンプル上で教師へ合わせるオンポリシー蒸留ではこちらが使われ、「参照モデルが高確率と認める領域から外れない」性質が効いています。

:::note ラベルスムージングをエントロピーの言葉で見る
分類やLLMの学習で使われる **ラベルスムージング** は、正解の one-hot 分布（エントロピー $0$）を $(1-\alpha)\mathbf{1}_y + \alpha u$（一様分布 $u$ との混合）へ置き換える操作です。これは $H(p_{\text{smooth}}) > 0$ の下限を設けることで、モデルがロジットを $\pm\infty$ へ吹き飛ばして過信（overconfidence）するのを防いでいます。
:::

## 05. データ処理不等式（DPI）とFanoの不等式 {#dpi-fano}

### データ処理不等式（Data Processing Inequality）

$X \to Y \to Z$ がMarkov連鎖をなす（つまり $Y$ を与えた下で $X$ と $Z$ が条件付き独立、$p(z \mid x, y) = p(z \mid y)$）とき、**$Y$ をどれだけ巧妙に加工して $Z$ を作っても、$X$ についての相互情報量は増えません**。

$$ label="データ処理不等式（DPI）の証明"
\begin{aligned}
I(X; Y, Z) &= I(X; Y) + \underbrace{I(X; Z \mid Y)}_{=\,0\ (\text{Markov性})} = I(X; Y) \\
I(X; Y, Z) &= I(X; Z) + \underbrace{I(X; Y \mid Z)}_{\ge\,0} \ge I(X; Z)
\end{aligned}
\quad \Longrightarrow \quad I(X; Z) \le I(X; Y)
$$
caption: 2通りのチェイン則で同じ $I(X; Y, Z)$ を展開しただけです。等号が成立するのは $I(X; Y \mid Z) = 0$、すなわち $X \to Z \to Y$ もMarkov連鎖になるとき（$Z$ が $X$ に関する十分統計量のとき）です。

:::note 少し噛み砕いて言うと
$Z$ を「$Y$ だけを見て計算した統計量やニューラルネットの中間表現」だと思ってみてください。情報理論の厳しい現実は、「特徴抽出で**元の入力より多くの情報を作ることは絶対にできない**。できるのは、いかに不要な情報を捨てつつ重要な情報 $I(X; Z)$ を落とさないかだけだ」と教えてくれます。
:::

### Fanoの不等式（誤り確率の下界）

今度は逆向きの問いです。$Y$ を観測して離散変数 $X \in \mathcal{X}$ を推定量 $\hat{X} = g(Y)$ で当てるとき、誤り確率 $P_e = \mathbb{P}(\hat{X} \neq X)$ はどれだけ小さくできるのでしょうか？

誤ったかどうかを表す指示変数 $E = \mathbf{1}\{\hat{X} \neq X\}$ を導入し、$H(E, X \mid \hat{X})$ を2通りに展開します。

$$ label="Fanoの不等式の導出"
\begin{aligned}
H(E, X \mid \hat{X}) &= H(X \mid \hat{X}) + \underbrace{H(E \mid X, \hat{X})}_{=\,0} = H(X \mid \hat{X}) \\
H(E, X \mid \hat{X}) &= H(E \mid \hat{X}) + H(X \mid E, \hat{X}) \\
&\le h_2(P_e) + (1 - P_e)\cdot 0 + P_e \log_2(|\mathcal{X}| - 1)
\end{aligned}
$$
caption: $E=0$ のとき $X = \hat{X}$ なので不確実性は $0$、$E=1$ のとき $X$ は $\hat{X}$ 以外の $|\mathcal{X}| - 1$ 通りを取り得るのでエントロピーは最大 $\log_2(|\mathcal{X}|-1)$ です。

さらにDPI（$X \to Y \to \hat{X}$）から $H(X \mid Y) \le H(X \mid \hat{X})$ が成り立つため、次の名高い不等式が得られます。

$$ label="Fanoの不等式"
H(X \mid Y) \le h_2(P_e) + P_e \log_2(|\mathcal{X}| - 1)
$$
caption: もし $H(X \mid Y) > 0$ のまま残っていれば、どんなに賢い復号器やLLMを使っても誤り確率 $P_e$ をゼロにはできないことを定量的に保証します。

これは機械学習でよく誤解される2つの現象を、ちょっと容赦なく言語化してくれます。1つは **画像認識やLLMにおける表現の劣化**: プーリング・トークンマージ・量子化・文脈切り詰めといった操作はすべてDPIに従うため、一度捨てた微細な数値や遠距離文脈の情報は後段のMLPやAttentionを増やしても原理的に復元できません。もう1つは **幻覚（ハルシネーション）やベイズ誤り率の床**: 質問 $Y$ の中に答え $X$ を一意に決める情報がなく $H(X \mid Y) > 0$ が残っていれば、パラメータ数をどれだけ大きくしても誤り確率にはFanoの不等式が定める越えられない下界が存在するのです。

## 06. 有限サンプルの罠（Plug-in推定量のバイアス） {#plugin-bias}

理論では真の分布 $p$ を知っている前提で話しましたが、現実には $n$ 個の標本から数えた経験頻度 $\hat{p}_n(x) = n_x / n$ でエントロピー $\hat{H}_n = H(\hat{p}_n)$ を推定しがちです。ここに落とし穴があります。

$H(\cdot)$ が**凹関数**であることにJensenの不等式を使うと、$\mathbb{E}[\hat{p}_n] = p$ であるにもかかわらず、次の不等式が必ず成り立ちます。

$$ label="Plug-inエントロピー推定量の負のバイアス（Miller–Madow）"
\mathbb{E}\!\left[H(\hat{p}_n)\right] \le H(\mathbb{E}[\hat{p}_n]) = H(p), \qquad
\mathbb{E}\!\left[H(\hat{p}_n)\right] \approx H(p) - \frac{K - 1}{2n \ln 2}
$$
caption: $K$ は有効なカテゴリ数（語彙や文脈バケット数）です。$K$ が標本数 $n$ に対して大きいとき、見かけのエントロピーが真の値より大幅に小さく出てしまいます。機械学習でいえば、**n-gram言語モデルの過学習**（一度も見なかった単語組の確率を0と過信する）や、**MoEのルーター負荷・高次元隠れ状態の相互情報量を素朴なヒストグラムで見積もって過大評価してしまう問題**が、この負のバイアスから起きています。

## 07. 機械学習・表現学習への応用とまとめ {#conclusion}

第01部で手に入れた量は、そのまま統計推論・表現学習・言語モデルの評価語彙になります。

- **BPBと尤度の翻訳**: 検証損失の差 $\Delta\mathrm{BPB}$ は単なるスコアではなく、真の次記号に割り当てる確率比 $2^{-\Delta\mathrm{BPB}}$ です。
- **DPIと中間表現**: 入力 $X_{<t}$ をエンコードして中間表現・潜在状態 $Z_t$ を作る操作はMarkov連鎖 $X_{\text{future}} \leftarrow X_{<t} \to Z_t$ です。DPIより $I(X_{\text{future}}; Z_t) \le I(X_{\text{future}}; X_{<t})$ であり、エンコードや圧縮の段階で失われた未来予測情報は、後ろのデコーダや層では絶対に復活しません。
- **KLの非対称性**: 最尤推定やクロスエントロピー損失はForward KL（全候補を覆う）ですが、蒸留・変分推論・補助損失で向きをReverse KLに変えると、特定の高確率モードだけに張り付く挙動（モード選択・多様性低下）が起きやすくなります。

次の第02部では、この静的な量 $H(X)$ が「なぜ大量の記号を並べたときの圧縮限界そのものになるのか」を、AEP（漸近等分割性）とKraftの不等式、算術符号、そして現代の高速符号器rANSまで貫いて証明します。
