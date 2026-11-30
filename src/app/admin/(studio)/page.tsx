import Link from "next/link";

import {
  ArrowUpRight,
  Book,
  Eye,
  Pencil,
  Plus,
  Sparkle,
} from "@/components/icons";
import { formatShortDate } from "@/lib/format";
import { getAdminPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { rows, error } = await getAdminPosts();

  const stats = {
    total: rows.length,
    published: rows.filter((post) => post.published).length,
    recipes: rows.filter((post) => post.kind === "recipe").length,
    journal: rows.filter((post) => post.kind === "journal").length,
  };
  const recentPosts = rows.slice(0, 5);

  const cards = [
    { label: "Total entries", value: stats.total, hint: "Recipes and journal posts", icon: Book },
    { label: "Published", value: stats.published, hint: "Live on the website", icon: Eye },
    { label: "Recipes", value: stats.recipes, hint: "With ingredients and method", icon: Sparkle },
    { label: "Journal", value: stats.journal, hint: "Stories and field notes", icon: Pencil },
  ];

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-ink/70">
          Content could not be read just now, so the bundled copy is shown. Refresh to try again.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-ink/10 bg-white/60 p-5">
            <div className="flex items-center justify-between">
              <p className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink/40">
                {card.label}
              </p>
              <card.icon className="h-4 w-4 text-clay/60" />
            </div>
            <p className="mt-3 font-display text-[2.2rem] leading-none text-forest">{card.value}</p>
            <p className="mt-1.5 text-[0.7rem] text-ink/45">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <section className="rounded-2xl border border-ink/10 bg-white/60 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-clay">Recently updated</p>
              <h2 className="mt-1 font-display text-xl text-forest">Recipes & journal</h2>
            </div>
            <Link
              href="/admin/posts/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-[0.7rem] font-semibold text-cream hover:bg-forest-deep"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </Link>
          </div>

          {recentPosts.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-ink/15 px-4 py-8 text-center">
              <p className="text-sm text-ink/50">No entries yet.</p>
              <Link
                href="/admin/posts/new"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-clay"
              >
                Write the first one
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink/8">
              {recentPosts.map((post) => (
                <li key={post.slug} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-forest">{post.title}</p>
                    <p className="mt-0.5 text-[0.7rem] text-ink/45">
                      {post.kind === "recipe" ? "Recipe" : "Journal"} ·{" "}
                      {post.published ? "Published" : "Draft"} ·{" "}
                      {formatShortDate(post.publishedAt)}
                    </p>
                  </div>
                  <Link
                    href={`/admin/posts/${encodeURIComponent(post.slug)}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink/15 px-3 py-1.5 text-[0.68rem] font-semibold text-forest hover:border-clay hover:text-clay"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/admin/posts"
            className="mt-4 inline-flex items-center gap-1.5 text-[0.75rem] font-semibold text-forest hover:text-clay"
          >
            Manage all entries
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-cream-deep/50 p-5">
          <p className="eyebrow text-clay">How publishing works</p>
          <h2 className="mt-1 font-display text-xl text-forest">One studio, one website</h2>
          <p className="mt-3 text-[0.8rem] leading-relaxed text-ink/60">
            Entries and uploaded photos are saved into this project. On Vercel, each save pushes a
            small commit and the site rebuilds automatically. On cPanel, the same studio writes
            straight to the site files instead.
          </p>
          <div className="mt-4 space-y-2 rounded-xl bg-white/60 p-4 text-[0.75rem] leading-relaxed text-ink/60">
            <p><span className="font-semibold text-forest">Edit:</span> change the words, photo, category or date.</p>
            <p><span className="font-semibold text-forest">Create:</span> add a new recipe or journal post.</p>
            <p><span className="font-semibold text-forest">Control:</span> publish, unpublish, feature or delete.</p>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-ink/10 bg-cream-deep/60 p-5">
        <p className="eyebrow text-clay">Quick guide</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Publish a recipe",
              text: "Open New entry, choose Recipe, add ingredients (one per line) and method steps (one per line).",
            },
            {
              title: "Write a journal post",
              text: "Set the type to Journal. Use blank lines between paragraphs and start a line with ## for a subheading.",
            },
            {
              title: "Change a photo",
              text: "Paste an image URL, pick a quick image, or upload a photo directly in the Cover image section.",
            },
          ].map((tip) => (
            <div key={tip.title} className="rounded-xl bg-white/60 p-4">
              <h3 className="font-display text-base text-forest">{tip.title}</h3>
              <p className="mt-1 text-[0.75rem] leading-relaxed text-ink/55">{tip.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
