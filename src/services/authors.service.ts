import { Author } from "../models";
import { presignGet } from "./storage.service";
import { SerializedBook, serializeBooks } from "./books.service";
import { SerializedTag } from "./books.service";

export interface SerializedAuthor {
  id: string;
  name: string;
  bio: string;
  pictureKey: string | null;
  pictureUrl: string | null;
  tags: SerializedTag[];
  books?: SerializedBook[];
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function serializeAuthor(
  author: Author,
  opts: { withBooks?: boolean } = {}
): Promise<SerializedAuthor> {
  const pictureUrl = author.pictureKey ? await presignGet(author.pictureKey) : null;
  const serialized: SerializedAuthor = {
    id: author.id,
    name: author.name,
    bio: author.bio,
    pictureKey: author.pictureKey,
    pictureUrl,
    tags: (author.tags ?? []).map((t) => ({ slug: t.slug, displayText: t.displayText })),
    createdById: author.createdById,
    createdAt: author.createdAt,
    updatedAt: author.updatedAt,
  };
  if (opts.withBooks) {
    serialized.books = await serializeBooks(author.books ?? []);
  }
  return serialized;
}

export async function serializeAuthors(authors: Author[]): Promise<SerializedAuthor[]> {
  return Promise.all(authors.map((a) => serializeAuthor(a)));
}
