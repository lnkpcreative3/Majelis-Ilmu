import { Fragment } from 'react';
import {
  parseMarkdownBlocks,
  tokenizeInline,
  type MarkdownBlock,
} from '../utils/markdownParser';

function InlineRichText({ text }: { text: string }) {
  const tokens = tokenizeInline(text);
  return (
    <>
      {tokens.map((token, idx) => {
        if (token.type === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-[#162820]">
              {token.value}
            </strong>
          );
        }
        if (token.type === 'italic') {
          return (
            <em key={idx} className="italic text-[#35423C]">
              {token.value}
            </em>
          );
        }
        if (token.type === 'arabic') {
          return (
            <span
              key={idx}
              dir="rtl"
              lang="ar"
              className="font-arabic mx-1 inline-block text-[1.22em] leading-normal text-[#1B4332]"
            >
              {token.value}
            </span>
          );
        }
        return <Fragment key={idx}>{token.value}</Fragment>;
      })}
    </>
  );
}

function renderBlock(block: MarkdownBlock, index: number) {
  switch (block.type) {
    case 'heading': {
      const isSectionHeading = block.level <= 2;
      if (isSectionHeading) {
        return (
          <h3
            key={index}
            className="font-display mt-7 first:mt-0 mb-3 border-b border-[#C5A059]/35 pb-2 text-[1.45rem] font-semibold tracking-tight text-[#1B4332] leading-snug"
          >
            {block.text}
          </h3>
        );
      }
      return (
        <h4
          key={index}
          className="mt-5 mb-2 text-base font-semibold text-[#1B4332]"
        >
          {block.text}
        </h4>
      );
    }

    case 'blockquote':
      return (
        <blockquote
          key={index}
          className="my-5 rounded-xl border border-[#D4DFD8] bg-[#F4F7F5] px-5 py-5 sm:px-7 sm:py-6"
        >
          <div className="mb-3 flex items-center justify-center" aria-hidden="true">
            <span className="h-px w-12 bg-[#C5A059]/60" />
          </div>
          <div className="space-y-3">
            {block.lines.map((line, lineIdx) =>
              line.isArabic ? (
                <p
                  key={lineIdx}
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-right text-[1.45rem] sm:text-[1.65rem] leading-[2.2] text-[#153326]"
                >
                  {line.text}
                </p>
              ) : (
                <p
                  key={lineIdx}
                  className="text-[0.94rem] leading-[1.8] text-[#35453E]"
                >
                  <InlineRichText text={line.text} />
                </p>
              )
            )}
          </div>
          <div className="mt-3 flex items-center justify-center" aria-hidden="true">
            <span className="h-px w-12 bg-[#C5A059]/60" />
          </div>
        </blockquote>
      );

    case 'unordered-list':
      return (
        <ul
          key={index}
          className="my-3.5 space-y-2.5 pl-5 list-disc marker:text-[#C5A059] text-[0.96rem] leading-[1.78] text-[#28302C]"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="pl-1">
              <InlineRichText text={item} />
            </li>
          ))}
        </ul>
      );

    case 'ordered-list':
      return (
        <ol
          key={index}
          className="my-3.5 space-y-2.5 pl-5 list-decimal marker:font-medium marker:text-[#1B4332] text-[0.96rem] leading-[1.78] text-[#28302C]"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="pl-1">
              <InlineRichText text={item} />
            </li>
          ))}
        </ol>
      );

    case 'divider':
      return (
        <hr
          key={index}
          className="my-6 border-0 border-t border-[#C5A059]/35"
        />
      );

    case 'paragraph':
    default:
      return (
        <p
          key={index}
          className="my-3 text-[0.97rem] leading-[1.82] text-[#28302C]"
        >
          <InlineRichText text={block.text} />
        </p>
      );
  }
}

export function MarkdownContent({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content);
  return (
    <div className="max-w-none">
      {blocks.map((block, index) => renderBlock(block, index))}
    </div>
  );
}
