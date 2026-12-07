export function existsSync() { return false; }
export function readFileSync() { throw new Error('fs not available in browser'); }
export function createReadStream() { throw new Error('fs not available in browser'); }
export default { existsSync, readFileSync, createReadStream };
