import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ComponentType } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import type { LightboxExternalProps } from 'yet-another-react-lightbox';
import type { PreparedWork, WorkImage } from '../../data/work-images';
import { PlatformIcon } from '../PlatformIcon';

export default function WorksPanel({ works }: { works: PreparedWork[] }) {
  // The server and the first client render expose every work. Enhance only after hydration.
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    const selectFromHash = () => {
      const id = window.location.hash.slice('#work-'.length);
      const match = window.location.hash.startsWith('#work-') && works.find(work => work.id === id);
      setSelected(previous => match ? match.id : window.location.hash.startsWith('#work-') ? works[0].id : previous ?? works[0].id);
      if (match) requestAnimationFrame(() => document.getElementById('works')?.scrollIntoView());
    };
    selectFromHash();
    window.addEventListener('hashchange', selectFromHash);
    return () => window.removeEventListener('hashchange', selectFromHash);
  }, [works]);

  return <section aria-labelledby="works" data-works-ready={selected !== null}>
    <h2 id="works" className="text-center text-4xl font-bold pt-32 pb-12">我们的<span className="text-accent">项目</span>有……</h2>
    <div className="flex flex-col sm:flex-row gap-4 items-start max-w-4xl mx-auto">
      <nav aria-label="选择项目" className="card sm:w-48 w-full shrink-0 bg-base-100 shadow-xl">
        <ul className="menu menu-horizontal sm:menu-vertical gap-2 p-2 w-full">
          {works.map(work => <li key={work.id}><a href={`#work-${work.id}`} aria-current={selected === work.id ? 'true' : undefined} className={selected === work.id ? 'menu-active' : ''}>{work.name}</a></li>)}
        </ul>
      </nav>
      <div className="flex-1 min-w-0 w-full space-y-4">
        {works.map(work => <article key={work.id} id={`work-${work.id}`} hidden={selected !== null && selected !== work.id} className="card card-lg bg-base-100 shadow-xl" aria-labelledby={`title-${work.id}`}>
          <div className="card-body min-w-0">
            <Gallery key={`${work.id}-${selected === work.id}`} images={work.images} active={selected === work.id} />
            <h3 id={`title-${work.id}`} className="card-title my-2"><img src={work.icon.src} srcSet={work.icon.srcSet} sizes="32px" width={32} height={32} loading="lazy" alt="" className="rounded" />{work.name}</h3>
            {work.desc.map((paragraph, i) => <p key={i} className={paragraph.emphasized ? 'italic text-sm text-base-content/70' : undefined}>{paragraph.text}</p>)}
            <div className="card-actions mt-4">{work.links.map(link => <a key={link.platform} className="btn btn-circle btn-sm" href={link.url} target="_blank" rel="noreferrer" aria-label={`${work.name}：${link.platform}`}><PlatformIcon src={link.iconSrc} /></a>)}</div>
          </div>
        </article>)}
      </div>
    </div>
  </section>;
}

function Gallery({ images, active }: { images: WorkImage[]; active: boolean }) {
  const [emblaRef, api] = useEmblaCarousel({ loop: true, active });
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [Lightbox, setLightbox] = useState<ComponentType<LightboxExternalProps> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!api) return;
    const sync = () => setIndex(api.selectedScrollSnap());
    sync();
    api.on('select', sync).on('reInit', sync);
    return () => { api.off('select', sync).off('reInit', sync); };
  }, [api]);

  async function show(event: MouseEvent<HTMLAnchorElement>, next: number) {
    if (!active || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger.current = event.currentTarget;
    setIndex(next);
    api?.scrollTo(next, true);
    setError(false);
    if (!Lightbox) {
      setLoading(true);
      try {
        const module = await import('./Lightbox');
        if (!mounted.current) return;
        setLightbox(() => module.default);
      } catch {
        if (mounted.current) { setError(true); setLoading(false); }
        return;
      }
    }
    if (mounted.current) { setLoading(false); setOpen(true); }
  }

  return <div className={`embla${active ? ' is-ready' : ''}`}>
    <div className="embla__viewport" ref={emblaRef}>
      <div className="embla__container">{images.map((image, i) => <a key={image.picture.src} href={image.picture.src} className="embla__slide" style={{ '--slide-width': `${image.thumb.width}px` } as CSSProperties} onClick={event => void show(event, i)} aria-label={`放大${image.alt}`}>
        <img src={image.thumb.src} srcSet={image.thumb.srcSet} sizes={`${image.thumb.width}px`} width={image.thumb.width} height={image.thumb.height} alt={image.alt} loading="lazy" draggable={false} />
      </a>)}</div>
    </div>
    {active && <div className="embla__dots" aria-label="截图导航">{images.map((image, i) => <button key={image.picture.src} type="button" className="embla__dot" aria-label={`查看截图 ${i + 1}`} aria-current={index === i} onClick={() => api?.scrollTo(i)} />)}</div>}
    {loading && <p role="status">正在加载大图…</p>}
    {error && <p role="alert">大图查看器加载失败，<a className="link" href={images[index].picture.src}>直接打开图片</a>，或点击截图重试。</p>}
    {Lightbox && <Lightbox open={open} close={() => setOpen(false)} index={index}
      slides={images.map(image => ({ src: image.picture.src, width: image.picture.width, height: image.picture.height, srcSet: image.picture.sources, alt: image.alt }))}
      controller={{ closeOnBackdropClick: true }}
      on={{ view: ({ index: next }) => { setIndex(next); api?.scrollTo(next, true); }, exited: () => trigger.current?.focus({ preventScroll: true }) }}
    />}
  </div>;
}
