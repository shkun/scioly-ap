// The real backend/Code.gs running on a pretend Google Sheet.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const code = readFileSync(new URL('../backend/Code.gs', import.meta.url), 'utf8');
export function backend() {
  const book = {}, locks = { held: 0, taken: 0 };
  const make = () => { const rows = []; return { rows, setFrozenRows() {}, getRange: (r, c, h, w) => ({
    getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => rows[r - 1 + i]?.[c - 1 + j] ?? '')),
    setValues: v => v.forEach((row, i) => { rows[r - 1 + i] = [...row]; }) }) }; };
  const g = vm.createContext({
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => book[n] ?? null, insertSheet: n => (book[n] = make()) }) },
    LockService: { getScriptLock: () => ({ waitLock() { locks.held++; locks.taken++; }, releaseLock() { locks.held--; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
  });
  vm.runInContext(code, g);
  return { g, book, locks, get: () => JSON.parse(g.doGet().text), post: b => JSON.parse(g.doPost({ postData: { contents: typeof b === 'string' ? b : JSON.stringify(b) } }).text) };
}
