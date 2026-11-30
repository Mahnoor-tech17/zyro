import 'dotenv/config';
import { Worker } from 'bullmq';
import { connection } from './queue.js';
import { connectDB } from './models/db.js';
import SearchJob from './models/SearchJob.js';

await connectDB();

new Worker(
  'search',
  async (task) => {
    const { jobId } = task.data;

    await SearchJob.findByIdAndUpdate(jobId, { status: 'RUNNING' });
    console.log('Job shuru:', jobId);

    // Abhi nakli kaam: 5 second ruko. Asli discovery baad mein yahan aayegi.
    await new Promise((r) => setTimeout(r, 5000));

    await SearchJob.findByIdAndUpdate(jobId, { status: 'COMPLETED' });
    console.log('Job khatam:', jobId);
  },
  { connection }
);

console.log('Worker chal gaya, queue ka intezar...');