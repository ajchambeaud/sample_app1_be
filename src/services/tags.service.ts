import { Tag } from "../models";

/**
 * Turn a human display text into a URL/search-safe slug.
 * "Mi Tag" -> "mi-tag", "Ciencia-Ficción!" -> "ciencia-ficcion".
 */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumeric -> hyphen
    .replace(/^-+|-+$/g, ""); // trim leading/trailing hyphens
}

/**
 * Resolve a list of display texts into Tag instances, creating missing ones.
 * Tags are shared globally and keyed by slug. On slug collision the existing
 * tag (and its original displayText) is kept.
 */
export async function resolveTags(displayTexts: string[]): Promise<Tag[]> {
  const seen = new Map<string, string>(); // slug -> first displayText in this request
  for (const raw of displayTexts) {
    const displayText = raw.trim();
    if (!displayText) continue;
    const slug = slugify(displayText);
    if (!slug || seen.has(slug)) continue;
    seen.set(slug, displayText);
  }

  const tags: Tag[] = [];
  for (const [slug, displayText] of seen) {
    const [tag] = await Tag.findOrCreate({
      where: { slug },
      defaults: { slug, displayText },
    });
    tags.push(tag);
  }
  return tags;
}
