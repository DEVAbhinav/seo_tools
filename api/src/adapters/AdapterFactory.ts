import { ChannelAdapter } from './ChannelAdapter.js';
import { GMBAdapter } from './GMBAdapter.js';
import { FacebookAdapter } from './FacebookAdapter.js';
import { MediumAdapter } from './MediumAdapter.js';
import { YouTubeAdapter } from './YouTubeAdapter.js';
import { ChannelName } from '../db/models.js';

const adapters: Record<ChannelName, ChannelAdapter> = {
  gmb: new GMBAdapter(),
  facebook: new FacebookAdapter(),
  medium: new MediumAdapter(),
  youtube: new YouTubeAdapter()
};

export function getAdapter(channel: ChannelName): ChannelAdapter {
  const adapter = adapters[channel];
  if (!adapter) {
    throw new Error(`Unknown channel: ${channel}`);
  }
  return adapter;
}

export function getAllAdapters(): ChannelAdapter[] {
  return Object.values(adapters);
}

export { GMBAdapter, FacebookAdapter, MediumAdapter, YouTubeAdapter };
