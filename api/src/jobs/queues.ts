import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { processDistributionJob } from './workers/distributionWorker.js';
import { processAnalyticsJob } from './workers/analyticsWorker.js';

let connection: IORedis | null = null;

export const QUEUE_NAMES = {
  DISTRIBUTION: 'distribution',
  ANALYTICS: 'analytics',
  SCRAPING: 'scraping'
};

export let distributionQueue: Queue;
export let analyticsQueue: Queue;
export let scrapingQueue: Queue;

export async function setupQueues(): Promise<void> {
  const redisHost = process.env.REDIS_HOST || 'localhost';
  const redisPort = parseInt(process.env.REDIS_PORT || '6379');

  connection = new IORedis({
    host: redisHost,
    port: redisPort,
    maxRetriesPerRequest: null
  });

  // Create queues
  distributionQueue = new Queue(QUEUE_NAMES.DISTRIBUTION, { connection });
  analyticsQueue = new Queue(QUEUE_NAMES.ANALYTICS, { connection });
  scrapingQueue = new Queue(QUEUE_NAMES.SCRAPING, { connection });

  // Setup workers
  new Worker(QUEUE_NAMES.DISTRIBUTION, processDistributionJob, { connection });
  new Worker(QUEUE_NAMES.ANALYTICS, processAnalyticsJob, { connection });

  console.log('✅ BullMQ queues and workers initialized');
}

// Add job to distribution queue
export async function addDistributionJob(data: {
  distributionId: string;
  jobId: string;
  channel: string;
  delay?: number;
}) {
  return distributionQueue.add('distribute', data, {
    delay: data.delay || 0,
    attempts: 1,  // No auto-retry - we handle retries manually in the worker
    removeOnComplete: true,
    removeOnFail: true
  });
}

// Add job to analytics queue
export async function addAnalyticsJob(data: {
  jobId: string;
  channel: string;
}) {
  return analyticsQueue.add('fetch-analytics', data, {
    attempts: 2,
    backoff: {
      type: 'fixed',
      delay: 10000
    }
  });
}

// Get queue stats
export async function getQueueStats() {
  const [distWaiting, distActive, distCompleted, distFailed] = await Promise.all([
    distributionQueue.getWaitingCount(),
    distributionQueue.getActiveCount(),
    distributionQueue.getCompletedCount(),
    distributionQueue.getFailedCount()
  ]);

  return {
    distribution: {
      waiting: distWaiting,
      active: distActive,
      completed: distCompleted,
      failed: distFailed
    }
  };
}
