import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import { formatAnswerForCopy } from '../utils/markdownParser';
import { MarkdownContent } from './MarkdownContent';

interface AnswerCardProps {
  message: ChatMessage;
  relatedQuestion?: string;
}

export function AnswerCard({ message, relatedQuestion }: AnswerCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const plainText = formatAnswerForCopy(
      message.content,
      message.sources,
      relatedQuestion
    );
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy method if clipboard API is restricted in iframe
      const textarea = document.createElement('textarea');
      textarea.value = plainText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const sources = message.sources ?? [];

  return (
    <article
      aria-label="Jawaban rujukan syar'i"
      className="rounded-2xl border border-[#E5DDD0] bg-white px-5 py-6 sm:px-8 sm:py-8 shadow-[0_1px_3px_rgba(27,67,50,0.04)]"
    >
      {/* Structured 3-part response with Amiri Arabic blockquotes */}
      <MarkdownContent content={message.content} />

      {/* Verified Reference Source Cards from Google Custom Search API */}
      <div className="mt-7 border-t border-[#C5A059]/35 pt-5">
        {sources.length > 0 && (
          <div className="mb-5">
            <p className="mb-3 text-xs font-medium tracking-wide text-[#5B6861]">
              Sumber Rujukan Artikel ({sources.length})
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {sources.map((source) => (
                <a
                  key={source.url}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E3DBD0] bg-[#FAF8F5] px-4 py-3 text-left transition-colors duration-150 hover:border-[#1B4332]/40 hover:bg-[#F1F5F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1B4332] group-hover:underline">
                      {source.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#64716A]">
                      {source.domain}
                    </p>
                  </div>
                  <ExternalLink
                    className="h-4 w-4 shrink-0 text-[#64716A] transition-colors group-hover:text-[#1B4332]"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Action Toolbar: Copy Answer */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#727E78] tabular-nums">
            {new Date(message.timestamp).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Jawaban telah disalin' : 'Salin Jawaban'}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0C3] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#1B4332] transition-colors duration-150 hover:border-[#1B4332]/45 hover:bg-[#EEF4F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
                <span>Salin Jawaban</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
