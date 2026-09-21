import type { CSSProperties, HTMLAttributes } from 'react';

export function PlatformIcon({ src, className = '', style, ...props }: HTMLAttributes<HTMLSpanElement> & { src: string }) {
  return <span {...props} aria-hidden="true" className={`platform-icon ${className}`}
    style={{ ...style, '--icon-url': `url(${JSON.stringify(src)})` } as CSSProperties} />;
}
