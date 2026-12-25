import type { Socket } from 'node:net'

/** Reads a socket piece by piece: up to a marker, or an exact number of bytes */
export const createByteReader = (socket: Socket) => {
  let buffer = Buffer.alloc(0)
  let failure: Error | null = null
  let wake = () => {}
  const fail = (error: Error) => {
    failure ??= error
    wake()
  }
  socket.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk])
    wake()
  })
  socket.on('error', fail)
  socket.on('close', () => fail(new Error('the hub closed the connection')))

  /** Waits until `length` finds enough bytes, then takes them */
  const take = async (length: () => number | null): Promise<Buffer> => {
    for (;;) {
      const size = length()
      if (size !== null) {
        const taken = buffer.subarray(0, size)
        buffer = buffer.subarray(size)
        return taken
      }
      if (failure) throw failure
      await new Promise<void>((resolve) => {
        wake = resolve
      })
    }
  }
  return {
    until: (marker: string) =>
      take(() => {
        const index = buffer.indexOf(marker)
        return index < 0 ? null : index + marker.length
      }),
    exactly: (size: number) => take(() => (buffer.length >= size ? size : null)),
  }
}

export type ByteReader = ReturnType<typeof createByteReader>
