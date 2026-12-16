import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'Author', required: true },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    priceCents: { type: Number, required: true, min: 0 },
    coverUrl: { type: String, trim: true, default: '' },
    genre: { type: String, trim: true, maxlength: 80, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

bookSchema.index({ title: 1 });
bookSchema.index({ author: 1 });

export const Book = mongoose.model('Book', bookSchema);
