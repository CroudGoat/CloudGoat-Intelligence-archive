---
id: it-01-foundations
slug: it-01-foundations
category: information-theory
seriesOrder: 1
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Shannon (1948) · Cover & Thomas (2006) Ch. 2"
authors: "Claude E. Shannon, Thomas M. Cover, Joy A. Thomas"
title: "Foundations of Information & Divergence — KL, Cross-Entropy, DPI, and Fano"
subtitle: "Turning surprise into arithmetic, then proving Gibbs' inequality, KL asymmetry, DPI, and Fano's floor."
summary: "Information theory starts with a hunch: rare events surprise us more than routine ones. From that hunch we define entropy, mutual information, KL divergence, and cross-entropy, prove KL non-negativity with Jensen's inequality, unpack forward vs. reverse KL (distillation and RLHF), prove DPI and Fano's inequality, and flag finite-sample plug-in bias."
categoryLabel: "Information Theory"
tags:
  - entropy
  - divergence
  - statistical-inference
  - efficiency
buildsOn:
  - it-00-roadmap
related:
  - attention-is-all-you-need
keywords:
  - entropy
  - self-information
  - mutual information
  - KL divergence
  - cross-entropy
  - BPB
  - data processing inequality
  - DPI
  - Fano inequality
  - proper scoring rule
  - Jensen inequality
  - tower property
  - sufficient statistic
  - plug-in bias
references:
  - "Shannon, C. E. | 1948 | A Mathematical Theory of Communication | Bell System Technical Journal"
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.), Ch. 2 | Wiley-Interscience"
  - "Gneiting, T. & Raftery, A. E. | 2007 | Strictly Proper Scoring Rules, Prediction, and Estimation | JASA"
  - "Paninski, L. | 2003 | Estimation of Entropy and Mutual Information | Neural Computation"
---

## 01. First, What Is Information? {#problem}

In everyday speech, "information" carries meaning, context, emotion, and usefulness. In 1948, Claude Shannon deliberately set meaning aside and asked a narrower, measurable question: **before learning what happened, how uncertain were you, and how unlikely was the outcome?**

To feel what **1 bit** means, count Yes/No questions:

- A fair coin flip narrows two equally likely outcomes down to one in a single question. Learning "heads" gives **1 bit**.
- Picking one item uniformly out of eight takes three halving questions ($8 \to 4 \to 2 \to 1$), so learning the answer gives **3 bits** ($\log_2 8 = 3$).
- With a rigged coin that lands heads 99% of the time, hearing "heads" barely updates anything you did not already expect. Hearing "tails" once in a hundred flips delivers a jolt.

By the same logic, hearing that it rained in August barely registers, while hearing that it snowed in July makes you check the window. **Smaller probability means larger surprise and more information.**

To turn that intuition into arithmetic, ask for a continuous function $I(p)$ over $p \in (0, 1]$ satisfying three modest wishes: certainty carries zero information ($I(1) = 0$), likelier events carry less information, and two independent events add cleanly ($I(p_A p_B) = I(p_A) + I(p_B)$). Up to a positive constant that selects your unit, only one continuous family works: the negative logarithm.

$$ label="Self-Information (Surprisal)"
I(x) = -\log p(x)
$$
caption: Base $2$ gives **bits** (how many binary questions an outcome resolves); base $e$ gives **nats** (convenient for calculus), converting via $\mathrm{bits} = \mathrm{nats} / \ln 2$.

Plugging in a few probabilities helps calibrate the scale:

| Probability $p(x)$ | Intuition | Self-Information (bits) | Self-Information (nats) |
| --- | --- | --- | --- |
| $1$ | Already certain | $0$ | $0$ |
| $1/2$ | One fair coin flip | $1$ | $0.693$ |
| $1/4$ | Two fair flips / card suit | $2$ | $1.386$ |
| $1/8$ | One of eight equal choices | $3$ | $2.079$ |
| $1/100$ | A one-in-a-hundred outcome | $6.644$ | $4.605$ |
| $1/1000$ | A one-in-a-thousand outcome | $9.966$ | $6.908$ |
caption: Halving the probability adds 1 bit; even a one-in-a-thousand event carries slightly under 10 bits.

That connects immediately to language models. In autoregressive LLM pretraining, the per-token loss $-\ln q(x_t \mid x_{<t})$ is this **surprisal**. An unexpected fact or a sudden turn in code spikes the loss and pulls hard on the gradients, whereas `"of"` following `"the"` barely moves a muscle. **Perplexity** ($\mathrm{PPL} = e^{H_{\mathrm{nats}}} = 2^{H_{\mathrm{bits}}}$) exponentiates average surprisal back into a rough branching factor: how many equally plausible words the model feels torn between.

## 02. Two Tools Behind Every Proof Here {#proposal}

### Tower Property of Conditional Expectation
Averaging over a finer variable $Y$ and then a coarser summary $Z$ collapses back to conditioning on $Z$ alone:

$$ label="Tower Property (Law of Iterated Expectations)"
\mathbb{E}\!\left[\mathbb{E}[X \mid Y]\right] = \mathbb{E}[X], \qquad
\mathbb{E}\!\left[\mathbb{E}[X \mid Y, Z] \mid Z\right] = \mathbb{E}[X \mid Z]
$$
caption: In the discrete case, this is just swapping the order of summation: $\sum_y p(y)\sum_x x\,p(x\mid y) = \sum_x x\,p(x)$.

### Convexity and Jensen's Inequality
Picture weighted marbles resting along the inside of a bowl (a convex function $f$ with $f'' \ge 0$). The floor directly beneath their center of mass, $f(\mathbb{E}[U])$, never sits higher than the weighted average of their heights, $\mathbb{E}[f(U)]$:

$$ label="Jensen's Inequality"
f(\mathbb{E}[U]) \le \mathbb{E}[f(U)]
$$
caption: When $f$ is strictly convex (like $-\ln u$), equality holds only if $U$ is constant almost surely.

## 03. Entropy, Chain Rule, and Mutual Information {#entropy-defs}

Taking $0\log 0 = 0$ by continuity, Shannon entropy is the average surprise of a discrete random variable $X \in \mathcal{X}$:

$$ label="Entropy, Joint Entropy, and Conditional Entropy"
\begin{aligned}
H(X) &= -\sum_{x \in \mathcal{X}} p(x) \log_2 p(x) = \mathbb{E}_{p}[-\log_2 p(X)] \\
H(X, Y) &= -\sum_{x, y} p(x, y) \log_2 p(x, y) \\
H(Y \mid X) &= \sum_{x} p(x) H(Y \mid X=x) = -\sum_{x, y} p(x, y) \log_2 p(y \mid x)
\end{aligned}
$$
caption: $H(Y \mid X)$ is the uncertainty left in $Y$ after you have seen $X$. For binary entropy $h_2(p)$, $h_2'(p)=\ln\frac{1-p}{p}$ and $h_2''(p) < 0$, confirming a unique peak of $1$ bit at a fair coin ($p = 1/2$).

Taking the log-expectation of the product rule $p(x_1,\dots,x_n) = \prod_i p(x_i \mid x_{<i})$ yields the chain rule:

$$ label="Chain Rule for Entropy"
H(X_1, \dots, X_n) = \sum_{i=1}^{n} H(X_i \mid X_1, \dots, X_{i-1})
$$
caption: Autoregressive language models factor sequence log-likelihood the same way, which is why past keys and values can stay cached.

During generation, **temperature scaling** $p_T(i) \propto e^{z_i/T}$ slides the entropy $H(p_T)$ between deterministic greedy decoding ($T \to 0$) and flat noise ($T \to \infty$). **Nucleus (top-$p$) sampling** acts like a local entropy throttle, shrinking to a couple of words when context is tight and opening up when the sentence invites improvisation.

Mutual information measures how much observing $Y$ trims our uncertainty about $X$:

$$ label="Mutual Information"
I(X; Y) = H(X) - H(X \mid Y) = H(Y) - H(Y \mid X) = \sum_{x, y} p(x, y) \log_2 \frac{p(x, y)}{p(x)p(y)}
$$
caption: It is always symmetric ($I(X;Y) = I(Y;X)$) and equals the KL divergence between the joint distribution $p(x,y)$ and the pretend-independent product $p(x)p(y)$.

:::diagram it-entropy-venn-dpi
Fig. 1 — Left: information diagram linking $H(X)$, $H(Y)$, conditional entropies, and mutual information. Top right: Markov chain DPI. Bottom right: mass-covering forward KL vs. mode-seeking reverse KL.
:::

## 04. KL Non-Negativity, Cross-Entropy, BPB, and Asymmetry {#kl-and-ce}

For two distributions $p, q$ on $\mathcal{X}$, the Kullback-Leibler divergence is:

$$ label="KL Divergence (Gibbs' Inequality)"
D_{\mathrm{KL}}(p \parallel q) = \sum_{x \in \mathcal{X}} p(x) \ln \frac{p(x)}{q(x)} \ge 0
$$
caption: If $p(x) > 0$ anywhere that $q(x) = 0$, the divergence hits $+\infty$. Equality holds only when $p = q$ everywhere.

### Proof via Jensen's Inequality
Let $A = \{x : p(x) > 0\}$. Because $-\ln u$ is strictly convex for $u > 0$, setting $U = q(X)/p(X)$ under $X \sim p$ finishes the proof in two lines:

$$ label="Proof of KL Non-Negativity"
\begin{aligned}
D_{\mathrm{KL}}(p \parallel q)
&= \sum_{x \in A} p(x)\left(-\ln \frac{q(x)}{p(x)}\right) \\
&\ge -\ln\!\left(\sum_{x \in A} p(x)\frac{q(x)}{p(x)}\right)
= -\ln\!\left(\sum_{x \in A} q(x)\right)
\ge -\ln 1 = 0
\end{aligned}
$$
caption: Strict convexity forces $q(x)/p(x) = c$ on $A$; the second inequality forces $\sum_{x \in A} q(x) = 1$, hence $c = 1$ and $p = q$.

Four useful corollaries drop straight out: $I(X;Y) \ge 0$ (zero iff independent), conditioning never increases entropy ($H(X\mid Y) \le H(X)$), the uniform distribution maximizes entropy ($H(p) \le \log_2 |\mathcal{X}|$), and $H(p)$ is concave in $p$ (mixing two distributions introduces a hidden coin flip $\Lambda$, and $I(X;\Lambda) = H(X) - H(X\mid \Lambda) \ge 0$).

### Cross-Entropy, Proper Scoring Rules, and BPB

$$ label="Cross-Entropy Decomposition and BPB"
H(p, q) = -\sum_x p(x) \ln q(x) = H(p) + D_{\mathrm{KL}}(p \parallel q), \qquad
\mathrm{BPB} = \frac{\mathrm{CE}_{\mathrm{nats/byte}}}{\ln 2}
$$
caption: Because $D_{\mathrm{KL}}(p \parallel q) \ge 0$ with equality only at $q = p$, negative log-likelihood is a strictly proper scoring rule: reporting honest probabilities uniquely minimizes expected loss.

Numbers help ground BPB. A gap of **0.448 BPB** sounds modest on a leaderboard, yet it means the weaker model assigns, on geometric average, only $2^{-0.448} \approx 0.733\times$ as much probability to the true next byte. Multiply that across ten bytes and you are already staring at a $22\times$ likelihood gap.

### Forward vs. Reverse KL (Same Letters, Different Temperaments)
At first glance swapping $p$ and $q$ looks cosmetic. In optimization, they behave like different personalities:
- **Forward KL $D_{\mathrm{KL}}(p \parallel q)$ (mass-covering)**: Assigning $q(x)=0$ where $p(x)>0$ triggers an infinite penalty, so MLE and teacher-forcing distillation stretch $q$ to cover every mode of $p$.
- **Reverse KL $D_{\mathrm{KL}}(q \parallel p)$ (mode-seeking)**: Regions where $q(x)=0$ cost nothing, so a capacity-limited $q$ hugs one high-density peak. That is the temperament behind variational inference, **RLHF/PPO KL penalties** $\beta D_{\mathrm{KL}}(\pi_\theta \parallel \pi_{\mathrm{ref}})$, and on-policy distillation.

:::note Label smoothing as an entropy floor
Mixing a zero-entropy one-hot target with a uniform distribution, $(1-\alpha)\mathbf{1}_y + \alpha u$, stops cross-entropy from driving logits toward $\pm\infty$ and curbs overconfidence.
:::

## 05. Data Processing Inequality and Fano's Inequality {#dpi-fano}

If $X \to Y \to Z$ forms a Markov chain ($Z \perp X \mid Y$), no clever post-processing of $Y$ can manufacture fresh information about $X$:

$$ label="Data Processing Inequality (Proof)"
\begin{aligned}
I(X; Y, Z) &= I(X; Y) + \underbrace{I(X; Z \mid Y)}_{=\,0} = I(X; Y) \\
I(X; Y, Z) &= I(X; Z) + \underbrace{I(X; Y \mid Z)}_{\ge\,0} \ge I(X; Z)
\end{aligned}
\quad\Longrightarrow\quad I(X; Z) \le I(X; Y)
$$
caption: Two ways of reading the same chain rule. Equality holds iff $I(X; Y \mid Z) = 0$, meaning $Z$ is a sufficient statistic of $Y$ for $X$.

Now flip the question around. Let $\hat{X} = g(Y)$ guess $X \in \mathcal{X}$ with error probability $P_e = \mathbb{P}(\hat{X} \neq X)$, and define the indicator $E = \mathbf{1}\{\hat{X} \neq X\}$. Expanding $H(E, X \mid \hat{X})$ twice gives Fano's inequality:

$$ label="Fano's Inequality (Proof & Statement)"
\begin{aligned}
H(X \mid Y) \le H(X \mid \hat{X}) &= H(E, X \mid \hat{X}) = H(E \mid \hat{X}) + H(X \mid E, \hat{X}) \\
&\le h_2(P_e) + P_e \log_2(|\mathcal{X}| - 1)
\end{aligned}
$$
caption: When $E=0$, $X$ is known with zero entropy; when $E=1$, at most $|\mathcal{X}|-1$ candidates remain.

Both inequalities deliver a blunt reality check for ML. By **DPI**, any signal lost during pooling, token merging, quantization, or context truncation stays gone no matter how many MLP or attention layers follow. By **Fano**, whenever a prompt $Y$ leaves genuine ambiguity about the answer $X$ ($H(X\mid Y) > 0$), scaling parameter counts cannot drive error probability all the way to zero.

## 06. Finite-Sample Trap: Plug-In Entropy Bias {#plugin-bias}

Given $n$ i.i.d. draws forming empirical frequencies $\hat{p}_n$, concavity of $H$ plus Jensen's inequality guarantees that plug-in estimates systematically undershoot the truth:

$$ label="Miller–Madow Plug-In Bias"
\mathbb{E}[H(\hat{p}_n)] \le H(\mathbb{E}[\hat{p}_n]) = H(p), \qquad
\mathbb{E}[H(\hat{p}_n)] \approx H(p) - \frac{K - 1}{2n \ln 2}
$$
caption: Whenever effective support size $K$ rivals sample count $n$, naive entropy looks deceptively low. That is the same finite-sample trap behind unsmoothed $n$-gram overfitting, sparse MoE routing histograms, and inflated MI estimates in high-dimensional hidden states.

## 07. Applications to ML & Representation Learning {#conclusion}

The vocabulary built here carries cleanly into modern systems:
- **BPB gaps** translate loss tables into multiplicative odds ($2^{-\Delta\mathrm{BPB}}$ per byte).
- **DPI** separates what a bottleneck drops from what downstream layers can ever rescue.
- **KL direction** explains why teacher-forcing spreads out while RLHF penalties hug the reference policy.

In Part 02, we prove why $H(X)$ is not merely a tidy formula, but the hard floor of lossless compression, through the AEP, Kraft's inequality, arithmetic coding, and modern rANS.
