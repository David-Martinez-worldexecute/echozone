/* ECHOZONE phase 4: shared data contracts; no storage, model projection or I/O. */
(function (global) {
  'use strict';

  /**
   * Immutable original expression. Offsets use JavaScript UTF-16 code units.
   * @typedef {Object} Source
   * @property {string} id
   * @property {string} text
   * @property {string} at
   * @property {string} space
   */
  /**
   * A literal, end-exclusive span in one Source. Chinese and emoji are not reindexed.
   * @typedef {Object} Evidence
   * @property {string} sourceId
   * @property {number} start
   * @property {number} end
   * @property {string} quote
   */
  /**
   * The schema-2 value returned by EZCognition.Session#snapshot(). Other model
   * fields pass through unchanged; this layer never recomputes confirmation.
   * @typedef {Object} Snapshot
   * @property {2} schema
   * @property {string} id
   * @property {number} revision
   * @property {Source} source
   * @property {string} text
   * @property {Array<Object>} nodes Each node carries Evidence in `evidence`.
   * @property {Object} [card]
   * @property {Array<Object>} [revisions]
   */
  /**
   * @typedef {Object} SaveResult
   * @property {'saved'|'blocked'|'error'} status
   * @property {boolean} persisted Only true after Store reports a durable write.
   * @property {string|null} error Sanitized constant, never the original exception.
   * @property {string} code
   * @property {string} message
   * @property {Object} [entry]
   * @property {Object|null} [card]
   * @property {boolean} [duplicate]
   */
  /**
   * API failures never contain response bodies, URLs or exception messages.
   * @typedef {Object} ApiResult
   * @property {boolean} ok
   * @property {number} status HTTP status, or 0 before an HTTP response.
   * @property {string} code
   * @property {string} message
   * @property {*} data Validated envelope data on success, otherwise null.
   * @property {string|null} error Sanitized constant.
   * @property {string|null} requestId Validated short server correlation ID, otherwise null.
   */

  function record(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  // Match the existing model/Store literal-span rule, including UTF-16 indexing.
  function evidenceValid(source, evidence) {
    return !!(source && typeof source.text === 'string' && evidence &&
      evidence.sourceId === source.id && Number.isInteger(evidence.start) &&
      Number.isInteger(evidence.end) && evidence.start >= 0 &&
      evidence.end > evidence.start && evidence.end <= source.text.length &&
      source.text.slice(evidence.start, evidence.end) === evidence.quote);
  }

  function validation(valid, code, message) {
    return { valid: valid, code: code, message: message };
  }

  /** @param {Snapshot} snapshot @returns {{valid:boolean,code:string,message:string}} */
  function validateSnapshot(snapshot) {
    try {
      if (!record(snapshot) || snapshot.schema !== 2 ||
          typeof snapshot.id !== 'string' || !snapshot.id ||
          !Number.isInteger(snapshot.revision) || snapshot.revision < 0 ||
          !record(snapshot.source) || typeof snapshot.source.id !== 'string' ||
          !snapshot.source.id || typeof snapshot.source.text !== 'string' ||
          !snapshot.source.text.trim() || !Array.isArray(snapshot.nodes)) {
        return validation(false, 'SNAPSHOT_INVALID', '显影快照不完整。');
      }
      if (snapshot.text !== snapshot.source.text || snapshot.nodes.some(function (node) {
        return !record(node) || !evidenceValid(snapshot.source, node.evidence);
      })) {
        return validation(false, 'EVIDENCE_INVALID', '原话依据与来源不一致。');
      }
      return validation(true, 'OK', '显影快照有效。');
    } catch (error) {
      return validation(false, 'SNAPSHOT_INVALID', '显影快照不完整。');
    }
  }

  // A transport-level contract only, not a product endpoint or a backend claim.
  function isApiEnvelope(value) {
    try {
      return record(value) && typeof value.success === 'boolean' &&
        typeof value.requestId === 'string' && /^[A-Za-z0-9._:-]{1,64}$/.test(value.requestId) &&
        Object.prototype.hasOwnProperty.call(value, 'data') &&
        (value.success ? value.data !== undefined && value.error === null :
          value.data === null && record(value.error) &&
          typeof value.error.code === 'string' && !!value.error.code &&
          typeof value.error.message === 'string');
    } catch (error) { return false; }
  }

  global.EZContracts = Object.freeze({
    validateSnapshot: validateSnapshot,
    evidenceValid: evidenceValid,
    isApiEnvelope: isApiEnvelope
  });
})(window);
