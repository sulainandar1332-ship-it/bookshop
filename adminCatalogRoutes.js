import { Router } from 'express';
import {
  createAuthor,
  createBook,
  listAdminAuthors,
  listAdminBooks,
  updateAuthor,
  updateBook
} from '../controllers/adminCatalogController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

export const adminCatalogRouter = Router();

adminCatalogRouter.use(requireAdmin);
adminCatalogRouter.get('/admin/authors', listAdminAuthors);
adminCatalogRouter.post('/admin/authors', createAuthor);
adminCatalogRouter.put('/admin/authors/:id', updateAuthor);
adminCatalogRouter.get('/admin/books', listAdminBooks);
adminCatalogRouter.post('/admin/books', createBook);
adminCatalogRouter.put('/admin/books/:id', updateBook);
