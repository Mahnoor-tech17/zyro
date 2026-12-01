import 'dotenv/config';
import { searchQueue, connection } from './queue.js';
import { connectDB } from './models/db.js';
import SearchJob from './models/SearchJob.js';

// Queue ki saari purani jobs hata do aur Mongo mein unka status CANCELLED kar do.
await connectDB();
await searchQueue.obliterate({ force: true });

const r = await SearchJob.updateMany(
  { status: { $in: ['QUEUED', 'RUNNING'] } },
  { status: 'CANCELLED' }
);

console.log('Cancelled jobs:', r.modifiedCount);
await connection.quit();
process.exit(0);
