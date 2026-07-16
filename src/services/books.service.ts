import { Book } from "../models";
import { presignGet } from "./storage.service";

export interface SerializedTag {
  slug: string;
  displayText: string;
}

export interface SerializedBook {
  id: string;
  title: string;
  author: string;
  description: string;
  isbn: string | null;
  coverKey: string | null;
  coverUrl: string | null;
  ownerId: string;
  authorId: string | null;
  tags: SerializedTag[];
  createdAt: Date;
  updatedAt: Date;
}

export async function serializeBook(book: Book): Promise<SerializedBook> {
  const coverUrl = book.coverKey ? await presignGet(book.coverKey) : null;
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    description: book.description,
    isbn: book.isbn,
    coverKey: book.coverKey,
    coverUrl,
    ownerId: book.ownerId,
    authorId: book.authorId ?? null,
    tags: (book.tags ?? []).map((t) => ({ slug: t.slug, displayText: t.displayText })),
    createdAt: book.createdAt,
    updatedAt: book.updatedAt,
  };
}

export async function serializeBooks(books: Book[]): Promise<SerializedBook[]> {
  return Promise.all(books.map(serializeBook));
}
