type PageTitleProps = { eyebrow: string; title: string };

/* "Advance Advice / Experts Advice" title pattern from the Experts screen. */
export function PageTitle({ eyebrow, title }: PageTitleProps) {
  return (
    <div>
      <p className="text-base font-light text-muted-foreground md:text-lg">{eyebrow}</p>
      <h1 className="text-[2.1rem] leading-tight font-extrabold tracking-tight md:text-5xl">
        {title}
      </h1>
    </div>
  );
}
