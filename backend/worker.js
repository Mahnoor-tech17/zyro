import 'dotenv/config';
import { Worker } from 'bullmq';
import { connection } from './queue.js';
import { connectDB } from './models/db.js';
import SearchJob from './models/SearchJob.js';
import { runJob } from './workers/orchestrator.js';

await connectDB();

new Worker(
  'search',
  async (task) => {
    const { jobId } = task.data;
    try {
      await runJob(jobId);
    } catch (err) {
      console.error('Job fail:', jobId, err.message);
      await SearchJob.findByIdAndUpdate(jobId, { status: 'FAILED', shortfall: err.message });
    }
  },
  { connection }
);

console.log('Worker chal gaya, queue ka intezar...');
