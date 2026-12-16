import { connectDatabase } from './db.js';
import { Author } from './models/Author.js';
import { Book } from './models/Book.js';

const samples = [
  {
    author: { name: 'Chimamanda Ngozi Adichie', bio: 'Nigerian writer known for fiction, essays and talks about identity.' },
    books: [
      { title: 'Americanah', description: 'A novel about love, migration and finding a place to belong.', priceCents: 1699, genre: 'Literary fiction' },
      { title: 'Half of a Yellow Sun', description: 'A story of family and war during the Biafran conflict.', priceCents: 1599, genre: 'Historical fiction' }
    ]
  },
  {
    author: { name: 'Ursula K. Le Guin', bio: 'American author celebrated for imaginative science fiction and fantasy.' },
    books: [
      { title: 'A Wizard of Earthsea', description: 'A young wizard learns the cost of power and the value of balance.', priceCents: 1299, genre: 'Fantasy' },
      { title: 'The Left Hand of Darkness', description: 'An envoy travels to a world that challenges every assumption about society.', priceCents: 1499, genre: 'Science fiction' }
    ]
  }
];

try {
  await connectDatabase();
  for (const sample of samples) {
    const author = await Author.findOneAndUpdate(
      { name: sample.author.name },
      sample.author,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    for (const book of sample.books) {
      await Book.findOneAndUpdate(
        { title: book.title, author: author._id },
        { ...book, author: author._id, isActive: true },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    }
  }
  console.log('Sample catalog seeded.');
  process.exitCode = 0;
} catch (error) {
  console.error('Could not seed the catalog:', error.message);
  process.exitCode = 1;
}
