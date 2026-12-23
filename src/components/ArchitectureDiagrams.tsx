import type { DiagramId, Language } from '../types/archive';

interface ArchitectureDiagramProps {
  id: DiagramId;
  language: Language;
}

export function ArchitectureDiagram({ id, language }: ArchitectureDiagramProps) {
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
          { y: 58, label: 'Q', sub: language === 'ja' ? 'Query' : 'Query' },
          { y: 130, label: 'K', sub: language === 'ja' ? 'Key' : 'Key' },
          { y: 202, label: 'V', sub: language === 'ja' ? 'Value' : 'Value' },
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
          MatMul
        </text>

        {/* Scale */}
        <line x1="246" y1="94" x2="274" y2="94" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <rect x="278" y="68" width="84" height="52" rx="8" fill="#181818" stroke="rgba(255,255,255,0.16)" />
        <text x="320" y="92" textAnchor="middle" fill="#f0efe9" fontSize="12" fontFamily="JetBrains Mono, monospace">
          ÷ √d_k
        </text>
        <text x="320" y="109" textAnchor="middle" fill="#8f8e88" fontSize="9.5">
          Scale &amp; Mask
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
          Head i
        </text>

        {/* Concat + WO */}
        <line x1="580" y1="176" x2="606" y2="176" stroke="rgba(240,239,233,0.45)" strokeWidth="1.25" markerEnd="url(#arrow-ink)" />
        <rect x="610" y="140" width="84" height="72" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.24)" />
        <text x="652" y="168" textAnchor="middle" fill="#f0efe9" fontSize="11.5" fontWeight="600">
          Concat
        </text>
        <line x1="622" y1="178" x2="682" y2="178" stroke="rgba(255,255,255,0.12)" />
        <text x="652" y="196" textAnchor="middle" fill="#d4d3cd" fontSize="11" fontFamily="JetBrains Mono, monospace">
          × W^O
        </text>

        {/* Caption tag inside */}
        <text x="28" y="28" fill="#8f8e88" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          h parallel heads · d_k = d_model / h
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
          SLERP arc (constant norm)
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
          Linear mode connectivity · Shared loss basin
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
        Raw bytes (T) → Dynamic Chunking (M &lt; T) → Dechunking (T)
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
        byte-level residual skip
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
        b_t = 1 if p_t ≥ 0.5
      </text>

      {/* Main network (compressed) */}
      <line x1="300" y1="116" x2="318" y2="116" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" />
      <path d="M 318 116 L 318 82 L 326 82" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      <rect x="330" y="54" width="128" height="58" rx="8" fill="#e6e6e4" />
      <text x="394" y="80" textAnchor="middle" fill="#111110" fontSize="12" fontWeight="600">
        {language === 'ja' ? '主ネットワーク' : 'Main Network'}
      </text>
      <text x="394" y="97" textAnchor="middle" fill="#4f4e4a" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        M chunks (L_ratio)
      </text>

      {/* Upsample + Smoothing EMA */}
      <path d="M 458 82 L 472 82 L 472 116 L 478 116" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      {/* p_t guidance arrow directly into Smoothing */}
      <path d="M 244 148 L 244 162 L 516 162 L 516 150" fill="none" stroke="rgba(240,239,233,0.3)" strokeWidth="1.1" strokeDasharray="3 3" markerEnd="url(#arrow-h)" />
      <text x="380" y="157" textAnchor="middle" fill="#8f8e88" fontSize="9" fontFamily="JetBrains Mono, monospace">
        p_t gradient path
      </text>

      <rect x="482" y="84" width="102" height="64" rx="8" fill="#1c1c1c" stroke="rgba(255,255,255,0.22)" />
      <text x="533" y="109" textAnchor="middle" fill="#f0efe9" fontSize="11.5" fontWeight="600">
        {language === 'ja' ? 'スムージング' : 'Smoothing'}
      </text>
      <text x="533" y="126" textAnchor="middle" fill="#b6b5ae" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        EMA(ẑ_t, p_t)
      </text>
      <text x="533" y="140" textAnchor="middle" fill="#8f8e88" fontSize="9" fontFamily="JetBrains Mono, monospace">
        upsample → T
      </text>

      {/* Decoder */}
      <path d="M 584 116 L 602 116 L 602 170" fill="none" stroke="rgba(240,239,233,0.55)" strokeWidth="1.3" markerEnd="url(#arrow-h)" />
      <rect x="582" y="172" width="110" height="54" rx="8" fill="#1b1b1b" stroke="rgba(255,255,255,0.18)" />
      <text x="637" y="196" textAnchor="middle" fill="#f0efe9" fontSize="12" fontWeight="600">
        {language === 'ja' ? 'デコーダ' : 'Decoder'}
      </text>
      <text x="637" y="213" textAnchor="middle" fill="#8f8e88" fontSize="10" fontFamily="JetBrains Mono, monospace">
        next byte logits
      </text>
    </svg>
  );
}
