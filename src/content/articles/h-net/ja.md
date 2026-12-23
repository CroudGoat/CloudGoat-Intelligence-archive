---
id: h-net
slug: h-net
category: sequence-modeling
publishedAt: 2026-12-18
updatedAt: 2026-12-22
paperRef: "Hwang, Wang & Gu (2025) · arXiv:2507.07955"
authors: "Sukjun Hwang, Brandon Wang, Albert Gu"
title: "H-Net"
subtitle: "固定トークナイザーを使わず、生バイトから動的チャンキングを学習する階層型系列モデル。"
summary: "BPEなどのヒューリスティックな前処理を排し、微分可能なルーティングとスムージングによって文脈依存の意味境界をエンドツーエンドで獲得するH-Netの仕組みを解説する。"
categoryLabel: "系列モデリング"
readTime: "11分で読了"
keywords:
  - h-net
  - 動的チャンキング
  - トークナイザーレス
  - バイトレベル
  - 階層構造
  - ルーティングモジュール
  - スムージングモジュール
  - ratio loss
  - コサイン類似度
  - bpe
  - albert gu
references:
  - "S. Hwang, B. Wang, and A. Gu | 2025 | Dynamic Chunking for End-to-End Hierarchical Sequence Modeling | arXiv preprint | arXiv:2507.07955"
  - "A. Gu and T. Dao | 2023 | Mamba: Linear-Time Sequence Modeling with Selective State Spaces | arXiv preprint | arXiv:2312.00752"
  - "R. Sennrich, B. Haddow, and A. Birch | 2016 | Neural Machine Translation of Rare Words with Subword Units | ACL 2016 | arXiv:1508.07909"
---

## 01. 固定トークナイザーが抱える構造的コスト {#cost-of-tokenizers}

従来の大規模言語モデル（LLM）は「トークナイズ → 系列モデル → デトークナイズ」という固定化された3段階パイプラインに依存してきた。Byte-Pair Encoding（BPE）やSentencePieceは、ニューラルネットワークが入力を見る前に、頻度統計に基づいて文字列を離散ID列へと静的に分割する。

この方式は計算効率に優れる一方で、言語構造への適応力に欠ける。英語に最適化された語彙表は日本語や中国語、ソースコード、DNA配列などに対して非効率になりやすく、1文字の誤字や空白の違いだけでサブワード分割が崩れてしまう。

- 言語間バイアス: 同じ情報量でも英語以外の言語ではトークン数が増えやすく、学習コストとコンテキスト長を圧迫する。
- 境界の脆さ: 綴りの揺れやタイポが起きるだけで分割結果が激変し、文字単位の推論能力が低下する。
- 静的な抽象度: 分割ルールが学習前に固定されるため、文脈や専門領域に応じてチャンクの粒度を調整できない。

## 02. エンドツーエンドの階層型アーキテクチャ {#hierarchical-architecture}

H-Netは外部トークナイザーを取り除き、生バイト列を直接処理するU-Net型の階層型ネットワークとして設計されている。軽量なエンコーダでバイト表現を作った後、動的チャンキング（Dynamic Chunking）層が隣接要素を圧縮し、主ネットワークが短縮された系列上で長距離の推論を行う。最後にアップサンプリングとデコーダでバイト解像度へ復元する。

:::diagram h-net-pipeline
図1 — 1段構成のH-Netパイプライン。生バイトはエンコーダを経てコサイン類似度ベースのルーターで動的分割され、圧縮された系列が主ネットワークで処理された後、スムージング層で滑らかに復元される。
:::

さらに主ネットワーク内部に別のH-Netを再帰的に入れ子にできる。2段構成のH-Netでは、第1段がUTF-8バイトを文字・形態素に近い単位へ束ね、第2段がそれらを単語や句に近い抽象度へと統合する多層的な表現学習が自然に生じる。

## 03. ルーティングモジュール: 意味境界の検出 {#routing-module}

ルーティングモジュールの中核にある帰納バイアスは極めてシンプルだ。「隣接する位置の間で文脈や意味が変化するとき、表現ベクトルの向きが大きく変わる」という性質を利用する。エンコーダ出力をクエリ q とキー k へ射影し、直前位置とのコサイン類似度から境界確率を計算する。

$$ label="境界確率の定義"
p_t = ½ · (1 − (q_tᵀ k_{t−1}) / (‖q_t‖ · ‖k_{t−1}‖)),   ここで  q_t = W_q x̂_t,  k_t = W_k x̂_t
$$
caption: 系列の先頭が必ずチャンク境界になるよう、p_1 = 1.0 に固定する。

p_t ≥ 0.5 を満たす位置が離散境界 b_t = 1 と判定され、対応する表現のみが主ネットワークへ送られる。単語の切れ目やコードの構文記号、DNAのモチーフ境界など予測可能性が切り替わる箇所に自然と境界が集まる。

## 04. スムージングモジュールによる微分可能性の確保 {#smoothing-module}

離散的な選択 b_t ∈ {0, 1} をそのまま行うと、逆伝播の勾配がルーティング層まで届かない。H-Netでは主ネットワーク出力をアップサンプリングした直後に、境界確率 p_t を係数とした指数移動平均（EMA）型のスムージングモジュールを配置する。

$$ label="EMAスムージング"
z̄_t = p_t · ẑ_t + (1 − p_t) · z̄_{t−1}
$$
caption: 新しいチャンク状態 ẑ_t と直前の状態 z̄_{t−1} を連続値 p_t で補間することで、勾配が滑らかに流れる。

境界の確信度が高いとき（p_t ≈ 1）は新しいチャンク表現へ即座に切り替わり、曖昧なとき（p_t ≈ 0.5）は補間を介して勾配が q_t と k_{t−1} に伝わる。これにより、自己回帰損失を下げる方向に境界の位置が自律的に最適化される。

```python caption="動的チャンキングのルーティングとスムージング処理（簡略版）"
def dynamic_chunk_route(x, w_q, w_k):
    # x: [batch, seq_len, dim]
    q = F.normalize(x @ w_q, dim=-1)
    k = F.normalize(x @ w_k, dim=-1)
    cos_sim = (q[:, 1:] * k[:, :-1]).sum(dim=-1)
    p = 0.5 * (1.0 - cos_sim)
    p = torch.cat([torch.ones_like(p[:, :1]), p], dim=1)
    boundaries = (p >= 0.5)
    return p, boundaries

def ema_smooth(z_hat, p):
    # z_hat: 主ネットワーク後にアップサンプリングされた状態
    z_bar = torch.zeros_like(z_hat)
    z_bar[:, 0] = z_hat[:, 0]
    for t in range(1, z_hat.size(1)):
        pt = p[:, t].unsqueeze(-1)
        z_bar[:, t] = pt * z_hat[:, t] + (1.0 - pt) * z_bar[:, t - 1]
    return z_bar
```

## 05. Ratio Loss による圧縮崩壊の防止 {#ratio-loss}

制約なしに学習を進めると、ルーターは「全バイトを通過させる（圧縮ゼロ）」か「全バイトを潰す（過度な圧縮）」の極端な解に陥る恐れがある。H-NetはMixture-of-Expertsの負荷分散損失に着想を得た Ratio Loss を導入し、平均圧縮率が目標値に近づくよう正則化する。

$$ label="全体の学習目的関数"
L = L_AR + α · ∑_{s=0}^{S−1} L_ratio^(s)
$$
caption: 論文実験ではバランス係数 α を 0.03 前後に設定し、各階層ステージ s に適用している。

:::note ハード予算ではなく平均率を制約する理由
バッチ平均の境界率のみを制御することで、モデルは冗長な定型表現を強く圧縮する一方、固有名詞や数式、複雑なコード構造など情報密度の高い箇所には細かい境界を柔軟に割り当てられる。
:::

## 06. 実験結果とBPEとの比較 {#empirical-results}

データ量・計算量を揃えた比較において、1段構成のバイトレベルH-NetでもBPEを用いる強力なTransformerを上回った。さらに多段化するとスケーリング効率が大幅に向上し、約2倍のパラメータ規模を持つトークンベースTransformerに匹敵する性能を示している。

| 評価軸 | BPE Transformer | H-Net（バイト入力） |
| --- | --- | --- |
| 分割ルール | 静的な頻度テーブル | 文脈依存で end-to-end 学習 |
| 入力単位 | サブワードID | 生UTF-8バイト・低レベル単位 |
| 勾配伝播 | 埋め込み層より前で分断 | 境界決定まで微分可能 |
| 多言語の公平性 | 英語に偏りやすい | 文字体系に応じて適応 |
| ノイズ耐性 | 誤字で分割が崩れやすい | 文字レベルの頑健性が高い |
| 非テキスト領域 | 専用トークナイザーが必要 | DNA等で最大4倍のデータ効率 |
caption: 静的BPEトークナイザーとH-Netの特性比較
