import { useRef, type FormEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder: string;
  submitLabel: string;
  clearLabel: string;
  variant: 'hero' | 'compact';
}

/** Razor-pointed four-point flare star matched directly to the reference screenshot */
function FlareStar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 28"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16 1 C16.35 10.6 18.9 13.45 31 14 C18.9 14.55 16.35 17.4 16 27 C15.65 17.4 13.1 14.55 1 14 C13.1 13.45 15.65 10.6 16 1 Z" />
    </svg>
  );
}

export function SearchBox({
  value,
  onChange,
  onSubmit,
  placeholder,
  submitLabel,
  clearLabel,
  variant,
}: SearchBoxProps) {
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSubmit(value);
    }
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  if (variant === 'compact') {
    return (
      <form
        onSubmit={handleFormSubmit}
        role="search"
        className="w-full max-w-[680px] bg-[#e1e1e1] rounded-[16px] sm:rounded-[18px] px-4 sm:px-5 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-white/80 focus-within:ring-offset-2 focus-within:ring-offset-[#111111]"
      >
        <input
          ref={(el) => {
            inputRef.current = el;
          }}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-w-0 bg-transparent text-[16px] sm:text-[15px] text-[#111111] placeholder:text-[#595959] outline-none"
        />
        {value.trim().length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={clearLabel}
            className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[#595959] hover:text-[#111111] hover:bg-black/8 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label={submitLabel}
          className="shrink-0 h-[34px] w-[52px] rounded-full bg-[#111111] text-white flex items-center justify-center hover:bg-[#222222] active:scale-[0.97] transition-all duration-150 cursor-pointer"
        >
          <FlareStar className="w-[24px] h-[21px]" />
        </button>
      </form>
    );
  }

  /*
   * Hero box — exact pixel proportions from 1920x1080 reference:
   *   box:         850 x 97  (44.27vw, aspect 850/97, radius ~21px = 1.09vw, fill #e1e1e1)
   *   placeholder: left 19px (0.99vw), top 16px (~0.83vw for visual ink top 19px), size 18.8px (0.98vw), #595959
   *   pill button: right 14px (0.73vw), bottom 11px (0.57vw), 60 x 37 (3.125vw x 1.93vw), fill #111111
   *   star glyph:  ~28 x 24 inside pill, crisp razor-pointed white flare
   */
  return (
    <form
      onSubmit={handleFormSubmit}
      role="search"
      className="relative w-[min(92vw,580px)] lg:w-[min(85vw,44.27vw)] lg:min-w-[540px] lg:max-w-[850px] h-[92px] sm:h-auto sm:min-h-[82px] sm:aspect-[850/97] bg-[#e1e1e1] rounded-[18px] sm:rounded-[clamp(16px,1.09vw,24px)] focus-within:ring-2 focus-within:ring-white/80 focus-within:ring-offset-2 focus-within:ring-offset-[#111111]"
    >
      <textarea
        ref={(el) => {
          inputRef.current = el;
        }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className="absolute inset-0 w-full h-full resize-none bg-transparent outline-none text-[#111111] placeholder:text-[#595959] pt-3.5 sm:pt-[clamp(12px,0.82vw,20px)] pl-4 sm:pl-[clamp(14px,0.99vw,24px)] pr-[76px] sm:pr-[clamp(66px,4.5vw,92px)] pb-3 sm:pb-[clamp(10px,0.6vw,16px)] text-[16px] sm:text-[clamp(14px,0.98vw,21px)] leading-[1.25] tracking-[-0.015em]"
      />
      <button
        type="submit"
        aria-label={submitLabel}
        className="absolute right-3 bottom-2.5 sm:right-[clamp(9px,0.73vw,18px)] sm:bottom-[clamp(8px,0.57vw,14px)] w-[52px] h-[34px] sm:w-[clamp(48px,3.125vw,76px)] sm:h-[clamp(30px,1.93vw,46px)] rounded-full bg-[#111111] text-white flex items-center justify-center hover:bg-[#1e1e1e] active:scale-[0.97] transition-all duration-150 cursor-pointer"
      >
        <FlareStar className="w-[53%] h-[68%]" />
      </button>
    </form>
  );
}
