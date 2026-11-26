import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgePercent, CreditCard, Users } from "lucide-react";
import { PageTitle } from "@/components/layout/PageTitle";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — Save More" },
      {
        name: "description",
        content:
          "Save More helps travellers in Bangladesh find card rewards, cashback and travel deals, so every trip and outing costs less. Created by Mohammed Famid.",
      },
      { property: "og:title", content: "About Us — Save More" },
      {
        property: "og:description",
        content: "Helping travellers in Bangladesh get their trips and outings for less.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const pillars = [
  { icon: BadgePercent, title: "Deals worth knowing", body: "Hotel, resort, restaurant and travel offers gathered in one place." },
  { icon: CreditCard, title: "Your cards, working harder", body: "See which offers match the bank cards you already carry." },
  { icon: Users, title: "Advice you can trust", body: "Tips from experienced travellers and experts, not ads in disguise." },
];

function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-5 pb-16 md:px-8 md:pt-14">
      <PageTitle eyebrow="Save More" title="About Us" />

      <p className="mt-6 font-display text-xl leading-snug font-bold md:text-2xl">
        We believe a good trip shouldn't cost more than it needs to.
      </p>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
        Save More helps travellers in Bangladesh get their trips and outings for less. We bring
        together the card rewards, cashback and travel deals most people never hear about, and put
        them where you can find them when you need them.
      </p>

      <section aria-labelledby="serve-heading" className="mt-10">
        <h2 id="serve-heading" className="font-display text-sm font-black tracking-widest text-muted-foreground uppercase">What we do</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {pillars.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-3xl border border-outline-strong bg-card p-5">
              <Icon className="size-6 text-accent" aria-hidden />
              <p className="mt-3 font-display text-base font-bold">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="founder-heading" className="mt-10 rounded-3xl bg-header p-6 text-header-foreground shadow-card md:p-8">
        <h2 id="founder-heading" className="font-display text-sm font-black tracking-widest text-header-muted uppercase">A note from our creator</h2>
        <blockquote className="mt-4 font-display text-lg leading-relaxed md:text-xl">
          “Saving should feel simple. Our promise is to show you honest offers, clearly, so you can
          spend less and enjoy more of every journey.”
        </blockquote>
        <p className="mt-5 font-display font-bold">Mohammed Famid</p>
        <p className="text-sm text-header-muted">Creator of Save More</p>
      </section>

      <section aria-labelledby="partner-heading" className="mt-10">
        <h2 id="partner-heading" className="font-display text-sm font-black tracking-widest text-muted-foreground uppercase">Partner with Save More</h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          If you are a business, hotel, resort, airline or bank looking to feature offers, contact us at{" "}
          <a href="mailto:savemorebdofficial@gmail.com" className="font-semibold text-foreground underline underline-offset-2">savemorebdofficial@gmail.com</a>.
        </p>
      </section>

      <Button asChild className="mt-8 h-11 rounded-full bg-accent px-6 text-accent-foreground hover:bg-accent/90">
        <Link to="/discover">Start saving</Link>
      </Button>
    </div>
  );
}
