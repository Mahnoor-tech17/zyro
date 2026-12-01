import 'dotenv/config';
import { Worker } from 'bullmq';
import { connection } from './queue.js';
import { connectDB } from './models/db.js';
import SearchJob from './models/SearchJob.js';
import { discoverForJob } from './workers/discovery/discover.js';

await connectDB();

new Worker(
  'search',
  async (task) => {
    const { jobId } = task.data;

    const job = await SearchJob.findByIdAndUpdate(jobId, { status: 'RUNNING' }, { new: true });
    console.log('Job shuru:', jobId);

    try {
      // Step 1: Discovery (asli). Inspection abhi nahi bana.
      const businessIds = await discoverForJob(job);
      console.log('Discovery khatam, candidates:', businessIds.length);

      // TODO: Inspector Tier 1 yahan lagega. Tab tak job COMPLETED hoti hai
      // (acceptedCount 0 rahega, kyunke koi lead accept nahi hui).
      await SearchJob.findByIdAndUpdate(jobId, { status: 'COMPLETED' });
    } catch (err) {
      console.error('Job fail:', jobId, err.message);
      await SearchJob.findByIdAndUpdate(jobId, { status: 'FAILED', shortfall: err.message });
    }
  },
  { connection }
);

console.log('Worker chal gaya, queue ka intezar...');