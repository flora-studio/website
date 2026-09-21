import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import works, { type Work } from './works';
import { platformIconUrls } from './platform-icon-urls';

export type ImageResource = { src: string; width: number; height: number; srcSet: string; sources: { src: string; width: number; height: number }[] };
export type WorkImage = { thumb: ImageResource; picture: ImageResource; alt: string };
export type PreparedWork = Omit<Work, 'links'> & {
  icon: ImageResource;
  images: WorkImage[];
  links: (Work['links'][number] & { iconSrc: string })[];
};

const screenshots = import.meta.glob<{ default: ImageMetadata }>('../images/works/*/*.{png,jpg,jpeg,webp}', { eager: true });
const icons = import.meta.glob<{ default: ImageMetadata }>('../images/work-icons/*.{png,jpg,webp}', { eager: true });

async function resource(src: ImageMetadata, targetHeight: number): Promise<ImageResource> {
  const height = Math.min(targetHeight, src.height);
  const width = Math.round(src.width * height / src.height);
  const normal = await getImage({ src, width, height, format: 'webp' });
  const retinaWidth = Math.min(width * 2, src.width);
  const retina = retinaWidth > width ? await getImage({ src, width: retinaWidth, format: 'webp' }) : normal;
  const sources = [{ src: normal.src, width, height }];
  if (retinaWidth > width) sources.push({ src: retina.src, width: retinaWidth, height: Math.round(src.height * retinaWidth / src.width) });
  return { src: normal.src, width, height, srcSet: sources.map(image => `${image.src} ${image.width}w`).join(', '), sources };
}

export async function prepareWorks(): Promise<PreparedWork[]> {
  return Promise.all(works.map(async (work) => {
    const icon = Object.entries(icons).find(([path]) => path.split('/').at(-1)?.split('.')[0] === work.id)?.[1].default;
    if (!icon) throw new Error(`Missing icon for ${work.id}`);
    const files = Object.entries(screenshots).filter(([path]) => path.includes(`/works/${work.id}/`))
      .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));
    if (!files.length) throw new Error(`Missing screenshots for ${work.id}`);
    return { ...work, links: work.links.map(link => ({ ...link, iconSrc: platformIconUrls[link.platform] })), icon: await resource(icon, 32), images: await Promise.all(files.map(async ([, file], index) => ({
      thumb: await resource(file.default, 200), picture: await resource(file.default, 1000), alt: `${work.name}，截图 ${index + 1}`,
    }))) };
  }));
}
