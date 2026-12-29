import type { DiagramId, Language } from '../types/archive';
import {
  InformationTheoryDiagram,
  isInformationTheoryDiagram,
} from './InformationTheoryDiagrams';

interface ArchitectureDiagramProps {
  id: DiagramId;
  language: Language;
}

export function ArchitectureDiagram({ id, language }: ArchitectureDiagramProps) {
  if (isInformationTheoryDiagram(id)) {
    return <InformationTheoryDiagram id={id} language={language} />;
  }

  if (id === 'attention-flow') {
    return (
      <svg
        viewBox="0 0 720 260"
        className="w-full h-auto block"
        role="img"
        aria-label={
          language === 'ja'
            ? 'Scaled Dot-Product Attentionとマルチヘッド計算フロー図'
            : 'Scaled Dot-Product and Multi-Head Attention dataflow diagram'
        }
      >
        <defs>
          <marker id="arrow-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.6)" />
          </marker>
        </defs>

        {/* Subtle frame */}
        <rect x="1" y="1" width="718" height="258" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Inputs Q, K, V */}
        {[
          { y: 58, label: 'Q', sub: language === 'ja' ? 'クエリ' : 'Query' },
          { y: 130, label: 'K', sub: language === 'ja' ? 'キー' : 'Key' },
          { y: 202, label: 'V', sub: language === 'ja' ? '値' : 'Value' },
        ].map((item) => (
          <g key={item.label}>
            <rect
              x="28"
              y={item.y - 20}
              width="66"
              height="40"
              rx="8"
              fill="#1c1c1c"
              stroke="rgba(255,255,255,0.2)"
            />
            <text
              x="61"
              y={item.y - 1}
              textAnchor="middle"
              fill="#f0efe9"
              fontSize="14"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {item.label}
            </text>
            <text
              x="61"
              y={item.y + 13}
              textAnchor="middle"
              fill="#8f8e88"
              fontSize="9.5"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {item.sub}
            </text>
          </g>
        ))}

        {/* Lines Q & K -> MatMul */}
        <path d="M 94 58 L 128 58 L 128 86 L 146 86" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <path d="M 94 130 L 128 130 L 128 102 L 146 102" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />

        {/* MatMul QK^T */}
        <rect x="150" y="68" width="96" height="52" rx="8" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="198" y="92" textAnchor="middle" fill="#f0efe9" fontSize="12" fontWeight="500" fontFamily="JetBrains Mono, monospace">
          Q · Kᵀ
        </text>
        <text x="198" y="109" textAnchor="middle" fill="#8f8e88" fontSize="9.5">
          {language === 'ja' ? '行列積' : 'MatMul'}
        </text>

        {/* Scale */}
        <line x1="246" y1="94" x2="274" y2="94" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <rect x="278" y="68" width="84" height="52" rx="8" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="320" y="92" textAnchor="middle" fill="#f0efe9" fontSize="12" fontFamily="JetBrains Mono, monospace">
          ÷ √d_k
        </text>
        <text x="320" y="109" textAnchor="middle" fill="#8f8e88" fontSize="9.5">
          {language === 'ja' ? 'スケール・マスク' : 'Scale & Mask'}
        </text>

        {/* Softmax */}
        <line x1="362" y1="94" x2="390" y2="94" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <rect x="394" y="68" width="90" height="52" rx="8" fill="#e6e6e4" />
        <text x="439" y="93" textAnchor="middle" fill="#111110" fontSize="12" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          Softmax
        </text>
        <text x="439" y="108" textAnchor="middle" fill="#4f4e4a" fontSize="9.5">
          p ∈ [0, 1]
        </text>

        {/* Weight × V */}
        <path d="M 484 94 L 518 94 L 518 148" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <path d="M 94 202 L 494 202 L 494 176 L 498 176" fill="none" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" />
        <line x1="494" y1="176" x2="500" y2="176" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />

        <rect x="504" y="152" width="76" height="48" rx="8" fill="#181818" stroke="rgba(255,255,255,0.22)" />
        <text x="542" y="175" textAnchor="middle" fill="#f0efe9" fontSize="12" fontFamily="JetBrains Mono, monospace">
          Attn · V
        </text>
        <text x="542" y="190" textAnchor="middle" fill="#8f8e88" fontSize="9.5">
          {language === 'ja' ? 'ヘッド i' : 'Head i'}
        </text>

        {/* Concat + WO */}
        <line x1="580" y1="176" x2="606" y2="176" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <rect x="610" y="140" width="84" height="72" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.24)" />
        <text x="652" y="168" textAnchor="middle" fill="#f0efe9" fontSize="11.5" fontWeight="600">
          {language === 'ja' ? '結合' : 'Concat'}
        </text>
        <line x1="622" y1="178" x2="682" y2="178" stroke="rgba(255,255,255,0.12)" />
        <text x="652" y="196" textAnchor="middle" fill="#d4d3cd" fontSize="11" fontFamily="JetBrains Mono, monospace">
          × W^O
        </text>

        {/* Caption tag inside */}
        <text x="28" y="28" fill="#8f8e88" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja' ? 'h 個の並列ヘッド · d_k = d_model / h' : 'h parallel heads · d_k = d_model / h'}
        </text>
      </svg>
    );
  }

  if (id === 'multi-head-split') {
    const maskCells = [
      [1, 0, 0, 0],
      [1, 1, 0, 0],
      [1, 1, 1, 0],
      [1, 1, 1, 1],
    ];
    return (
      <svg
        viewBox="0 0 720 460"
        className="w-full h-auto block"
        role="img"
        aria-label={
          language === 'ja'
            ? 'Multi-Head AttentionのQ/K/V線形射影・次元分割・Causalマスク・結合図'
            : 'Multi-Head Attention Q/K/V projection, tensor split, causal mask, and concatenation diagram'
        }
      >
        <defs>
          <marker id="arrow-mh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.65)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="458" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />
        <text x="28" y="28" fill="#8f8e88" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja'
            ? 'X → W^Q / W^K / W^V → h 個のヘッド（Q_i, K_i, V_i）→ Causalマスク → 結合 → W^O'
            : 'X → W^Q / W^K / W^V → h heads (Q_i, K_i, V_i) → causal mask → Concat → W^O'}
        </text>

        {/* Input X */}
        <rect x="28" y="114" width="92" height="72" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.22)" />
        <text x="74" y="144" textAnchor="middle" fill="#f0efe9" fontSize="13" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          X
        </text>
        <text x="74" y="162" textAnchor="middle" fill="#9b9a94" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          [B, T, 512]
        </text>
        <text x="74" y="176" textAnchor="middle" fill="#6f6e68" fontSize="8.5">
          {language === 'ja' ? '入力系列' : 'Input tokens'}
        </text>

        {/* Linear Q/K/V projections */}
        <line x1="120" y1="150" x2="132" y2="150" stroke="rgba(240,239,233,0.5)" strokeWidth="1.25" markerEnd="url(#arrow-mh)" />
        <text x="164" y="94" textAnchor="middle" fill="#8f8e88" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja' ? 'Q/K/V 線形射影' : 'Q/K/V projections'}
        </text>
        <rect x="136" y="104" width="56" height="92" rx="8" fill="#181818" stroke="rgba(255,255,255,0.18)" />
        {['W^Q', 'W^K', 'W^V'].map((weight, idx) => (
          <text key={weight} x="164" y={130 + idx * 22} textAnchor="middle" fill="#deddd7" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            {weight}
          </text>
        ))}

        {/* Split into heads; each head receives its own Q_i, K_i, V_i */}
        {[
          {
            y: 74,
            title: language === 'ja' ? 'ヘッド 1' : 'Head 1',
            qkv: 'Q₁ K₁ V₁',
            sub: language === 'ja' ? '構文・係り受け' : 'Syntax',
          },
          {
            y: 150,
            title: language === 'ja' ? 'ヘッド 2' : 'Head 2',
            qkv: 'Q₂ K₂ V₂',
            sub: language === 'ja' ? '照応・代名詞' : 'Coreference',
          },
          {
            y: 226,
            title: language === 'ja' ? 'ヘッド h (8)' : 'Head h (8)',
            qkv: 'Q_h K_h V_h',
            sub: language === 'ja' ? '局所・意味関係' : 'Local / Semantic',
          },
        ].map((h, idx) => (
          <g key={h.title}>
            <path
              d={`M 192 150 L 200 150 L 200 ${h.y} L 208 ${h.y}`}
              fill="none"
              stroke="rgba(240,239,233,0.4)"
              strokeWidth="1.2"
              markerEnd="url(#arrow-mh)"
            />
            <rect
              x="212"
              y={h.y - 30}
              width="124"
              height="60"
              rx="8"
              fill={idx === 0 ? '#1e1e1e' : '#181818'}
              stroke={idx === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.16)'}
            />
            <text x="274" y={h.y - 14} textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {h.title} · d_k=64
            </text>
            <text x="274" y={h.y + 2} textAnchor="middle" fill="#b8b7b0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              {h.qkv}
            </text>
            <text x="274" y={h.y + 18} textAnchor="middle" fill="#9b9a94" fontSize="9">
              {h.sub}
            </text>
            <path
              d={`M 336 ${h.y} L 548 ${h.y} L 548 150 L 564 150`}
              fill="none"
              stroke="rgba(240,239,233,0.38)"
              strokeWidth="1.2"
              markerEnd="url(#arrow-mh)"
            />
          </g>
        ))}

        {/* Causal mask callout, kept below the signal paths so it never covers them */}
        <rect x="352" y="282" width="174" height="150" rx="10" fill="#171717" stroke="rgba(255,255,255,0.14)" />
        <text x="439" y="302" textAnchor="middle" fill="#d8d7d1" fontSize="10" fontWeight="600">
          {language === 'ja' ? 'Causalマスク (T × T)' : 'Causal Mask (T × T)'}
        </text>
        <text x="439" y="316" textAnchor="middle" fill="#7d7c76" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja' ? '未来の j > i を −∞ で遮断' : 'mask future j > i with −∞'}
        </text>
        {maskCells.map((row, r) =>
          row.map((allowed, c) => (
            <g key={`${r}-${c}`}>
              <rect
                x={391 + c * 24}
                y={326 + r * 22}
                width="20"
                height="18"
                rx="3"
                fill={allowed ? 'rgba(230,230,228,0.82)' : 'rgba(255,255,255,0.06)'}
              />
              <text
                x={401 + c * 24}
                y={338 + r * 22}
                textAnchor="middle"
                fill={allowed ? '#111111' : '#6e6d67'}
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {allowed ? '✓' : '−∞'}
              </text>
            </g>
          ))
        )}
        <text x="439" y="424" textAnchor="middle" fill="#8f8e88" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          softmax(QKᵀ/√d_k + M)
        </text>

        {/* Concat + W^O output */}
        <rect x="568" y="108" width="124" height="84" rx="8" fill="#e6e6e4" />
        <text x="630" y="136" textAnchor="middle" fill="#111110" fontSize="11.5" fontWeight="600">
          {language === 'ja' ? '結合 + W^O' : 'Concat + W^O'}
        </text>
        <line x1="584" y1="146" x2="676" y2="146" stroke="rgba(17,17,17,0.16)" />
        <text x="630" y="164" textAnchor="middle" fill="#3a3936" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          [B, T, 8×64]
        </text>
        <text x="630" y="179" textAnchor="middle" fill="#52514d" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          → [B, T, 512]
        </text>

        {/* Vertical ellipsis between Head 2 and Head h */}
        <text x="274" y="189" textAnchor="middle" fill="#6d6c66" fontSize="13" fontFamily="JetBrains Mono, monospace">
          ⋮
        </text>
      </svg>
    );
  }

  if (id === 'model-merging') {
    return (
      <svg
        viewBox="0 0 720 270"
        className="w-full h-auto block"
        role="img"
        aria-label={
          language === 'ja'
            ? '重み空間におけるModel Mergingの幾何図'
            : 'Weight-space model merging geometry diagram'
        }
      >
        <defs>
          <marker id="arrow-w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.75)" />
          </marker>
          <marker id="arrow-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(160,159,152,0.7)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="268" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />

        {/* Subtle loss basin contours */}
        <ellipse cx="360" cy="145" rx="250" ry="96" fill="none" stroke="rgba(255,255,255,0.05)" strokeDasharray="4 6" />
        <ellipse cx="360" cy="145" rx="170" ry="64" fill="none" stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" />

        {/* Constant-norm SLERP arc */}
        <path
          d="M 245 78 Q 360 32 475 88"
          fill="none"
          stroke="rgba(240,239,233,0.45)"
          strokeWidth="1.4"
          strokeDasharray="5 4"
        />
        <text x="360" y="42" textAnchor="middle" fill="#b8b7b0" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja' ? 'SLERP 弧（ノルム一定）' : 'SLERP arc (constant norm)'}
        </text>

        {/* Linear midpoint chord */}
        <line x1="245" y1="78" x2="475" y2="88" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />

        {/* Base model θ0 */}
        <circle cx="360" cy="212" r="7" fill="#f0efe9" />
        <text x="360" y="238" textAnchor="middle" fill="#f0efe9" fontSize="12" fontFamily="JetBrains Mono, monospace">
          θ₀ ({language === 'ja' ? '事前学習モデル' : 'Pretrained base'})
        </text>

        {/* Task vectors */}
        <line x1="354" y1="206" x2="251" y2="85" stroke="rgba(240,239,233,0.6)" strokeWidth="1.5" markerEnd="url(#arrow-m)" />
        <line x1="366" y1="206" x2="469" y2="95" stroke="rgba(240,239,233,0.6)" strokeWidth="1.5" markerEnd="url(#arrow-m)" />

        <text x="275" y="158" textAnchor="end" fill="#a8a7a0" fontSize="11" fontFamily="JetBrains Mono, monospace">
          τ_A = θ_A − θ₀
        </text>
        <text x="446" y="158" textAnchor="start" fill="#a8a7a0" fontSize="11" fontFamily="JetBrains Mono, monospace">
          τ_B = θ_B − θ₀
        </text>

        {/* Merged resultant vector */}
        <line x1="360" y1="205" x2="360" y2="70" stroke="#f0efe9" strokeWidth="1.9" markerEnd="url(#arrow-w)" />
        <circle cx="360" cy="60" r="6" fill="#e6e6e4" stroke="#0e0e0e" strokeWidth="2" />
        <rect x="292" y="110" width="136" height="24" rx="12" fill="#1b1b1b" stroke="rgba(255,255,255,0.16)" />
        <text x="360" y="126" textAnchor="middle" fill="#f0efe9" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          θ₀ + λ(τ_A + τ_B)
        </text>

        {/* Task A & B nodes */}
        <circle cx="245" cy="78" r="5.5" fill="#1e1e1e" stroke="#f0efe9" strokeWidth="1.6" />
        <text x="228" y="76" textAnchor="end" fill="#f0efe9" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          θ_A
        </text>
        <text x="228" y="91" textAnchor="end" fill="#8f8e88" fontSize="10">
          {language === 'ja' ? 'タスクA特化' : 'Specialist A'}
        </text>

        <circle cx="475" cy="88" r="5.5" fill="#1e1e1e" stroke="#f0efe9" strokeWidth="1.6" />
        <text x="492" y="86" textAnchor="start" fill="#f0efe9" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          θ_B
        </text>
        <text x="492" y="101" textAnchor="start" fill="#8f8e88" fontSize="10">
          {language === 'ja' ? 'タスクB特化' : 'Specialist B'}
        </text>

        {/* Right caption for TIES */}
        <text x="32" y="28" fill="#8f8e88" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja'
            ? '線形モード接続性 · 共通の低損失領域'
            : 'Linear mode connectivity · Shared low-loss region'}
        </text>
      </svg>
    );
  }

  if (id === 'ties-merging-steps') {
    const rawRows = [
      { name: 'τ₁', vals: ['+0.8', '+0.1', '−0.7', '+0.2'] },
      { name: 'τ₂', vals: ['+0.6', '−0.9', '+0.3', '−0.8'] },
      { name: 'τ₃', vals: ['−0.5', '−0.5', '−0.6', '+0.1'] },
    ];
    const trimRows = [
      { name: 'τ̂₁', vals: [
        { t: '+0.8', keep: true }, { t: '0', keep: false }, { t: '−0.7', keep: true }, { t: '0', keep: false },
      ]},
      { name: 'τ̂₂', vals: [
        { t: '+0.6', keep: true }, { t: '−0.9', keep: true }, { t: '0', keep: false }, { t: '−0.8', keep: true },
      ]},
      { name: 'τ̂₃', vals: [
        { t: '−0.5', keep: true, conflict: true }, { t: '−0.5', keep: true }, { t: '−0.6', keep: true }, { t: '0', keep: false },
      ]},
    ];
    const elected = ['+', '−', '−', '−'];
    const merged = ['+0.70', '−0.70', '−0.65', '−0.80'];

    return (
      <svg
        viewBox="0 0 720 292"
        className="w-full h-auto block"
        role="img"
        aria-label={
          language === 'ja'
            ? 'TIES-Mergingの3段階（Trim・Elect Sign・Disjoint Merge）具体例図'
            : 'TIES-Merging 3-step example diagram: Trim, Elect Sign, Disjoint Merge'
        }
      >
        <defs>
          <marker id="arrow-ties" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.65)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="290" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />
        <text x="28" y="28" fill="#8f8e88" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja'
            ? '例: しきい値 |τ| ≥ 0.4 のもとで、3つのタスクベクトルを4つのパラメータ次元 (w₁…w₄) について統合'
            : 'Example: merging 3 task vectors across 4 parameter dimensions (w₁…w₄) with threshold |τ| ≥ 0.4'}
        </text>

        {/* Panel 0: Raw deltas */}
        <rect x="24" y="48" width="178" height="176" rx="10" fill="#181818" stroke="rgba(255,255,255,0.12)" />
        <text x="113" y="69" textAnchor="middle" fill="#b8b7b0" fontSize="10" fontWeight="600">
          {language === 'ja' ? '元の差分 τ = θ − θ₀' : 'Raw Deltas τ = θ − θ₀'}
        </text>
        {['w₁', 'w₂', 'w₃', 'w₄'].map((col, c) => (
          <text key={col} x={68 + c * 36} y="89" textAnchor="middle" fill="#6f6e68" fontSize="9" fontFamily="JetBrains Mono, monospace">{col}</text>
        ))}
        {rawRows.map((row, r) => (
          <g key={row.name}>
            <text x="38" y={118 + r * 32} fill="#9b9a94" fontSize="10" fontFamily="JetBrains Mono, monospace">{row.name}</text>
            {row.vals.map((val, c) => (
              <g key={c}>
                <rect x={52 + c * 36} y={103 + r * 32} width="32" height="22" rx="4" fill="#202020" />
                <text x={68 + c * 36} y={118 + r * 32} textAnchor="middle" fill="#deddd7" fontSize="9" fontFamily="JetBrains Mono, monospace">{val}</text>
              </g>
            ))}
          </g>
        ))}
        <text x="113" y="210" textAnchor="middle" fill="#6f6e68" fontSize="8.5">
          {language === 'ja' ? '小さなノイズや逆符号が混在' : 'noisy small & opposing entries'}
        </text>

        {/* Arrow -> Trim */}
        <line x1="202" y1="136" x2="222" y2="136" stroke="rgba(240,239,233,0.55)" strokeWidth="1.25" markerEnd="url(#arrow-ties)" />

        {/* Panel 1: Trim */}
        <rect x="226" y="48" width="178" height="176" rx="10" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="315" y="69" textAnchor="middle" fill="#f0efe9" fontSize="10" fontWeight="600">
          1. Trim (|τ| ≥ 0.4)
        </text>
        {['w₁', 'w₂', 'w₃', 'w₄'].map((col, c) => (
          <text key={col} x={270 + c * 36} y="89" textAnchor="middle" fill="#6f6e68" fontSize="9" fontFamily="JetBrains Mono, monospace">{col}</text>
        ))}
        {trimRows.map((row, r) => (
          <g key={row.name}>
            <text x="240" y={118 + r * 32} fill="#9b9a94" fontSize="10" fontFamily="JetBrains Mono, monospace">{row.name}</text>
            {row.vals.map((cell, c) => (
              <g key={c}>
                <rect
                  x={254 + c * 36}
                  y={103 + r * 32}
                  width="32"
                  height="22"
                  rx="4"
                  fill={cell.keep ? (cell.conflict ? '#1f1f1f' : '#2a2a28') : '#141414'}
                  stroke={cell.conflict ? 'rgba(240,239,233,0.38)' : 'none'}
                  strokeDasharray={cell.conflict ? '2 2' : undefined}
                />
                <text
                  x={270 + c * 36}
                  y={118 + r * 32}
                  textAnchor="middle"
                  fill={cell.keep ? (cell.conflict ? '#9b9a94' : '#f0efe9') : '#55544f'}
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {cell.t}
                </text>
              </g>
            ))}
          </g>
        ))}
        <text x="315" y="210" textAnchor="middle" fill="#8f8e88" fontSize="8.5">
          {language === 'ja' ? '微小値を 0 にして信号を保存' : 'zero tiny values, keep top signal'}
        </text>

        {/* Arrow -> Elect Sign */}
        <line x1="404" y1="136" x2="424" y2="136" stroke="rgba(240,239,233,0.55)" strokeWidth="1.25" markerEnd="url(#arrow-ties)" />

        {/* Panel 2: Elect Sign */}
        <rect x="428" y="48" width="124" height="176" rx="10" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="490" y="69" textAnchor="middle" fill="#f0efe9" fontSize="10" fontWeight="600">
          2. Elect Sign
        </text>
        <text x="490" y="87" textAnchor="middle" fill="#7d7c76" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          sgn(Σ τ̂_i)
        </text>
        {['w₁: +0.9', 'w₂: −1.4', 'w₃: −1.3', 'w₄: −0.8'].map((label, i) => (
          <g key={label}>
            <text x="442" y={118 + i * 26} fill="#a8a7a0" fontSize="9.5" fontFamily="JetBrains Mono, monospace">{label}</text>
            <rect x="514" y={104 + i * 26} width="24" height="20" rx="4" fill="#e6e6e4" />
            <text x="526" y={118 + i * 26} textAnchor="middle" fill="#111110" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {elected[i]}
            </text>
          </g>
        ))}

        {/* Arrow -> Disjoint Merge */}
        <line x1="552" y1="136" x2="572" y2="136" stroke="rgba(240,239,233,0.55)" strokeWidth="1.25" markerEnd="url(#arrow-ties)" />

        {/* Panel 3: Disjoint Merge */}
        <rect x="576" y="48" width="120" height="176" rx="10" fill="#e6e6e4" />
        <text x="636" y="69" textAnchor="middle" fill="#111110" fontSize="10" fontWeight="600">
          3. Disjoint
        </text>
        <text x="636" y="84" textAnchor="middle" fill="#4f4e4a" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja' ? '同符号のみ平均' : 'agreeing mean'}
        </text>
        {merged.map((v, i) => (
          <g key={v}>
            <rect x="596" y={102 + i * 26} width="80" height="21" rx="4" fill="#141414" />
            <text x="636" y={116 + i * 26} textAnchor="middle" fill="#f0efe9" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {v}
            </text>
          </g>
        ))}

        {/* Bottom formula summary bar */}
        <rect x="24" y="238" width="672" height="36" rx="8" fill="#1a1a1a" stroke="rgba(255,255,255,0.09)" />
        <text x="360" y="260" textAnchor="middle" fill="#deddd7" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja'
            ? 'w₁: τ̂₃(−0.5) は選ばれた符号「+」と逆のため除外 → (+0.8 + 0.6) / 2 = +0.70  |  θ_merge = θ₀ + λ · τ_m'
            : 'w₁: τ̂₃(−0.5) disagrees with elected "+" → excluded → (+0.8 + 0.6) / 2 = +0.70  |  θ_merge = θ₀ + λ · τ_m'}
        </text>
      </svg>
    );
  }

  if (id === 'h-net-routing-smoothing') {
    const probs = [
      { label: 'b₁', p: 1.0, sel: true },
      { label: 'b₂', p: 0.18, sel: false },
      { label: 'b₃', p: 0.24, sel: false },
      { label: 'b₄', p: 0.82, sel: true },
      { label: 'b₅', p: 0.31, sel: false },
      { label: 'b₆', p: 0.74, sel: true },
    ];
    return (
      <svg
        viewBox="0 0 720 296"
        className="w-full h-auto block"
        role="img"
        aria-label={
          language === 'ja'
            ? 'H-Netのルーティング境界確率とEMAスムージング詳細図'
            : 'H-Net routing boundary probability and EMA smoothing diagram'
        }
      >
        <defs>
          <marker id="arrow-rs" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.65)" />
          </marker>
        </defs>

        <rect x="1" y="1" width="718" height="294" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />
        <text x="28" y="28" fill="#8f8e88" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja'
            ? '上段: コサイン類似度による境界確率 p_t と判定 b_t  /  下段: EMAスムージングの補間'
            : 'Top: boundary probability p_t & threshold b_t  /  Bottom: causal EMA smoothing'}
        </text>

        {/* Top panel: boundary probabilities */}
        <rect x="28" y="46" width="664" height="114" rx="10" fill="#181818" stroke="rgba(255,255,255,0.12)" />
        {/* Threshold line p = 0.5 */}
        <line x1="68" y1="100" x2="668" y2="100" stroke="rgba(240,239,233,0.42)" strokeDasharray="4 4" strokeWidth="1.2" />
        <text x="64" y="103" textAnchor="end" fill="#b8b7b0" fontSize="9" fontFamily="JetBrains Mono, monospace">0.5</text>
        <text x="64" y="66" textAnchor="end" fill="#6f6e68" fontSize="8.5" fontFamily="JetBrains Mono, monospace">1.0</text>
        <text x="64" y="141" textAnchor="end" fill="#6f6e68" fontSize="8.5" fontFamily="JetBrains Mono, monospace">0.0</text>

        {probs.map((item, i) => {
          const cx = 128 + i * 96;
          const barH = Math.round(item.p * 74);
          const barY = 138 - barH;
          return (
            <g key={item.label}>
              <rect
                x={cx - 18}
                y={barY}
                width="36"
                height={barH}
                rx="4"
                fill={item.sel ? '#e6e6e4' : 'rgba(255,255,255,0.16)'}
              />
              <text x={cx} y={barY - 5} textAnchor="middle" fill={item.sel ? '#f0efe9' : '#8f8e88'} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                p={item.p.toFixed(2)}
              </text>
              <text x={cx} y={152} textAnchor="middle" fill={item.sel ? '#f0efe9' : '#7d7c76'} fontSize="9" fontFamily="JetBrains Mono, monospace">
                {item.label}={item.sel ? '1' : '0'}
              </text>
              {/* Connector down to EMA */}
              <line
                x1={cx}
                y1={160}
                x2={cx}
                y2={182}
                stroke={item.sel ? 'rgba(240,239,233,0.65)' : 'rgba(255,255,255,0.18)'}
                strokeWidth={item.sel ? '1.4' : '1'}
                strokeDasharray={item.sel ? undefined : '3 3'}
                markerEnd="url(#arrow-rs)"
              />
            </g>
          );
        })}

        {/* Bottom panel: EMA smoothing */}
        <rect x="28" y="186" width="664" height="88" rx="10" fill="#181818" stroke="rgba(255,255,255,0.12)" />
        <text x="44" y="206" fill="#d8d7d1" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          z̄_t = p_t · ẑ_t + (1 − p_t) · z̄_{'{t−1}'}
        </text>
        {probs.map((item, i) => {
          const cx = 128 + i * 96;
          return (
            <g key={`ema-${item.label}`}>
              <rect
                x={cx - 34}
                y={216}
                width="68"
                height="38"
                rx="6"
                fill={item.sel ? '#262624' : '#1d1d1c'}
                stroke={item.sel ? 'rgba(240,239,233,0.42)' : 'rgba(255,255,255,0.12)'}
              />
              <text x={cx} y={232} textAnchor="middle" fill="#f0efe9" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                z̄_{i + 1}
              </text>
              <text x={cx} y={246} textAnchor="middle" fill="#9b9a94" fontSize="8">
                {item.sel
                  ? (language === 'ja' ? '新状態を強く反映' : 'snap to new chunk')
                  : (language === 'ja' ? '前状態を大きく保持' : 'keep prev state')}
              </text>
              {i < probs.length - 1 && (
                <line
                  x1={cx + 34}
                  y1={235}
                  x2={cx + 62}
                  y2={235}
                  stroke="rgba(240,239,233,0.4)"
                  strokeWidth="1.2"
                  markerEnd="url(#arrow-rs)"
                />
              )}
            </g>
          );
        })}
        <text x="360" y="268" textAnchor="middle" fill="#8f8e88" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          {language === 'ja'
            ? 'p_t が連続値なので、誤差逆伝播の勾配が途切れずに q_t・k_{t−1} へ届きます'
            : 'Because p_t is continuous, gradients flow cleanly back into q_t and k_{t−1}'}
        </text>
      </svg>
    );
  }

  // H-Net pipeline diagram
  return (
    <svg
      viewBox="0 0 720 265"
      className="w-full h-auto block"
      role="img"
      aria-label={
        language === 'ja'
          ? 'H-Netの動的チャンキング階層パイプライン図'
          : 'H-Net hierarchical dynamic chunking pipeline diagram'
      }
    >
      <defs>
        <marker id="arrow-h" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(240,239,233,0.65)" />
        </marker>
      </defs>

      <rect x="1" y="1" width="718" height="263" rx="14" fill="#141414" stroke="rgba(255,255,255,0.08)" />
      <text x="28" y="28" fill="#8f8e88" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
        {language === 'ja'
          ? '生バイト列 (T) → 動的チャンキング (M &lt; T) → デチャンキング (T)'
          : 'Raw bytes (T) → Dynamic Chunking (M &lt; T) → Dechunking (T)'}
      </text>

      {/* Bottom byte-level row */}
      <rect x="28" y="172" width="110" height="54" rx="8" fill="#1b1b1b" stroke="rgba(255,255,255,0.18)" />
      <text x="83" y="196" textAnchor="middle" fill="#f0efe9" fontSize="12" fontWeight="600">
        {language === 'ja' ? 'エンコーダ' : 'Encoder'}
      </text>
      <text x="83" y="213" textAnchor="middle" fill="#8f8e88" fontSize="10" fontFamily="JetBrains Mono, monospace">
        x₁ … x_T
      </text>

      {/* Skip residual connection */}
      <path
        d="M 138 206 L 580 206"
        fill="none"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
        markerEnd="url(#arrow-h)"
      />
      <text x="360" y="224" textAnchor="middle" fill="#777670" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        {language === 'ja' ? 'バイトレベルの残差スキップ' : 'byte-level residual skip'}
      </text>

      {/* Router module */}
      <path d="M 138 186 L 170 186 L 170 116 L 184 116" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      <rect x="188" y="84" width="112" height="64" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.22)" />
      <text x="244" y="109" textAnchor="middle" fill="#f0efe9" fontSize="11.5" fontWeight="600">
        {language === 'ja' ? 'ルーター' : 'Router'}
      </text>
      <text x="244" y="126" textAnchor="middle" fill="#b6b5ae" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        p_t = ½(1−cos)
      </text>
      <text x="244" y="140" textAnchor="middle" fill="#8f8e88" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {language === 'ja' ? 'p_t ≥ 0.5 なら b_t = 1' : 'b_t = 1 if p_t ≥ 0.5'}
      </text>

      {/* Main network (compressed) */}
      <line x1="300" y1="116" x2="318" y2="116" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" />
      <path d="M 318 116 L 318 82 L 326 82" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      <rect x="330" y="54" width="128" height="58" rx="8" fill="#e6e6e4" />
      <text x="394" y="80" textAnchor="middle" fill="#111110" fontSize="12" fontWeight="600">
        {language === 'ja' ? '主ネットワーク' : 'Main Network'}
      </text>
      <text x="394" y="97" textAnchor="middle" fill="#4f4e4a" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        {language === 'ja' ? 'M 個のチャンク (L_ratio)' : 'M chunks (L_ratio)'}
      </text>

      {/* Upsample + Smoothing EMA */}
      <path d="M 458 82 L 472 82 L 472 116 L 478 116" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      {/* p_t guidance arrow directly into Smoothing */}
      <path d="M 244 148 L 244 162 L 516 162 L 516 150" fill="none" stroke="rgba(240,239,233,0.3)" strokeWidth="1.1" strokeDasharray="3 3" markerEnd="url(#arrow-h)" />
      <text x="380" y="157" textAnchor="middle" fill="#8f8e88" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {language === 'ja' ? 'p_t の勾配経路' : 'p_t gradient path'}
      </text>

      <rect x="482" y="84" width="102" height="64" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.22)" />
      <text x="533" y="109" textAnchor="middle" fill="#f0efe9" fontSize="11.5" fontWeight="600">
        {language === 'ja' ? 'スムージング' : 'Smoothing'}
      </text>
      <text x="533" y="126" textAnchor="middle" fill="#b6b5ae" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        EMA(ẑ_t, p_t)
      </text>
      <text x="533" y="140" textAnchor="middle" fill="#8f8e88" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {language === 'ja' ? 'アップサンプル → T' : 'upsample → T'}
      </text>

      {/* Decoder */}
      <path d="M 584 116 L 602 116 L 602 170" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      <rect x="582" y="172" width="110" height="54" rx="8" fill="#1b1b1b" stroke="rgba(255,255,255,0.18)" />
      <text x="637" y="196" textAnchor="middle" fill="#f0efe9" fontSize="12" fontWeight="600">
        {language === 'ja' ? 'デコーダ' : 'Decoder'}
      </text>
      <text x="637" y="213" textAnchor="middle" fill="#8f8e88" fontSize="10" fontFamily="JetBrains Mono, monospace">
        {language === 'ja' ? '次のバイトのロジット' : 'next byte logits'}
      </text>
    </svg>
  );
}
