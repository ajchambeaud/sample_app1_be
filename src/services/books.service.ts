import { Book } from "../models";
import { presignGet } from "./storage.service";

export interface SerializedBook {
  id: string;
  title: string;
  author: string;
  description: string;
  isbn: string | null;
  coverKey: string | null;
  coverUrl: string | null;
  ownerId: string;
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
    createdAt: book.createdAt,
    updatedAt: book.updatedAt,
  };
}

export async function serializeBooks(books: Book[]): Promise<SerializedBook[]> {
  return Promise.all(books.map(serializeBook));
}
