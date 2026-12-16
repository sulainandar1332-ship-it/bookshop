import mongoose from 'mongoose';
import { Book } from '../models/Book.js';
import { Order } from '../models/Order.js';
import { HttpError } from '../utils/httpError.js';

function checkoutItems(body) {
  const items = body?.items;
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'Your cart needs at least one book.');
  if (items.length > 20) throw new HttpError(400, 'An order can contain at most 20 different books.');

  const ids = new Set();
  return items.map((item) => {
    const bookId = String(item?.bookId || '');
    const quantity = Number(item?.quantity);
    if (!mongoose.isValidObjectId(bookId)) throw new HttpError(400, 'Your cart contains an invalid book.');
    if (ids.has(bookId)) throw new HttpError(400, 'Your cart contains the same book more than once.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new HttpError(400, 'Each book quantity must be a whole number from 1 to 99.');
    }
    ids.add(bookId);
    return { bookId, quantity };
  });
}

export async function checkout(request, response) {
  const requestedItems = checkoutItems(request.body);
  const bookIds = requestedItems.map((item) => item.bookId);
  const books = await Book.find({ _id: { $in: bookIds }, isActive: true }).select('title priceCents').lean();
  const booksById = new Map(books.map((book) => [String(book._id), book]));
  const unavailable = requestedItems.find((item) => !booksById.has(item.bookId));
  if (unavailable) throw new HttpError(400, 'One or more books are no longer available. Review your cart and try again.');

  const items = requestedItems.map((item) => {
    const book = booksById.get(item.bookId);
    return { bookId: book._id, title: book.title, unitPriceCents: book.priceCents, quantity: item.quantity };
  });
  const totalCents = items.reduce((total, item) => total + item.unitPriceCents * item.quantity, 0);

  const order = await Order.create({ user: request.session.userId, items, totalCents, status: 'placed' });
  response.status(201).json({ order: orderView(order) });
}

export async function listMyOrders(request, response) {
  const orders = await Order.find({ user: request.session.userId }).sort({ createdAt: -1, _id: -1 }).lean();
  response.json({ items: orders.map(orderView) });
}

function orderView(order) {
  return {
    id: order._id,
    status: order.status,
    totalCents: order.totalCents,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      bookId: item.bookId,
      title: item.title,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity
    }))
  };
}
