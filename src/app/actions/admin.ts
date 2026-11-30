"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { messages } from "@/db/schema";
import {
  readPosts,
  uploadImage,
  writePosts,
  type ContentPost,
} from "@/lib/content-store";
import {
  createAdminSession,
  destroyAdminSession,
  isAdminAuthenticated,
  isValidPassword,
} from "@/lib/auth";
import { slugify, splitCommas, splitLines } from "@/lib/format";
import type { FormState } from "@/lib/forms";

async function requireAdmin(): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
}

function refreshPublicPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/recipes");
  if (slug) {
    revalidatePath(`/recipes/${slug}`);
    revalidatePath(`/admin/posts/${slug}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
}

function parseDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(`${trimmed}T09:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString().slice(0, 10) : trimmed;
}

export async function loginAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (!password) {
    return { status: "error", message: "Enter the studio password to continue." };
  }
  if (!isValidPassword(password)) {
    return { status: "error", message: "That password does not match. Please try again." };
  }
  await createAdminSession();
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}

export async function savePostAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const originalSlug = String(formData.get("originalSlug") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const requestedSlug = String(formData.get("slug") ?? "").trim();
  const kind = String(formData.get("kind") ?? "recipe") === "journal" ? "journal" : "recipe";
  const category = String(formData.get("category") ?? "").trim() || (kind === "recipe" ? "Recipes" : "Journal");
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const imageAlt = String(formData.get("imageAlt") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const ingredients = splitLines(String(formData.get("ingredients") ?? ""));
  const steps = splitLines(String(formData.get("steps") ?? ""));
  const tags = splitCommas(String(formData.get("tags") ?? ""));
  const prepTime = String(formData.get("prepTime") ?? "").trim();
  const cookTime = String(formData.get("cookTime") ?? "").trim();
  const servings = String(formData.get("servings") ?? "").trim();
  const difficulty = String(formData.get("difficulty") ?? "").trim();
  const featured = formData.get("featured") === "on";
  const published = formData.get("published") === "on";
  const publishedAt = parseDate(String(formData.get("publishedAt") ?? ""));
  const slug = slugify(requestedSlug || title);

  let coverImage = String(formData.get("coverImage") ?? "").trim();
  const upload = formData.get("coverUpload");
  if (upload && typeof upload !== "string" && upload.size > 0) {
    try {
      coverImage = await uploadImage(upload);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not upload that image.";
      return {
        status: "error",
        message: detail,
        errors: { coverUpload: detail },
      };
    }
  }

  const errors: Record<string, string> = {};
  if (!title) errors.title = "A title is required.";
  if (!slug) errors.slug = "Add a URL slug (or a title to build one from).";
  if (!excerpt) errors.excerpt = "Write a short excerpt for the cards and search results.";
  if (!coverImage) errors.coverImage = "Add an image URL or choose a photo to upload.";
  if (!body) errors.body = "The story or recipe introduction cannot be empty.";

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please fix the highlighted fields.", errors };
  }

  try {
    const all = await readPosts();
    const index = originalSlug ? all.findIndex((post) => post.slug === originalSlug) : -1;

    if (originalSlug && index === -1) {
      return {
        status: "error",
        message: "That entry could not be found. Refresh the list and try again.",
      };
    }

    const conflict = all.findIndex((post, position) => post.slug === slug && position !== index);
    if (conflict >= 0) {
      return {
        status: "error",
        message: "That slug is already used by another post.",
        errors: { slug: "Already in use — try a different slug." },
      };
    }

    const record: ContentPost = {
      slug,
      title,
      kind,
      category,
      excerpt,
      coverImage,
      imageAlt: imageAlt || title,
      body,
      ingredients,
      steps,
      tags,
      prepTime,
      cookTime,
      servings,
      difficulty: kind === "recipe" ? difficulty || "Easy" : difficulty || "Guide",
      featured,
      published,
      publishedAt,
    };

    if (index >= 0) {
      all[index] = record;
    } else {
      all.unshift(record);
    }

    await writePosts(all);
    refreshPublicPages(slug);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "";
    return {
      status: "error",
      message: detail || "Could not save the entry. Please try again in a moment.",
    };
  }

  redirect(`/admin/posts?saved=${encodeURIComponent(title)}`);
}

export async function deletePostAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "").trim();
  if (!slug) redirect("/admin/posts");

  try {
    const all = await readPosts();
    const remaining = all.filter((post) => post.slug !== slug);
    if (remaining.length !== all.length) {
      await writePosts(remaining);
      refreshPublicPages(slug);
    }
  } catch {
    redirect("/admin/posts?error=delete");
  }

  redirect("/admin/posts?deleted=1");
}

export async function togglePostStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "").trim();
  if (!slug) redirect("/admin/posts");

  try {
    const all = await readPosts();
    const index = all.findIndex((post) => post.slug === slug);
    if (index >= 0) {
      all[index] = { ...all[index], published: !all[index].published };
      await writePosts(all);
      refreshPublicPages(slug);
    }
  } catch {
    redirect("/admin/posts?error=status");
  }

  redirect("/admin/posts?updated=1");
}

export async function markMessageAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? "");
  const handled = formData.get("handled") === "true";
  if (!Number.isFinite(id)) redirect("/admin/messages");

  try {
    await db.update(messages).set({ handled }).where(eq(messages.id, id));
  } catch {
    redirect("/admin/messages?error=update");
  }
  revalidatePath("/admin");
  revalidatePath("/admin/messages");
  redirect("/admin/messages");
}

export async function deleteMessageAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id") ?? "");
  if (!Number.isFinite(id)) redirect("/admin/messages");

  try {
    await db.delete(messages).where(eq(messages.id, id));
  } catch {
    redirect("/admin/messages?error=delete");
  }
  revalidatePath("/admin");
  revalidatePath("/admin/messages");
  redirect("/admin/messages?deleted=1");
}
