---
id: it-00-roadmap
slug: it-00-roadmap
category: information-theory
seriesOrder: 0
publishedAt: 2026-12-29
updatedAt: 2026-12-29
paperRef: "Cover & Thomas (2006) · MacKay (2003) · Polyanskiy & Wu (2025)"
authors: "Claude E. Shannon, Thomas M. Cover, Joy A. Thomas, David J. C. MacKay, Yury Polyanskiy, Yihong Wu"
title: "Information Theory Roadmap (Revised) — A 7-Part Map via Compression and LLMs"
subtitle: "A different route through Shannon theory: start with surprise, compression, and prediction instead of wireless links."
summary: "Opening a classic communications textbook at page one is a reliable way to run out of steam before ever reaching entropy coding, rate-distortion, or language models. This seven-part map rearranges Cover & Thomas, MacKay, and Polyanskiy & Wu into a proof-honest trail that walks from basic surprise to modern machine learning."
categoryLabel: "Information Theory"
tags:
  - entropy
  - coding
  - divergence
  - rate-distortion
  - statistical-inference
buildsOn: []
related:
  - h-net
  - attention-is-all-you-need
keywords:
  - information theory
  - roadmap
  - Shannon
  - Cover and Thomas
  - MacKay
  - Polyanskiy and Wu
  - representation learning
  - language models
  - BPB
  - rate-distortion
  - universal compression
references:
  - "Cover, T. M. & Thomas, J. A. | 2006 | Elements of Information Theory (2nd ed.) | Wiley-Interscience"
  - "MacKay, D. J. C. | 2003 | Information Theory, Inference, and Learning Algorithms | Cambridge University Press"
  - "Polyanskiy, Y. & Wu, Y. | 2025 | Information Theory: From Coding to Learning | Cambridge University Press"
  - "Shannon, C. E. | 1948 | A Mathematical Theory of Communication | Bell System Technical Journal"
---

## 01. Why Does Textbook Order Feel Like a Detour? {#problem}

Open most information theory textbooks and, almost before the ink dries on the definition of entropy, you are knee-deep in binary symmetric channels and noisy telephone lines. Error correction is half of Shannon's legacy and we will get there in full. Still, if what drew you in was **how data compression, sequential prediction, and language models fit under one roof**, wading through weeks of AWGN feedback before touching arithmetic coding or rate-distortion can feel like taking the scenic route through a parking lot.

Another quiet trap is trying to finish every prerequisite math course before reading a single theorem. In practice, Jensen's inequality sticks much better the afternoon you actually need it to prove $D_{\mathrm{KL}} \ge 0$ than it does on an isolated worksheet.

## 02. Four Adjustments This Map Makes {#proposal}

Keeping a practical 4:4:2 rhythm (read, derive, simulate) across seven self-contained notebooks, the series changes the usual sequence in four ways:

1. **Move Channel Coding behind Rate-Distortion**: Parts 01 through 04 walk straight from information measures and KL, to typical sets and entropy coding, to universal prediction and MDL, to continuous entropy and rate-distortion. Your momentum stays unbroken from bits-per-byte to representation bottlenecks.
2. **Pin references to Cover & Thomas (2nd ed.)**: Chapter numbers shifted between editions. Here Ch. 11 is Statistics, Ch. 12 Maximum Entropy, Ch. 13 Universal Source Coding, and Ch. 14 Kolmogorov Complexity.
3. **Add three modern bridges**: Part 01 dwells on **KL asymmetry and proper scoring rules**; Part 02 covers **ANS / rANS** (the engine inside zstd); Part 03 includes **Bits-Back coding**, which turns a VAE's ELBO into an actual file size.
4. **Separate transmission cost from compute allocation**: When evaluating variable-length or hierarchical representations, counting side-information bits sent to a decoder separately from internal adaptive compute keeps the accounting honest.

:::diagram it-roadmap-flow
Fig. 1 — Dependency map for the seven parts. Parts 01 to 04 trace the compression-and-representation path; Part 05 picks up channel coding; Part 06 ties in statistics, large deviations, and learning theory.
:::

## 03. Structure and Primary Source Mapping {#curriculum}

When you select the `Information Theory` tab in Recent Updates, these seven notebooks sort automatically in reading order (`Part 00` → `Part 06`), with local completion toggles stored in your browser.

| Part | Topic | Primary References (C&T 2nd ed.) | Where It Appears in LLMs & ML | Passing Milestone |
| --- | --- | --- | --- | --- |
| Part 00 | Revised Roadmap & Math Map | Overview & textbook alignment | Big-picture map | Clear sequence and prerequisite map |
| Part 01 | Foundations & Divergences | C&T Ch. 2 | Cross-entropy, PPL/BPB, distillation, RLHF KL | Closed-book proofs of KL ≥ 0, chain rule, DPI, Fano |
| Part 02 | AEP & Source Coding | C&T Ch. 3–5 + ANS/rANS | Typical sampling, LLM compression, entropy coding | Typical-set theorems, Kraft, arithmetic & rANS |
| Part 03 | Universal Prediction & MDL | C&T Ch. 13 + MacKay + Bits-Back | In-context learning, induction heads, BPE, VAEs | LZ/PPM/CTW mixture, BPE as MDL, Bits-Back |
| Part 04 | Continuous, Rate-Distortion & IB | C&T Ch. 8–10 + Alemi et al. | Mixed-precision quantization, LoRA rank, neural codecs, VIB | Diff. entropy, water-filling, $R(D)$, VIB |
| Part 05 | Channel Coding | C&T Ch. 7 + P&W (finite length) | Dropout/MLM, SGD/DP noise, embedding geometry | BSC/BEC/AWGN capacity, random coding, Fano |
| Part 06 | Statistics, Large Dev. & Learning | C&T Ch. 11–12, 14 + P&W | Natural grad, EWC, merging, CLIP/InfoNCE, scaling laws | Sanov, Hessian = Fisher, DV & $\ln K$ cap |
caption: Full 7-part progression aligned to primary references and concrete LLM/ML mechanisms.

:::note Role of Introductory Primer Series
A brief primer on Shannon's first and second theorems makes a nice warm-up if you want to preview typical sets and Kraft's inequality quickly. Because primers usually skip KL divergence, cross-entropy/BPB, chain rules, DPI, arithmetic coding, entropy rate, rate-distortion, and learning bounds, every proof here is built from scratch.
:::

## 04. Just-in-Time Prerequisite Mathematics {#prerequisites}

You do not need measure theory for these seven notebooks. Pick up each tool at the point where a proof asks for it:

| Mathematical Tool | First Needed | Direct Role in LLMs & ML |
| --- | --- | --- |
| Conditional probability & Bayes | Part 01 | Autoregressive prediction, posteriors, calibration |
| Expectation, variance & tower property | Part 01 | Mini-batch loss estimation, RL baselines |
| Logarithms & calculus | Part 01 | Softmax cross-entropy and gradient flow |
| Convexity & Jensen's inequality | Parts 01 & 04 | ELBO derivation, KL ≥ 0, $R(D)$ optimality |
| Weak Law of Large Numbers | Part 02 | Validation convergence, typical sampling |
| Markov chains | Part 02 | Diffusion forward processes, entropy rate |
| Lagrange multipliers | Parts 04 & 05 | RLHF KL constraints, bit allocation, MaxEnt |
| Eigenvalues & quadratic forms | Part 04 | PCA/whitening, LoRA low-rank structure |
| Taylor expansion & Hessian | Part 06 | Natural gradient, Adam curvature, merging & pruning |
| Central Limit Theorem | Parts 05 & 06 | Weight initialization scaling, finite-batch variance |
caption: Prerequisite mathematics mapped to both proof usage and modern ML/LLM mechanisms.

## 05. Study Cadence and Practical Integration {#study-method}

At 6 hours per week, a relaxed deep pass takes 9–12 months; at 10 hours per week, 6–8 months. Information theory is dangerously easy to nod along to, so try keeping a **4 : 4 : 2** balance:

$$ label="Recommended Active Study Ratio"
\text{Study Effort} = \underbrace{0.40}_{\text{Read \& trace proofs}} + \underbrace{0.40}_{\text{Close book \& derive}} + \underbrace{0.20}_{\text{Small simulations}}
$$
caption: Devoting 60% of your time to blank-paper derivations and small experiments turns definitions into instincts.

At the end of each notebook, jot down three short things: a closed-book skeleton of the core proofs, one tiny numerical check (plug-in entropy bias, arithmetic coder size vs. BPB, InfoNCE flattening at $\ln K$), and a page connecting the theorem to a question you actually care about in compression, statistics, or modeling.

### Beyond Part 06
After Part 06, the three branches most useful for modern ML are **universal compression**, **rate-distortion and representation theory**, and **statistical learning theory**. Optional detours include measure-theoretic probability, convex optimization, network information theory, differential privacy, and quantum information.

## 06. Conclusion {#conclusion}

Information theory is a quiet bookkeeping system for uncertainty: what to keep, what to throw away, and how much you should be surprised by what happens next. Once you have walked through all seven parts, a `0.05 BPB` drop or a rate-distortion shift stops feeling like a mysterious scoreboard number and starts reading like geometry. Let us start with Part 01.
