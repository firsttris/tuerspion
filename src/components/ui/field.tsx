import type { InputHTMLAttributes } from 'react'

export const TextField = ({
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; hint?: string }) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={props.name} className="font-medium text-sm">
      {label}
    </label>
    <input
      id={props.name}
      aria-describedby={hint ? `${props.name}-hint` : undefined}
      className="min-h-12 rounded-lg border border-control-line bg-surface px-3 text-base"
      {...props}
    />
    {hint ? (
      <p id={`${props.name}-hint`} className="text-muted text-sm">
        {hint}
      </p>
    ) : null}
  </div>
)
