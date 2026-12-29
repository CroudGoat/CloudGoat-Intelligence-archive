---
id: it-06-stats-learning
slug: it-06-stats-learning
category: information-theory
seriesOrder: 6
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Cover & Thomas (2006) Ch. 11–12, 14 · Polyanskiy & Wu (2025) · Poole et al. (2019)"
authors: "Ivan Sanov, Ronald A. Fisher, Monroe D. Donsker, S. R. S. Varadhan, Aaron van den Oord, Ben Poole"
title: "Statistics, Large Deviations & Learning — Sanov, Fisher, DV & InfoNCE"
subtitle: "From KL curvature to InfoNCE's log K ceiling, scaling laws, and testable ML hypotheses."
summary: "This closing monograph connects information theory to modern statistics and representation learning: the method of types and Sanov's theorem, Chernoff–Stein, Fisher information as the Hessian of KL, proofs of Donsker–Varadhan and InfoNCE's log K ceiling, f-divergences and Strong DPI, PAC-Bayes and MI generalization bounds, Kolmogorov complexity, scaling laws as entropy-rate estimation, and practical hypotheses for ML research."
categoryLabel: "Information Theory"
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
  - Sanov theorem
  - method of types
  - Chernoff-Stein
  - Fisher information
  - Cramer-Rao
  - Hessian
  - exponential family
  - Donsker-Varadhan
  - InfoNCE
  - CPC
  - f-divergence
  - SDPI
  - PAC-Bayes
  - Kolmogorov complexity
  - Solomonoff induction
  - scaling laws
  - representation learning
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 11–12, 14 | Wiley-Interscience"
  - "Polyanskiy, Y. & Wu, Y. | 2025 | Information Theory: From Coding to Learning | Cambridge University Press"
  - "van den Oord, A., Li, Y. & Vinyals, O. | 2018 | Representation Learning with Contrastive Predictive Coding | arXiv:1807.03748"
  - "Poole, B., Ozair, S., van den Oord, A., Alemi, A. A. & Tucker, G. | 2019 | On Variational Bounds of Mutual Information | ICML"
  - "Grünwald, P. D. | 2007 | The Minimum Description Length Principle | MIT Press"
---

## 01. Where Does Information Theory Meet Statistical Learning? {#problem}

So far we have climbed through Shannon's pillars: entropy, lossless coding, rate-distortion, and channel capacity. Yet modern machine learning leans on a slightly different set of questions:

- How fast does a finite sample wander away from the true distribution?
- How sharply does a model's output shift when you nudge its weights?
- How can you measure mutual information $I(Z; Y)$ between high-dimensional representations without density ratios?
- How do regularization, auxiliary objectives, and scaling laws look when written in bits?

Even though those questions live in different textbooks, they keep looping back to the same quartet: KL divergence, variational bounds, large deviations, and MDL.

## 02. Method of Types, Sanov's Theorem & Chernoff–Stein {#sanov}

Draw $n$ i.i.d. samples $x^n$ from a finite alphabet $\mathcal{X}$ of size $m$, and call the empirical frequency $P_{x^n}(a) = n_a / n$ its **type**. Even though there are $m^n$ possible sequences, the number of distinct types grows only polynomially: at most $(n+1)^m$.

Under true distribution $Q$, every sequence of type $P$ has probability $Q^n(x^n) = 2^{-n(H(P) + D_{\mathrm{KL}}(P \parallel Q))}$, while the size of the type class $|T(P)|$ sits between $\frac{1}{(n+1)^m}2^{nH(P)}$ and $2^{nH(P)}$. The $H(P)$ cancels out, yielding **Sanov's theorem**:

$$ label="Sanov's Theorem"
\mathbb{P}_{Q^n}(P_{X^n} \in E) \le (n+1)^{|\mathcal{X}|}\, 2^{-n D_{\mathrm{KL}}(P^* \parallel Q)}, \qquad
P^* = \arg\min_{P \in E} D_{\mathrm{KL}}(P \parallel Q)
$$
caption: When a rare event $E$ does happen, it almost always takes the least unlikely detour, sitting right near the KL-closest distribution $P^* \in E$.

That same exponent governs binary hypothesis testing (**Chernoff–Stein lemma**): keeping false rejections of $P$ below $\alpha$, the best possible miss rate for alternative $Q$ decays at exponential rate $D_{\mathrm{KL}}(P \parallel Q)$. In ML, this sets the statistical floor for **OOD detection**, **membership inference**, and **LLM watermarking** as the number of observed tokens $n$ grows.

## 03. Fisher Information as the Hessian of KL {#fisher}

Take a smooth parametric model $p_\theta(x)$ and nudge its parameters by a small $\Delta$. Expanding $D_{\mathrm{KL}}(p_\theta \parallel p_{\theta+\Delta})$ to second order around $\Delta = 0$:

$$ label="Second-Order KL Expansion"
D_{\mathrm{KL}}(p_\theta \parallel p_{\theta+\Delta}) = \underbrace{D_{\mathrm{KL}}(p_\theta \parallel p_\theta)}_{0} + \Delta^\top \underbrace{\nabla_{\theta'} D_{\mathrm{KL}}}_{0} + \frac{1}{2}\Delta^\top \underbrace{\nabla_{\theta'}^2 D_{\mathrm{KL}}}_{F(\theta)} \Delta + O(\|\Delta\|^3)
$$
caption: The first derivative vanishes because $\mathbb{E}_{p_\theta}[-\nabla_\theta \ln p_\theta] = -\nabla_\theta \sum_x p_\theta(x) = 0$. The second derivative lands on the **Fisher information matrix**:

$$ label="Fisher Information and Cramér–Rao Bound"
F(\theta) = \mathbb{E}_{p_\theta}\!\left[\nabla_\theta \ln p_\theta\,\nabla_\theta \ln p_\theta^\top\right] = -\mathbb{E}_{p_\theta}\!\left[\nabla_\theta^2 \ln p_\theta\right], \qquad
\mathrm{Var}(\hat{\theta}) \ge \frac{1}{n F(\theta)}
$$
caption: Imagine walking blindfolded across terrain. Inside a narrow canyon (large $F(\theta)$), one step changes the slope noticeably, pinning down your position. On a wide plateau (small $F(\theta)$), many steps feel alike, raising estimation variance.

That local curvature turns up across optimization and model compression:
- **Natural gradient & Adam**: Instead of capping step size in Euclidean weight space ($\|\Delta\|^2$), natural gradient bounds movement in distribution space ($\tilde{g} = F^{-1}g$). **Adam's** second-moment scaling behaves like a diagonal empirical-Fisher approximation.
- **EWC continual learning**: Protecting earlier tasks via $\frac{\lambda}{2}\sum_i F_i(\theta_i - \theta_i^*)^2$ adds a quadratic KL tether weighted by diagonal Fisher curvature.
- **Pruning, quantization & merging**: **OBD / GPTQ** sensitivity scores and **Fisher-weighted model merging** both judge weight perturbations by how sharply they tilt the output distribution.

Under linear expectation constraints $\mathbb{E}_p[\phi_k(X)] = \mu_k$, maximum entropy produces **exponential families** $p_\theta(x) = \exp(\theta^\top\phi(x) - A(\theta))$, where the gradient of the log-partition function $A(\theta)$ gives the mean and its Hessian recovers $F(\theta)$.

## 04. Donsker–Varadhan & InfoNCE's $\log K$ Ceiling {#variational-bounds}

Estimating $D_{\mathrm{KL}}(p \parallel q)$ in high dimensions without explicit density ratios becomes tractable once rewritten as an optimization over a neural scorer $T(x)$. Define the Gibbs-tilted distribution $g_T(x) = q(x)e^{T(x)} / Z$ with $Z = \mathbb{E}_q[e^T]$:

$$ label="Donsker–Varadhan Variational Representation (Proof)"
D_{\mathrm{KL}}(p \parallel q) - \bigl(\mathbb{E}_p[T] - \ln \mathbb{E}_q[e^T]\bigr) = \mathbb{E}_p\!\left[\ln\frac{p(X)}{q(X)e^{T(X)}/Z}\right] = D_{\mathrm{KL}}(p \parallel g_T) \ge 0
$$
caption: Taking the supremum over $T$ hits equality when $p = g_T$, i.e., $T^*(x) = \ln(p(x)/q(x)) + c$.

Contrastive learning's **InfoNCE** loss, matching 1 positive pair against $K-1$ negatives, yields a related mutual-information lower bound (Poole et al., 2019):

$$ label="InfoNCE Lower Bound and Ceiling"
I(X; Y) \ge I_{\mathrm{NCE}}(X; Y) \triangleq \ln K - \mathcal{L}_{\mathrm{NCE}} \le \ln K
$$
caption: Because $\mathcal{L}_{\mathrm{NCE}} \ge 0$, the estimate can never pass $\ln K$. Think of a multiple-choice quiz with 64 options: even a flawless test-taker cannot distinguish more than $\log_2 64 = 6$ bits ($\ln 64 \approx 4.16$ nats) per question.

That single ceiling clarifies why **CLIP, SimCLR, CPC, and dense retrievers (DPR / RAG)** chase huge negative batches ($K = 32{,}768 \Rightarrow 10.4$ nats), memory banks, and hard negative mining: richer cross-modal alignments simply exceed what a small batch can resolve. It also rhymes conceptually with **DPO**, which learns a contrastive log-ratio $\ln(\pi/\pi_{\mathrm{ref}})$ between preferred and rejected responses without fitting a separate reward model.

:::diagram it-variational-bounds
Fig. 1 — Left: DV variational bound and InfoNCE saturating at the $\ln K$ ceiling. Right: Fisher information as second-order KL curvature around $\Delta = 0$.
:::

## 05. $f$-Divergences, SDPI, Generalization, MDL & Scaling Laws {#synthesis}

- **$f$-Divergences & Strong DPI**: Writing $D_f(p\parallel q) = \mathbb{E}_q[f(p/q)]$ brings KL ($u\ln u$), total variation ($\frac{1}{2}|u-1|$), $\chi^2$ ($(u-1)^2$), and **GAN / $f$-GAN** objectives under one roof. Passing through noisy layers contracts information by $\eta_W < 1$ ($I(X;Z) \le \eta_W I(X;Y)$), helping explain oversmoothing in deep MLPs and GNNs and why **residual connections** serve as clear highways for signal.
- **MI Generalization & PAC-Bayes**: Generalization gap scales as $\sqrt{2\sigma^2 I(S;W)/n}$, casting overfitting as memorizing too much about training set $S$. Even **grokking**, where test accuracy jumps long after memorization as weight norms shrink, reads naturally as delayed compression of sample-specific noise.
- **Kolmogorov Complexity & Solomonoff Induction**: Shortest program length $K(x)$ marks the idealized universal code; MDL makes it practical, and the Solomonoff prior $M(x) = \sum_{p:U(p)=x*} 2^{-|p|}$ embodies a theoretical optimal predictor favoring simple rules. When LLM pretraining discovers compact generalizations rather than rote lookup tables, that Occam bias is quietly at work.
- **Scaling Laws as Entropy-Rate Estimation**: Empirical curves $L(N,D) = H_{\text{true}} + A N^{-\alpha} + B D^{-\beta}$ (like Chinchilla compute-optimal scaling) decompose loss into the irreducible entropy rate of language, finite-capacity approximation error, and finite-data redundancy. Balancing $N$ and $D$ under fixed compute $C \propto ND$ falls straight out of a Lagrange multiplier.

## 06. Translating Theory into Testable ML Hypotheses {#conclusion}

With Parts 00 through 06 in hand, common design choices turn into questions you can measure:

1. **Separate representation rate from transmission cost**: Compare schemes such as `fixed-len`, `BPE`, and learned dynamic chunking on a single rate-distortion plane (adding $h_2(r)$ whenever boundaries or side information are sent externally).
2. **Check KL direction and bottleneck pressure**: Confirm whether auxiliary or distillation losses push forward KL (covering diversity) or reverse KL (focusing on a mode), and verify that compression pressure $\lambda I(X;Z)$ does not starve $I(Z;Y)$.
3. **Diagnose collapse with curvature and MI bounds**: Track effective rank, Fisher curvature, and mutual-information proxies together, keeping InfoNCE's $\ln K$ ceiling firmly in view so healthy compression is not mistaken for collapse.

The real fun starts after closing the page: re-derive a proof on scratch paper, run a small toy experiment, and phrase your own modeling puzzles in bits. Use the completion toggles in Recent Updates to move through the series at your own pace.
