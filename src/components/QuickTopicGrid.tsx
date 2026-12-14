import type { QuickTopic } from '../types/chat';

interface QuickTopicGridProps {
  topics: readonly QuickTopic[];
  onSelectTopic: (topic: QuickTopic) => void;
  disabled: boolean;
}

export function QuickTopicGrid({
  topics,
  onSelectTopic,
  disabled,
}: QuickTopicGridProps) {
  return (
    <section aria-labelledby="quick-topics-heading" className="w-full">
      <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#C5A059]/35 pb-2.5">
        <h2
          id="quick-topics-heading"
          className="font-display text-xl sm:text-2xl font-semibold text-[#1B4332]"
        >
          Topik Cepat
        </h2>
        <span className="text-xs text-[#64716A]">
          Pilih tema untuk mulai bertanya
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => (
          <button
            key={topic.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectTopic(topic)}
            className="group flex min-h-24 flex-col justify-between rounded-xl border border-[#E5DDD0] bg-white px-5 py-4 text-left transition-colors duration-150 hover:border-[#1B4332]/45 hover:bg-[#F5F8F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-lg font-semibold text-[#1B4332] group-hover:text-[#123023]">
                {topic.label}
              </span>
              <span className="text-xs font-medium text-[#9A7B3E] tabular-nums">
                {topic.number}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5A6660]">
              {topic.subtitle}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
