import { Router, Request, Response } from 'express';
import { SystemConfig } from '../../db/models.js';
import { getQueueStats } from '../../jobs/queues.js';

export const systemRoutes = Router();

// Health check
systemRoutes.get('/health', async (req: Request, res: Response) => {
  try {
    const queueStats = await getQueueStats();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      queues: queueStats
    });
  } catch (error: any) {
    res.status(500).json({ status: 'error', error: error.message });
  }
});

// Get system config
systemRoutes.get('/config', async (req: Request, res: Response) => {
  try {
    let config = await SystemConfig.findOne();
    
    if (!config) {
      // Create default config
      config = new SystemConfig({});
      await config.save();
    }

    res.json(config);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update system config
systemRoutes.put('/config', async (req: Request, res: Response) => {
  try {
    const updates = req.body;
    
    let config = await SystemConfig.findOne();
    if (!config) {
      config = new SystemConfig(updates);
    } else {
      Object.assign(config, updates);
    }
    
    await config.save();
    res.json(config);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
