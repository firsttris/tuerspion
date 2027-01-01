import { z } from 'zod'

const flag = z
  .enum(['1', '0', 'true', 'false', ''])
  .optional()
  .transform((value) => value === '1' || value === 'true')

const configSchema = z.object({
  /** A simulated door: nothing real rings, talks or opens, and no sign-in */
  TUERSPION_DEMO: flag,
  /** Where the phones open the app; the message on the phone leads there */
  TUERSPION_URL: z.url().default('http://localhost:8095'),
  HOME_ASSISTANT_URL: z.url().default('http://localhost:8123'),
  RING_ENTITY: z.string().default(''),
  LOCK_ENTITY: z.string().default(''),
  /** The doorbell's lamp; without it the page has no light button */
  LIGHT_ENTITY: z.string().default(''),
  /** Comma-separated: mobile_app_phone_one,mobile_app_phone_two */
  NOTIFY_SERVICES: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  TAPO_HUB: z.string().default(''),
  /** The doorbell's id behind the hub */
  TAPO_DEVICE_ID: z.string().default(''),
  GO2RTC_BINARY: z.string().default('go2rtc'),
  WEBRTC_PORT: z.coerce.number().int().positive().default(8555),
  DATA_DIR: z.string().min(1).default('./data'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  TZ: z.string().min(1).default('Europe/Berlin'),
})

export type Config = z.infer<typeof configSchema>

/** Reads the environment once; a wrong value stops the start with a clear message */
export const loadConfig = (env: Record<string, string | undefined> = process.env): Config => {
  const result = configSchema.safeParse(env)
  if (!result.success) throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`)
  return result.data
}
