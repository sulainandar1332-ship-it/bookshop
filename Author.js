import mongoose from 'mongoose';

const authorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    photoUrl: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

authorSchema.index({ name: 1 });

export const Author = mongoose.model('Author', authorSchema);
