import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

export async function requireAdmin(request, _response, next) {
  if (!request.session.userId) return next(new HttpError(401, 'You must sign in to continue.'));

  const user = await User.findById(request.session.userId).select('name email role');
  if (!user) return next(new HttpError(401, 'Your session has ended. Please sign in again.'));
  if (user.role !== 'admin') return next(new HttpError(403, 'Administrator access is required.'));

  request.currentUser = user;
  next();
}
