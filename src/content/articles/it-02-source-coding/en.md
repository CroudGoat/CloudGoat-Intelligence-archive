---
id: it-02-source-coding
slug: it-02-source-coding
category: information-theory
seriesOrder: 2
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Shannon (1948) · Cover & Thomas (2006) Ch. 3–5 · Duda (2009)"
authors: "Claude E. Shannon, David A. Huffman, Thomas M. Cover, Jarek Duda"
title: "AEP & Source Coding — Typical Sets, Kraft, Arithmetic Coding, and rANS"
subtitle: "Why 'language modeling is compression' is a theorem rather than a slogan, from typical sets to the engine inside zstd."
summary: "Why does Shannon entropy match the physical limit of lossless compression? Starting from the Weak Law of Large Numbers, we prove the Asymptotic Equipartition Property (AEP), the three typical-set bounds, Shannon's First Theorem, Markov entropy rate, the Kraft–McMillan inequality, Huffman coding, arithmetic coding, and modern rANS state transitions, tying each step to LLM sampling and compression."
categoryLabel: "Information Theory"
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
  - typical set
  - Shannon first theorem
  - entropy rate
  - Markov source
  - Kraft inequality
  - McMillan inequality
  - Huffman coding
  - arithmetic coding
  - rANS
  - ANS
  - zstd
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 3–5 | Wiley-Interscience"
  - "Huffman, D. A. | 1952 | A Method for the Construction of Minimum-Redundancy Codes | Proceedings of the IRE"
  - "Witten, I. H., Neal, R. M. & Cleary, J. G. | 1987 | Arithmetic Coding for Data Compression | Communications of the ACM"
  - "Duda, J. | 2009 | Asymmetric Numeral Systems | arXiv:0902.0271"
---

## 01. Why Do Long Sequences Gather at the Same Probability? {#problem}

Toss a biased coin ($p(\text{H}) = 0.9$) a thousand times. The single likeliest outcome is one thousand heads in a row. Yet if you actually stood there flipping it all afternoon, you would never see that string. Almost all probability mass lives inside a thin band of sequences with roughly 900 heads and 100 tails, each carrying almost identical probability $2^{-n H(X)}$. It is a slightly eerie quirk of high dimensions, and it is why entropy governs compression.

## 02. WLLN, AEP, and the Three Typical-Set Theorems {#aep}

For i.i.d. random variables $Z_i$ with mean $\mu$ and finite variance $\sigma^2$, the sample mean's variance shrinks as $\sigma^2 / n$. By Chebyshev's inequality:

$$ label="Weak Law of Large Numbers"
\mathbb{P}(|\bar{Z}_n - \mu| \ge \varepsilon) \le \frac{\sigma^2}{n \varepsilon^2} \xrightarrow{n \to \infty} 0
$$
caption: Plugging in $Z_i = -\log_2 p(X_i)$ gives convergence of $-\frac{1}{n}\log_2 p(X^n)$ to $H(X)$ in probability: the Asymptotic Equipartition Property (AEP).

Call the band $A_\varepsilon^{(n)} = \{x^n : 2^{-n(H+\varepsilon)} \le p(x^n) \le 2^{-n(H-\varepsilon)}\}$ the **typical set**. Three facts drop straight out:
1. **Total mass**: $\mathbb{P}(X^n \in A_\varepsilon^{(n)}) > 1 - \varepsilon$ for large enough $n$.
2. **Upper size bound**: Summing $p(x^n) \ge 2^{-n(H+\varepsilon)}$ over $A_\varepsilon^{(n)}$ yields $|A_\varepsilon^{(n)}| \le 2^{n(H(X)+\varepsilon)}$.
3. **Lower size bound**: For large $n$, $1-\varepsilon \le |A_\varepsilon^{(n)}|\,2^{-n(H-\varepsilon)}$ gives $|A_\varepsilon^{(n)}| \ge (1-\varepsilon)\,2^{n(H(X)-\varepsilon)}$.

Now number the typical strings using $\lceil n(H+\varepsilon) \rceil + 1$ bits (leading flag `0`), and send rare atypical strings raw using $\lceil n\log_2 |\mathcal{X}| \rceil + 1$ bits (flag `1`). Expected bits per symbol slide down to $H(X)$ (**Shannon's First Theorem**):

$$ label="Shannon's Source Coding Theorem (Achievability)"
\frac{1}{n}\mathbb{E}[L(X^n)] \le H(X) + \varepsilon + \varepsilon \log_2 |\mathcal{X}| + \frac{1}{n} \xrightarrow{n\to\infty,\,\varepsilon\to 0} H(X)
$$
caption: Together with Kraft's converse below, $H(X)$ is both reachable and impossible to beat on average.

:::note Why greedy decoding can sound robotic
The biased-coin paradox replays inside **LLM text generation**. Greedy search picks the single highest-probability token at every step, steering sentences into an artificially low-entropy corner (think of "all heads") where loops and clichés live. Human prose tends to sit inside the typical band $A_\varepsilon^{(n)}$. **Locally Typical Sampling** (Meister et al., 2023) translates AEP straight into decoding by keeping tokens whose surprisal stays close to conditional entropy $H(X_t \mid x_{<t})$.
:::

## 03. Entropy Rate and Markov Sources {#entropy-rate}

Real text and bytes are never independent. For a stationary process, the asymptotic entropy per symbol is the **entropy rate**:

$$ label="Entropy Rate of a Stationary Process"
H(\mathcal{X}) = \lim_{n \to \infty} \frac{1}{n} H(X_1, \dots, X_n) = \lim_{n \to \infty} H(X_n \mid X_{n-1}, \dots, X_1)
$$
caption: Conditioning only trims uncertainty, so the sequence on the right decreases monotonically toward the limit. For an irreducible, aperiodic stationary Markov chain with transition matrix $P$ and stationary distribution $\pi = \pi P$, this simplifies to $H(\mathcal{X}) = -\sum_i \pi_i \sum_j P_{ij} \log_2 P_{ij}$.

In English, unigram byte entropy hovers around $4.5$ bits/byte, while conditioned entropy rate drops near $1.0$ to $1.3$ bits/byte. **Long-context LLMs** chase that same monotonic descent: each extra page of history pushes $H(X_n \mid X_{<n})$ down until it hits the correlation horizon of the text.

## 04. Kraft–McMillan Inequality and Optimal Code Lengths {#kraft}

For binary codeword lengths $\ell_1, \dots, \ell_m$, a prefix-free (instantaneous) code exists if and only if:

$$ label="Kraft–McMillan Inequality"
\sum_{i=1}^{m} 2^{-\ell_i} \le 1
$$
caption: Think of leaf budget on a binary tree of depth $\ell_{\max}$. Assigning a codeword of length $\ell_i$ claims $2^{\ell_{\max}-\ell_i}$ disjoint leaves, so necessity is $\sum_i 2^{\ell_{\max}-\ell_i} \le 2^{\ell_{\max}}$. Sorting $\ell_i$ ascending and grabbing the leftmost open subtree proves sufficiency. McMillan extends necessity to all uniquely decodable codes by expanding $(\sum_i 2^{-\ell_i})^k \le k\ell_{\max}$ and taking $k \to \infty$.

Setting $q_i = 2^{-\ell_i} / Z$ with $Z = \sum_i 2^{-\ell_i} \le 1$ pins the excess length on KL divergence:

$$ label="Expected Length vs Entropy"
\mathbb{E}[L] - H(X) = D_{\mathrm{KL}}(p \parallel q) + \log_2 \frac{1}{Z} \ge 0
$$
caption: Rounding per-symbol code lengths to integers ($\ell_i = \lceil -\log_2 p_i \rceil$ in Shannon coding) leaks up to 1 bit per symbol whenever probabilities are skewed.

In ML terms, Kraft's budget $\sum_i 2^{-\ell_i} = 1$ reads just like softmax normalization $\sum_v q(v) = 1$: shortening one token's code forces probability mass away from the rest of the vocabulary. Practical LLMs store token IDs at fixed width (say 16 bits) to keep GPU math parallel, while their predicted probabilities hide how short those strings could really be.

:::diagram it-kraft-arithmetic
Fig. 1 — Left: Kraft prefix binary tree whose leaf budgets sum to $1$. Right: arithmetic coding recursively subdividing $[0, 1)$ to dodge per-symbol integer rounding.
:::

## 05. Huffman, Arithmetic Coding, and Modern rANS {#coders}

| Coder | Expected Bits / Symbol | Core Mechanism | Modern Role |
| --- | --- | --- | --- |
| Shannon | $H \le L < H + 1$ | $\ell_i = \lceil -\log_2 p_i \rceil$ | Theoretical yardstick |
| Huffman | Best integer prefix | Greedy merge of rarest pair | Fast static symbol tables |
| Shannon–Fano–Elias | $H \le L < H + 2$ | Midpoint of CDF $F(x)$ | Conceptual bridge to intervals |
| Arithmetic Coding | $\le H(X^n) + 2$ total | Recursive split of $[0, 1)$ | Pairs naturally with adaptive LLMs |
| **rANS (ANS)** | Matches arithmetic limit | Single integer state (LIFO stack) | **Engine inside zstd, JPEG XL & Bits-Back** |
caption: Comparison of lossless entropy coders. Adaptive probabilities $q(x_t \mid x_{<t})$ favor arithmetic coding and rANS.

In arithmetic coding, the final interval width equals the joint probability $p(x^n)$. Picking a binary fraction inside it takes at most $\lceil -\log_2 p(x^n) \rceil + 1$ bits, leaving at most two bits of spare change across the whole message.

**rANS** pulls off a mild sleight of hand: it achieves the same fractional precision inside a *single integer state* $x$. Given total frequency $M$, symbol frequency $f_s$, and cumulative frequency $c_s$:

$$ label="rANS Encode / Decode State Transitions"
\begin{aligned}
\text{Encode:}\quad & x' = \left\lfloor \frac{x}{f_s} \right\rfloor M + c_s + (x \bmod f_s) \\
\text{Decode:}\quad & r = x' \bmod M \;\text{identifies } s \text{ via } c_s \le r < c_s + f_s, \quad
x = f_s \left\lfloor \frac{x'}{M} \right\rfloor + (r - c_s)
\end{aligned}
$$
caption: Each encode scales $x$ by roughly $M/f_s \approx 1/p(s)$, tucking $-\log_2 p(s)$ bits inside one integer. Because decoding unwinds last-in, first-out (a stack), that quirk pays off handsomely in Bits-Back coding in Part 03.

Dropping a pretrained LLM straight into arithmetic coding (*Language Modeling Is Compression*, Delétang et al., 2024) turns it into a competitive lossless compressor even for raw images and audio. To keep the comparison fair, MDL reminds us to ask whether model weights belong in the archive as shared codebook overhead. In deployment, **rANS** also shrinks quantized weights and KV-cache tensors to ease memory bandwidth.

## 06. From Cross-Entropy to Real Compression {#conclusion}

Feed an adaptive order-$k$ Markov model or a byte-level LLM's predictions $q(x_t \mid x_{<t})$ into arithmetic coding or rANS, and the compressed file size in bits per byte tracks validation cross-entropy $\frac{1}{n}\sum_t -\log_2 q(x_t \mid x_{<t})$ to a couple of decimal places. Every drop in BPB is a measurable drop in archive size. In Part 03, we let go of the assumption that we know $p$, stepping into universal compression, CTW, BPE, Bits-Back, and MDL.
