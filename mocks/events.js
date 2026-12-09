// Minimal EventEmitter shim for browser bundles.
export class EventEmitter {
  constructor() { this._e = {}; }
  on(name, fn) { (this._e[name] ||= []).push(fn); return this; }
  addListener(name, fn) { return this.on(name, fn); }
  off(name, fn) { this._e[name] = (this._e[name] || []).filter(f => f !== fn); return this; }
  removeListener(name, fn) { return this.off(name, fn); }
  once(name, fn) { const w = (...a) => { this.off(name, w); fn(...a); }; return this.on(name, w); }
  emit(name, ...args) { (this._e[name] || []).slice().forEach(fn => fn(...args)); return true; }
  removeAllListeners(name) { if (name) delete this._e[name]; else this._e = {}; return this; }
}
export default EventEmitter;
