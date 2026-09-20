import type { SVGProps } from 'react'
import type { Platform } from '../../data/platform'
import { platformIcons } from '../../data/platform-icons'

export function PlatformIcon({ platform, ...props }: SVGProps<SVGSVGElement> & { platform: Platform }) {
  const icon = platformIcons[platform]
  return <svg aria-hidden="true" fill="currentColor" viewBox={icon.viewBox} width="1em" height="1em" {...props} dangerouslySetInnerHTML={{ __html: icon.body }} />
}
