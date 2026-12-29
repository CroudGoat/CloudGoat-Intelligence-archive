---
id: it-04-rate-distortion-ib
slug: it-04-rate-distortion-ib
category: information-theory
seriesOrder: 4
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Cover & Thomas (2006) Ch. 8–10 · Tishby et al. (1999) · Alemi et al. (2017)"
authors: "Claude E. Shannon, Thomas M. Cover, Suguru Arimoto, Richard E. Blahut, Naftali Tishby, Alexander A. Alemi"
title: "連続量・ガウス型・レート歪みと情報ボトルネック — 表現圧縮の定量理論"
subtitle: "「どれだけ捨てて、どれだけ残すか」の境界線から、表現学習と可変長チャンク化の限界を描きます。"
summary: "ここまでは「1ビットも失わない可逆圧縮」を見てきましたが、信号圧縮・量子化・ニューラルネットの表現学習は、本質的に「目的に必要な情報だけを残し、他を捨てる非可逆圧縮」です。本稿では離散化の極限から微分エントロピーの落とし穴、ガウス最大エントロピー、水配分（water-filling）、レート歪み関数 R(D) とBlahut–Arimoto法、情報ボトルネック（IB / VIB）、そして表現圧縮・チャンク化方式の比較フロンティアをたどります。"
categoryLabel: "情報理論"
tags:
  - entropy
  - rate-distortion
  - geometry
  - hierarchy
  - efficiency
buildsOn:
  - it-03-universal-prediction
related:
  - h-net
keywords:
  - 微分エントロピー
  - ガウス分布
  - 最大エントロピー
  - 水配分
  - water-filling
  - 量子化
  - レート歪み関数
  - R(D)
  - Blahut-Arimoto
  - 情報ボトルネック
  - VIB
  - 変分情報ボトルネック
  - 表現圧縮
  - 可変長チャンク化
  - KKT条件
  - Lagrangeの未定乗数法
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 8–10 | Wiley-Interscience"
  - "Tishby, N., Pereira, F. C. & Bialek, W. | 1999 | The Information Bottleneck Method | Allerton Conference"
  - "Alemi, A. A., Fischer, I., Dillon, J. V. & Murphy, K. | 2017 | Deep Variational Information Bottleneck | ICLR"
  - "Blahut, R. E. | 1972 | Computation of Channel Capacity and Rate-Distortion Functions | IEEE Trans. Information Theory"
---

## 01. 離散の「元通りに戻す」だけでは足りないのはなぜでしょうか？ {#problem}

信号圧縮の符号表現や言語モデルの内部状態は、元の高次元入力をそのまま丸ごと抱えているわけではありません。限られたビット数・次元数・トークン数（**レート $R$**）の中に要約し、それでも復元誤差や未来予測損失（**歪み $D$**）をできるだけ低く保とうとします。

もし「どれだけの情報を捨てて良く、何を残すべきか」を数式で言えなければ、量子化ビット数や潜在状態の次元数、チャンク長やトークン化戦略の比較は経験則に頼るしかなくなります。第04部で扱う**レート歪み理論**と**情報ボトルネック**は、その「捨てる技術」の限界線に目盛りを振る道具です。

## 02. 微分エントロピーの落とし穴とガウス最大エントロピー {#diff-entropy}

連続確率変数 $X$（密度 $f(x)$）を幅 $\Delta$ のビンで離散化した変数 $X^\Delta$ を考えると、$\mathrm{P}(X^\Delta = x_i) \approx f(x_i)\Delta$ より、次の式が現れます。

$$ label="離散化極限と微分エントロピー"
H(X^\Delta) \approx \underbrace{-\int f(x) \log_2 f(x)\,dx}_{h(X)\text{（微分エントロピー）}} + \log_2 \frac{1}{\Delta}
$$
caption: 幅 $\Delta \to 0$ で $\log_2(1/\Delta)$ は発散します。つまり微分エントロピー $h(X)$ は定数分のずれを含んだ相対量であって、**負にもなりますし、単位を変換しただけで $h(aX) = h(X) + \log_2|a|$ と値が動いてしまう**ことに注意が必要です。

少し不思議な話に聞こえるかもしれませんが、誰かの身長を「メートル」で測っていたのを「ミリメートル」に言い換えただけで、友人が教えてくれる情報の量が約10ビットも増えるはずはありません。現実の情報量が増えたわけではなく、ただ定規の目盛り（ビン幅 $\Delta$）が細かくなった分だけ基準線が動いただけなのです。

:::note 相互情報量は連続でも安全です
一方、$I(X; Y) = h(X) - h(X \mid Y)$ では $\log_2(1/\Delta)$ の発散項もスケール変換の $+\log_2|a|$ も**うまく相殺して消えます**。相互情報量やKLダイバージェンスは、連続変数でも座標に依存せず非負のまま安心して使えます。
:::

### ガウス分布の最大エントロピー性（証明）

平均 $0$、分散制約 $\mathbb{E}[X^2] \le \sigma^2$ の下で微分エントロピー $h(f)$ を最大にする密度は、同じ分散を持つガウス分布 $g(x) = \frac{1}{\sqrt{2\pi\sigma^2}} e^{-x^2/(2\sigma^2)}$ です。Lagrangeの未定乗数法を使わなくても、**KL非負の1行の計算**で片付きます。

$$ label="ガウス分布が最大エントロピーであることの証明"
0 \le D_{\mathrm{KL}}(f \parallel g) = \int f(x) \ln \frac{f(x)}{g(x)}\,dx = -h_{\mathrm{nats}}(f) + \frac{1}{2}\ln(2\pi\sigma^2) + \frac{\mathbb{E}_f[X^2]}{2\sigma^2} \le -h_{\mathrm{nats}}(f) + \frac{1}{2}\ln(2\pi e \sigma^2)
$$
caption: したがって $h_{\mathrm{nats}}(X) \le \frac{1}{2}\ln(2\pi e \sigma^2)$（bitsなら $\frac{1}{2}\log_2(2\pi e \sigma^2)$）。等号は $f = g$ のときのみ成立します。多変量（共分散行列 $\Sigma \in \mathbb{R}^{d\times d}$）なら、固有値分解 $\Sigma = Q \Lambda Q^\top$ から $h_{\mathrm{nats}}(X) \le \frac{1}{2}\ln\bigl((2\pi e)^d \det\Sigma\bigr)$ に広がります。

この2つの性質は生成モデルの設計に素直に顔を出します。**正規化フロー（Normalizing Flows）**で変数変換のヤコビアン項 $\ln|\det J|$ が欠かせないのは、連続分布のエントロピーが座標変換で $\ln|\det A|$ だけ伸び縮みするからです。また **拡散モデル（DDPM）** が前向き過程でガウス雑音を足し続けてデータを等方ガウス分布へ溶かすのは、分散が固定ならガウス分布が最もエントロピーが高い、すなわち最も構造を薄くした終着点にあたるからです。

## 03. ガウス型相互情報量と水配分（Water-Filling） {#water-filling}

信号 $X \sim \mathcal{N}(0, P)$ に独立な雑音 $Z \sim \mathcal{N}(0, N)$ が乗った $Y = X + Z$ では、相互情報量は $I(X; Y) = h(Y) - h(Z) = \frac{1}{2}\log_2(1 + P/N)$ です。

では、雑音レベル $N_1, \dots, N_k$ が異なる $k$ 本の並列なガウス成分（あるいは共分散の固有方向）に対して、合計電力 $\sum_{i=1}^k P_i = P_{\mathrm{tot}}$ をどう配分すれば合計相互情報量を最大化できるでしょうか？ KKT条件（$P_i \ge 0$）付きのLagrange関数を作ります。

$$ label="水配分（Water-Filling）のLagrange関数とKKT解"
\mathcal{L} = \sum_{i=1}^{k} \frac{1}{2}\ln\!\left(1 + \frac{P_i}{N_i}\right) - \lambda \sum_{i=1}^{k} P_i
\quad \Longrightarrow \quad
P_i^* = \max\!\left(0,\; \mu - N_i\right), \quad \mu = \frac{1}{2\lambda}
$$
caption: 勾配 $\frac{1}{2(N_i + P_i)} - \lambda = 0$ から $N_i + P_i = \mu$（水位）が一定になります。もともと雑音床 $N_i$ が水位 $\mu$ を超えている成分には、**一切の電力・ビットを割り当てない**のが大域最適解です。

凸凹のある製氷皿に水を注ぐ場面を思い浮かべてみてください。水はまず一番深い底（雑音が小さいチャネル）に溜まり、やがて水面 $\mu$ が揃っていきます。もともと底が高すぎる浅い区画には、一滴も回ってきません。「弱いところを優先して底上げする」のではなく、「聞こえやすいところに予算を集め、雑音だらけの場所は思い切って捨てる」のが情報量の観点では合理的です。

LLMや深層学習の圧縮でも同じ配分が何度も現れます。**混合精度量子化**で感受性の高い層や外れ値チャネルに多めのビット（INT8/FP16）を残し、変化の乏しいチャネルをINT4以下へ削る工夫。あるいは **LoRAやSVD低ランク近似**で特異値の大きい方向だけにランク予算を寄せ、雑音以下の特異値を切り落とすやり方は、この水配分の離散版と読めます。

:::diagram it-rate-distortion-curve
図1 — 左はレート歪み関数 $R(D)$ と達成可能領域、そして系列圧縮の比較例（固定長チャンク / BPE / 動的境界学習）の位置関係。右は不均一な雑音床に一定水位 $\mu$ まで電力を注ぐ水配分です。
:::

## 04. レート歪み関数 $R(D)$ とBlahut–Arimoto法 {#rate-distortion}

歪み関数 $d(x, \hat{x}) \ge 0$ を決め、平均歪み $\mathbb{E}[d(X, \hat{X})] \le D$ を許したときに必要な最小レート（bits/symbol）は、**情報レート歪み関数**で与えられます。

$$ label="レート歪み関数 R(D) の定義"
R(D) = \min_{q(\hat{x} \mid x):\; \mathbb{E}[d(X, \hat{X})] \le D} I(X; \hat{X})
$$
caption: 目的関数 $I(X; \hat{X})$ が条件付き分布 $q(\hat{x}\mid x)$ について**凸**、歪み制約が**線形**なので、$R(D)$ は必ず単調非増加な**凸関数**になります。$D = 0$ なら可逆圧縮の $R(0) = H(X)$、最大許容歪み $D_{\max} = \min_{\hat{x}} \mathbb{E}[d(X, \hat{x})]$ 以上では $R(D) = 0$ です。

たとえば一様量子化（刻み幅 $\Delta$）で平均二乗誤差は $D = \Delta^2 / 12$ となり、レートを1ビット増やすごとに歪みは約 $1/4$（**$6\,\mathrm{dB/bit}$**）ずつ改善します。連続ガウス源 $X \sim \mathcal{N}(0, \sigma^2)$ のMSEレート歪みは厳密に $R(D) = \max\bigl(0, \frac{1}{2}\log_2(\sigma^2 / D)\bigr)$ です。

### Blahut–Arimoto法の交互最小化導出

一般の離散分布で $R(D)$ を数値計算するには、Lagrange乗数 $\beta > 0$ を導入した汎関数を最小化します。

$$ label="Blahut–Arimoto の交互更新則"
\begin{aligned}
\mathcal{F}(q, r) &= \sum_{x, \hat{x}} p(x) q(\hat{x} \mid x) \ln \frac{q(\hat{x} \mid x)}{r(\hat{x})} + \beta \sum_{x, \hat{x}} p(x) q(\hat{x} \mid x) d(x, \hat{x}) \\
\text{Step 1 (固定 } q \text{):}\quad & r^{(t)}(\hat{x}) = \sum_x p(x) q^{(t)}(\hat{x} \mid x) \\
\text{Step 2 (固定 } r \text{):}\quad & q^{(t+1)}(\hat{x} \mid x) = \frac{r^{(t)}(\hat{x})\, e^{-\beta d(x, \hat{x})}}{\sum_{\hat{x}'} r^{(t)}(\hat{x}')\, e^{-\beta d(x, \hat{x}')}}
\end{aligned}
$$
caption: Step 1は $D_{\mathrm{KL}}(p(\hat{x}) \parallel r(\hat{x})) \ge 0$ を0にする最適周辺分布、Step 2は指数型（Gibbs）最適エンコーダです。どちらも目的関数を単調に下げるため、凸性により大域最適解へ収束します。

機械学習でなじみ深い **EMアルゴリズム** や **$k$-means法** も、この交互最小化と同じ骨格を持っています。**音声・画像ニューラルコーデック（SoundStream / EnCodec や画像圧縮のレート歪み学習）** は $\mathcal{L} = R + \lambda D$ の形で量子化コードのビット数と復元誤差・知覚損失の釣り合いを取っていますし、LLMの **KVキャッシュ圧縮** でも「どれだけのキャッシュ容量（$R$）で、どの程度の予測劣化（$\Delta\mathrm{BPB}$）に抑えられるか」が同じ曲線の上で比べられます。

## 05. 情報ボトルネック（IB）と変分IB（VIB） {#information-bottleneck}

古典的なレート歪みは「元の入力 $X$ をどれだけ歪みなく復元できるか」を問うていました。けれども言語モデルや予測タスクで本当に気になるのは、過去 $X$ を丸ごと復元することではなく、**圧縮された表現 $Z$ が未来 $Y$ の予測に必要な情報をどれだけ残せているか**です。これが Tishby の **情報ボトルネック（Information Bottleneck）** です。

イメージとしては、週末の旅行にクローゼットごと運び込むのではなく、予定（$Y$）に関係ある服だけをスーツケース（$Z$）に詰める作業に似ています。荷物は軽いほど良い（$I(X; Z)$ を小さく）けれど、旅先で困るようでは本末転倒（$I(Z; Y)$ は高く保つ）です。

$$ label="情報ボトルネック目的関数"
\min_{p(z \mid x)} \; I(X; Z) - \beta \, I(Z; Y)
$$
caption: 第1項 $I(X; Z)$ は「$X$ からどれだけ情報を圧縮したか（レート）」、第2項 $I(Z; Y)$ は「未来 $Y$ にどれだけ関連情報を残したか（歪みの逆）」です。$\beta$ を動かすと、表現の最適フロンティアが描けます。

高次元の相互情報量はそのままでは計算しにくいため、Alemi らの **変分情報ボトルネック（VIB）** では2つの変分近似で扱いやすい上界を作ります。

- **予測項の下界**: $I(Z; Y) = H(Y) - H(Y \mid Z) \ge H(Y) + \mathbb{E}_{p(x,y)p(z\mid x)}[\ln q_\phi(y \mid z)]$（$D_{\mathrm{KL}}(p(y\mid z) \parallel q_\phi(y\mid z)) \ge 0$ を利用）。
- **圧縮項の上界**: $I(X; Z) = \mathbb{E}_x[D_{\mathrm{KL}}(p(z\mid x) \parallel p(z))] \le \mathbb{E}_x[D_{\mathrm{KL}}(p_\theta(z\mid x) \parallel r(z))]$（$D_{\mathrm{KL}}(p(z) \parallel r(z)) \ge 0$ を利用）。

$$ label="Deep VIB の最適化損失"
\mathcal{L}_{\mathrm{VIB}} = \underbrace{\mathbb{E}_{x, y}\mathbb{E}_{z \sim p_\theta(z \mid x)}\!\left[-\ln q_\phi(y \mid z)\right]}_{\text{未来予測クロスエントロピー}} + \lambda \, \underbrace{\mathbb{E}_x\!\left[D_{\mathrm{KL}}\!\left(p_\theta(z \mid x) \parallel r(z)\right)\right]}_{\text{情報レート上限（}\lambda = 1/\beta\text{）}}
$$
caption: 形はVAE（$\beta$-VAE）とよく似ていますが、再構成の対象が「入力 $X$」ではなく「未来ターゲット $Y$」に置き換わっています。画像認識なら照明や背景の揺らぎ（$Y$ に無関係な情報）を落として物体クラスを残し、LLMなら表層的な言い回しの冗長さを削って次トークン予測や推論に必要な意味構造だけを潜在状態に保つ方向へ働きます。さらに **DropoutやWeight Decay** も、表現が運べる情報量 $I(X; Z)$ にゆるやかな上限をかける暗黙のボトルネックとして眺められます。

## 06. 表現学習・階層的チャンク化のレート歪みフロンティアとまとめ {#conclusion}

ここまでの理論を使うと、音声・画像コーデックの量子化から言語モデルのトークン化・可変長チャンク化まで、性質の違う圧縮表現を**同じ2次元平面**に並べて比べられます。

- **横軸（レート $R$）**: 1記号あたりの表現コスト（トークン数・チャンク数・潜在表現に割り当てる実効ビット数・計算コスト）。
- **縦軸（歪み $D$）**: 復元誤差（MSE等）またはフル解像度モデルに対する未来予測クロスエントロピーの増加分 $\Delta\mathrm{CE}$（$\mathrm{BPB}$ 換算）。

$$ label="表現圧縮・可変長チャンク化のレート歪み定式化"
\mathcal{J}_{\mathrm{comp}}(\lambda) = \mathbb{E}\!\left[\Delta\mathrm{BPB}_{\text{future}}(Z_t)\right] + \lambda \cdot R_{\mathrm{comp}}(Z_t)
$$
caption: 同じレート（横軸 $R$）の縦線上で比べたとき、**より下側に落ちる手法（例: 固定長チャンク → BPE → 学習型動的境界）**ほど、無駄な割り当てを減らして情報密度の高い箇所に状態と計算を集められていることを意味します。さらに第03部で分けた通り、境界列や補助情報を外部に送るなら横軸へ $+h_2(r)$ を足して評価すべきです。

これで圧縮・逐次予測・非可逆表現の背骨がひと通り揃いました。次の第05部では視線を「雑音だらけの通信路」へ広げ、Shannon理論のもう半分である**通信路符号化定理（第2定理）**を、典型集合の球詰め込みとFanoの不等式でたどります。
