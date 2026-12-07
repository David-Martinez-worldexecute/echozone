/* ECHOZONE phase 4: dormant same-origin API boundary. No request runs on load.
 * There are no product endpoints in this module. A backend phase must explicitly
 * enable a client; injected transports require fixture:true and are test fixtures.
 */
(function (global) {
  'use strict';
  var MESSAGES = {
    DISABLED: '请求通道尚未启用。',
    CONFIG_INVALID: '请求配置无效。',
    PATH_INVALID: '请求路径无效。',
    REQUEST_INVALID: '请求参数无效。',
    API_UNAVAILABLE: '请求服务尚未就绪。',
    HTTP_ERROR: '请求未成功完成。',
    JSON_INVALID: '响应格式无效。',
    ENVELOPE_INVALID: '响应结构无效。',
    REMOTE_ERROR: '服务返回了失败结果。',
    TIMEOUT: '请求已超时。',
    ABORTED: '请求已取消。',
    NETWORK_ERROR: '请求暂未完成。'
  };

  function fail(code, status, requestId) {
    return { ok: false, status: status || 0, code: code, message: MESSAGES[code],
      data: null, error: code, requestId: requestId || null };
  }

  function forbiddenChars(text) {
    return Array.from(text).some(function (character) {
      var code = character.charCodeAt(0);
      return code <= 32 || code === 127 || code === 92 || character === '#';
    });
  }

  // Validate before URL normalization can hide traversal. Decode successive path
  // layers, disallow encoded separators, and keep query text out of path parsing.
  function validPath(path) {
    if (typeof path !== 'string' || path.indexOf('/api/v1/') !== 0 || forbiddenChars(path)) return false;
    var current = path.split('?')[0];
    for (var pass = 0; pass < 5; pass++) {
      if (current.indexOf('/api/v1/') !== 0 || forbiddenChars(current) || current.indexOf('?') >= 0 ||
          current.indexOf('//') >= 0 || /%2f|%5c/i.test(current) ||
          current.split('/').some(function (part) { return part === '.' || part === '..'; })) return false;
      var decoded;
      try { decoded = decodeURIComponent(current); } catch (error) { return false; }
      if (decoded === current) return true;
      current = decoded;
    }
    return false;
  }

  function timeoutValue(value) {
    return Number.isFinite(value) && value > 0 && value <= 120000 ? value : null;
  }

  /**
   * @param {{enabled?:boolean,timeoutMs?:number,fixture?:boolean,transport?:Function}} [options]
   * `transport` is an isolated fixture, never an implicit product backend.
   */
  function create(options) {
    var enabled = false, timeout = 10000, injected, configValid = false;
    try {
      var config = options || {};
      enabled = config.enabled === true;
      timeout = config.timeoutMs === undefined ? 10000 : timeoutValue(config.timeoutMs);
      injected = config.transport;
      configValid = timeout !== null && (injected === undefined ||
        (config.fixture === true && typeof injected === 'function'));
    } catch (error) { configValid = false; }

    /** @returns {Promise<ApiResult>} Always resolves to a structured result. */
    async function request(path, opts) {
      try {
        if (!enabled) return fail('DISABLED');
        if (!configValid) return fail('CONFIG_INVALID');
        if (!validPath(path)) return fail('PATH_INVALID');
        opts = opts || {};
        var method = opts.method === undefined ? 'GET' : opts.method;
        if (typeof method !== 'string' || !/^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(method)) {
          return fail('REQUEST_INVALID');
        }
        var duration = opts.timeoutMs === undefined ? timeout : timeoutValue(opts.timeoutMs);
        if (duration === null) return fail('REQUEST_INVALID');
        var signal = opts.signal;
        if (signal && (typeof signal.aborted !== 'boolean' || typeof signal.addEventListener !== 'function' ||
            typeof signal.removeEventListener !== 'function')) return fail('REQUEST_INVALID');
        if (signal && signal.aborted) return fail('ABORTED');
        if (typeof global.AbortController !== 'function' || typeof global.setTimeout !== 'function' ||
            typeof global.clearTimeout !== 'function' || (!injected && typeof global.fetch !== 'function')) {
          return fail('API_UNAVAILABLE');
        }
        var init = { method: method, credentials: 'same-origin', mode: 'same-origin',
          redirect: 'error', headers: { Accept: 'application/json' } };
        if (opts.data !== undefined) {
          if (method === 'GET' || method === 'HEAD') return fail('REQUEST_INVALID');
          try { init.body = JSON.stringify(opts.data); } catch (error) { return fail('REQUEST_INVALID'); }
          if (init.body === undefined) return fail('REQUEST_INVALID');
          init.headers['Content-Type'] = 'application/json';
        }
        var controller = new global.AbortController();
        init.signal = controller.signal;
        // The wrapper deliberately preserves the native Window.fetch receiver.
        var transport = injected || function (url, fetchOptions) { return global.fetch(url, fetchOptions); };
        return await new Promise(function (resolve) {
          var settled = false, timer = null, listening = false;
          function finish(value) {
            if (settled) return;
            settled = true;
            if (timer !== null) global.clearTimeout(timer);
            if (listening) {
              try { signal.removeEventListener('abort', onAbort); } catch (error) {}
            }
            resolve(value);
          }
          function abortTransport() {
            try { controller.abort(); } catch (error) {}
          }
          function onAbort() {
            finish(fail('ABORTED'));
            abortTransport();
          }
          try {
            if (signal) {
              listening = true;
              signal.addEventListener('abort', onAbort, { once: true });
              if (signal.aborted) { onAbort(); return; }
            }
            timer = global.setTimeout(function () {
              finish(fail('TIMEOUT'));
              abortTransport();
            }, duration);
            Promise.resolve().then(function () {
              if (!settled) return transport(path, init);
            }).then(async function (response) {
              if (settled) return;
              if (!response || typeof response.ok !== 'boolean' || !Number.isInteger(response.status) ||
                  response.status < 100 || response.status > 599) {
                finish(fail('ENVELOPE_INVALID')); return;
              }
              if (!response.ok || response.status < 200 || response.status >= 300) {
                finish(fail('HTTP_ERROR', response.status)); return;
              }
              if (typeof response.json !== 'function') { finish(fail('JSON_INVALID', response.status)); return; }
              var envelope;
              try { envelope = await response.json(); } catch (error) {
                finish(fail('JSON_INVALID', response.status)); return;
              }
              if (settled) return;
              if (!global.EZContracts || !global.EZContracts.isApiEnvelope(envelope)) {
                finish(fail('ENVELOPE_INVALID', response.status)); return;
              }
              if (!envelope.success) {
                finish(fail('REMOTE_ERROR', response.status, envelope.requestId)); return;
              }
              finish({ ok: true, status: response.status, code: 'OK', message: '请求完成。',
                data: envelope.data, error: null, requestId: envelope.requestId });
            }).catch(function (error) {
              finish(fail(error && error.name === 'AbortError' ? 'ABORTED' : 'NETWORK_ERROR'));
            });
          } catch (error) {
            finish(fail('NETWORK_ERROR'));
            abortTransport();
          }
        });
      } catch (error) {
        return fail('REQUEST_INVALID');
      }
    }

    return Object.freeze({
      request: request,
      get: function (path, opts) {
        try { return request(path, Object.assign({}, opts || {}, { method: 'GET' })); }
        catch (error) { return Promise.resolve(fail('REQUEST_INVALID')); }
      },
      post: function (path, data, opts) {
        try { return request(path, Object.assign({}, opts || {}, { method: 'POST', data: data })); }
        catch (error) { return Promise.resolve(fail('REQUEST_INVALID')); }
      }
    });
  }

  global.EZAPI = Object.freeze({ create: create });
})(window);
