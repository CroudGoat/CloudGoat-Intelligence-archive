import { useLayoutEffect, useRef } from 'react';
import katex from 'katex';

interface MathTexProps {
  tex: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Safely renders a TeX expression using KaTeX via direct DOM API (`katex.render`)
 * with `trust: false` so untrusted macros cannot inject HTML or executable links.
 */
export function MathTex({ tex, displayMode = false, className = '' }: MathTexProps) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      katex.render(tex, el, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
        output: 'htmlAndMathml',
      });
    } catch {
      el.textContent = tex;
    }
  }, [tex, displayMode]);

  if (displayMode) {
    return (
      <div
        ref={(node) => {
          ref.current = node;
        }}
        className={`tex-display ${className}`}
      />
    );
  }

  return (
    <span
      ref={(node) => {
        ref.current = node;
      }}
      className={`tex-inline ${className}`}
    />
  );
}
