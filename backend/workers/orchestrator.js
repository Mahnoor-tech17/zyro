import SearchJob from '../models/SearchJob.js';
import Business from '../models/Business.js';
import Lead from '../models/Lead.js';
import ChatbotSignature from '../models/ChatbotSignature.js';
import { discoverPage } from './discovery/discover.js';
import { inspectBusiness } from './inspector/inspect.js';
import { judge, hotTypeOf, confidenceOf } from './accept.js';

const BATCH_SIZE = Number(process.env.INSPECT_CONCURRENCY) || 5;

const REASON_TEXT = {
  NO_WHATSAPP: 'WhatsApp number nahi mila',
  WHATSAPP_NOT_CONFIRMED: 'WhatsApp number sirf PROBABLE tha',
  NO_WEBSITE: 'website nahi thi',
  HAS_WEBSITE: 'website maujood thi',
  CHATBOT_NOT_ABSENT: 'chatbot mila ya check pakka nahi hua',
  NOT_MANUAL_WHATSAPP: 'WhatsApp manual nahi tha',
  ALREADY_EXPORTED: 'pehle export ho chuki',
  INSPECT_ERROR: 'inspection mein error aaya',
};
const STOP_TEXT = {
  EXHAUSTED: 'is area ke candidates khatam ho gaye',
  REQUEST_CAP: 'Google requests ki hadd poori ho gayi',
  CANDIDATE_CAP: 'candidates ki hadd poori ho gayi',
};

async function reject(jobId, reason) {
  await SearchJob.updateOne({ _id: jobId }, { $inc: { inspectedCount: 1, [`rejections.${reason}`]: 1 } });
  return 'rejected';
}

// Ek candidate: inspect karo, accept ya reject. 'full' wapas aaye to job poori ho chuki.
async function processOne(job, businessId, signatures) {
  const business = await Business.findById(businessId).lean();
  if (!business) return 'rejected';

  let insp;
  try {
    insp = await inspectBusiness(business, signatures);
  } catch (err) {
    console.error('Inspect fail:', business.name, err.message);
    return reject(job._id, 'INSPECT_ERROR');
  }

  const why = judge(insp, job.filters);
  if (why) return reject(job._id, why);

  if (job.filters?.excludeExported && (await Lead.exists({ businessId, exportedAt: { $ne: null } }))) {
    return reject(job._id, 'ALREADY_EXPORTED');
  }

  // Atomic counter: count kabhi leadCount se zyada nahi hota
  const updated = await SearchJob.findOneAndUpdate(
    { _id: job._id, acceptedCount: { $lt: job.leadCount } },
    { $inc: { acceptedCount: 1, inspectedCount: 1 } }
  );
  if (!updated) return 'full';

  const hotType = hotTypeOf(insp);
  try {
    await Lead.create({
      jobId: job._id,
      businessId,
      inspectionId: insp._id,
      hotLead: hotType !== null,
      hotType,
      confidence: confidenceOf(insp),
      name: business.name,
      niche: business.niche,
      country: business.country,
      city: business.city,
      address: business.address,
      phone: business.phone,
      website: business.website,
      hasWebsite: insp.hasWebsite,
      whatsappNumber: insp.whatsapp.number,
      whatsappStatus: insp.whatsapp.status,
      whatsappType: insp.whatsapp.type,
      whatsappSourceUrl: insp.whatsapp.sourceUrl,
      chatbot: insp.chatbot?.value,
      chatbotVendor: insp.chatbot?.vendor,
      needsTier2: insp.needsTier2,
    });
  } catch (err) {
    await SearchJob.updateOne({ _id: job._id }, { $inc: { acceptedCount: -1 } }); // counter wapas
    if (err.code === 11000) return 'rejected'; // isi job mein pehle se lead hai
    throw err;
  }
  return 'accepted';
}

function shortfallText(job) {
  const top = Object.entries(job.rejections || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, n]) => `${n} mein ${REASON_TEXT[k] || k}`);
  const stop = STOP_TEXT[job.stopReason] || '';
  return `${job.acceptedCount} of ${job.leadCount} mili: ${stop}.${top.length ? ' Reject: ' + top.join(', ') + '.' : ''}`;
}

async function finish(jobId, stopReason) {
  const done = await SearchJob.findById(jobId).lean();
  const complete = done.acceptedCount >= done.leadCount;
  await SearchJob.updateOne(
    { _id: jobId, status: 'RUNNING' },
    {
      status: complete ? 'COMPLETED' : 'PARTIAL',
      stopReason,
      shortfall: complete ? '' : shortfallText({ ...done, stopReason }),
    }
  );
}

// Job ka ek chhota hissa: ya Google se ek page, ya kuch businesses ki checking.
export async function runStep(jobId) {
  // Lock: do requests ek saath ek hi hissa na chalayein
  const job = await SearchJob.findOneAndUpdate(
    {
      _id: jobId,
      status: { $in: ['QUEUED', 'RUNNING'] },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lt: new Date() } }],
    },
    { status: 'RUNNING', lockedUntil: new Date(Date.now() + 2 * 60 * 1000) },
    { new: true }
  );
  if (!job) return;

  try {
    if (!job.pending.length) {
      const stop = await discoverPage(job);
      await job.save();
      if (stop) await finish(jobId, stop);
      return;
    }

    const signatures = await ChatbotSignature.find({ enabled: true }).lean();
    const ids = job.pending.slice(0, BATCH_SIZE);
    await Promise.all(ids.map((id) => processOne(job, id, signatures)));
    await SearchJob.updateOne({ _id: jobId }, { $pull: { pending: { $in: ids } } });

    const now = await SearchJob.findById(jobId, 'acceptedCount').lean();
    if (now.acceptedCount >= job.leadCount) await finish(jobId, '');
  } catch (err) {
    console.error('Job fail:', jobId, err.message);
    await SearchJob.updateOne({ _id: jobId }, { status: 'FAILED', shortfall: err.message });
  } finally {
    await SearchJob.updateOne({ _id: jobId }, { lockedUntil: null });
  }
}