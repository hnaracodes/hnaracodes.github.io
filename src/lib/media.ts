import { join } from 'node:path';
import media from '../data/media.json';
import { findAsset } from './assets';

const find = (key: keyof typeof media) => findAsset(join(process.cwd(), 'public'), media[key]);

export const resume = find('resume');
export const syncodeVideo = find('syncodeVideo');
export const syncodePoster = find('syncodePoster');
export const guideglassPhoto = find('guideglassPhoto');
