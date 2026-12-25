import { Volume2, VolumeX } from 'lucide-react'
import { type ReactNode, useRef } from 'react'
import { cn } from '~/lib/cn'
import { MAX_VOLUME, useDoorSound } from '~/lib/door-sound'
import { useLivePicture } from '~/lib/live-picture'
import { m } from '~/paraglide/messages.js'

const Badge = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full bg-black/60 px-2.5 py-1">{children}</span>
)

export const PictureFrame = ({
  ringing,
  badge,
  children,
}: {
  ringing: boolean
  badge?: string
  children: ReactNode
}) => (
  <div
    className={cn(
      'relative overflow-hidden rounded-2xl border bg-black',
      ringing ? 'border-accent-fill' : 'border-line',
    )}
  >
    {children}
    <div className="absolute top-3 left-3 flex gap-2 font-medium text-white text-xs">
      <Badge>{ringing ? m.ring_now() : m.ring_quiet()}</Badge>
      {badge ? <Badge>{badge}</Badge> : null}
    </div>
  </div>
)

/** Silent at first: browsers only play sound after a tap */
export const LivePicture = ({ quiet }: { quiet: boolean }) => {
  const video = useRef<HTMLVideoElement>(null)
  const { state, sound } = useLivePicture(video, true)
  const { on, toggle, volume, changeVolume } = useDoorSound(sound, quiet)
  const Icon = on ? Volume2 : VolumeX
  return (
    <>
      <video
        ref={video}
        aria-label={m.picture_label()}
        className="block aspect-[4/3] w-full object-contain"
        autoPlay
        playsInline
        muted
      />
      {state === 'playing' ? null : (
        <p role="status" className="absolute inset-0 grid place-items-center text-white/80">
          {state === 'loading' ? m.picture_loading() : m.picture_failed()}
        </p>
      )}
      <div className="absolute right-3 bottom-3 flex min-h-11 items-center gap-3 rounded-full bg-black/60 px-4 text-sm text-white">
        {on ? (
          <input
            type="range"
            aria-label={m.sound_volume()}
            className="w-20 accent-(--brand)"
            min={0}
            max={MAX_VOLUME}
            value={volume}
            onChange={(event) => changeVolume(Number(event.target.value))}
          />
        ) : null}
        <button
          type="button"
          aria-pressed={on}
          className="flex min-h-11 items-center gap-2"
          onClick={toggle}
        >
          <Icon size={18} aria-hidden="true" />
          {on ? m.sound_on() : m.sound_off()}
        </button>
      </div>
    </>
  )
}

/** The demo's picture: drawn, so no real doorstep ends up in the repository */
export const DemoPicture = ({ ringing }: { ringing: boolean }) => (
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
)
