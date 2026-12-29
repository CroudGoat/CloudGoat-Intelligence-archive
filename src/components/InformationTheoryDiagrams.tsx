import type { DiagramId, Language } from '../types/archive';

type ItDiagramId =
  | 'it-roadmap-flow'
  | 'it-entropy-venn-dpi'
  | 'it-kraft-arithmetic'
  | 'it-ctw-bitsback'
  | 'it-rate-distortion-curve'
  | 'it-channel-coding-packing'
  | 'it-variational-bounds';

export function isInformationTheoryDiagram(id: DiagramId): id is ItDiagramId {
  return id.startsWith('it-');
}

export function InformationTheoryDiagram({
  id,
  language,
}: {
  id: ItDiagramId;
  language: Language;
}) {
  const ja = language === 'ja';

  if (id === 'it-roadmap-flow') {
    const topNodes = [
      { x: 26, code: '00', title: ja ? '改訂ロードマップ' : 'Roadmap', sub: ja ? '数学・章対応表' : 'Math & Ch. Map', highlight: false },
      { x: 162, code: '01', title: ja ? '情報量とKL' : 'Foundations', sub: ja ? 'H · I · KL · DPI' : 'H · I · KL · DPI', highlight: false },
      { x: 298, code: '02', title: ja ? 'AEPと符号化' : 'Source Coding', sub: ja ? 'Kraft · AC · rANS' : 'Kraft · AC · rANS', highlight: false },
      { x: 434, code: '03', title: ja ? '普遍予測・MDL' : 'Universal Pred.', sub: ja ? 'LZ · CTW · Bits-Back' : 'LZ · CTW · Bits-Back', highlight: false },
      { x: 570, code: '04', title: ja ? 'レート歪み・IB' : 'Rate-Distortion', sub: ja ? 'R(D) · VIB · 表現圧縮' : 'R(D) · VIB · Lossy', highlight: true },
    ];

    return (
      <svg
        viewBox="0 0 720 288"
        className="w-full h-auto block"
        role="img"
        aria-label={
          ja
            ? '情報理論カリキュラム改訂ロードマップ（第00部から第06部までの依存関係図）'
            : 'Revised Information Theory curriculum roadmap from Part 00 to Part 06'
        }
      >
        <defs>
          <marker id="it-arrow-rm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.6)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="286" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        <text x="26" y="34" fill="#8f8e88" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
          {ja
            ? '圧縮・逐次予測・表現学習の本線（第04部まで一直線に進む構成）'
            : 'Core compression & representation spine (straight path to Rate-Distortion)'}
        </text>

        {/* Core spine dashed backdrop guide */}
        <rect x="152" y="48" width="548" height="90" rx="10" fill="none" stroke="rgba(240,239,233,0.16)" strokeDasharray="3 4" />

        {/* Row 1 nodes */}
        {topNodes.map((n, idx) => (
          <g key={n.code}>
            <rect
              x={n.x}
              y="58"
              width="120"
              height="68"
              rx="8"
              fill={n.highlight ? '#e6e6e4' : '#1c1c1c'}
              stroke={n.highlight ? '#e6e6e4' : 'rgba(255,255,255,0.2)'}
            />
            <text
              x={n.x + 12}
              y="77"
              fill={n.highlight ? '#54534e' : '#8f8e88'}
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {n.code}
            </text>
            <text
              x={n.x + 60}
              y="97"
              textAnchor="middle"
              fill={n.highlight ? '#111110' : '#f0efe9'}
              fontSize="11.5"
              fontWeight="600"
            >
              {n.title}
            </text>
            <text
              x={n.x + 60}
              y="114"
              textAnchor="middle"
              fill={n.highlight ? '#3b3a36' : '#9c9b95'}
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {n.sub}
            </text>
            {idx < topNodes.length - 1 && (
              <line
                x1={n.x + 120}
                y1="92"
                x2={n.x + 134}
                y2="92"
                stroke="rgba(240,239,233,0.52)"
                strokeWidth="1.25"
                markerEnd="url(#it-arrow-rm)"
              />
            )}
          </g>
        ))}

        {/* Connectors to Row 2 */}
        <path
          d="M 630 126 L 630 156 L 236 156 L 236 176"
          fill="none"
          stroke="rgba(240,239,233,0.34)"
          strokeWidth="1.15"
          markerEnd="url(#it-arrow-rm)"
        />
        <path
          d="M 630 126 L 630 176"
          fill="none"
          stroke="rgba(240,239,233,0.52)"
          strokeWidth="1.25"
          markerEnd="url(#it-arrow-rm)"
        />

        {/* Subtle label on repositioned step */}
        <text x="415" y="150" textAnchor="middle" fill="#8f8e88" fontSize="9.5">
          {ja
            ? '通信路符号化（旧第4段）をレート歪みの後ろへ再配置'
            : 'Channel Coding repositioned after Rate-Distortion'}
        </text>

        {/* Row 2 nodes */}
        <rect x="136" y="180" width="200" height="68" rx="8" fill="#181818" stroke="rgba(255,255,255,0.18)" />
        <text x="150" y="199" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">05</text>
        <text x="236" y="218" textAnchor="middle" fill="#f0efe9" fontSize="12" fontWeight="600">
          {ja ? '通信路符号化（Shannon第2定理）' : 'Channel Coding Theorem'}
        </text>
        <text x="236" y="235" textAnchor="middle" fill="#9c9b95" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
          BSC · BEC · AWGN · Fano
        </text>

        <line
          x1="336"
          y1="214"
          x2="378"
          y2="214"
          stroke="rgba(240,239,233,0.42)"
          strokeWidth="1.2"
          markerEnd="url(#it-arrow-rm)"
        />

        <rect x="382" y="180" width="308" height="68" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.24)" />
        <text x="396" y="199" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">06</text>
        <text x="536" y="218" textAnchor="middle" fill="#f0efe9" fontSize="12" fontWeight="600">
          {ja ? '統計・大偏差・学習理論への統合' : 'Statistics, Large Dev. & Learning'}
        </text>
        <text x="536" y="235" textAnchor="middle" fill="#9c9b95" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
          Sanov · Fisher · DV · InfoNCE · Scaling
        </text>

        <text x="360" y="272" textAnchor="middle" fill="#7c7b75" fontSize="9.5">
          {ja
            ? '前提数学（塔性質・Jensen・LLN・Markov・Taylor・Lagrange・CLT・固有値）は各部の証明内で必要な瞬間に導入します'
            : 'Prerequisites (tower property, Jensen, LLN, Markov, Taylor, Lagrange, CLT, eigenvalues) are proved just-in-time inside each part'}
        </text>
      </svg>
    );
  }

  if (id === 'it-entropy-venn-dpi') {
    return (
      <svg
        viewBox="0 0 720 264"
        className="w-full h-auto block"
        role="img"
        aria-label={
          ja
            ? 'エントロピーと相互情報量のI-図、データ処理不等式、KL非対称性の模式図'
            : 'Entropy and mutual information diagram, data processing inequality, and KL asymmetry'
        }
      >
        <defs>
          <marker id="it-arrow-dpi" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.6)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="262" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Left panel: Information Diagram */}
        <text x="175" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? '情報量ベン図（I-図）' : 'Information Diagram'}
        </text>

        <circle cx="138" cy="128" r="72" fill="rgba(240,239,233,0.05)" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" />
        <circle cx="212" cy="128" r="72" fill="rgba(240,239,233,0.05)" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" />

        {/* Intersection highlight hint */}
        <text x="108" y="124" textAnchor="middle" fill="#f0efe9" fontSize="11" fontFamily="JetBrains Mono, monospace">
          H(X|Y)
        </text>
        <text x="175" y="124" textAnchor="middle" fill="#f0efe9" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          I(X;Y)
        </text>
        <text x="242" y="124" textAnchor="middle" fill="#f0efe9" fontSize="11" fontFamily="JetBrains Mono, monospace">
          H(Y|X)
        </text>

        <text x="122" y="84" textAnchor="middle" fill="#9c9b95" fontSize="9.5" fontFamily="JetBrains Mono, monospace">H(X)</text>
        <text x="228" y="84" textAnchor="middle" fill="#9c9b95" fontSize="9.5" fontFamily="JetBrains Mono, monospace">H(Y)</text>

        <line x1="66" y1="216" x2="284" y2="216" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <line x1="66" y1="211" x2="66" y2="221" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        <line x1="284" y1="211" x2="284" y2="221" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        <text x="175" y="236" textAnchor="middle" fill="#9c9b95" fontSize="10" fontFamily="JetBrains Mono, monospace">
          H(X,Y) = H(X|Y) + I(X;Y) + H(Y|X)
        </text>

        {/* Vertical divider */}
        <line x1="340" y1="28" x2="340" y2="236" stroke="rgba(255,255,255,0.08)" />

        {/* Right top: DPI Markov chain */}
        <text x="530" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? 'データ処理不等式（Markov連鎖）' : 'Data Processing Inequality'}
        </text>

        {['X', 'Y', 'Z'].map((sym, i) => {
          const cx = 420 + i * 110;
          return (
            <g key={sym}>
              <rect x={cx - 32} y="50" width="64" height="40" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.22)" />
              <text x={cx} y="75" textAnchor="middle" fill="#f0efe9" fontSize="13.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                {sym}
              </text>
              {i < 2 && (
                <line
                  x1={cx + 32}
                  y1="70"
                  x2={cx + 76}
                  y2="70"
                  stroke="rgba(240,239,233,0.52)"
                  strokeWidth="1.25"
                  markerEnd="url(#it-arrow-dpi)"
                />
              )}
            </g>
          );
        })}

        <text x="530" y="112" textAnchor="middle" fill="#d4d3cc" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          I(X; Z) ≤ I(X; Y)   {ja ? '（処理で情報は増えない）' : '(no post-processing gain)'}
        </text>

        {/* Right bottom: Forward vs Reverse KL */}
        <line x1="364" y1="130" x2="696" y2="130" stroke="rgba(255,255,255,0.08)" />
        <text x="530" y="150" textAnchor="middle" fill="#b6b5ae" fontSize="10.5" fontWeight="600">
          {ja ? 'KLダイバージェンスの非対称性' : 'KL Divergence Asymmetry'}
        </text>

        {/* Forward KL sub-box */}
        <rect x="366" y="162" width="152" height="78" rx="8" fill="#181818" stroke="rgba(255,255,255,0.12)" />
        <text x="442" y="179" textAnchor="middle" fill="#f0efe9" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          D_KL(p ‖ q)
        </text>
        {/* True bimodal p (thin solid) */}
        <path d="M 382 222 C 396 222, 404 188, 418 196 C 428 202, 434 218, 442 218 C 450 218, 456 202, 466 196 C 480 188, 488 222, 502 222" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />
        {/* Mass-covering q (dashed wide bell) */}
        <path d="M 382 222 C 402 222, 416 198, 442 198 C 468 198, 482 222, 502 222" fill="none" stroke="#f0efe9" strokeWidth="1.5" strokeDasharray="3 2.5" />
        <text x="442" y="234" textAnchor="middle" fill="#9c9b95" fontSize="8.8">
          {ja ? '全体を覆う（MLE / 交差エントロピー）' : 'Mass-covering (MLE)'}
        </text>

        {/* Reverse KL sub-box */}
        <rect x="542" y="162" width="152" height="78" rx="8" fill="#181818" stroke="rgba(255,255,255,0.12)" />
        <text x="618" y="179" textAnchor="middle" fill="#f0efe9" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          D_KL(q ‖ p)
        </text>
        {/* True bimodal p */}
        <path d="M 558 222 C 572 222, 580 188, 594 196 C 604 202, 610 218, 618 218 C 626 218, 632 202, 642 196 C 656 188, 664 222, 678 222" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />
        {/* Mode-seeking q (dashed narrow peak on left mode) */}
        <path d="M 564 222 C 576 222, 584 188, 594 188 C 604 188, 612 222, 624 222" fill="none" stroke="#f0efe9" strokeWidth="1.5" strokeDasharray="3 2.5" />
        <text x="618" y="234" textAnchor="middle" fill="#9c9b95" fontSize="8.8">
          {ja ? '1つの山に集中（変分推論）' : 'Mode-seeking (VI)'}
        </text>
      </svg>
    );
  }

  if (id === 'it-kraft-arithmetic') {
    return (
      <svg
        viewBox="0 0 720 272"
        className="w-full h-auto block"
        role="img"
        aria-label={
          ja
            ? 'Kraftの不等式に対応する二分接頭辞木と、算術符号の区間分割図'
            : 'Kraft prefix binary tree and arithmetic coding recursive interval subdivision'
        }
      >
        <rect x="1" y="1" width="718" height="270" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Left: Kraft binary tree */}
        <text x="165" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? 'Kraftの接頭辞二分木' : 'Kraft Prefix Binary Tree'}
        </text>

        {/* Edges */}
        <line x1="150" y1="60" x2="78" y2="108" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />
        <line x1="150" y1="60" x2="212" y2="108" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />
        <line x1="212" y1="108" x2="152" y2="156" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />
        <line x1="212" y1="108" x2="256" y2="156" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />
        <line x1="256" y1="156" x2="220" y2="202" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />
        <line x1="256" y1="156" x2="290" y2="202" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />

        {/* Edge labels */}
        <text x="106" y="80" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">0</text>
        <text x="186" y="80" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">1</text>
        <text x="172" y="130" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">0</text>
        <text x="242" y="130" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">1</text>
        <text x="228" y="179" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">0</text>
        <text x="282" y="179" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">1</text>

        {/* Internal nodes */}
        {[[150, 60], [212, 108], [256, 156]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="6" fill="#1c1c1c" stroke="rgba(240,239,233,0.55)" strokeWidth="1.2" />
        ))}

        {/* Leaf nodes */}
        {[
          { x: 78, y: 108, ch: 'A', code: '0 (l=1)' },
          { x: 152, y: 156, ch: 'B', code: '10 (l=2)' },
          { x: 220, y: 202, ch: 'C', code: '110 (l=3)' },
          { x: 290, y: 202, ch: 'D', code: '111 (l=3)' },
        ].map((leaf) => (
          <g key={leaf.ch}>
            <rect x={leaf.x - 14} y={leaf.y - 12} width="28" height="24" rx="5" fill="#e6e6e4" />
            <text x={leaf.x} y={leaf.y + 4} textAnchor="middle" fill="#111110" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {leaf.ch}
            </text>
            <text x={leaf.x} y={leaf.y + 26} textAnchor="middle" fill="#9c9b95" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
              {leaf.code}
            </text>
          </g>
        ))}

        <text x="165" y="252" textAnchor="middle" fill="#d4d3cc" fontSize="10" fontFamily="JetBrains Mono, monospace">
          2⁻¹ + 2⁻² + 2⁻³ + 2⁻³ = 1 ≤ 1
        </text>

        {/* Divider */}
        <line x1="336" y1="28" x2="336" y2="244" stroke="rgba(255,255,255,0.08)" />

        {/* Right: Arithmetic Coding interval subdivision */}
        <text x="528" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? '算術符号の区間縮小（[0, 1) の分割）' : 'Arithmetic Coding Interval Subdivision'}
        </text>

        {/* Bar 1: Step 1 */}
        <text x="366" y="64" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Step 1: x₁ = B</text>
        <rect x="366" y="72" width="160" height="32" rx="4" fill="#1c1c1c" stroke="rgba(255,255,255,0.18)" />
        <rect x="526" y="72" width="96" height="32" rx="4" fill="#e6e6e4" />
        <rect x="622" y="72" width="64" height="32" rx="4" fill="#1c1c1c" stroke="rgba(255,255,255,0.18)" />
        <text x="446" y="92" textAnchor="middle" fill="#9c9b95" fontSize="10.5" fontFamily="JetBrains Mono, monospace">A (0.5)</text>
        <text x="574" y="92" textAnchor="middle" fill="#111110" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">B (0.3)</text>
        <text x="654" y="92" textAnchor="middle" fill="#9c9b95" fontSize="10.5" fontFamily="JetBrains Mono, monospace">C (0.2)</text>

        {/* Zoom lines 1 -> 2 */}
        <line x1="526" y1="104" x2="366" y2="146" stroke="rgba(240,239,233,0.28)" strokeDasharray="3 3" />
        <line x1="622" y1="104" x2="686" y2="146" stroke="rgba(240,239,233,0.28)" strokeDasharray="3 3" />

        {/* Bar 2: Step 2 */}
        <text x="366" y="138" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Step 2: x₂ = A  ([0.50, 0.80))</text>
        <rect x="366" y="146" width="160" height="32" rx="4" fill="#e6e6e4" />
        <rect x="526" y="146" width="96" height="32" rx="4" fill="#1c1c1c" stroke="rgba(255,255,255,0.18)" />
        <rect x="622" y="146" width="64" height="32" rx="4" fill="#1c1c1c" stroke="rgba(255,255,255,0.18)" />
        <text x="446" y="166" textAnchor="middle" fill="#111110" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">A (0.15)</text>
        <text x="574" y="166" textAnchor="middle" fill="#9c9b95" fontSize="10" fontFamily="JetBrains Mono, monospace">B</text>
        <text x="654" y="166" textAnchor="middle" fill="#9c9b95" fontSize="10" fontFamily="JetBrains Mono, monospace">C</text>

        {/* Zoom lines 2 -> 3 */}
        <line x1="366" y1="178" x2="366" y2="210" stroke="rgba(240,239,233,0.28)" strokeDasharray="3 3" />
        <line x1="526" y1="178" x2="686" y2="210" stroke="rgba(240,239,233,0.28)" strokeDasharray="3 3" />

        {/* Result bar */}
        <rect x="366" y="210" width="320" height="24" rx="4" fill="#181818" stroke="rgba(240,239,233,0.35)" />
        <text x="526" y="226" textAnchor="middle" fill="#f0efe9" fontSize="9.8" fontFamily="JetBrains Mono, monospace">
          [0.50, 0.65) → width = p(x₁,x₂) → -log₂ p bits
        </text>
        <text x="526" y="252" textAnchor="middle" fill="#9c9b95" fontSize="9.5">
          {ja
            ? '整数長に丸めないため、1シンボルあたりの損失は最大 2 ビット（全体）に収まります'
            : 'No per-symbol rounding; total overhead across the entire message is at most 2 bits'}
        </text>
      </svg>
    );
  }

  if (id === 'it-ctw-bitsback') {
    return (
      <svg
        viewBox="0 0 720 272"
        className="w-full h-auto block"
        role="img"
        aria-label={
          ja
            ? 'CTW（文脈木重み付け）の再帰的混合構造と、Bits-Back符号化の循環ループ図'
            : 'Context Tree Weighting recursive node mixture and Bits-Back coding stack loop'
        }
      >
        <defs>
          <marker id="it-arrow-cb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.6)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="270" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Left: CTW */}
        <text x="172" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? 'CTW：文脈木の再帰的ベイズ混合' : 'CTW: Recursive Bayesian Mixture'}
        </text>

        <rect x="82" y="54" width="180" height="58" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.24)" />
        <text x="172" y="76" textAnchor="middle" fill="#f0efe9" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          P_w(s)
        </text>
        <text x="172" y="96" textAnchor="middle" fill="#b6b5ae" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
          ½ P_e(s) + ½ P_w(0s)P_w(1s)
        </text>

        {/* Children connectors */}
        <path d="M 122 112 L 88 148" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" markerEnd="url(#it-arrow-cb)" />
        <path d="M 222 112 L 256 148" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" markerEnd="url(#it-arrow-cb)" />

        <rect x="28" y="152" width="122" height="52" rx="8" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="89" y="174" textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontFamily="JetBrains Mono, monospace">P_w(0s)</text>
        <text x="89" y="191" textAnchor="middle" fill="#8f8e88" fontSize="8.8">{ja ? '直前が 0 の文脈' : 'prefix 0'}</text>

        <rect x="194" y="152" width="122" height="52" rx="8" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="255" y="174" textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontFamily="JetBrains Mono, monospace">P_w(1s)</text>
        <text x="255" y="191" textAnchor="middle" fill="#8f8e88" fontSize="8.8">{ja ? '直前が 1 の文脈' : 'prefix 1'}</text>

        <text x="172" y="226" textAnchor="middle" fill="#d4d3cc" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
          P_e(s) = Krichevsky–Trofimov (a+½, b+½)
        </text>
        <text x="172" y="246" textAnchor="middle" fill="#8f8e88" fontSize="9.2">
          {ja
            ? '全 2^(2^D) 個の木構造を O(D) で厳密平均'
            : 'Exact average over all trees in O(D) per bit'}
        </text>

        {/* Divider */}
        <line x1="344" y1="28" x2="344" y2="244" stroke="rgba(255,255,255,0.08)" />

        {/* Right: Bits-Back loop */}
        <text x="532" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? 'Bits-Back符号化（rANSスタック）' : 'Bits-Back Coding Loop (rANS Stack)'}
        </text>

        {/* Step 1: Pop z */}
        <rect x="372" y="58" width="144" height="50" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.2)" />
        <text x="444" y="79" textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontWeight="600">
          {ja ? '1. 復号で z を抽出' : '1. Decode latent z'}
        </text>
        <text x="444" y="96" textAnchor="middle" fill="#9c9b95" fontSize="9" fontFamily="JetBrains Mono, monospace">
          −log₂ q(z|x) saved
        </text>

        {/* Step 2: Encode x|z */}
        <line x1="516" y1="83" x2="544" y2="83" stroke="rgba(240,239,233,0.5)" strokeWidth="1.2" markerEnd="url(#it-arrow-cb)" />
        <rect x="548" y="58" width="144" height="50" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.2)" />
        <text x="620" y="79" textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontWeight="600">
          {ja ? '2. データ x を符号化' : '2. Encode data x'}
        </text>
        <text x="620" y="96" textAnchor="middle" fill="#9c9b95" fontSize="9" fontFamily="JetBrains Mono, monospace">
          +log₂ p(x|z)⁻¹
        </text>

        {/* Step 3: Encode z */}
        <line x1="620" y1="108" x2="620" y2="146" stroke="rgba(240,239,233,0.5)" strokeWidth="1.2" markerEnd="url(#it-arrow-cb)" />
        <rect x="548" y="150" width="144" height="50" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.2)" />
        <text x="620" y="171" textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontWeight="600">
          {ja ? '3. 事前 p(z) で戻す' : '3. Encode z ~ p(z)'}
        </text>
        <text x="620" y="188" textAnchor="middle" fill="#9c9b95" fontSize="9" fontFamily="JetBrains Mono, monospace">
          +log₂ p(z)⁻¹
        </text>

        {/* Net cost */}
        <line x1="548" y1="175" x2="520" y2="175" stroke="rgba(240,239,233,0.5)" strokeWidth="1.2" markerEnd="url(#it-arrow-cb)" />
        <rect x="372" y="150" width="144" height="50" rx="8" fill="#e6e6e4" />
        <text x="444" y="171" textAnchor="middle" fill="#111110" fontSize="10.5" fontWeight="600">
          {ja ? '正味の符号長 = −ELBO' : 'Net cost = −ELBO'}
        </text>
        <text x="444" y="188" textAnchor="middle" fill="#3f3e3a" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
          E_q[-log p(x|z)] + KL
        </text>

        <text x="532" y="228" textAnchor="middle" fill="#9c9b95" fontSize="9.3">
          {ja
            ? '余分な潜在変数の乱数ビットをスタックから「借りて」返すことで'
            : 'Borrowing bits from an existing rANS stream recoups H(q(z|x))'}
        </text>
        <text x="532" y="246" textAnchor="middle" fill="#9c9b95" fontSize="9.3">
          {ja
            ? 'VAE の変分下界（ELBO）と圧縮長がそのまま一致します'
            : 'making practical lossless coding match the negative ELBO'}
        </text>
      </svg>
    );
  }

  if (id === 'it-rate-distortion-curve') {
    return (
      <svg
        viewBox="0 0 720 282"
        className="w-full h-auto block"
        role="img"
        aria-label={
          ja
            ? 'レート歪み関数 R(D) と圧縮方式の比較、およびガウス型通信路の水配分図'
            : 'Rate-distortion frontier R(D) with compression trade-off comparison and Gaussian water-filling allocation'
        }
      >
        <rect x="1" y="1" width="718" height="280" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Left: R(D) Curve */}
        <text x="190" y="30" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? 'レート歪み曲線 R(D) と表現圧縮' : 'Rate-Distortion Curve R(D)'}
        </text>

        {/* Axes */}
        <line x1="60" y1="214" x2="328" y2="214" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />
        <line x1="60" y1="54" x2="60" y2="214" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />

        {/* Shaded achievable region */}
        <path
          d="M 60 66 Q 112 178, 290 214 L 320 214 L 320 54 L 60 54 Z"
          fill="rgba(240,239,233,0.04)"
        />
        {/* Convex R(D) curve */}
        <path
          d="M 60 66 Q 112 178, 290 214"
          fill="none"
          stroke="#f0efe9"
          strokeWidth="2"
        />

        {/* Axis labels */}
        <text x="48" y="70" textAnchor="end" fill="#9c9b95" fontSize="9.5" fontFamily="JetBrains Mono, monospace">H(X)</text>
        <text x="48" y="140" textAnchor="end" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">R</text>
        <text x="194" y="236" textAnchor="middle" fill="#9c9b95" fontSize="9.5">
          {ja ? '歪み D（復元誤差・予測損失の増加分）' : 'Distortion D (error / ΔCE loss)'}
        </text>
        <text x="290" y="226" textAnchor="middle" fill="#8f8e88" fontSize="8.8" fontFamily="JetBrains Mono, monospace">D_max</text>

        {/* Achievable label */}
        <text x="232" y="96" textAnchor="middle" fill="#8f8e88" fontSize="9.5">
          {ja ? '達成可能領域' : 'Achievable'}
        </text>

        {/* Operating points */}
        <circle cx="132" cy="112" r="4.5" fill="#141414" stroke="#f0efe9" strokeWidth="1.5" />
        <text x="142" y="109" fill="#d4d3cc" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
          {ja ? '固定長' : 'fixed-len'}
        </text>

        <circle cx="114" cy="134" r="4.5" fill="#141414" stroke="rgba(240,239,233,0.75)" strokeWidth="1.5" />
        <text x="124" y="133" fill="#d4d3cc" fontSize="9.2" fontFamily="JetBrains Mono, monospace">BPE</text>

        <circle cx="104" cy="148" r="5" fill="#e6e6e4" />
        <text x="116" y="154" fill="#f0efe9" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          {ja ? '動的境界' : 'dynamic'}
        </text>

        <text x="190" y="260" textAnchor="middle" fill="#7c7b75" fontSize="9.2">
          {ja
            ? '効率的な圧縮表現ほど曲線（左下フロンティア）へ近づきます'
            : 'More efficient representations push points closer to the lower-left curve'}
        </text>

        {/* Divider */}
        <line x1="362" y1="28" x2="362" y2="250" stroke="rgba(255,255,255,0.08)" />

        {/* Right: Water-filling */}
        <text x="538" y="30" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? '水配分（Water-Filling）の最適電力配分' : 'Gaussian Water-Filling Allocation'}
        </text>

        {/* Baseline */}
        <line x1="400" y1="214" x2="676" y2="214" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />

        {/* Water level μ */}
        <line x1="396" y1="112" x2="680" y2="112" stroke="#f0efe9" strokeWidth="1.4" strokeDasharray="4 3" />
        <text x="684" y="116" fill="#f0efe9" fontSize="10.5" fontFamily="JetBrains Mono, monospace">μ</text>

        {[
          { x: 416, noiseH: 34, label: 'N₁', fill: true },
          { x: 478, noiseH: 58, label: 'N₂', fill: true },
          { x: 540, noiseH: 82, label: 'N₃', fill: true },
          { x: 602, noiseH: 126, label: 'N₄', fill: false },
        ].map((bar) => (
          <g key={bar.label}>
            {/* Noise floor */}
            <rect
              x={bar.x}
              y={214 - bar.noiseH}
              width="48"
              height={bar.noiseH}
              fill="#1f1f1d"
              stroke="rgba(255,255,255,0.22)"
            />
            {/* Allocated signal power */}
            {bar.fill && (
              <rect
                x={bar.x}
                y={112}
                width="48"
                height={214 - bar.noiseH - 112}
                fill="rgba(240,239,233,0.22)"
                stroke="rgba(240,239,233,0.5)"
                strokeWidth="0.9"
              />
            )}
            <text x={bar.x + 24} y={206} textAnchor="middle" fill="#9c9b95" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {bar.label}
            </text>
            {bar.fill ? (
              <text x={bar.x + 24} y={(112 + (214 - bar.noiseH)) / 2 + 4} textAnchor="middle" fill="#f0efe9" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                Pᵢ
              </text>
            ) : (
              <text x={bar.x + 24} y={82} textAnchor="middle" fill="#8f8e88" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                P₄=0
              </text>
            )}
          </g>
        ))}

        <text x="538" y="242" textAnchor="middle" fill="#d4d3cc" fontSize="9.8" fontFamily="JetBrains Mono, monospace">
          Pᵢ = max(0, μ − Nᵢ)
        </text>
        <text x="538" y="260" textAnchor="middle" fill="#7c7b75" fontSize="9.2">
          {ja
            ? '雑音が μ を超える次元（成分）にはビット／電力を割り当てません'
            : 'Dimensions with noise above level μ receive zero power/rate'}
        </text>
      </svg>
    );
  }

  if (id === 'it-channel-coding-packing') {
    return (
      <svg
        viewBox="0 0 720 264"
        className="w-full h-auto block"
        role="img"
        aria-label={
          ja
            ? '通信路符号化モデルと、典型集合の球詰め込みによる容量 2^{nI(X;Y)} の幾何学的解釈'
            : 'Channel coding pipeline and typical-set sphere packing yielding 2^{nI(X;Y)} messages'
        }
      >
        <defs>
          <marker id="it-arrow-ch" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.6)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="262" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Top pipeline */}
        <text x="360" y="28" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
          {ja ? '通信路符号化の基本モデル' : 'Channel Coding Pipeline'}
        </text>

        {[
          { x: 42, w: 96, title: ja ? 'メッセージ' : 'Message', sub: 'm ∈ [2ⁿᴿ]' },
          { x: 174, w: 112, title: ja ? '符号器' : 'Encoder', sub: 'xⁿ(m)' },
          { x: 322, w: 112, title: ja ? '雑音通信路' : 'Channel', sub: 'W(yⁿ | xⁿ)' },
          { x: 470, w: 112, title: ja ? '復号器' : 'Decoder', sub: 'm̂ (typical)' },
          { x: 618, w: 64, title: ja ? '復元' : 'Out', sub: 'm̂ = m' },
        ].map((b, i, arr) => (
          <g key={i}>
            <rect
              x={b.x}
              y="42"
              width={b.w}
              height="48"
              rx="8"
              fill={i === 2 ? '#e6e6e4' : '#1c1c1c'}
              stroke={i === 2 ? '#e6e6e4' : 'rgba(255,255,255,0.2)'}
            />
            <text
              x={b.x + b.w / 2}
              y="62"
              textAnchor="middle"
              fill={i === 2 ? '#111110' : '#f0efe9'}
              fontSize="11"
              fontWeight="600"
            >
              {b.title}
            </text>
            <text
              x={b.x + b.w / 2}
              y="78"
              textAnchor="middle"
              fill={i === 2 ? '#44433f' : '#9c9b95'}
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {b.sub}
            </text>
            {i < arr.length - 1 && (
              <line
                x1={b.x + b.w}
                y1="66"
                x2={arr[i + 1].x - 3}
                y2="66"
                stroke="rgba(240,239,233,0.48)"
                strokeWidth="1.2"
                markerEnd="url(#it-arrow-ch)"
              />
            )}
          </g>
        ))}

        {/* Bottom: Sphere packing analogy */}
        <line x1="40" y1="108" x2="680" y2="108" stroke="rgba(255,255,255,0.08)" />

        <ellipse cx="220" cy="182" rx="146" ry="58" fill="#181818" stroke="rgba(240,239,233,0.35)" strokeWidth="1.3" />
        {[
          [138, 168],
          [194, 156],
          [258, 164],
          [308, 186],
          [166, 202],
          [232, 204],
        ].map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="20" fill="rgba(240,239,233,0.09)" stroke="rgba(240,239,233,0.52)" strokeDasharray="2.5 2" />
            <circle cx={cx} cy={cy} r="2.6" fill="#f0efe9" />
          </g>
        ))}
        <text x="220" y="252" textAnchor="middle" fill="#9c9b95" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          {ja ? '出力空間 |A_ε(Yⁿ)| ≈ 2ⁿᴴ⁽ʸ⁾' : 'Output space |A_ε(Yⁿ)| ≈ 2ⁿᴴ⁽ʸ⁾'}
        </text>

        {/* Right explanation block */}
        <text x="410" y="144" fill="#f0efe9" fontSize="11.5" fontWeight="600">
          {ja ? '重ならない「雑音ボール」の詰め込み数' : 'Non-overlapping decoding balls'}
        </text>
        <text x="410" y="168" fill="#b6b5ae" fontSize="10.2" fontFamily="JetBrains Mono, monospace">
          {ja ? '全体の体積   ≈ 2ⁿᴴ⁽ʸ⁾' : 'Total volume  ≈ 2ⁿᴴ⁽ʸ⁾'}
        </text>
        <text x="410" y="188" fill="#b6b5ae" fontSize="10.2" fontFamily="JetBrains Mono, monospace">
          {ja ? '1符号語の球 ≈ 2ⁿᴴ⁽ʸ|ˣ⁾' : 'Per codeword  ≈ 2ⁿᴴ⁽ʸ|ˣ⁾'}
        </text>
        <line x1="410" y1="200" x2="650" y2="200" stroke="rgba(255,255,255,0.22)" />
        <text x="410" y="221" fill="#f0efe9" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          #messages ≤ 2ⁿ⁽ᴴ⁽ʸ⁾⁻ᴴ⁽ʸ|ˣ⁾⁾ = 2ⁿᴵ⁽ˣ;ʸ⁾
        </text>
        <text x="410" y="242" fill="#8f8e88" fontSize="9.4">
          {ja ? 'R < C = max I(X;Y) なら誤り確率を 0 へ' : 'Reliable decoding holds whenever R < C'}
        </text>
      </svg>
    );
  }

  // id === 'it-variational-bounds'
  return (
    <svg
      viewBox="0 0 720 264"
      className="w-full h-auto block"
      role="img"
      aria-label={
        ja
          ? '相互情報量の変分下界（DVとInfoNCEの上限 log K）およびFisher情報量の曲率図'
          : 'Variational lower-bound chain for mutual information (DV and InfoNCE log K cap) and Fisher curvature'
      }
    >
      <rect x="1" y="1" width="718" height="262" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

      {/* Left: Variational bound chain */}
      <text x="190" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
        {ja ? '相互情報量の変分下界と log K の天井' : 'MI Variational Lower Bounds'}
      </text>

      {/* Axes */}
      <line x1="56" y1="210" x2="332" y2="210" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />
      <line x1="56" y1="54" x2="56" y2="210" stroke="rgba(240,239,233,0.45)" strokeWidth="1.2" />

      {/* log K ceiling */}
      <line x1="56" y1="114" x2="328" y2="114" stroke="rgba(240,239,233,0.4)" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="64" y="106" fill="#d4d3cc" fontSize="9.5" fontFamily="JetBrains Mono, monospace">log K ceiling</text>

      {/* True I(X;Y) diagonal */}
      <line x1="56" y1="210" x2="296" y2="62" stroke="#f0efe9" strokeWidth="1.8" />
      <text x="272" y="64" fill="#f0efe9" fontSize="9.5" fontFamily="JetBrains Mono, monospace">I(X;Y)</text>

      {/* DV bound (close underneath) */}
      <path d="M 56 210 Q 178 148, 310 82" fill="none" stroke="rgba(240,239,233,0.65)" strokeWidth="1.4" strokeDasharray="3 3" />
      <text x="282" y="96" fill="#b6b5ae" fontSize="9" fontFamily="JetBrains Mono, monospace">I_DV</text>

      {/* InfoNCE saturating at log K */}
      <path d="M 56 210 C 122 170, 174 126, 324 118" fill="none" stroke="#e6e6e4" strokeWidth="2.1" />
      <text x="268" y="135" fill="#f0efe9" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">I_NCE ≤ log K</text>

      <text x="194" y="232" textAnchor="middle" fill="#9c9b95" fontSize="9.5">
        {ja ? '真の相互情報量 I(X;Y)（nats）' : 'True mutual information I(X;Y)'}
      </text>
      <text x="194" y="250" textAnchor="middle" fill="#7c7b75" fontSize="9.2">
        {ja
          ? '負例数 K が小さいと、真の I が大きくても推定値が頭打ちになります'
          : 'Small negative count K saturates InfoNCE well below true MI'}
      </text>

      {/* Divider */}
      <line x1="362" y1="28" x2="362" y2="244" stroke="rgba(255,255,255,0.08)" />

      {/* Right: Fisher information as KL curvature */}
      <text x="538" y="32" textAnchor="middle" fill="#b6b5ae" fontSize="11" fontWeight="600">
        {ja ? 'Fisher情報量 = KLの局所曲率' : 'Fisher Info = Local KL Curvature'}
      </text>

      <line x1="402" y1="194" x2="674" y2="194" stroke="rgba(240,239,233,0.42)" strokeWidth="1.2" />
      <line x1="538" y1="58" x2="538" y2="206" stroke="rgba(255,255,255,0.16)" strokeWidth="1" strokeDasharray="3 3" />

      {/* Wide flat KL parabola (low Fisher) */}
      <path d="M 412 108 Q 538 278, 664 108" fill="none" stroke="rgba(240,239,233,0.42)" strokeWidth="1.35" strokeDasharray="4 3" />
      {/* Sharp KL parabola (high Fisher) */}
      <path d="M 468 72 Q 538 312, 608 72" fill="none" stroke="#f0efe9" strokeWidth="2" />

      {/* Tangent point */}
      <circle cx="538" cy="194" r="4" fill="#e6e6e4" />
      <text x="538" y="213" textAnchor="middle" fill="#9c9b95" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Δ = 0</text>

      <text x="614" y="88" fill="#f0efe9" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {ja ? '大 F（鋭敏）' : 'High F'}
      </text>
      <text x="418" y="100" fill="#9c9b95" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {ja ? '小 F（鈍感）' : 'Low F'}
      </text>

      <text x="538" y="232" textAnchor="middle" fill="#d4d3cc" fontSize="10" fontFamily="JetBrains Mono, monospace">
        D_KL(p_θ ‖ p_{'{'}θ+Δ{'}'}) ≈ ½ Δᵀ F(θ) Δ
      </text>
      <text x="538" y="250" textAnchor="middle" fill="#7c7b75" fontSize="9.2">
        {ja
          ? '1次項は 0 で消え、2次曲率がそのまま推定精度の限界を定めます'
          : 'First derivative vanishes; second-order curvature sets Cramér–Rao'}
      </text>
    </svg>
  );
}
