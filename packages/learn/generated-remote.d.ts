/** The build supplies the actual `./remote` artifact after type checking. This is not a packed declaration. */
declare module 'dsh-learn/remote' {
  const contribution: import('@deepseek-ai/dsh-typert-protocol').TypertRemoteContribution
  export default contribution
}
