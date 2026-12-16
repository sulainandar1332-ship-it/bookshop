import mongoose from 'mongoose';
import { Author } from '../models/Author.js';
import { Book } from '../models/Book.js';
import { HttpError } from '../utils/httpError.js';

const PAGE_SIZE = 12;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePage(value) {
  const page = Number(value || 1);
  if (!Number.isInteger(page) || page < 1) {
    throw new HttpError(400, 'page must be a positive whole number.');
  }
  return page;
}

export async function listBooks(request, response) {
  const page = parsePage(request.query.page);
  const query = String(request.query.q || '').trim();
  const filter = { isActive: true };

  if (query) {
    filter.title = { $regex: escapeRegex(query), $options: 'i' };
  }

  const [totalItems, books] = await Promise.all([
    Book.countDocuments(filter),
    Book.find(filter)
      .populate('author', 'name')
      .sort({ title: 1, _id: 1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean()
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  response.json({
    items: books.map(toBookSummary),
    page,
    pageSize: PAGE_SIZE,
    totalItems,
    totalPages
  });
}

export async function getBook(request, response) {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Book not found.');

  const book = await Book.findOne({ _id: id, isActive: true })
    .populate('author', 'name bio photoUrl')
    .lean();

  if (!book || !book.author) throw new HttpError(404, 'Book not found.');

  response.json({
    id: book._id,
    title: book.title,
    description: book.description,
    priceCents: book.priceCents,
    coverUrl: book.coverUrl,
    genre: book.genre,
    author: {
      id: book.author._id,
      name: book.author.name,
      bio: book.author.bio,
      photoUrl: book.author.photoUrl
    }
  });
}

export async function getAuthor(request, response) {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Author not found.');

  const author = await Author.findById(id).lean();
  if (!author) throw new HttpError(404, 'Author not found.');

  const books = await Book.find({ author: author._id, isActive: true })
    .sort({ title: 1, _id: 1 })
    .lean();

  response.json({
    id: author._id,
    name: author.name,
    bio: author.bio,
    photoUrl: author.photoUrl,
    books: books.map((book) => ({
      id: book._id,
      title: book.title,
      priceCents: book.priceCents,
      coverUrl: book.coverUrl,
      genre: book.genre
    }))
  });
}

export async function listAuthors(_request, response) {
  const authors = await Author.find().sort({ name: 1, _id: 1 }).select('name').lean();
  response.json({ items: authors.map((author) => ({ id: author._id, name: author.name })) });
}

function toBookSummary(book) {
  return {
    id: book._id,
    title: book.title,
    priceCents: book.priceCents,
    coverUrl: book.coverUrl,
    genre: book.genre,
    author: book.author ? { id: book.author._id, name: book.author.name } : null
  };
}
