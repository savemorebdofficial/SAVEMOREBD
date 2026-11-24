import { Fragment } from "react";

const pattern = /((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)\]'"])/gi;

/** Renders text with every web address turned into a tappable link. */
export function LinkText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(pattern);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part.startsWith("http") ? part : `https://${part}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} className="break-all font-semibold text-brand underline underline-offset-2">
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}

export function externalHref(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}
