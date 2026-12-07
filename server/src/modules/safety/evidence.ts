import {record} from '../../core/errors.ts';

function high(code: number): boolean {return code >= 0xd800 && code <= 0xdbff;}
function low(code: number): boolean {return code >= 0xdc00 && code <= 0xdfff;}

function wellFormed(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (high(code)) {
      if (!low(text.charCodeAt(index + 1))) return false;
      index += 1;
    } else if (low(code)) return false;
  }
  return true;
}

function splitsPair(text: string, offset: number): boolean {
  return offset > 0 && offset < text.length && high(text.charCodeAt(offset - 1)) && low(text.charCodeAt(offset));
}

/** Exact UTF-16 [start,end) provenance only; identity/ownership is a caller concern. */
export function evidenceValid(source: unknown, evidence: unknown): boolean {
  try {
    if (!record(source) || !record(evidence)) return false;
    const {id, text} = source;
    const {sourceId, start, end, quote} = evidence;
    if (typeof id !== 'string' || id.length === 0 || typeof text !== 'string' || text.length === 0) return false;
    if (sourceId !== id || typeof quote !== 'string') return false;
    if (typeof start !== 'number' || typeof end !== 'number' || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return false;
    if (start < 0 || end <= start || end > text.length) return false;
    if (!wellFormed(text) || !wellFormed(quote) || splitsPair(text, start) || splitsPair(text, end)) return false;
    return quote === text.slice(start, end);
  } catch {
    // Malformed runtime objects (for example throwing accessors) are not evidence.
    return false;
  }
}
