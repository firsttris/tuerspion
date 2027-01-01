// Hands the microphone's samples to the page (src/lib/talk.ts)
registerProcessor(
  'microphone',
  class extends AudioWorkletProcessor {
    process([[channel] = []]) {
      if (channel) this.port.postMessage(channel.slice())
      return true
    }
  },
)
