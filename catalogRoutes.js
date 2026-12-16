import { Router } from 'express';
import { getAuthor, getBook, listAuthors, listBooks } from '../controllers/catalogController.js';

export const catalogRouter = Router();

catalogRouter.get('/books', listBooks);
catalogRouter.get('/books/:id', getBook);
catalogRouter.get('/authors', listAuthors);
catalogRouter.get('/authors/:id', getAuthor);
