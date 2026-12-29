---
id: it-05-channel-coding
slug: it-05-channel-coding
category: information-theory
seriesOrder: 5
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Shannon (1948) · Cover & Thomas (2006) Ch. 7 · Polyanskiy, Poor & Verdú (2010)"
authors: "Claude E. Shannon, Thomas M. Cover, Joy A. Thomas, Yury Polyanskiy, H. Vincent Poor, Sergio Verdú"
title: "Channel Coding — Capacity, Random Coding, Fano Converse & Separation"
subtitle: "Why tossing codewords at random beats noise up to capacity, and why feedback keeps DMC capacity unchanged."
summary: "If compression is half of Shannon's theory, sending signals reliably across noisy channels is the other half. We derive capacities for BSC, BEC, and AWGN channels, trace random-coding achievability through joint typicality, prove the converse via Fano's inequality, check why feedback preserves DMC capacity, state source–channel separation, and introduce finite-blocklength dispersion."
categoryLabel: "Information Theory"
tags:
  - entropy
  - coding
  - efficiency
  - divergence
buildsOn:
  - it-04-rate-distortion-ib
related:
  - model-merging
keywords:
  - channel capacity
  - Shannon second theorem
  - BSC
  - BEC
  - AWGN
  - joint typicality
  - random coding
  - Fano converse
  - feedback
  - source-channel separation
  - finite blocklength
  - dispersion
references:
  - "Shannon, C. E. | 1948 | A Mathematical Theory of Communication | Bell System Technical Journal"
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 7 | Wiley-Interscience"
  - "Polyanskiy, Y., Poor, H. V. & Verdú, S. | 2010 | Channel Coding Rate in the Finite Blocklength Regime | IEEE Trans. Information Theory"
---

## 01. Can We Beat Noise Without Driving Rate to Zero? {#problem}

Suppose a binary link flips each bit with probability $p = 0.1$. Repeating every bit 3, 5, or 100 times certainly pushes down the chance of a mistake, yet your effective rate $R = 1/100$ quietly shrinks toward zero.

In 1948, Shannon turned that intuition upside down. You do not have to sacrifice rate: there is a sharp ceiling $C$, the **channel capacity**, below which error probability drops toward zero simply by making the blocklength $n$ longer.

## 02. Channel Capacity and the Three Canonical Channels {#capacity}

For a discrete memoryless channel (DMC) $p(y \mid x)$, information capacity is the maximum mutual information achievable by tuning the input distribution:

$$ label="Information Channel Capacity"
C = \max_{p(x)} I(X; Y)
$$
caption: With the channel transition fixed, $I(X; Y)$ is concave in $p(x)$, so finding its peak is a well-behaved optimization problem.

| Channel | Mechanism | Capacity $C$ (bits/use) | Optimal Input $p^*(x)$ |
| --- | --- | --- | --- |
| **BSC($p$)** | Flip bit with prob. $p$ | $1 - h_2(p)$ | Uniform |
| **BEC($\alpha$)** | Erase to `?` with prob. $\alpha$ | $1 - \alpha$ | Uniform |
| **AWGN($P, N$)** | $Y = X + Z$, $\mathbb{E}[X^2]\le P$, $Z\sim\mathcal{N}(0,N)$ | $\frac{1}{2}\log_2(1 + P/N)$ | $\mathcal{N}(0, P)$ |
caption: Capacities for the three standard channel models.

- **BSC($p$)**: $H(Y \mid X) = h_2(p)$ does not depend on $p(x)$, so maximizing $H(Y)$ yields $C = 1 - h_2(p)$ at a uniform input.
- **BEC($\alpha$)**: When $Y = ?$, $X$ stays unknown ($H(X)$); otherwise $X$ is known ($0$). Hence $H(X\mid Y) = \alpha H(X)$ and $I(X; Y) = (1-\alpha)H(X) \le 1 - \alpha$.
- **AWGN($P, N$)**: By Gaussian MaxEnt (Part 04), $h(Y) \le \frac{1}{2}\log_2(2\pi e(P+N))$ minus $h(Z) = \frac{1}{2}\log_2(2\pi e N)$ gives $\frac{1}{2}\log_2(1 + P/N)$.

:::note Where These Channels Turn Up Inside ML Systems
All three models show up under different names across modern learning pipelines:

- **BSC (bit flips)**: crowd-sourced label noise and low-voltage memory or quantized-weight bit flips.
- **BEC (erasures)**: **Dropout** and **masked language modeling (BERT / MAE)** behave like erasure channels replacing fraction $\alpha$ of features or tokens with `[MASK]`, capping surviving information at $(1-\alpha)H(X)$.
- **AWGN (Gaussian noise)**: activation/weight quantization error, mini-batch **SGD gradient noise**, and **Gaussian differential privacy**, where signal-to-noise ratio $P/N$ sets the ceiling on transmitted information.
:::

:::diagram it-channel-coding-packing
Fig. 1 — Channel coding pipeline (top) and sphere-packing geometry inside the output typical set of volume $2^{nH(Y)}$ containing up to $2^{nI(X;Y)}$ nearly disjoint noise balls of volume $2^{nH(Y|X)}$ (bottom).
:::

## 03. Why Random Coding Works (Achievability) {#achievability}

Here sits one of Shannon's boldest, slightly cheeky moves. Instead of laboring over clever structured codes, draw $M = 2^{nR}$ codewords independently from $p(x^n) = \prod_i p(x_i)$, essentially by rolling dice. When $y^n$ arrives, the decoder looks for the unique index $m$ whose pair $(x^n(m), y^n)$ lands in the **jointly typical set** $A_\varepsilon^{(n)}(X, Y)$.

Three facts carry the proof:
1. The true pair $(X^n, Y^n)$ lands in $A_\varepsilon^{(n)}$ with probability approaching $1$.
2. The jointly typical set has size at most $2^{n(H(X, Y) + \varepsilon)}$.
3. Any *wrong*, independent codeword $\tilde{X}^n$ accidentally collides with $Y^n$ with vanishingly small probability:

$$ label="False Typicality Collision Probability"
\mathbb{P}\!\left((\tilde{X}^n, Y^n) \in A_\varepsilon^{(n)}\right)
= \sum_{(x^n, y^n) \in A_\varepsilon^{(n)}} p(x^n)\,p(y^n)
\le 2^{n(H(X,Y)+\varepsilon)} \cdot 2^{-n(H(X)-\varepsilon)} \cdot 2^{-n(H(Y)-\varepsilon)}
= 2^{-n(I(X;Y)-3\varepsilon)}
$$
caption: Taking a union bound over all $M - 1 = 2^{nR} - 1$ wrong codewords keeps total error below $\varepsilon + 2^{n(R - I(X;Y) + 3\varepsilon)}$.

Whenever $R < I(X; Y)$, the exponent stays negative and average error across random codebooks drops to $0$ as $n \to \infty$. If the average works, at least one good codebook must exist, even without pointing at it explicitly.

Intuitively, throwing darts blindfolded in a 10,000-dimensional room rarely lands anywhere near a previous dart. That same high-dimensional geometry, where random vectors sit nearly orthogonal and noise balls seldom overlap, shows up in **LLM embedding spaces**: with thousands of dimensions available, networks can pack far more features than dimensions through **superposition**, and random projections (Johnson–Lindenstrauss) preserve distances so reliably.

## 04. The Converse via Fano's Inequality {#converse}

Now flip the question. No matter how ingenious the encoder and decoder, can error vanish when $R > C$? Fano's inequality and the chain rule say no. For a uniform message $W \in \{1, \dots, 2^{nR}\}$ passing through $W \to X^n \to Y^n \to \hat{W}$:

$$ label="Converse Proof of Channel Coding Theorem"
\begin{aligned}
nR = H(W) &= I(W; \hat{W}) + H(W \mid \hat{W}) \\
&\le I(X^n; Y^n) + 1 + P_e^{(n)} nR \\
&\le \sum_{i=1}^{n} I(X_i; Y_i) + 1 + P_e^{(n)} nR
\le nC + 1 + P_e^{(n)} nR
\end{aligned}
$$
caption: Memorylessness gives $H(Y^n\mid X^n) = \sum_i H(Y_i\mid X_i)$ and conditioning reduces entropy ($H(Y^n) \le \sum_i H(Y_i)$), so $I(X^n; Y^n) \le nC$.

Dividing by $n$ gives $P_e^{(n)} \ge 1 - \frac{C}{R} - \frac{1}{nR}$. Above capacity, error is pinned above a positive floor no matter how long $n$ grows. The same logic protects representations: once heavy compression or differential privacy caps $I(X; Z)$, neither a linear probe nor an inversion model can faithfully reconstruct private attributes beyond that budget.

## 05. Feedback, Separation & Finite Blocklength {#extensions}

- **Feedback keeps DMC capacity flat**: Even if $X_i$ sees past outputs $Y^{i-1}$, memorylessness keeps $H(Y_i \mid Y^{i-1}, X^i, W) = H(Y_i \mid X_i)$, leaving every step of the converse intact ($C_{\mathrm{FB}} = C$). What feedback *does* buy is much simpler encoding and decoding.
- **Source–Channel Separation**: Compressing an ergodic source to $H(\mathcal{X})$ and then applying capacity-achieving channel coding is asymptotically optimal if and only if $H(\mathcal{X}) \le C$.
- **Finite Blocklength (where CLT returns)**: Polyanskiy, Poor, and Verdú (2010) measure the rate penalty when $n$ cannot go to infinity:

$$ label="Finite-Blocklength Normal Approximation"
R^*(n, \epsilon) = C - \sqrt{\frac{V}{n}}\,Q^{-1}(\epsilon) + \frac{\log_2 n}{2n} + O\!\left(\frac{1}{n}\right)
$$
caption: Channel dispersion $V = \mathrm{Var}(\log_2 \frac{p(Y\mid X)}{p(Y)})$ captures how wildly the information density fluctuates, and $Q^{-1}$ is the inverse Gaussian tail.

Both points offer clean intuition for LLM behavior. Just as feedback eases decoding without magically lifting channel capacity, **iterative self-correction and chain-of-thought** do not invent extra knowledge in a single pass; they break a hard decoding task into calmer, verifiable steps. And finite-blocklength dispersion explains why **short prompts and small evaluation suites** carry irreducible $\sim 1/\sqrt{n}$ score wobble.

## 06. Packing, Noise, and Looking Ahead {#conclusion}

Beyond cables and radios, channel coding frames how much signal survives quantization error, dropout, and noisy hidden layers inside neural networks. Part 06 closes the series by connecting statistics and large deviations (Sanov, Fisher as the Hessian of KL) to variational mutual-information bounds (DV and InfoNCE's $\ln K$ ceiling), MDL/Kolmogorov complexity, and scaling laws.
