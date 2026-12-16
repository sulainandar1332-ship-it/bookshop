import mongoose from 'mongoose';
import { Author } from '../models/Author.js';
import { Book } from '../models/Book.js';
import { HttpError } from '../utils/httpError.js';

function text(value, field, { required = false, maxLength = 200 } = {}) {
  const result = String(value ?? '').trim();
  if (required && !result) throw new HttpError(400, `${field} is required.`);
  if (result.length > maxLength) throw new HttpError(400, `${field} must be ${maxLength} characters or fewer.`);
  return result;
}

function optionalHttpUrl(value, field) {
  const result = text(value, field, { maxLength: 2048 });
  if (!result) return '';
  try {
    const url = new URL(result);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    return url.toString();
  } catch {
    throw new HttpError(400, `${field} must be a valid HTTP or HTTPS URL.`);
  }
}

function authorInput(body) {
  return {
    name: text(body.name, 'Author name', { required: true, maxLength: 120 }),
    bio: text(body.bio, 'Biography', { maxLength: 2000 }),
    photoUrl: optionalHttpUrl(body.photoUrl, 'Photo URL')
  };
}

async function bookInput(body) {
  const authorId = String(body.authorId || '').trim();
  if (!mongoose.isValidObjectId(authorId)) throw new HttpError(400, 'Choose a valid author.');
  const author = await Author.findById(authorId).select('_id');
  if (!author) throw new HttpError(400, 'Choose an author that exists in the catalog.');

  const priceCents = Number(body.priceCents);
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    throw new HttpError(400, 'Price in cents must be a nonnegative whole number.');
  }
  if (typeof body.isActive !== 'boolean') throw new HttpError(400, 'Book visibility must be true or false.');

  return {
    title: text(body.title, 'Book title', { required: true, maxLength: 200 }),
    author: author._id,
    description: text(body.description, 'Description', { maxLength: 5000 }),
    priceCents,
    coverUrl: optionalHttpUrl(body.coverUrl, 'Cover URL'),
    genre: text(body.genre, 'Genre', { maxLength: 80 }),
    isActive: body.isActive
  };
}

export async function listAdminAuthors(_request, response) {
  const authors = await Author.find().sort({ name: 1, _id: 1 }).lean();
  response.json({ items: authors.map(authorView) });
}

export async function createAuthor(request, response) {
  const author = await Author.create(authorInput(request.body || {}));
  response.status(201).json({ author: authorView(author) });
}

export async function updateAuthor(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) throw new HttpError(404, 'Author not found.');
  const author = await Author.findByIdAndUpdate(request.params.id, authorInput(request.body || {}), { new: true, runValidators: true });
  if (!author) throw new HttpError(404, 'Author not found.');
  response.json({ author: authorView(author) });
}

export async function listAdminBooks(_request, response) {
  const books = await Book.find().populate('author', 'name').sort({ title: 1, _id: 1 }).lean();
  response.json({ items: books.map(bookView) });
}

export async function createBook(request, response) {
  const book = await Book.create(await bookInput(request.body || {}));
  await book.populate('author', 'name');
  response.status(201).json({ book: bookView(book) });
}

export async function updateBook(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) throw new HttpError(404, 'Book not found.');
  const book = await Book.findByIdAndUpdate(
    request.params.id,
    await bookInput(request.body || {}),
    { new: true, runValidators: true }
  ).populate('author', 'name');
  if (!book) throw new HttpError(404, 'Book not found.');
  response.json({ book: bookView(book) });
}

function authorView(author) {
  return { id: author._id, name: author.name, bio: author.bio, photoUrl: author.photoUrl };
}

function bookView(book) {
  return {
    id: book._id,
    title: book.title,
    author: book.author ? { id: book.author._id, name: book.author.name } : null,
    description: book.description,
    priceCents: book.priceCents,
    coverUrl: book.coverUrl,
    genre: book.genre,
    isActive: book.isActive
  };
}
