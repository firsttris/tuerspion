import { cn } from '~/lib/cn'
import { m } from '~/paraglide/messages.js'

/** The demo's picture: drawn, so no real doorstep ends up in the repository */
export const DoorPicture = ({ ringing, demo }: { ringing: boolean; demo: boolean }) => (
  <div
    className={cn(
      'relative overflow-hidden rounded-2xl border bg-black',
      ringing ? 'border-accent-fill' : 'border-line',
    )}
  >
    <svg viewBox="0 0 400 300" className="block w-full" role="img" aria-label={m.picture_demo()}>
      <rect width="400" height="300" fill="#26394a" />
      <circle cx="318" cy="62" r="20" fill="#e9d9ad" opacity=".85" />
      <path d="M0 176 70 138l66 30 92-52 80 44 92-30v170H0z" fill="#1a2a35" />
      <path d="M0 214h400v86H0z" fill="#3b444b" />
      <path d="m158 214-70 86h224l-70-86z" fill="#5a646c" />
      {ringing ? (
        <g>
          <path d="M128 300c0-66 26-98 72-98s72 32 72 98z" fill="#a8622a" />
          <circle cx="200" cy="156" r="38" fill="#d9a67e" />
          <path d="M160 152c0-34 18-48 40-48s40 14 40 48c-14-16-66-16-80 0z" fill="#3a2a20" />
          <rect x="226" y="222" width="92" height="66" rx="4" fill="#c69a62" />
          <path d="M264 222h14v66h-14z" fill="#a87c46" />
        </g>
      ) : null}
    </svg>
    <div className="absolute top-3 left-3 flex gap-2 text-xs font-medium text-white">
      <span className="rounded-full bg-black/60 px-2.5 py-1">
        {ringing ? m.ring_now() : m.ring_quiet()}
      </span>
      {demo ? <span className="rounded-full bg-black/60 px-2.5 py-1">{m.demo_badge()}</span> : null}
    </div>
  </div>
)
