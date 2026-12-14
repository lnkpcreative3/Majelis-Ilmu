import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUp } from 'lucide-react';

interface QuestionComposerProps {
  onSubmit: (question: string) => void;
  isLoading: boolean;
  placeholder?: string;
  submitLabel?: string;
  compact?: boolean;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function QuestionComposer({
  onSubmit,
  isLoading,
  placeholder = 'Tulis pertanyaan seputar aqidah, ibadah, keluarga, atau muamalah...',
  submitLabel = 'Kirim Pertanyaan',
  compact = false,
  inputRef,
}: QuestionComposerProps) {
  const [value, setValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = inputRef ?? internalRef;

  const submitCurrent = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setValidationError('Mohon tulis pertanyaan terlebih dahulu sebelum mengirim.');
      textareaRef.current?.focus();
      return;
    }
    if (trimmed.length > 2000) {
      setValidationError('Pertanyaan maksimal 2.000 karakter agar rujukan lebih fokus.');
      return;
    }
    setValidationError(null);
    onSubmit(trimmed);
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    submitCurrent();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isLoading) {
        submitCurrent();
      }
    }
  };

  const handleInput = (nextValue: string) => {
    setValue(nextValue);
    if (validationError && nextValue.trim()) {
      setValidationError(null);
    }
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, compact ? 140 : 200)}px`;
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full">
      <div
        className={`rounded-2xl border bg-white transition-colors duration-150 ${
          validationError
            ? 'border-[#9B2C2C]/60'
            : 'border-[#DDD4C5] focus-within:border-[#1B4332]/65'
        } shadow-[0_2px_12px_rgba(27,67,50,0.04)]`}
      >
        <label htmlFor={compact ? 'followup-question-input' : 'main-question-input'} className="sr-only">
          Tulis pertanyaan agama Islam
        </label>
        <textarea
          ref={textareaRef}
          id={compact ? 'followup-question-input' : 'main-question-input'}
          rows={compact ? 2 : 3}
          value={value}
          disabled={isLoading}
          onChange={(e) => handleInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-invalid={validationError ? 'true' : 'false'}
          aria-describedby={validationError ? 'question-validation-error' : undefined}
          className={`w-full resize-none bg-transparent text-[0.98rem] leading-relaxed text-[#1E2421] placeholder:text-[#7F8B85] focus:outline-none disabled:opacity-60 ${
            compact ? 'px-4 pt-3.5 pb-2 sm:px-5' : 'px-5 pt-5 pb-3 sm:px-6'
          }`}
        />

        <div
          className={`flex items-center justify-end sm:justify-between gap-3 border-t border-[#EFEAE0] ${
            compact ? 'px-4 py-2.5 sm:px-5' : 'px-4 py-3 sm:px-6'
          }`}
        >
          <span className="hidden sm:inline text-xs text-[#6B7771]">
            Tekan Enter untuk mengirim · Shift + Enter untuk baris baru
          </span>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2 text-sm font-medium text-[#FAF8F5] transition-colors duration-150 hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isLoading ? 'Menelusuri...' : submitLabel}</span>
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {validationError && (
        <p
          id="question-validation-error"
          role="alert"
          className="mt-2 text-xs font-medium text-[#9B2C2C]"
        >
          {validationError}
        </p>
      )}
    </form>
  );
}
