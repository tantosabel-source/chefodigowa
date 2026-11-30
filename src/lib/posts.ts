import { desc } from "drizzle-orm";

import seedData from "@/data/posts.json";
import { db } from "@/db";
import { messages, type Post } from "@/db/schema";
import { readPosts, type ContentPost } from "@/lib/content-store";

type SeedPost = ContentPost;

const seeds = seedData as SeedPost[];

function toPost(record: ContentPost, index: number): Post {
  const parsed = new Date(record.publishedAt);
  const publishedAt = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  return {
    ...record,
    id: index + 1,
    difficulty: record.difficulty || (record.kind === "recipe" ? "Easy" : "Guide"),
    publishedAt,
    createdAt: publishedAt,
    updatedAt: publishedAt,
  };
}

export const fallbackPosts: Post[] = seeds.map(toPost);

export type PostKind = "recipe" | "journal";

export function sortPosts(list: Post[]): Post[] {
  return [...list].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return b.publishedAt.getTime() - a.publishedAt.getTime();
  });
}

async function loadPosts(): Promise<Post[]> {
  const records = await readPosts();
  return records.length > 0 ? records.map(toPost) : fallbackPosts;
}

/**
 * Published posts, newest (and featured) first. Content comes from the project
 * JSON so the public site works without a database on both Vercel and cPanel.
 */
export async function getPublishedPosts(): Promise<Post[]> {
  return sortPosts((await loadPosts()).filter((post) => post.published));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const all = await getPublishedPosts();
  return all.find((post) => post.slug === slug) ?? null;
}

export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  const all = await getPublishedPosts();
  const others = all.filter((entry) => entry.slug !== post.slug);
  const sameKind = others.filter((entry) => entry.kind === post.kind);
  const sameCategory = sameKind.filter((entry) => entry.category === post.category);
  const merged = [...sameCategory, ...sameKind, ...others];
  const unique: Post[] = [];
  for (const entry of merged) {
    if (!unique.some((item) => item.id === entry.id)) unique.push(entry);
    if (unique.length >= limit) break;
  }
  return unique;
}

export function filterPosts(
  list: Post[],
  filters: { kind?: string; category?: string; query?: string },
): Post[] {
  const query = filters.query?.trim().toLowerCase();
  return list.filter((post) => {
    if (filters.kind && filters.kind !== "all" && post.kind !== filters.kind) {
      return false;
    }
    if (filters.category && filters.category !== "all" && post.category !== filters.category) {
      return false;
    }
    if (!query) return true;
    const haystack = [
      post.title,
      post.excerpt,
      post.category,
      post.body,
      ...post.tags,
      ...post.ingredients,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function categoryList(list: Post[]): string[] {
  return Array.from(new Set(list.map((post) => post.category))).sort();
}

export function parseBody(body: string): { type: "heading" | "paragraph"; text: string }[] {
  return body
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      if (chunk.startsWith("## ")) {
        return { type: "heading" as const, text: chunk.replace(/^##\s+/, "") };
      }
      return { type: "paragraph" as const, text: chunk.replace(/\n/g, " ") };
    });
}

/* ---------------------------- admin data access ---------------------------- */

export async function getAdminPosts(): Promise<{ rows: Post[]; error: boolean }> {
  try {
    const rows = [...(await loadPosts())].sort(
      (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime(),
    );
    return { rows, error: false };
  } catch {
    return { rows: fallbackPosts, error: true };
  }
}

export async function getAdminPost(id: number): Promise<Post | null> {
  const posts = await loadPosts();
  return posts.find((post) => post.id === id) ?? null;
}

export async function getAdminPostBySlug(slug: string): Promise<Post | null> {
  const posts = await loadPosts();
  return posts.find((post) => post.slug === slug) ?? null;
}

export async function getAdminMessages() {
  try {
    const rows = await db.select().from(messages).orderBy(desc(messages.createdAt));
    return { rows, error: false };
  } catch {
    return { rows: [], error: true };
  }
}
