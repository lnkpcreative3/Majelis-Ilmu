import { FOOTER_DISCLAIMER } from '../utils/topics';

export function Footer() {
  return (
    <footer className="relative z-10 mt-auto border-t border-[#C5A059]/35 bg-[#FAF8F5]">
      <div className="mx-auto max-w-4xl px-4 py-7 text-center sm:px-6 lg:px-8">
        <p className="mx-auto max-w-2xl text-xs leading-relaxed text-[#5C6862]">
          {FOOTER_DISCLAIMER}
        </p>
      </div>
    </footer>
  );
}
