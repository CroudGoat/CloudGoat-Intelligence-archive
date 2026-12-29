---
id: it-04-rate-distortion-ib
slug: it-04-rate-distortion-ib
category: information-theory
seriesOrder: 4
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Cover & Thomas (2006) Ch. 8–10 · Tishby et al. (1999) · Alemi et al. (2017)"
authors: "Claude E. Shannon, Thomas M. Cover, Suguru Arimoto, Richard E. Blahut, Naftali Tishby, Alexander A. Alemi"
title: "Continuous Entropy, Rate-Distortion & Information Bottleneck"
subtitle: "From deciding what to throw away to water-filling, the R(D) frontier, and variational bottlenecks."
summary: "Signal compression, quantization, and neural representations are all lossy: they discard irrelevant detail while keeping capacity bounded. Starting from the discretization limit and the quirks of differential entropy, we prove Gaussian maximum entropy, water-filling, convexity of R(D), Blahut–Arimoto alternating minimization, the Information Bottleneck (and Deep VIB), and a shared rate-distortion plane for chunking and representation learning."
categoryLabel: "Information Theory"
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
  - differential entropy
  - Gaussian
  - maximum entropy
  - water-filling
  - quantization
  - rate-distortion
  - R(D)
  - Blahut-Arimoto
  - information bottleneck
  - VIB
  - lossy representation
  - dynamic chunking
  - KKT
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 8–10 | Wiley-Interscience"
  - "Tishby, N., Pereira, F. C. & Bialek, W. | 1999 | The Information Bottleneck Method | Allerton Conference"
  - "Alemi, A. A., Fischer, I., Dillon, J. V. & Murphy, K. | 2017 | Deep Variational Information Bottleneck | ICLR"
  - "Blahut, R. E. | 1972 | Computation of Channel Capacity and Rate-Distortion Functions | IEEE Trans. Information Theory"
---

## 01. Why Is Lossless Compression Only Half the Story? {#problem}

Audio codecs, quantized weights, and hidden states inside a language model do not try to remember every raw input bit forever. They squeeze high-dimensional inputs into a tighter budget of bits, dimensions, or tokens (**rate $R$**) while keeping reconstruction error or future prediction loss (**distortion $D$**) as small as possible.

Without math for what can safely be dropped and what must be kept, comparing quantization bitwidths, latent sizes, or chunking schemes falls back on guesswork. **Rate-distortion theory** and the **Information Bottleneck** give that art of throwing things away a quantitative boundary.

## 02. Differential Entropy Quirks and Gaussian MaxEnt {#diff-entropy}

Discretize a continuous variable $X$ (density $f$) into bins of width $\Delta$, producing $X^\Delta$ with $\mathrm{P}(X^\Delta = x_i) \approx f(x_i)\Delta$. The discrete entropy splits cleanly into two pieces:

$$ label="Discretization Limit"
H(X^\Delta) \approx \underbrace{-\int f(x)\log_2 f(x)\,dx}_{h(X)} + \log_2 \frac{1}{\Delta}
$$
caption: As $\Delta \to 0$, the offset $\log_2(1/\Delta)$ diverges. Differential entropy $h(X)$ is therefore a relative quantity: it can go negative, and rescaling units shifts it by $h(aX) = h(X) + \log_2|a|$.

That behavior catches almost everyone off guard the first time. Switching someone's height from meters to millimeters should not magically hand you ten extra bits of information about them. The world stayed the same; only the ruler grew finer.

:::note Mutual Information Stays Safe in Continuous Space
In $I(X; Y) = h(X) - h(X \mid Y)$, both the diverging $\log_2(1/\Delta)$ offset and any unit-scaling shift $\log_2|a|$ cancel out. Mutual information and KL divergence remain non-negative and coordinate-free even for continuous variables.
:::

### Gaussian Maximum Entropy in One Line

Among all densities $f$ with variance $\mathbb{E}_f[X^2] \le \sigma^2$, the Gaussian $g(x) = \frac{1}{\sqrt{2\pi\sigma^2}} e^{-x^2/(2\sigma^2)}$ maximizes differential entropy. Comparing $f$ against $g$ with KL non-negativity avoids Lagrange multipliers altogether:

$$ label="Gaussian Maximum Entropy Proof"
0 \le D_{\mathrm{KL}}(f \parallel g) = \int f(x)\ln\frac{f(x)}{g(x)}\,dx = -h_{\mathrm{nats}}(f) + \frac{1}{2}\ln(2\pi\sigma^2) + \frac{\mathbb{E}_f[X^2]}{2\sigma^2} \le -h_{\mathrm{nats}}(f) + \frac{1}{2}\ln(2\pi e \sigma^2)
$$
caption: Thus $h_{\mathrm{nats}}(X) \le \frac{1}{2}\ln(2\pi e \sigma^2)$ (or $\frac{1}{2}\log_2(2\pi e \sigma^2)$ bits), with equality only when $f = g$. In multiple dimensions with covariance $\Sigma = Q\Lambda Q^\top$, this extends to $h_{\mathrm{nats}}(X) \le \frac{1}{2}\ln\bigl((2\pi e)^d \det\Sigma\bigr)$.

Both properties show up naturally in generative modeling. **Normalizing flows** must track the Jacobian term $\ln|\det J|$ precisely because changing coordinates stretches or shrinks continuous entropy by $\ln|\det A|$. And **diffusion models (DDPM)** add Gaussian noise until data dissolves into an isotropic Gaussian, the highest-entropy (most structure-erasing) endpoint allowed under a fixed variance budget.

## 03. Gaussian Mutual Information and Water-Filling {#water-filling}

For a signal $X \sim \mathcal{N}(0, P)$ corrupted by independent noise $Z \sim \mathcal{N}(0, N)$ so that $Y = X + Z$, the mutual information is $I(X; Y) = h(Y) - h(Z) = \frac{1}{2}\log_2(1 + P/N)$.

Now suppose we have $k$ parallel Gaussian components (or eigen-directions of a covariance matrix) with unequal noise variances $N_1, \dots, N_k$ and a shared power budget $\sum_{i=1}^k P_i = P_{\mathrm{tot}}$. Maximizing total mutual information subject to $P_i \ge 0$ gives the KKT **water-filling** solution:

$$ label="Water-Filling Solution"
\mathcal{L} = \sum_{i=1}^{k} \frac{1}{2}\ln\!\left(1 + \frac{P_i}{N_i}\right) - \lambda \sum_{i=1}^{k} P_i
\quad \Longrightarrow \quad
P_i^* = \max(0,\; \mu - N_i), \quad \mu = \frac{1}{2\lambda}
$$
caption: Setting the gradient $\frac{1}{2(N_i + P_i)} - \lambda = 0$ levels out $N_i + P_i = \mu$. Any component whose noise floor sits above the waterline $\mu$ receives zero power and zero bits.

Picture pouring water into an uneven ice-cube tray. Water fills the deepest wells (the quietest channels) first and settles at one common surface height $\mu$; the shallowest slots above that line stay completely dry. Rather than propping up the weakest channels, optimal allocation concentrates budget where signal can actually get through.

Compression in LLMs follows the same logic. **Mixed-precision quantization** leaves INT8 or FP16 on sensitive layers and outlier channels while cutting quieter ones down to INT4 or below. **LoRA and SVD truncation** spend rank budget on the largest singular values and drop the noisy tail underneath.

:::diagram it-rate-distortion-curve
Fig. 1 — Left: the convex rate-distortion curve $R(D)$ comparing representation schemes (`fixed-len`, `BPE`, `dynamic`). Right: Gaussian water-filling across unequal noise floors up to waterline $\mu$.
:::

## 04. Rate-Distortion $R(D)$ and Blahut–Arimoto {#rate-distortion}

Once you pick a distortion measure $d(x, \hat{x}) \ge 0$ and tolerate average distortion $\mathbb{E}[d(X, \hat{X})] \le D$, the lowest possible rate (bits/symbol) is the **information rate-distortion function**:

$$ label="Information Rate-Distortion Function"
R(D) = \min_{q(\hat{x} \mid x):\; \mathbb{E}[d(X, \hat{X})] \le D} I(X; \hat{X})
$$
caption: Because $I(X;\hat{X})$ is convex in $q(\hat{x}\mid x)$ and the distortion constraint is linear, $R(D)$ is monotonically non-increasing and convex, falling from $R(0) = H(X)$ down to $R(D_{\max}) = 0$.

For uniform quantization of step size $\Delta$, mean-squared error is $D = \Delta^2/12$, so each extra bit shrinks distortion by roughly a factor of four (**$6\,\mathrm{dB/bit}$**). For a Gaussian source under MSE, the curve takes the closed form $R(D) = \max\bigl(0, \frac{1}{2}\log_2(\sigma^2/D)\bigr)$.

### Alternating Minimization via Blahut–Arimoto

For general discrete sources, introducing a multiplier $\beta > 0$ turns $R(D)$ into an alternating minimization problem:

$$ label="Blahut–Arimoto Alternating Updates"
\begin{aligned}
\mathcal{F}(q, r) &= \sum_{x, \hat{x}} p(x) q(\hat{x} \mid x) \ln \frac{q(\hat{x} \mid x)}{r(\hat{x})} + \beta \sum_{x, \hat{x}} p(x) q(\hat{x} \mid x) d(x, \hat{x}) \\
\text{Step 1 (fix } q \text{):}\quad & r^{(t)}(\hat{x}) = \sum_x p(x) q^{(t)}(\hat{x} \mid x) \\
\text{Step 2 (fix } r \text{):}\quad & q^{(t+1)}(\hat{x} \mid x) = \frac{r^{(t)}(\hat{x})\,e^{-\beta d(x,\hat{x})}}{\sum_{\hat{x}'} r^{(t)}(\hat{x}')\,e^{-\beta d(x,\hat{x}')}}
\end{aligned}
$$
caption: Step 1 zeros out $D_{\mathrm{KL}}(p(\hat{x}) \parallel r(\hat{x}))$; Step 2 yields the optimal Gibbs encoder for a fixed marginal $r$. Both steps lower the objective, and convexity guarantees convergence to the global optimum.

If this rhythm feels familiar from machine learning, it should: **EM and $k$-means** share the same two-step skeleton. Neural audio and image codecs (**SoundStream, EnCodec**, learned image compression) train with $\mathcal{L} = R + \lambda D$ to balance bitrate against reconstruction or perceptual error, and **LLM KV-cache compression** compares methods on the same curve: memory footprint ($R$) versus next-token degradation ($\Delta\mathrm{BPB}$).

## 05. Information Bottleneck and Deep VIB {#information-bottleneck}

Classical rate-distortion asks how faithfully a code can echo the original input $X$. In prediction and language modeling, we rarely care about echoing the past; we want a compressed state $Z$ that remembers what helps predict the future $Y$. That is Tishby's **Information Bottleneck (IB)**.

Think of packing a weekend suitcase instead of shipping your whole closet. You want the bag light (small $I(X; Z)$), yet packed with what the trip actually calls for (high $I(Z; Y)$).

$$ label="Information Bottleneck Objective"
\min_{p(z\mid x)} \; I(X; Z) - \beta\, I(Z; Y)
$$
caption: Sweeping $\beta$ traces the optimal trade-off between squeezing out irrelevant details from $X$ and keeping predictive signal for $Y$.

Because high-dimensional mutual information is hard to compute head-on, Alemi et al.'s **Deep Variational Information Bottleneck (VIB)** replaces both terms with tractable variational bounds:

- **Prediction lower bound**: $I(Z; Y) = H(Y) - H(Y \mid Z) \ge H(Y) + \mathbb{E}_{p(x,y)p(z\mid x)}[\ln q_\phi(y \mid z)]$ using $D_{\mathrm{KL}}(p(y\mid z) \parallel q_\phi(y\mid z)) \ge 0$.
- **Compression upper bound**: $I(X; Z) = \mathbb{E}_x[D_{\mathrm{KL}}(p(z\mid x) \parallel p(z))] \le \mathbb{E}_x[D_{\mathrm{KL}}(p_\theta(z\mid x) \parallel r(z))]$ using $D_{\mathrm{KL}}(p(z) \parallel r(z)) \ge 0$.

$$ label="Deep Variational Information Bottleneck Loss"
\mathcal{L}_{\mathrm{VIB}} = \mathbb{E}_{x,y}\mathbb{E}_{z \sim p_\theta(z\mid x)}[-\ln q_\phi(y \mid z)] + \lambda\,\mathbb{E}_x[D_{\mathrm{KL}}(p_\theta(z\mid x) \parallel r(z))]
$$
caption: With $\lambda = 1/\beta$, the formula looks almost identical to a $\beta$-VAE, except the decoder predicts the *future* $Y$ instead of reconstructing the *input* $X$. In vision, lighting and background noise drop away while class identity stays; in LLMs, surface phrasing compresses into predictive meaning. Even familiar regularizers like **dropout and weight decay** act as quiet bottlenecks capping $I(X; Z)$.

## 06. Rate-Distortion Frontier for Lossy Representation & Chunking {#conclusion}

Plotting **representation rate** (bits/symbol, latent bitrate, or chunks/tokens per byte) on the horizontal axis against **distortion** (reconstruction MSE or future prediction $\Delta\mathrm{BPB}$) on the vertical axis puts codecs, `fixed-len`, `BPE`, and learned dynamic chunking on one fair plane:

$$ label="Lossy Representation Rate-Distortion Objective"
\mathcal{J}_{\mathrm{comp}}(\lambda) = \mathbb{E}[\Delta\mathrm{BPB}_{\text{future}}(Z_t)] + \lambda \cdot R_{\mathrm{comp}}(Z_t)
$$
caption: Along any vertical slice of equal rate $R$, schemes that sit lower save wasted capacity and focus state on denser moments. Whenever boundaries or side information must be sent externally, add $h_2(r)$ to the horizontal rate axis.

With compression, sequential prediction, and lossy representation in place, Part 05 turns to the other half of Shannon's paper: noisy channels, random-coding sphere packing, and Fano's converse.
