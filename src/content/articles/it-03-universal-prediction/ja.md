---
id: it-03-universal-prediction
slug: it-03-universal-prediction
category: information-theory
seriesOrder: 3
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Ziv & Lempel (1977) · Willems et al. (1995) · Townsend et al. (2019)"
authors: "Jacob Ziv, Abraham Lempel, Frans M. J. Willems, Jorma Rissanen, Geoffrey E. Hinton, James Townsend"
title: "ユニバーサル圧縮と逐次予測 — LZ・PPM・CTW・BPE・Bits-Back・MDLの統合"
subtitle: "真の確率分布が分からないままどうやって最適に圧縮するのか、そして「送出コスト」と「内部計算配分」の区別を整理します。"
summary: "現実のテキストやコードの「真の確率分布」は誰も知りません。それなのに、gzipやzstdや言語モデルはなぜうまく圧縮・予測できるのでしょうか？ 本稿では冗長度の最小化という視点から、LZ系辞書圧縮、PPM、厳密なベイズ混合を O(D) で解くCTW、BPEの符号帳学習としての再解釈、VAEと圧縮長をつなぐBits-Back符号化、MDL、そして可変長モデルにおける送出コストと計算配分コストの見落としやすい区別を解説します。"
categoryLabel: "情報理論"
tags:
  - coding
  - entropy
  - tokenizer-free
  - hierarchy
  - efficiency
buildsOn:
  - it-02-source-coding
related:
  - h-net
keywords:
  - ユニバーサル圧縮
  - 逐次予測
  - LZ77
  - LZ78
  - LZW
  - PPM
  - CTW
  - 文脈木重み付け
  - Krichevsky-Trofimov
  - 文脈混合
  - BPE
  - Bits-Back
  - MDL
  - 最小記述長
  - 冗長度
references:
  - "Ziv, J. & Lempel, A. | 1977 | A Universal Algorithm for Sequential Data Compression | IEEE Trans. Information Theory"
  - "Willems, F. M. J., Shtarkov, Y. M. & Tjalkens, T. J. | 1995 | The Context-Tree Weighting Method: Basic Properties | IEEE Trans. Information Theory"
  - "Rissanen, J. | 1978 | Modeling by Shortest Data Description | Automatica"
  - "Townsend, J., Bird, T. & Barber, D. | 2019 | Practical Lossless Compression with Latent Variables Using Bits-Back Coding | ICLR"
---

## 01. 真の分布を知らないのに、なぜ圧縮できるのでしょうか？ {#problem}

第02部で証明した算術符号やrANSは、「真の分布 $p$（または良い予測モデル $q$）」が手元にあれば $H(\mathcal{X})$ に限りなく近づけます。ところが実世界のデータでは、$p$ が何なのかを事前には知りません。

もし「日本語の小説」「Pythonのソースコード」「バイナリログ」のどれが来るかわからないまま1つのアルゴリズムで圧縮したいとしたら、どうすれば良いのでしょうか？ どんな未知の定常・エルゴード情報源 $p$ に対しても、1文字あたりの**冗長度（regret / redundancy）**が長さ $n \to \infty$ で $0$ に消えていく手法を **ユニバーサル符号** と呼びます。

$$ label="ユニバーサル符号の冗長度条件"
R_n(q, p) = \frac{1}{n} \mathbb{E}_p\!\left[-\log_2 q(X^n)\right] - \frac{1}{n} H_p(X^n) = \frac{1}{n} D_{\mathrm{KL}}\!\left(p(X^n) \parallel q(X^n)\right) \xrightarrow{n \to \infty} 0
$$
caption: 分布 $p$ が未知でも、長さが十分長くなれば「$p$ を知っていた場合」との1文字あたりビット差がゼロに収束します。

現代のLLMで目にする **文脈内学習（In-Context Learning / Few-shot）** は、このユニバーサル逐次予測によく似た振る舞いをします。重みを触らなくても、プロンプトに新しい形式の例をいくつか並べるだけで未知のタスク分布 $p$ に適応し、続きのトークンの超過損失が $n$ とともに下がっていきます。

## 02. 辞書法（LZ77 / LZ78 / LZW）とPPM・文脈混合 {#lz-ppm}

ユニバーサル圧縮には、大きく分けて「過去のパターンを辞書として再利用する流れ」と「逐次的に次記号の確率分布 $q(x_t \mid x_{<t})$ を推定して算術符号/rANSに渡す流れ」の2つがあります。

| 手法 | 核となるアイデア | 強みと特徴 | 弱点・限界 |
| --- | --- | --- | --- |
| **LZ77** | 過去のスライド窓内で最長一致を探し `(距離, 長さ)` を送出 | gzip/zstdの土台。復号が極めて高速 | 確率モデルが粗く、微小な文脈差を活かしにくい |
| **LZ78 / LZW** | 既出列に新記号を足して動的辞書木を成長させる | 実装が簡潔。定常情報源で漸近最適 | 辞書肥大やリセット判断に依存 |
| **PPM** | 最長一致する過去文脈（order-$k$）から確率推定、未出現はescapeでorder-$k-1$へ | テキスト圧縮で非常に高精度 | escape確率のヒューリスティクスが必要 |
| **文脈混合** | 複数の文脈長・特徴モデルをロジスティック結合で重み付け | paq / cmix 系など最高峰の汎用圧縮 | 計算コストが重い |
| **CTW** | 深さ $D$ 以下の**全マルコフ文脈木**をベイズ的に厳密平均 | 理論保証（冗長度 $O(\log n / n)$）と高速性 | 大規模バイト語彙では木が膨張しやすい |
caption: 代表的なユニバーサル圧縮手法の比較です。

:::note 少し噛み砕いて言うと
LZ77は「さっき書いた段落を丸ごとコピペして参照番号だけ書く」ノート術のようなものです。面白いことに、Transformerの内部で自然発生する **Induction Head（誘導ヘッド）** は、過去の文脈内で `[A][B] ... [A]` を見つけると次の `[B]` をコピーする回路であり、Attentionによる**微分可能なLZ77**のような働きをしています。また、複数の専門モデルや特徴を重み付き結合する **文脈混合** は、機械学習における **MoE（Mixture of Experts）やアンサンブル・Model Soups** と同じ発想です。
:::

## 03. 文脈木重み付け（CTW）の再帰的ベイズ混合の証明 {#ctw}

CTW（Context Tree Weighting）の美しさは、「どの文脈長まで見るのが正解かわからない」というモデル選択の問題を、**すべての文脈木 $T$（深さ $\le D$）の同時事前確率加重平均として厳密かつ $O(D)$ 時間で計算する**点にあります。

### Krichevsky–Trofimov（KT）推定量

ある文脈ノード $s$ に到達したときに、これまでに `0` が $a$ 回、`1` が $b$ 回観測されたとします。ベータ事前分布 $\mathrm{Beta}(1/2, 1/2)$ を置くと、周辺確率の逐次積は次のように閉形式で書けます。

$$ label="Krichevsky–Trofimov (KT) 逐次確率推定量"
P_e(a, b) = \frac{\left(\frac{1}{2}\right)\left(\frac{3}{2}\right)\cdots\left(a - \frac{1}{2}\right)\left(\frac{1}{2}\right)\left(\frac{3}{2}\right)\cdots\left(b - \frac{1}{2}\right)}{1 \cdot 2 \cdots (a + b)}, \qquad
P_e(0 \mid a, b) = \frac{a + \frac{1}{2}}{a + b + 1}
$$
caption: 未知のBernoulliパラメータ $\theta$ を積分消去しているため、最悪時でも冗長度はわずか $\frac{1}{2}\log_2(a+b) + O(1)$ ビット（パラメータ1個あたり $\frac{1}{2}\log n$ というMDLの最適水準）に抑えられます。

### 再帰的重み付け方程式

各ノード $s$ で「ここで木を止める重み $1/2$」と「子ノード `0s`, `1s` へさらに分岐させる重み $1/2$」を足し合わせます。

$$ label="CTW の再帰的重み付け"
P_w(s) = \begin{cases}
P_e(s) & (\text{深さ } |s| = D \text{ の葉}) \\
\frac{1}{2} P_e(s) + \frac{1}{2} P_w(0s) P_w(1s) & (\text{内部ノード } |s| < D)
\end{cases}
$$
caption: これを根ノード（空文脈 $\lambda$）から展開すると、深さ $D$ 以下のすべての適正二分木 $T$（その数は $2^{2^D}$ 通りを超えます）に対する重み付き和 $\sum_T 2^{-\Gamma_D(T)} \prod_{s \in \text{leaves}(T)} P_e(s)$ に一致します。

ここで $\Gamma_D(T) = 2|T| - 1 - |\{s \in T : |s|=D\}|$ は木 $T$ を記述するのに必要なビット数です。つまりCTWは「**あらゆる文脈モデルを、その記述長の指数重み $2^{-\Gamma(T)}$ で同時にアンサンブルしている**」のと全く同じなのです。

:::diagram it-ctw-bitsback
図1 — 左はCTWノードにおける厳密なベイズ再帰混合。右はrANSのLIFOスタックを使って潜在変数の余分なエントロピーを回収するBits-Back符号化の循環構造です。
:::

## 04. BPEを「符号帳学習」として読み直す {#bpe}

LLMで広く使われている **BPE（Byte Pair Encoding）** は、もとは文字・バイト圧縮アルゴリズムです。頻出する隣接ペア $(u, v)$ を新しい1トークン $w$ に置き換える操作は、次のように「二部符号の合計記述長を減らす貪欲な符号帳学習」として読み直せます。

$$ label="二部符号とMDLによるBPEの評価"
L_{\text{total}}(\mathcal{V}) = \underbrace{L_{\text{codebook}}(\mathcal{V})}_{\text{辞書・モデル記述長}} + \underbrace{L_{\text{data}}(\mathcal{D} \mid \mathcal{V})}_{\text{トークン列の符号長}}
$$
caption: 語彙を増やすとトークン数は減って第2項は小さくなりますが、第1項（および低頻度トークンによる推定分散）が増えます。データに対して最適な語彙サイズや境界分割が存在するのは、この**MDL（最小記述長原理）のトレードオフ**そのままです。

LLMの実務では、このトレードオフが次の3つの現象として直に現れます。

- **埋め込みパラメータ予算**: 語彙サイズ $|V|$ を大きくしすぎると、埋め込み行列 $V \times d_{\mathrm{model}}$ がメモリとFLOPsを圧迫し、希少トークンの重みが十分学習されない（過少学習）。
- **多言語の圧縮格差（トークナイザ肥大）**: 英語中心に学習したBPE符号帳を日本語や他言語に適用すると、1文あたりのトークン数（fertility）が数倍に膨れ上がり、同じ文脈長・同じ推論コストで扱える実情報量が目減りします。
- **トークン化のバイアス**: 数字やインデントの切り方次第で、LLMが算数やコードの規則性を学びやすくなったり急に苦手になったりします。

## 05. Bits-Back符号化 — 潜在変数モデルとELBOが重なる理由 {#bits-back}

ここで少し意表を突くテクニックである **Bits-Back符号化** を紹介します。発想を初めて聞くと「そんな借りパクが本当に許されるのか」と一瞬疑いたくなるのですが、ちゃんと帳尻が合います。VAEのように観測データ $x$ と潜在変数 $z$ を持つモデルでは、周辺確率 $p(x) = \sum_z p(z) p(x \mid z)$ を直接rANSへ渡すことは困難です。かといって $z$ を1つ選んで $(z, x)$ の両方を普通に符号化すると、平均ビット数は

$$ label="素朴な潜在変数符号化の余分なコスト"
\mathbb{E}_{q(z\mid x)}\!\left[-\log_2 p(x, z)\right] = \underbrace{\mathbb{E}_{q(z\mid x)}\!\left[-\log_2 \frac{p(x, z)}{q(z\mid x)}\right]}_{=\,-\mathrm{ELBO}} + \underbrace{H(q(z \mid x))}_{\text{余分に払っている乱数分}}
$$
caption: 同じ $x$ を表現できる $z$ が何通りもあるのに特定の1つを選んで送るため、その「選び方のエントロピー」 $H(q(z\mid x))$ ビットだけ無駄に膨らんでしまいます。

Bits-Back符号化は、rANSが **LIFOスタック** である性質を利用して、この無駄な $H(q(z\mid x))$ ビットを丸ごと取り戻します。

1. **復号ステップで「借りる」**: 既にスタックに入っている過去データのビット列から、分布 $q(z \mid x)$ で1シンボル復号して潜在変数 $z$ を取り出す（ビット長が $H(q(z\mid x))$ だけ**短くなる**）。
2. **観測データを符号化**: 取り出した $z$ を使って、$x$ を $p(x \mid z)$ でスタックに押し込む（$+\mathbb{E}[-\log_2 p(x\mid z)]$）。
3. **潜在変数を返却**: $z$ を事前分布 $p(z)$ でスタックに押し込む（$+\mathbb{E}[-\log_2 p(z)]$）。

すると1データあたりの**正味ビット増加量**は、ぴったり負のELBOに一致します。

$$ label="Bits-Back 符号化の正味符号長"
L_{\text{net}}(x) = \mathbb{E}_{q(z\mid x)}\!\left[-\log_2 p(x \mid z)\right] + D_{\mathrm{KL}}\!\left(q(z \mid x) \parallel p(z)\right) = -\mathrm{ELBO}(x)
$$
caption: 復号時はまったく逆順（`p(z)`で$z$を復号 → `p(x|z)`で$x$を復号 → `q(z|x)`で$z$を符号化して借りたビットをスタックへ戻す）で完全に可逆です。変分推論の目的関数が、文字通り実ファイルサイズになる瞬間です。

生成モデルの重要な現象もこの1行から澄んで見えます。たとえば **VAEにおける事後崩壊（posterior collapse）** とは、KL項 $D_{\mathrm{KL}}(q(z\mid x) \parallel p(z)) \to 0$ に落ちて潜在変数 $z$ が **0ビット** しか運ばなくなり、デコーダ $p(x\mid z)$ が単独で自己回帰モデルのようにデータを暗記してしまう状態です。また **VQ-VAE** の離散コードブックや **拡散モデル（DDPM）の変分下界（VLB）** も、「階層的な潜在変数を使ってデータ $x$ を段階的に可逆圧縮したときの期待ビット数」として統一的に理解できます。

## 06. 送出コストと内部計算配分の重要な区別とまとめ {#conclusion}

第03部を締めくくるにあたり、適応型圧縮や階層的・可変長な系列モデルを設計するうえで**絶対に混同してはいけない区別**を明文化しておきましょう。

- **セグメンテーション・境界列を復号側へ送る必要がある場合**: それは「二部符号の辞書/構造情報」に当たります。1記号あたり境界率 $r$ の2値列なら、最小でも $h_2(r)\,\mathrm{bits/symbol}$ の**情報コスト**をデータ符号長とは別に払う必要があります（例: 境界率 $r=0.25$ なら $h_2(0.25) \approx 0.811\,\mathrm{bits/symbol}$ の送出コスト）。
- **境界列をモデル内部の計算配分（adaptive compute）としてのみ使う場合**: 因果的な予測器・デコーダが過去の観測 $x_{<t}$ だけから境界を決められるなら、追加の送信ビットはゼロです。ここで問題になるのは圧縮長ではなく、**計算予算（FLOPs・ステップ数）あたりの表現効率と未来予測情報の保持率**になります。

この「送出コスト vs 計算配分コスト」を切り分けた視点は、次の第04部（連続量・ガウス型・レート歪み関数 $R(D)$・情報ボトルネック・圧縮表現のフロンティア）で効いてきます。
