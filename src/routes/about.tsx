import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/layout/PageTitle";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — Save More" },
      {
        name: "description",
        content:
          "Save More helps people in Bangladesh discover reward points, cashback and smarter ways to travel.",
      },
      { property: "og:title", content: "About Us — Save More" },
      {
        property: "og:description",
        content: "Helping Bangladesh discover rewards, cashback and smarter travel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-5 md:px-8 md:pt-14">
      <PageTitle eyebrow="Save More" title="About Us" />
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
        We collect the travel deals, card rewards and cashback offers that most people never hear
        about — and share them with real stories from travellers and experts.
      </p>
    </div>
  );
}
