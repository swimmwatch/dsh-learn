// The root check runs before generation. The archive test checks index.ts again with the real
// declaration and without this fallback; no generated namespace or callable types are stubbed.
declare module '*typert.remote-client.js' {
  import type { TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'

  const contribution: TypertRemoteContribution
  export default contribution
}
