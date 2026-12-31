import { PlatformId, ToolId } from '../types';

export interface PlatformSpec {
  id: PlatformId;
  name: string;
  shortCode: string;
  homeUrl: string;
  hosts: string[];
  partitionPrefix: string;
  defaultVideoTool: ToolId;
  defaultGalleryTool: ToolId;
  sampleUrls: { label: string; url: string; mediaType: 'video' | 'carousel' }[];
}

export const PLATFORM_REGISTRY: Record<PlatformId, PlatformSpec> = {
  [PlatformId.Facebook]: {
    id: PlatformId.Facebook,
    name: 'Facebook',
    shortCode: 'FB',
    homeUrl: 'https://www.facebook.com/',
    hosts: ['facebook.com', 'fb.watch', 'fb.com', 'm.facebook.com'],
    partitionPrefix: 'fb',
    defaultVideoTool: ToolId.YtDlp,
    defaultGalleryTool: ToolId.GalleryDl,
    sampleUrls: [
      {
        label: 'Facebook Watch Video',
        url: 'https://fb.watch/coastal-arch-clip/',
        mediaType: 'video',
      },
      {
        label: 'Facebook Photo Album',
        url: 'https://www.facebook.com/photo/?fbid=1024098123',
        mediaType: 'carousel',
      },
    ],
  },
  [PlatformId.Instagram]: {
    id: PlatformId.Instagram,
    name: 'Instagram',
    shortCode: 'IG',
    homeUrl: 'https://www.instagram.com/',
    hosts: ['instagram.com', 'instagr.am'],
    partitionPrefix: 'ig',
    defaultVideoTool: ToolId.YtDlp,
    defaultGalleryTool: ToolId.GalleryDl,
    sampleUrls: [
      {
        label: 'Instagram Reel (4K)',
        url: 'https://www.instagram.com/reel/C8DeskStudio01/',
        mediaType: 'video',
      },
      {
        label: 'Instagram Carousel',
        url: 'https://www.instagram.com/p/C8EspressoSeries/',
        mediaType: 'carousel',
      },
    ],
  },
  [PlatformId.X]: {
    id: PlatformId.X,
    name: 'X',
    shortCode: 'X',
    homeUrl: 'https://x.com/home',
    hosts: ['x.com', 'twitter.com', 't.co'],
    partitionPrefix: 'x',
    defaultVideoTool: ToolId.YtDlp,
    defaultGalleryTool: ToolId.GalleryDl,
    sampleUrls: [
      {
        label: 'X Native Video Post',
        url: 'https://x.com/alpineframes/status/1849203847291',
        mediaType: 'video',
      },
      {
        label: 'X High-Res Photo Thread',
        url: 'https://x.com/studiofield/status/1849203991042/photo/1',
        mediaType: 'carousel',
      },
    ],
  },
};

export const PLATFORM_LIST: PlatformSpec[] = [
  PLATFORM_REGISTRY[PlatformId.Instagram],
  PLATFORM_REGISTRY[PlatformId.Facebook],
  PLATFORM_REGISTRY[PlatformId.X],
];

export function detectPlatformFromUrl(url: string): PlatformId {
  const lower = url.trim().toLowerCase();
  for (const spec of PLATFORM_LIST) {
    if (spec.hosts.some((host) => lower.includes(host))) {
      return spec.id;
    }
  }
  return PlatformId.Instagram;
}
