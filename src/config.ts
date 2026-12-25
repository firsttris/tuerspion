import { z } from 'zod'

const flag = z
  .enum(['1', '0', 'true', 'false', ''])
  .optional()
  .transform((value) => value === '1' || value === 'true')

const configSchema = z.object({
  /** A simulated door: nothing real rings, talks or opens */
  TUERSPION_DEMO: flag,
  TZ: z.string().min(1).default('Europe/Berlin'),
})

export type Config = z.infer<typeof configSchema>

/** Reads the environment once; a wrong value stops the start with a clear message */
export const loadConfig = (env: Record<string, string | undefined> = process.env): Config => {
  const result = configSchema.safeParse(env)
  if (!result.success) throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`)
  // Without a sign-in anyone in the network could open the door
  if (!result.data.TUERSPION_DEMO)
    throw new Error('Türspion has no sign-in yet and only runs with TUERSPION_DEMO=1')
  return result.data
}
