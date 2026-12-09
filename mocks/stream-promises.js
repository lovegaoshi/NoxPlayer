// Browser stub for stream/promises used by pglite's Node-only code path.
export async function pipeline() {
  throw new Error('stream/promises is not available in browser');
}
export default { pipeline };
