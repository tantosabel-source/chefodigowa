import { promises as fs } from "node:fs";
import path from "node:path";

import bundledPosts from "@/data/posts.json";

export type ContentPost = {
  slug: string;
  title: string;
  kind: string;
  category: string;
  excerpt: string;
  coverImage: string;
  imageAlt: string;
  body: string;
  ingredients: string[];
  steps: string[];
  tags: string[];
  prepTime: string;
  cookTime: string;
  servings: string;
  difficulty: string;
  featured: boolean;
  published: boolean;
  publishedAt: string;
};

const POSTS_REL = "src/data/posts.json";
const UPLOAD_REL = "public/images/uploads";
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

type GitHubFile = { content?: string; sha?: string };

function githubSettings() {
  return {
    token: process.env.GITHUB_TOKEN,
    repo: process.env.GITHUB_REPO ?? "tantosabel-source/chefodigowa",
    branch: process.env.GITHUB_BRANCH ?? "main",
  };
}

function githubHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "chefodigowa-studio",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function githubApiUrl(repo: string, relPath: string): string {
  const encodedPath = relPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `https://api.github.com/repos/${repo}/contents/${encodedPath}`;
}

async function readFromGithub(): Promise<ContentPost[] | null> {
  const { token, repo, branch } = githubSettings();
  if (!token) return null;

  try {
    const response = await fetch(
      `${githubApiUrl(repo, POSTS_REL)}?ref=${encodeURIComponent(branch)}`,
      { headers: githubHeaders(token), cache: "no-store" },
    );
    if (!response.ok) return null;

    const file = (await response.json()) as GitHubFile;
    if (!file.content) return null;

    const parsed: unknown = JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
    return Array.isArray(parsed) ? (parsed as ContentPost[]) : null;
  } catch {
    return null;
  }
}

/**
 * Reads the site content. In Vercel mode the GitHub repository is the source
 * of truth (so studio edits show up immediately). In cPanel mode the file on
 * disk is used instead. The bundled copy is the final fallback.
 */
export async function readPosts(): Promise<ContentPost[]> {
  if (process.env.CONTENT_STORAGE !== "local") {
    const remote = await readFromGithub();
    if (remote) return remote;
  }

  try {
    const raw = await fs.readFile(path.join(process.cwd(), POSTS_REL), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as ContentPost[];
  } catch {
    // The bundled copy below keeps the site working before any save happens.
  }

  return structuredClone(bundledPosts) as ContentPost[];
}

/**
 * Persists a change. `local` writes straight to disk (ideal for cPanel).
 * Otherwise the change is committed through the GitHub API, which stores it
 * and triggers the site's automatic redeploy.
 */
async function persist(relPath: string, data: string | Buffer, message: string): Promise<void> {
  if (process.env.CONTENT_STORAGE === "local") {
    const full = path.join(/* turbopackIgnore: true */ process.cwd(), relPath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
    return;
  }

  const { token, repo, branch } = githubSettings();
  if (!token) {
    throw new Error("Publishing is not configured. Add GITHUB_TOKEN to the site environment.");
  }

  const api = githubApiUrl(repo, relPath);
  const headers = githubHeaders(token);
  const current = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, {
    headers,
    cache: "no-store",
  });

  let sha: string | undefined;
  if (current.ok) {
    const existing = (await current.json()) as GitHubFile;
    sha = existing.sha;
  }

  const response = await fetch(api, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      content: Buffer.from(data).toString("base64"),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Could not publish the change (${response.status}): ${detail.slice(0, 200)}`);
  }
}

export async function writePosts(posts: ContentPost[]): Promise<void> {
  await persist(POSTS_REL, `${JSON.stringify(posts, null, 2)}\n`, "Update recipes & journal from studio");
}

export async function uploadImage(file: File): Promise<string> {
  if (!file.size) throw new Error("Choose an image first.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be 8 MB or smaller.");

  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
  if (file.type && !allowed.includes(file.type)) {
    throw new Error("Use a JPG, PNG, WebP, GIF or AVIF image.");
  }

  const extensionFromType = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
  const safeName = file.name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  const withExtension = /\.[a-z0-9]+$/i.test(safeName)
    ? safeName
    : `${safeName || "image"}.${extensionFromType}`;
  const filename = `${Date.now()}-${withExtension}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  await persist(`${UPLOAD_REL}/${filename}`, bytes, `Add studio image ${filename}`);
  return `/images/uploads/${filename}`;
}
