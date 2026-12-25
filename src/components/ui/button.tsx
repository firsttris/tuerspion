import type { ButtonHTMLAttributes } from 'react'
import { cn } from '~/lib/cn'

export const Button = ({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    className={cn(
      'flex min-h-12 select-none items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 font-medium',
      'hover:bg-hover disabled:opacity-50',
      className,
    )}
    {...props}
  />
)
