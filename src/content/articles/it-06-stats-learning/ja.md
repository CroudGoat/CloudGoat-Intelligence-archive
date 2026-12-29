---
id: it-06-stats-learning
slug: it-06-stats-learning
category: information-theory
seriesOrder: 6
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Cover & Thomas (2006) Ch. 11–12, 14 · Polyanskiy & Wu (2025) · Poole et al. (2019)"
authors: "Ivan Sanov, Ronald A. Fisher, Monroe D. Donsker, S. R. S. Varadhan, Aaron van den Oord, Ben Poole"
title: "統計・大偏差・学習理論への統合 — Sanov・Fisher・DV・InfoNCE・Scaling則"
subtitle: "KLの2次曲率から対照学習の log K 天井、そして現代MLの研究仮説までを1本の線で結びます。"
summary: "本シリーズの最終部では、情報理論が現代の統計学・深層表現学習・スケーリング則とどのように合流するかを描きます。タイプの手法とSanovの定理、Chernoff–Steinの補題、Taylor展開で示す「Fisher情報量＝KLのHessian」、Donsker–Varadhan変分原理とInfoNCEの log K 上界の導出、f-ダイバージェンスと強いデータ処理不等式（SDPI）、PAC-Bayesと相互情報量汎化界、コルモゴロフ複雑度・Solomonoff予測、そしてスケーリング則のエントロピーレート解釈までをたどります。"
categoryLabel: "情報理論"
tags:
  - statistical-inference
  - divergence
  - entropy
  - geometry
  - gradient-flow
buildsOn:
  - it-05-channel-coding
  - it-04-rate-distortion-ib
related:
  - attention-is-all-you-need
  - model-merging
  - h-net
keywords:
  - Sanovの定理
  - タイプの手法
  - Chernoff-Stein
  - Fisher情報量
  - Cramér-Rao
  - Hessian
  - 指数型分布族
  - Donsker-Varadhan
  - InfoNCE
  - CPC
  - f-ダイバージェンス
  - SDPI
  - PAC-Bayes
  - コルモゴロフ複雑度
  - Solomonoff予測
  - スケーリング則
  - 表現学習
  - 補助損失
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 11–12, 14 | Wiley-Interscience"
  - "Polyanskiy, Y. & Wu, Y. | 2025 | Information Theory: From Coding to Learning | Cambridge University Press"
  - "van den Oord, A., Li, Y. & Vinyals, O. | 2018 | Representation Learning with Contrastive Predictive Coding | arXiv:1807.03748"
  - "Poole, B., Ozair, S., van den Oord, A., Alemi, A. A. & Tucker, G. | 2019 | On Variational Bounds of Mutual Information | ICML"
  - "Grünwald, P. D. | 2007 | The Minimum Description Length Principle | MIT Press"
---

## 01. 情報理論は「圧縮」を超えて、どうやって学習理論と合流するのでしょうか？ {#problem}

ここまで私たちは、エントロピー・圧縮・レート歪み・通信路容量というShannonの柱を登ってきました。けれども現代の機械学習やLLMで本当に気になる問いは、さらに一歩踏み込んだものです。

- 「有限のサンプルで、経験分布が真の分布から外れてしまう確率はどれだけか？」
- 「モデルのパラメータを少し動かしたとき、予測分布はどれくらい敏感に変わるか？」
- 「高次元の表現同士の相互情報量 $I(Z; Y)$ を、ニューラルネットでどう測ればよいか？」
- 「表現学習や正則化・補助損失・スケーリング則は、情報量の言葉でどう書けるか？」

意外なことに、これらの問いはばらばらに見えて、**KLダイバージェンス・変分原理・大偏差・MDL** という同じ根っこに戻ってきます。

## 02. タイプの手法・Sanovの定理・Chernoff–Steinの補題 {#sanov}

有限アルファベット $\mathcal{X}$（$|\mathcal{X}| = m$）から $n$ 個のi.i.d.標本 $x^n$ を得たとき、その経験分布 $P_{x^n}(a) = n_a / n$ を **タイプ（type）** と呼びます。可能なタイプ全体の数はたかだか $(n+1)^m$、つまり **多項式サイズ** にしか増えません。

真の分布 $Q$ の下で、ある特定の列 $x^n$（タイプ $P$）が出る確率は、エントロピーとKLを使って厳密に書き直せます。

$$ label="タイプの確率公式"
Q^n(x^n) = \prod_{a \in \mathcal{X}} Q(a)^{n P(a)} = 2^{-n\left(H(P) + D_{\mathrm{KL}}(P \parallel Q)\right)}
$$
caption: さらに同じタイプ $P$ を持つ列の数 $|T(P)|$ は $\frac{1}{(n+1)^m} 2^{nH(P)} \le |T(P)| \le 2^{nH(P)}$ で挟まれるため、$H(P)$ が相殺して $Q^n(T(P)) \approx 2^{-n D_{\mathrm{KL}}(P \parallel Q)}$ になります。

タイプ数が多項式 $(n+1)^m$ でしか増えないことを合わせると、**Sanovの定理**がすぐに出てきます。

$$ label="Sanovの定理（大偏差原理）"
\mathbb{P}_{Q^n}\!\left(P_{X^n} \in E\right) \le (n+1)^{|\mathcal{X}|}\, 2^{-n\, D_{\mathrm{KL}}(P^* \parallel Q)}, \qquad
P^* = \arg\min_{P \in E} D_{\mathrm{KL}}(P \parallel Q)
$$
caption: 分布 $Q$ から偶然「ありえない集合 $E$」に見える経験分布が出る確率は、$Q$ にいちばん近い $E$ 内の分布 $P^*$ までのKLダイバージェンスを指数減衰率として落ちていきます。

面白いのはその言い換えで、**まれな出来事が起きるときでさえ、自然は「いちばん無理の少ない回り道（$P^*$）」を通る**ということです。コインが極端に偏って見えるなら、もっと偏った結果よりも、境界ギリギリの偏りが起きる確率が大半を占めます。

ここから**仮説検定の限界（Chernoff–Steinの補題）**も自然に出ます。帰無仮説 $P$ を誤って棄却する確率を $\alpha \in (0, 1)$ 以下に抑えたとき、対立仮説 $Q$ を見逃す確率 $\beta_n$ の最良減衰率はちょうど $D_{\mathrm{KL}}(P \parallel Q)$ です（$\lim_{n\to\infty} -\frac{1}{n}\log_2 \beta_n = D_{\mathrm{KL}}(P \parallel Q)$）。

機械学習では、これが **分布外検知（OOD検出）** や **メンバーシップ推論攻撃**（あるデータが学習データに含まれていたかを対数尤度比で見分ける）、さらには **LLM生成テキストの検出（電子透かし / watermarking）** で、観測トークン数 $n$ を増やしたときに誤検出率がどれくらい速く下がるかの理論限界を与えます。

## 03. Fisher情報量＝KLのHessian（Taylor展開による導出） {#fisher}

パラメータ $\theta \in \mathbb{R}^d$ を持つ滑らかなモデル $p_\theta(x)$ を考え、微小な変化 $\theta + \Delta$ を加えたときのKLダイバージェンスを2次のTaylor展開してみましょう。

$$ label="KLダイバージェンスの2次Taylor展開"
D_{\mathrm{KL}}(p_\theta \parallel p_{\theta+\Delta})
= \underbrace{D_{\mathrm{KL}}(p_\theta \parallel p_\theta)}_{=\,0}
+ \Delta^\top \underbrace{\left.\nabla_{\theta'} D_{\mathrm{KL}}(p_\theta \parallel p_{\theta'})\right|_{\theta'=\theta}}_{=\,0}
+ \frac{1}{2} \Delta^\top \underbrace{\left.\nabla_{\theta'}^2 D_{\mathrm{KL}}(p_\theta \parallel p_{\theta'})\right|_{\theta'=\theta}}_{=\,F(\theta)} \Delta
+ O(\|\Delta\|^3)
$$
caption: 1次勾配が消えるのは $\mathbb{E}_{p_\theta}[-\nabla_\theta \ln p_\theta(X)] = -\nabla_\theta \sum_x p_\theta(x) = -\nabla_\theta 1 = 0$ だからです。

そして2次微分（Hessian）を計算すると、$\sum_x p_\theta(x) \frac{\nabla^2 p_\theta}{p_\theta} = \nabla^2 1 = 0$ より、**Fisher情報量行列 $F(\theta)$** と一致します。

$$ label="Fisher情報量行列とCramér–Rao不等式"
F(\theta) = \mathbb{E}_{p_\theta}\!\left[\nabla_\theta \ln p_\theta(X)\,\nabla_\theta \ln p_\theta(X)^\top\right]
= -\mathbb{E}_{p_\theta}\!\left[\nabla_\theta^2 \ln p_\theta(X)\right], \qquad
\mathrm{Var}(\hat{\theta}) \ge \frac{1}{n F(\theta)}
$$
caption: 目隠しで地形を歩くようなもので、狭い峡谷（$F(\theta)$ が大きい）では1歩ずれただけで風景が大きく変わるため現在地を絞り込みやすく、広い高原では何歩動いても景色が変わらないので推定がぶれやすくなります。不偏推定量の分散下界（Cramér–Rao）が小さくなるのは、その幾何学の帰結です。

さらにこの局所曲率は、現代のLLM・深層学習の最適化と圧縮のあちこちに顔を出します。

- **自然勾配法とAdam**: 通常のSGDがユークリッド距離 $\|\Delta\|^2$ で歩幅を測るのに対し、**自然勾配法**は分布空間の距離 $\frac{1}{2}\Delta^\top F(\theta)\Delta$（KLの2次近似）で歩幅を制限するため $\tilde{g} = F(\theta)^{-1} g$ で更新します。**Adam** の2次モーメント $v_t = \mathbb{E}[g_t^2]$ は、対角近似した経験Fisher情報量によるスケーリングと解釈できます。
- **破滅的忘却の防止（EWC）**: 継続学習で過去タスクの重要重みを守る **EWC** は、$\frac{\lambda}{2}\sum_i F_i (\theta_i - \theta_i^*)^2$ というFisher対角重み付きのKL近傍制約として書けます。
- **重みの枝刈り・量子化・モデルマージ**: 「どの重みを丸めると予測分布が大きく崩れるか」を2次近似で測る **OBD / GPTQ系** の重要度指標、そして複数モデルの重みを足し合わせる **Model Merging（Fisher-weighted averaging）** も、同じKL曲率の上に乗っています。

### 指数型分布族と最大エントロピーの双対性

期待値制約 $\mathbb{E}_p[\phi_k(X)] = \mu_k$ の下でエントロピーを最大化する分布は、Lagrangeの未定乗数法より $p_\theta(x) = \exp(\theta^\top \phi(x) - A(\theta))$ という**指数型分布族**になります。対数分配関数 $A(\theta)$ の1階微分は平均 $\mathbb{E}[\phi(X)]$、2階微分は共分散＝Fisher情報量行列 $F(\theta)$ というすっきりした双対構造が現れます。

## 04. Donsker–Varadhan変分原理とInfoNCEの $\log K$ 天井 {#variational-bounds}

高次元連続変数 $X, Y$ の相互情報量 $I(X; Y) = D_{\mathrm{KL}}(p(x,y) \parallel p(x)p(y))$ は密度比をそのまま計算できません。そこで「ニューラルネットのスコア器 $T(x, y)$ についての最適化問題」に書き換えるのが、**Donsker–Varadhan（DV）の変分表現**です。

$$ label="Donsker–Varadhan（DV）変分表現"
D_{\mathrm{KL}}(p \parallel q) = \sup_{T:\, \mathcal{X} \to \mathbb{R}} \left\{ \mathbb{E}_{p}[T(X)] - \ln \mathbb{E}_{q}\!\left[e^{T(X)}\right] \right\}
$$
caption: 任意の可測関数 $T$（ただし $\mathbb{E}_q[e^T] < \infty$）に対して必ず下界を与え、最適関数は対数密度比 $T^*(x) = \ln \frac{p(x)}{q(x)} + c$ です。

### 証明（Gibbs分布による1ステップ導出）

$Z = \mathbb{E}_q[e^{T(X)}]$ とし、Gibbs分布 $g_T(x) = \frac{1}{Z} q(x) e^{T(x)}$ を定義します。すると、差はちょうど非負のKLになります。

$$ label="Donsker–Varadhan表現の証明"
D_{\mathrm{KL}}(p \parallel q) - \left(\mathbb{E}_p[T] - \ln Z\right)
= \mathbb{E}_p\!\left[\ln \frac{p(X)}{q(X) e^{T(X)} / Z}\right]
= D_{\mathrm{KL}}(p \parallel g_T) \ge 0
$$
caption: 等号は $p = g_T$、すなわち $T^*(x) = \ln(p(x)/q(x)) + c$ のときのみ成立します。

### InfoNCE（対照学習）の下界と「$\log K$ の天井」

正例1個 $(x_1, y_1) \sim p(x, y)$ と負例 $K-1$ 個（合計 $K$ 個のバッチ $y_1, \dots, y_K$）に対する **InfoNCE損失** $\mathcal{L}_{\mathrm{NCE}} = -\mathbb{E}\left[\ln \frac{e^{f(x_1, y_1)}}{\sum_{j=1}^K e^{f(x_1, y_j)}}\right]$ は、Poole ら（2019）が示した通り、**$I(X; Y)$ の厳密な下界**を与えます。

$$ label="InfoNCEの相互情報量下界と上限キャップ"
I(X; Y) \ge I_{\mathrm{NCE}}(X; Y) \triangleq \ln K - \mathcal{L}_{\mathrm{NCE}} \le \ln K
$$
caption: なぜ $\ln K$ を超えられないかはすぐに分かります。どれだけ優秀なスコア器でも $\mathcal{L}_{\mathrm{NCE}} \ge 0$ なので、$I_{\mathrm{NCE}} = \ln K - \mathcal{L}_{\mathrm{NCE}} \le \ln K$ で頭打ちになります。64択のマークシート試験で全問正解しても、1問あたり $\log_2 64 = 6\,\mathrm{bits}$（$\ln 64 \approx 4.16\,\mathrm{nats}$）を超える情報差は測りようがないのと同じです。

この1つの式が、現代の **対照学習（SimCLR / CLIP / CPC）や密ベクトル検索（DPR / RAGのレトリーバー）** で**大きなバッチサイズやMemory Bank、Hard Negative Miningが重視される理由**を端的に説明しています。画像とテキストの結びつきは数ビットには収まらないため、CLIPが $K = 32{,}768$ のような巨大バッチを使うのは $\ln 32768 \approx 10.4\,\mathrm{nats}$（$15\,\mathrm{bits}$）まで測れる天井を押し上げるためです。また、好悪ペアの比較から報酬モデルなしで方策を最適化する **DPO（Direct Preference Optimization）** も、対数密度比 $\ln(\pi/\pi_{\mathrm{ref}})$ を学習する変分的な見方につながっています。

:::diagram it-variational-bounds
図1 — 左は真の $I(X;Y)$ に対するDV下界と、負例数 $K$ で頭打ちになるInfoNCEの比較。右はKLの2次Taylor展開の曲率としてのFisher情報量です。
:::

## 05. $f$-ダイバージェンス・SDPI・汎化誤差・MDL・Scaling則 {#synthesis}

最後に、第06部の残りの概念をひと通りつないで全体像を結びましょう。

- **$f$-ダイバージェンスと強いデータ処理不等式（SDPI）**: 凸関数 $f$（$f(1)=0$）で $D_f(p \parallel q) = \mathbb{E}_q[f(p/q)]$ と一般化すると、KL（$u\ln u$）、全変動距離 TV（$\frac{1}{2}|u-1|$）、$\chi^2$ 距離（$(u-1)^2$）、さらに **GAN（および $f$-GAN）** が最小化するJensen–Shannonダイバージェンスがすべて同じ傘の下に入ります。また通信路や深層ネットの各層を通過するとき $I(X; Z) \le \eta_W I(X; Y)$（$\eta_W < 1$）という**縮小係数（SDPI）**が働くため、深いMLPやGNNでは入力の情報が薄れやすくなります（**残差接続 Residual Connection** が情報のバイパスとして機能し、過剰平滑化や勾配消失をやわらげる理由の一つです）。
- **PAC-Bayesと相互情報量による汎化誤差**: 訓練データ $S$ から仮説 $W$ を学ぶアルゴリズムの汎化ギャップは、Polyanskiy & Wu の視点では $I(S; W)$ で上界されます（$|\mathbb{E}[\mathrm{gen}(W, S)]| \le \sqrt{\frac{2\sigma^2}{n} I(S; W)}$）。訓練データの細部を記憶しすぎるほど汎化が危うくなり、**Grokking** のように長い訓練の後に重みノルムが縮んで突然汎化が立ち上がる現象も「データ固有情報の圧縮」として眺められます。
- **コルモゴロフ複雑度とSolomonoff予測**: 万能チューリングマシンで文字列 $x$ を出力する最短プログラム長 $K(x)$ は、計算可能性の果てにある最小の記述長です。MDLはその実用近似であり、Solomonoff事前分布 $M(x) = \sum_{p: U(p)=x*} 2^{-|p|}$ はあらゆる計算可能な分布に対する理論上の逐次予測器です。LLMの事前学習が単なる丸暗記ではなく短い規則の発見へ向かうとき、この単純さへの帰納バイアス（Occamの剃刀）が静かに効いています。
- **スケーリング則をエントロピーレート推定として読む**: 言語モデルの検証損失 $L(N, D)$ がべき乗則 $L(N, D) = H_{\text{true}} + A N^{-\alpha} + B D^{-\beta}$ に従う現象（Chinchilla則など）は、有限のパラメータ容量 $N$ と有限トークン数 $D$ で真のエントロピーレート $H_{\text{true}}$ に近づくときの**近似誤差と統計冗長度の分解**にほかなりません。計算量 $C \propto ND$ を固定したとき、モデルサイズとデータ量を釣り合わせる最適配分（Lagrange未定乗数法）がそのまま導かれます。

## 06. 現代の機械学習・表現学習における研究仮説への変換と結び {#conclusion}

全7部を通して手に入れた道具で、圧縮・表現学習・系列モデルでよく観測される現象を**測って検証できる仮説**に言い換えて締めくくりましょう。

1. **表現レートと送出コストの切り分け**: 構造情報や動的境界が「内部計算配分」なのか「外部送出コスト込み」なのかを明確にし、同じレート歪み平面 $R(D)$（横軸：実効ビット数・チャンク率、縦軸：復元誤差や未来 $\Delta\mathrm{BPB}$）上で固定長・BPE・動的境界学習などを比較する。
2. **補助損失のKL方向と情報ボトルネック**: 正則化や蒸留の補助損失が Forward KL（多様性を覆う）なのか Reverse KL（単一モードへ寄せる）なのか、そして圧縮項 $\lambda I(X; Z)$ が強すぎて予測情報 $I(Z; Y)$ をDPI以上に削っていないかを確認する。
3. **表現崩壊の診断とSDPI / 相互情報量推定**: エンコーダとデコーダの共適応や表現崩壊を「潜在状態 $Z_t$ の有効ランク・Fisher曲率・MI推定（$\ln K$ 上限に注意）」で測り、単なる崩壊か健全な情報圧縮かを切り分ける。

これで全7部の旅はひと区切りです。もっとも、本当の楽しみはここから先にあります。画面を閉じて証明を白紙に書き直したり、小さな数値実験を回したりして、ご自身のモデル設計の疑問を情報量の言葉で解きほぐしてみてください。一覧画面の完了チェックも使いながら、自分のペースでゆっくり登り切っていただければと思います。
