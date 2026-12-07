/* ECHOZONE phase 4: consent and persistence orchestration over the existing Store. */
(function (global) {
  'use strict';

  function result(status, code, message, error) {
    return { status: status, persisted: status === 'saved', error: error,
      code: code, message: message };
  }

  function failure(code, message) {
    return result('error', code, message, 'SAVE_FAILED');
  }

  /**
   * With no argument, resolve the current global Store separately for every save.
   * Passing a Store is for an isolated instance; the Store still owns memory,
   * confirmation projection, IDs, idempotency, disk writes and retry behavior.
   * @param {Object} [fixedStore]
   * @returns {{save:function(Snapshot,Object=):SaveResult}}
   */
  function create(fixedStore) {
    var isolated = arguments.length > 0;
    return Object.freeze({
      save: function (snapshot, opts) {
        try {
          var store = isolated ? fixedStore : global.EZStore;
          if (!store || typeof store.get !== 'function' || typeof store.saveReflection !== 'function') {
            return failure('STORE_UNAVAILABLE', '本地保存服务尚未就绪。');
          }
          var state = store.get();
          if (!state || !state.consent || state.consent.persist !== true) {
            return result('blocked', 'CONSENT_REQUIRED', '请先在设置中开启长期保存。', null);
          }
          var contracts = global.EZContracts;
          if (!contracts || typeof contracts.validateSnapshot !== 'function') {
            return failure('CONTRACTS_UNAVAILABLE', '本地保存服务尚未就绪。');
          }
          var checked = contracts.validateSnapshot(snapshot);
          if (!checked.valid) {
            return failure('SNAPSHOT_INVALID', '显影快照校验失败，请核对原话依据。');
          }
          var saved = store.saveReflection(snapshot, opts);
          if (!saved || saved.persisted !== true) {
            return failure('PERSIST_FAILED', '本次尚未写入本地，当前内容仍在本页，可重试。');
          }
          var output = result('saved', 'SAVED', '已保存到本机长卷。', null);
          output.entry = saved.entry;
          output.card = saved.card;
          output.duplicate = saved.duplicate === true;
          return output;
        } catch (error) {
          return failure('SAVE_FAILED', '本次保存未完成，请保留当前内容后重试。');
        }
      }
    });
  }

  var service = create();
  global.EZReflectionService = Object.freeze({ save: service.save, create: create });
})(window);
