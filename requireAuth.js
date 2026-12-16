import { HttpError } from '../utils/httpError.js';

export function requireAuth(request, _response, next) {
  if (!request.session.userId) return next(new HttpError(401, 'You must sign in to continue.'));
  next();
}
