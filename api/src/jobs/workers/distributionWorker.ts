import { Job } from 'bullmq';
import { DistributionJob, Distribution, Channel } from '../../db/models.js';
import { getAdapter } from '../../adapters/AdapterFactory.js';
import { emitEvent } from '../../server.js';
import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-me';

function decrypt(ciphertext: string): string {
  if (!ciphertext) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch {
    return ciphertext; // Return as-is if not encrypted
  }
}

export async function processDistributionJob(job: Job) {
  const { distributionId, jobId, channel } = job.data;

  console.log(`Processing distribution job: ${jobId} for channel: ${channel}`);

  try {
    // Get the job from DB
    const distJob = await DistributionJob.findById(jobId);
    if (!distJob) {
      throw new Error(`Distribution job not found: ${jobId}`);
    }

    // Update status to processing
    distJob.status = 'processing';
    await distJob.save();

    emitEvent('channel:processing', { jobId, channel });

    // Get channel credentials
    const channelDoc = await Channel.findOne({ name: channel });
    if (!channelDoc || channelDoc.status !== 'connected') {
      throw new Error(`Channel ${channel} is not connected`);
    }

    // Decrypt credentials before passing to adapter
    const decryptedCredentials = {
      accessToken: decrypt(channelDoc.credentials.accessToken || ''),
      refreshToken: decrypt(channelDoc.credentials.refreshToken || ''),
      tokenExpiry: channelDoc.credentials.tokenExpiry,
      integrationToken: decrypt(channelDoc.credentials.integrationToken || '')
    };

    // Get the adapter and post
    const adapter = getAdapter(channel as any);
    
    // Pass selected location for GMB
    const selectedLocationId = channel === 'gmb' ? channelDoc.settings?.selectedLocationId : undefined;
    const result = await adapter.post(distJob.formattedContent, decryptedCredentials, selectedLocationId);

    // Check if the adapter returned an error (some adapters return {success: false} instead of throwing)
    if (result.success === false) {
      throw new Error(result.error || 'Post failed');
    }

    // Update job with success
    distJob.status = 'success';
    distJob.postedAt = new Date();
    distJob.result = {
      externalId: result.externalId,
      url: result.url,
      permalink: result.permalink
    };
    await distJob.save();

    // Update channel stats
    channelDoc.stats.totalPosts += 1;
    channelDoc.stats.lastPostAt = new Date();
    await channelDoc.save();

    emitEvent('channel:posted', { 
      jobId, 
      channel, 
      result: distJob.result 
    });

    // Check if all jobs for this distribution are complete
    await checkDistributionComplete(distributionId);

    return { success: true, result };

  } catch (error: any) {
    console.error(`Distribution job failed: ${jobId}`, error.message);

    // Update job with failure - max 2 attempts, no auto-retry
    const distJob = await DistributionJob.findById(jobId);
    if (distJob) {
      distJob.retry.attempts += 1;
      distJob.retry.lastError = error.message;
      
      // Max 2 attempts - mark as failed after that
      const MAX_ATTEMPTS = 2;
      distJob.status = 'failed';  // Mark as failed immediately
      console.log(`Distribution job ${jobId} FAILED (attempt ${distJob.retry.attempts}/${MAX_ATTEMPTS}): ${error.message}`);
      await distJob.save();
    }

    emitEvent('channel:failed', { 
      jobId, 
      channel, 
      error: error.message 
    });

    // Check if distribution is complete (including failed jobs)
    await checkDistributionComplete(distributionId);

    // Don't throw - we've handled the error, no auto-retry
    return { success: false, error: error.message };
  }
}

async function checkDistributionComplete(distributionId: string) {
  const jobs = await DistributionJob.find({ distribution: distributionId });
  
  const allComplete = jobs.every(j => j.status === 'success' || j.status === 'failed');
  const anySuccess = jobs.some(j => j.status === 'success');
  const allSuccess = jobs.every(j => j.status === 'success');
  const allFailed = jobs.every(j => j.status === 'failed');

  if (allComplete) {
    const distribution = await Distribution.findById(distributionId);
    if (distribution) {
      if (allSuccess) {
        distribution.status = 'completed';
      } else if (allFailed) {
        distribution.status = 'failed';
      } else if (anySuccess) {
        distribution.status = 'partial';
      }
      distribution.completedAt = new Date();
      await distribution.save();

      emitEvent('distribution:completed', { 
        distributionId, 
        status: distribution.status 
      });
    }
  }
}
