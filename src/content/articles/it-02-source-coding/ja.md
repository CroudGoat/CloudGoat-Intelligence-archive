---
id: it-02-source-coding
slug: it-02-source-coding
category: information-theory
seriesOrder: 2
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Shannon (1948) · Cover & Thomas (2006) Ch. 3–5 · Duda (2009)"
authors: "Claude E. Shannon, David A. Huffman, Thomas M. Cover, Jarek Duda"
title: "AEPと情報源符号化 — 典型集合・Kraft・Huffman・算術符号・rANSの完全導出"
subtitle: "「言語モデル＝圧縮器」が比喩ではなく定理であることを、典型集合の数え上げから現代のzstdの心臓部まで追います。"
summary: "第01部で定義したエントロピーは、本当に「1文字あたり何ビットまで圧縮できるか」という物理限界と一致するのでしょうか？ 本稿では大数の弱法則から漸近等分割性（AEP）と典型集合の3定理を導き、Shannonの第1定理、マルコフ情報源のエントロピーレート、Kraft–McMillanの不等式、Huffman符号、算術符号、そして現代の標準符号器であるrANSまでを一気通貫で解き明かします。"
categoryLabel: "情報理論"
tags:
  - entropy
  - coding
  - efficiency
  - hierarchy
buildsOn:
  - it-01-foundations
related:
  - h-net
keywords:
  - AEP
  - 漸近等分割性
  - 典型集合
  - Shannonの第1定理
  - エントロピーレート
  - マルコフ連鎖
  - Kraftの不等式
  - McMillanの不等式
  - Huffman符号
  - 算術符号
  - rANS
  - ANS
  - zstd
  - 圧縮
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 3–5 | Wiley-Interscience"
  - "Huffman, D. A. | 1952 | A Method for the Construction of Minimum-Redundancy Codes | Proceedings of the IRE"
  - "Witten, I. H., Neal, R. M. & Cleary, J. G. | 1987 | Arithmetic Coding for Data Compression | Communications of the ACM"
  - "Duda, J. | 2009 | Asymmetric Numeral Systems | arXiv:0902.0271"
---

## 01. なぜ長い列になると「ほとんど同じ確率の列」ばかりになるのでしょうか？ {#problem}

サイコロや言語のバイト列を $n$ 個並べたとき、全通りは $|\mathcal{X}|^n$ 個と天文学的に増えます。ところが実際に観測される列は、全体のほんの一握りの部分集合（**典型集合**）にほぼ集中し、しかもその中のどの列も確率がだいたい $2^{-n H(X)}$ にそろっています。不思議な話ですよね。

たとえば偏ったコイン（表が出る確率 $p=0.9$）を1000回投げると、いちばん確率が高いのは「全部表」の列ですが、実際に起きるのは「表が約900回、裏が約100回」の列ばかりですよね。エントロピーが圧縮限界になる本当の理由は、この**確率の集中（AEP）**にあります。

## 02. 大数の弱法則からAEPと典型集合の3定理を証明する {#aep}

### 大数の弱法則（WLLN）の確認

i.i.d.（独立同分布）な確率変数 $Z_1, \dots, Z_n$ が平均 $\mu$、分散 $\sigma^2 < \infty$ を持つとき、標本平均 $\bar{Z}_n = \frac{1}{n}\sum_{i=1}^n Z_i$ の分散は $\mathrm{Var}(\bar{Z}_n) = \sigma^2 / n$ です。Chebyshevの不等式から任意の $\varepsilon > 0$ に対して

$$ label="大数の弱法則（WLLN）"
\mathbb{P}\!\left(|\bar{Z}_n - \mu| \ge \varepsilon\right) \le \frac{\sigma^2}{n \varepsilon^2} \xrightarrow{n \to \infty} 0
$$
caption: 分散が $1/n$ で縮むことこそが、長い系列で平均が真の値に張り付く原動力です。

### 漸近等分割性（AEP）

今、$Z_i = -\log_2 p(X_i)$ とおけば、その期待値は $\mu = \mathbb{E}[-\log_2 p(X)] = H(X)$ です。独立性から $-\frac{1}{n}\log_2 p(X_1,\dots,X_n) = \frac{1}{n}\sum_{i=1}^n (-\log_2 p(X_i))$ なので、WLLNをそのまま当てはめるだけでAEPが得られます。

$$ label="AEP（漸近等分割性）"
-\frac{1}{n}\log_2 p(X^n) \xrightarrow{\text{確率収束}} H(X)
$$
caption: つまり任意の $\varepsilon > 0$ について、$2^{-n(H(X)+\varepsilon)} \le p(x^n) \le 2^{-n(H(X)-\varepsilon)}$ を満たす列の集合（典型集合 $A_\varepsilon^{(n)}$）を定義すると、非常に強い3つの性質が即座に導けます。

### 典型集合 $A_\varepsilon^{(n)}$ の3定理（完全証明）

1. **確率のほとんどすべてを占める**: AEPの定義そのものより、十分に大きな $n$ に対して $\mathbb{P}(X^n \in A_\varepsilon^{(n)}) > 1 - \varepsilon$。
2. **大きさの上界**: $A_\varepsilon^{(n)}$ の各要素は $p(x^n) \ge 2^{-n(H+\varepsilon)}$ なので、両辺を足すと $1 \ge \sum_{x^n \in A_\varepsilon^{(n)}} p(x^n) \ge |A_\varepsilon^{(n)}|\, 2^{-n(H+\varepsilon)}$ となり、$|A_\varepsilon^{(n)}| \le 2^{n(H(X)+\varepsilon)}$ が得られます。
3. **大きさの下界**: 十分大きな $n$ で $1-\varepsilon \le \sum_{x^n \in A_\varepsilon^{(n)}} p(x^n) \le |A_\varepsilon^{(n)}|\, 2^{-n(H-\varepsilon)}$ より、$|A_\varepsilon^{(n)}| \ge (1 - \varepsilon)\, 2^{n(H(X)-\varepsilon)}$ が得られます。

ここから **Shannonの第1定理（情報源符号化定理）** はほぼ1行で終わります。$A_\varepsilon^{(n)}$ に属する列だけ番号付けすれば $n(H+\varepsilon) + 1$ ビットで送れ、それ以外（確率 $< \varepsilon$）は生の $n\log_2|\mathcal{X}| + 1$ ビットで送る（先頭1ビットのフラグで区別する）と、平均ビット数は

$$ label="Shannonの第1定理（可逆圧縮の限界）"
\frac{1}{n}\mathbb{E}[L(X^n)] \le H(X) + \varepsilon + \varepsilon \log_2|\mathcal{X}| + \frac{1}{n} \xrightarrow{n\to\infty,\,\varepsilon\to 0} H(X)
$$
caption: 逆にどんな一意復号可能符号でも $H(X)$ を下回れないことを、直後のKraftの不等式で証明します。

:::note LLMの文章生成と「典型集合」— なぜGreedyは退屈になりやすいのか？
偏ったコイン（表 $p=0.9$）で「全部表」がいちばん確率が高いのに不自然なのと、同じ現象がLLMのテキスト生成でも起きます。毎回いちばん確率が高いトークンだけを選ぶ **Greedy decoding** は、同じ表現の繰り返し（エントロピーが低すぎる領域）にはまりがちです。逆に人間の自然な文章は、平均情報量がモデルのエントロピーレートに近い **典型集合の帯（$A_\varepsilon^{(n)}$）** に住んでいます。各ステップで「予測分布のエントロピー $H(X_t \mid x_{<t})$ に近い驚きを持つトークン」を残す **Locally Typical Sampling**（Meister et al., 2023）は、AEPをサンプリング設計へ素直に持ち込んだ手法です。
:::

## 03. エントロピーレートとマルコフ情報源 {#entropy-rate}

自然言語やバイト列は独立ではありません。そこで1文字あたりの真の情報量として、**エントロピーレート**を定義します。

$$ label="エントロピーレート（定常過程）"
H(\mathcal{X}) = \lim_{n \to \infty} \frac{1}{n} H(X_1, \dots, X_n) = \lim_{n \to \infty} H(X_n \mid X_{n-1}, \dots, X_1)
$$
caption: 定常過程では条件付けが増えるほど $H(X_n \mid X_{n-1},\dots,X_1)$ は単調減少して非負なので極限が存在し、チェザロ平均の定理から左の極限と一致します。

特に既約・非周期的な定常マルコフ連鎖（遷移行列 $P$、定常分布 $\pi = \pi P$）では、過去のすべてを与えても直前の1ステップ $X_{n-1}$ しか効かないため、エントロピーレートは厳密な閉形式で書けます。

$$ label="マルコフ情報源のエントロピーレート"
H(\mathcal{X}) = H(X_2 \mid X_1) = -\sum_{i} \pi_i \sum_{j} P_{ij} \log_2 P_{ij}
$$
caption: 例えば英語の1バイトごとの周辺エントロピーは約 $4.5\,\mathrm{bits/byte}$ ですが、文脈を条件付けたエントロピーレートは $1.0\text{〜}1.3\,\mathrm{bits/byte}$ 程度まで大きく下がります。この差こそが言語モデルの予測力の源泉であり、**ロングコンテキストLLM**が文脈長 $n$ を伸ばすほど1トークンあたりの損失が単調に下がる理由でもあります（ただしデータの相関距離を超えると、条件付けの効き目は徐々に頭打ちになります）。

## 04. Kraft–McMillanの不等式と最適符号長 {#kraft}

次に、実際に1文字ずつ可変長の0/1符号語に割り当てるルール（瞬時符号＝接頭辞符号、さらに広い一意復号可能符号）を考えます。各記号の符号長を $\ell_1, \dots, \ell_m$ としたとき、次の必要十分条件が成り立ちます。

$$ label="Kraft–McMillanの不等式"
\sum_{i=1}^{m} 2^{-\ell_i} \le 1
$$
caption: 接頭辞符号が存在するための必要十分条件であり、さらに一般の一意復号可能符号にとっても必要条件です。

### 証明（接頭辞木の葉の「予算」という見方）

- **必要性（接頭辞符号）**: 最大符号長を $\ell_{\max}$ とし、深さ $\ell_{\max}$ の完全二分木を考えます。ある記号に長さ $\ell_i$ のノードを割り当てると、接頭辞条件（他の符号語をその子孫に置けない）によって、深さ $\ell_{\max}$ にある $2^{\ell_{\max} - \ell_i}$ 個の葉がすべて「使用済み」になります。各記号が使う葉は互いに重ならないので、$\sum_i 2^{\ell_{\max}-\ell_i} \le 2^{\ell_{\max}}$。両辺を $2^{\ell_{\max}}$ で割れば完了です。
- **十分性（構成的証明）**: $\ell_1 \le \ell_2 \le \dots \le \ell_m$ と昇順に並べて、木の左（`0` 側）から空いている深さ $\ell_i$ のノードを貪欲に割り当てます。$i$ 番目の前に使われた葉の割合は $\sum_{j<i} 2^{-\ell_j} < 1$ なので、必ず深さ $\ell_i$ の空き部分木が残っています。
- **McMillanの拡張（一意復号可能符号）**: 符号語を $k$ 個連結した文字列の総和 $(\sum_i 2^{-\ell_i})^k = \sum_{s=k}^{k\ell_{\max}} N_s 2^{-s}$ を評価します。一意復号可能性より長さ $s$ の連結符号語数 $N_s$ は高々 $2^s$ なので、$(\sum_i 2^{-\ell_i})^k \le k \ell_{\max}$。両辺の $k$ 乗根をとって $k \to \infty$ とすれば $(k\ell_{\max})^{1/k} \to 1$ ゆえ $\sum_i 2^{-\ell_i} \le 1$ が得られます。

### 平均符号長の下界（$L^* \ge H(X)$）

Kraftの不等式の下で $q_i = 2^{-\ell_i} / Z$（$Z = \sum_i 2^{-\ell_i} \le 1$）とおくと、平均符号長とエントロピーの差はKLダイバージェンスそのものになります。

$$ label="平均符号長とKLダイバージェンスの恒等式"
\mathbb{E}[L] - H(X) = \sum_{i} p_i \log_2 \frac{p_i}{2^{-\ell_i}} = D_{\mathrm{KL}}(p \parallel q) + \log_2 \frac{1}{Z} \ge 0
$$
caption: 理想の符号長は $\ell_i^* = -\log_2 p_i$（実数）です。しかし1文字単位で整数長 $\ell_i = \lceil -\log_2 p_i \rceil$（Shannon符号）に丸めると、$H(X) \le \mathbb{E}[L] < H(X) + 1$ という「最大1ビットの丸め損」が避けられません。

機械学習の言葉に言い換えると、**Kraftの等式 $\sum_i 2^{-\ell_i} = 1$ はソフトマックス出力 $\sum_v q(v) = 1$ と同じ「確率の予算配分」** です。語彙のどこかの確率を上げて符号を短くすれば、別の候補の確率が下がり符号長が伸びます。普段のLLMが全トークンを固定長（例: 16bit整数ID）で扱っているのは並列計算を優先しているためで、予測確率 $q(x_t \mid x_{<t})$ を符号器に流せば、見かけよりはるかに縮みます。

:::diagram it-kraft-arithmetic
図1 — 左はKraftの不等式を体現する接頭辞二分木（合計ちょうど $1$）。右は1文字ずつの整数丸めを捨てる算術符号の区間分割です。
:::

## 05. Huffman符号・算術符号・現代のrANS {#coders}

| 符号化方式 | 1シンボルあたりの平均長 | 特徴と強み | LLM / 実務圧縮での役割 |
| --- | --- | --- | --- |
| Shannon符号 | $H \le L < H + 1$ | $\ell_i = \lceil -\log_2 p_i \rceil$ の明快な構成 | 理論の基準・証明用 |
| Huffman符号 | 整数接頭辞符号の中で**最小**（$H \le L < H+1$） | 確率の小さい2記号をマージする貪欲最適解 | 確率が偏ると1文字あたり最大1bit損 |
| Shannon–Fano–Elias | $H \le L < H + 2$ | 累積分布 $F(x)$ の中点を利用 | 算術符号への概念的な架け橋 |
| 算術符号（AC） | メッセージ全体で $H(X^n) + 2$ 以下 | $[0, 1)$ を確率比で再帰分割し整数丸めを回避 | **適応型LLMの予測確率とそのまま結合可能** |
| **rANS（ANS）** | 算術符号とほぼ同等の理論限界 | 単一の整数状態 $x$ を遷移させるLIFOスタック | **zstd / JPEG XL / Bits-Backの心臓部** |
caption: 主要なエントロピー符号化方式の比較です。逐次予測モデル $q(x_t \mid x_{<t})$ が変わる環境では算術符号とrANSが特に相性よく働きます。

### 算術符号のしくみ

確率 $p(x_1, \dots, x_n) = \prod_t p(x_t \mid x_{<t})$ を区間 $[l, h) \subset [0, 1)$ の幅 $w = h - l$ に写します。新しい記号 $x_t$ を累積分布 $[F(x_t-1), F(x_t))$ で更新すれば、最終的な区間幅は $w_n = p(x^n)$ になります。幅 $w_n$ の区間内に必ず入る二進小数（幅 $2^{-k} \le w_n/2$）を1つ選ぶと、必要なビット数は高々 $\lceil -\log_2 p(x^n) \rceil + 1$ ビット。メッセージ全体で最大2ビットのおつりで収まります。

### rANS（Range Asymmetric Numeral Systems）

算術符号は「2つの整数境界 `[low, high)`」と再正規化が必要で少し重いのですが、Jarek Dudaの **rANS** は **たった1つの整数状態 $x$** に過去のビット列を押し込みます。最初に見たときは少し手品みたいに思える仕組みです。総頻度 $M$ に対して記号 $s$ の頻度を $f_s$、累積頻度を $c_s$ とすると、符号化と復号は互いに逆演算になっています。

$$ label="rANS の状態遷移（符号化と復号）"
\begin{aligned}
\text{Encode:}\quad & x' = \left\lfloor \frac{x}{f_s} \right\rfloor M + c_s + (x \bmod f_s) \\
\text{Decode:}\quad & r = x' \bmod M \;\text{から } c_s \le r < c_s + f_s \text{ の } s \text{ を特定},\quad
x = f_s \left\lfloor \frac{x'}{M} \right\rfloor + (r - c_s)
\end{aligned}
$$
caption: 状態 $x$ がおよそ $M / f_s \approx 1 / p(s)$ 倍に膨らむため、対数を取ると $\Delta \log_2 x \approx -\log_2 p(s)$ ビットが1整数の中に精密に蓄積されます。復号時は最後に入れた記号から順に出てくるLIFO（スタック）構造になり、このクセが第03部のBits-Back符号化で思いがけず役に立ちます。

LLMと圧縮のつながりを分かりやすく示した例が、事前学習済みLLMを **算術符号の予測器 $q(x_t \mid x_{<t})$** として差し込む実験（Delétang et al., *Language Modeling Is Compression*, 2024）です。テキストだけでなくバイト列化した画像や音声でも、gzip やPNG・FLACを上回る圧縮率が出ることがあります。ただし公平に比べるなら、「**復号側にも必要なモデル重みサイズ**」を二部符号の辞書コストとして数えるべきか（第03部のMDL）、それとも量子化した重みやKVキャッシュ自体を **rANS** で詰めてメモリ帯域を節約する運用が現実的か、という視点が欠かせません。

## 06. 確率モデル・圧縮実測への応用とまとめ {#conclusion}

算術符号やrANSに「適応型order-$k$マルコフモデル」や「バイトレベル言語モデル」の予測確率 $q(x_t \mid x_{<t})$ を流し込むと、実ファイルサイズをバイト数で割った値と、評価時のクロスエントロピー $\mathrm{BPB} = \frac{1}{n}\sum_t -\log_2 q(x_t \mid x_{<t})$ が**ほぼ小数第2〜3位まで一致**します。

これによって、「言語モデル＝圧縮器」は単なる比喩ではなく、**実測可能な等式**になります。予測モデルのアーキテクチャ改善や学習によって検証BPBが $0.05$ 下がったなら、それは全く同じデータを実運用で $0.05\,\mathrm{bits/byte}$ 短く圧縮できることと数学的に同値なのです。

ただしここまでの議論は「真の確率 $p$（または固定モデル）を知っている」前提でした。次の第03部では、**データ分布が未知のまま逐次的に圧縮・予測するユニバーサル符号化（LZ / PPM / CTW / BPE / Bits-Back / MDL）**へ踏み込み、「構造・補助情報の送出コスト」と「内部計算配分」の境目をほどいていきます。
