---
id: attention-is-all-you-need
slug: attention-is-all-you-need
category: architecture
publishedAt: 2026-12-01
updatedAt: 2026-12-23
paperRef: "Vaswani et al. (2017) · arXiv:1706.03762"
authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al."
title: "Attention Is All You Need"
subtitle: "文章を1語ずつ順に読む常識を手放し、現代の生成AIの土台を作ったTransformerの解説です。"
summary: "以前のAIは文章を先頭から1語ずつ順番に読むしかなく、長い文章になると途中の情報を忘れやすかったり、GPUで並列計算できず学習に時間がかかったりしていました。『Attention Is All You Need』は、その順番待ちをやめ、文章のどの言葉同士が強く関係するかを一度に見渡す「Transformer（自己注意機構）」を提案しています。これにより学習が大幅に速くなり、離れた言葉どうしのつながりも捉えやすくなって、今日のLLM時代を切り開きました。"
categoryLabel: "アーキテクチャ"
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
  - 位置エンコーディング
  - positional encoding
  - rope
  - flashattention
references:
  - "A. Vaswani et al. | 2017 | Attention Is All You Need | NeurIPS 2017 | arXiv:1706.03762"
  - "J. Su et al. | 2021 | RoFormer: Enhanced Transformer with Rotary Position Embedding | arXiv preprint | arXiv:2104.09864"
  - "T. Dao et al. | 2022 | FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness | NeurIPS 2022 | arXiv:2205.14135"
---

## 01. なぜこれまでの仕組み（RNN）は限界だったのか？ {#recurrence-bottleneck}

2017年より前、翻訳や文章生成の主役だったのはLSTMやGRUといった再帰型ニューラルネットワーク（RNN）でした。これは文章を左から右へ1語ずつ読み込みながら、メモを書き換えていくような仕組みです。

では、そのやり方のどこに問題があったのでしょうか？ 大きな壁が2つありました。まず「前の言葉の結果が出ないと次の言葉に進めない」ため、せっかく高性能なGPUがあっても並列計算しにくかったのです。さらに、離れた言葉同士のつながりをたどるには `O(n)` 回のステップが必要になり、長い文章になると序盤の記憶が薄れやすいという弱点もありました。

## 02. この論文は何を提案し、何を改善したのでしょうか？ {#scaled-dot-product}

そこで『Attention Is All You Need』が提案したのが、再帰も畳み込みも思い切って取り除き、**自己注意機構（Self-Attention）だけで全トークン同士の関係を直接計算する「Transformer」** です。

たとえるなら、長い本を1文字ずつバケツリレーで読んでいくのではなく、ページ全体を机の上に広げて「どの単語とどの単語が深く関係しているか」を一瞬で見渡すようなものです。この転換によって、次の2点が劇的に改善されました。

- 逐次処理の回数が `O(1)` になり、大量のデータを使ってGPUで一気に並列学習できるようになりました。
- どれだけ離れた言葉同士でも1回の計算で直接つなげられるため、長い文脈を捉える力が飛躍的に高まりました。

核となる **Scaled Dot-Product Attention** では、各トークンを3つの役割に変換します。探している情報を聞く **Query（Q）**、自分の特徴を伝える **Key（K）**、実際に渡す中身である **Value（V）** です。イメージとしては、図書館で「検索キーワード（Q）」と「本の見出し（K）」の相性を比べ、よく合う本ほど重みをつけて「本文（V）」をまとめて読むようなものです。

$$ label="Scaled Dot-Product Attention"
Attention(Q, K, V) = softmax( (Q · Kᵀ) / √d_k ) · V
$$
caption: 文章を生成するデコーダでは、まだ先の言葉を見られないよう上三角マスクで −∞ を加えてから softmax を通します。

:::note なぜ √d_k で割るのでしょうか？
難しそうに見える `1 / √d_k` ですが、理由は意外とシンプルです。`q` と `k` の次元 `d_k` が大きくなると、内積の値が極端に大きくなったり小さくなったりしやすくなります。すると softmax の出力が0か1に張り付いてしまい、学習の傾き（勾配）がほとんど消えてしまいます。そこで `√d_k` で割って値の広がりを落ち着かせ、安定して学習できるようにしています。
:::

:::diagram attention-flow
図1 — Multi-Head Attentionブロック内部の計算フローです。変換された Q, K, V が複数のヘッドで並列に処理され、スケーリング・マスク・softmax を経て結合されたあと、W^O で元の出力空間へ戻ります。
:::

## 03. 複数の視点で同時に読む: Multi-Head Attention {#multi-head-attention}

少し想像してみてください。私たちが1つの文を読むとき、「文法上の主語と述語の関係」と「代名詞が誰を指すか」と「話全体の雰囲気」は、それぞれ別の視点で見分けていますよね。注意の重みが1種類だけだと、こうした異なる役割が全部まざってぼやけてしまいます。

そこで **Multi-Head Attention** では、表現の次元 `d_model` を `h` 個の「ヘッド」に分けて並列に計算します。複数の係員がそれぞれ別の注目ポイントを担当し、最後に全員のメモをまとめるようなものです。計算量をほとんど増やさずに、豊かな関係性を同時に捉えられるようになります。

$$ label="マルチヘッド射影"
MultiHead(Q, K, V) = Concat(head_1, …, head_h) · W^O,   head_i = Attention(Q W_i^Q, K W_i^K, V W_i^V)
$$
caption: 原論文のBaseモデルでは d_model = 512、ヘッド数 h = 8（各ヘッドの次元 d_k = 64）を採用しました。

```python caption="最小構成のCausal Multi-Head Self-Attention"
class MultiHeadSelfAttention(nn.Module):
    def __init__(self, d_model=512, num_heads=8):
        super().__init__()
        self.h = num_heads
        self.d_k = d_model // num_heads
        self.qkv = nn.Linear(d_model, d_model * 3, bias=False)
        self.out = nn.Linear(d_model, d_model, bias=False)

    def forward(self, x, causal=True):
        B, T, C = x.shape
        q, k, v = self.qkv(x).chunk(3, dim=-1)
        q = q.view(B, T, self.h, self.d_k).transpose(1, 2)
        k = k.view(B, T, self.h, self.d_k).transpose(1, 2)
        v = v.view(B, T, self.h, self.d_k).transpose(1, 2)
        scores = (q @ k.transpose(-2, -1)) / math.sqrt(self.d_k)
        if causal:
            mask = torch.triu(torch.ones(T, T, device=x.device), diagonal=1).bool()
            scores = scores.masked_fill(mask, float('-inf'))
        attn = F.softmax(scores, dim=-1)
        y = (attn @ v).transpose(1, 2).contiguous().view(B, T, C)
        return self.out(y)
```

## 04. 順番の感覚を教える「位置エンコーディング」 {#positional-encoding}

ここまでで一気に並列処理できるようになりましたが、ひとつ困ったことが起きます。全員の言葉を同時に見渡す自己注意は、そのままでは「犬が人を噛んだ」と「人が犬を噛んだ」の違いに気づけません。語順という手がかりがないためです。

そこで原論文では、単語ごとのベクトルに「何番目にあるか」を表す波の信号（正弦波・余弦波）を足し合わせました。これが **位置エンコーディング（Positional Encoding）** です。各単語に小さな通し番号のスタンプを押すようなものだと考えるとイメージしやすいでしょう。

$$ label="正弦波位置エンコーディング"
PE(pos, 2i) = sin(pos / 10000^(2i / d_model)),   PE(pos, 2i+1) = cos(pos / 10000^(2i / d_model))
$$
caption: 一定の距離 k だけ離れた位置同士が、回転のような線形変換で結びつく設計になっています。

なお、近年のLLMでは位置を足し算するのではなく、Q と K に直接回転を加える **RoPE（Rotary Position Embedding）** が主流になり、単語同士の「相対的な距離」をより自然に扱えるようになっています。

## 05. 計算量の比較とトレードオフ {#complexity-comparison}

文章の長さ `n` と隠れ次元 `d` を使って他の手法と比べると、Transformerが強みを発揮しやすい理由が見えてきます。一般的な文章タスクのように `n` が `d` より小さい場面では、自己注意はRNNより1層あたりの計算量も抑えつつ、離れた言葉までの距離を最短にできます。

| 層タイプ | 1層あたりの計算量 | 逐次演算数 | 最大経路長 |
| --- | --- | --- | --- |
| Self-Attention | O(n² · d) | O(1) | O(1) |
| Recurrent (RNN) | O(n · d²) | O(n) | O(n) |
| Convolutional | O(k · n · d²) | O(1) | O(log_k(n)) |
| Restricted Attention | O(r · n · d) | O(1) | O(n / r) |
caption: Vaswani et al. (2017) による主な系列層の比較です。

一方で、自己注意には文章が長くなるほど計算量とメモリが長さの2乗 `O(n²)` で膨らむ弱点もあります。これが長文処理のコストをめぐる研究が今も活発な理由です。

## 06. 結論と現在の基盤モデルへの広がり {#modern-refinements}

『Attention Is All You Need』はもともと機械翻訳のためのモデルでしたが、その結論は現代のAIの常識を丸ごと変えました。**「順番に処理する再帰を手放し、並列計算しやすい自己注意を軸にすれば、大規模データと計算資源の力をまっすぐ引き出せる」** という証明になったのです。

今日の最先端LLMも、実はこの2017年の骨格を受け継ぎながら、使いやすさと効率を高める改良を重ねています。

- **Decoder-only構成への統一**: 次のトークンを予測するシンプルな形に揃え、大規模化を扱いやすくしました。
- **Pre-Norm と RMSNorm**: 足し算の前に正規化を入れることで、深いモデルの学習が格段に安定するようになりました。
- **SwiGLU FFN**: ゲート付きの活性化関数を使い、同じ計算量でもより精度の高い予測が可能になっています。
- **FlashAttention と GQA / MLA**: 巨大な `O(n²)` 行列をメモリに書き出さない工夫やKVキャッシュの共有によって、長文処理の重さを大きく和らげています。

`O(n²)` の負荷をはじめ課題も残ってはいますが、小さな数式ひとつから始まったこの設計が、いまも世界のAIを支える共通言語であり続けているのは本当に興味深いことですよね。
