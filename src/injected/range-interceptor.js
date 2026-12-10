/**
 * [INPUT]: 依赖 window.__VB_RANGE__ 的区间解析与缓存能力；依赖 window.__VB_FMP4__ 的 ISO BMFF 嗅探；依赖 mse-hook 传入的会话与内存配额回调
 * [OUTPUT]: 向 window.__VB_RANGE_HOOK__ 导出 createRangeInterceptor，提供 fetch/XHR 拦截、0ms 内存回灌与区间流匹配能力
 * [POS]: src/injected 的网络区间拦截层；被 mse-hook.js 初始化调用，与 range-downloader.js 协作实现零重复流量加速
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
(function initRangeInterceptor(globalScope) {
  'use strict';

  function createRangeInterceptor(ctx) {
    const {
      RANGE,
      FMP4,
      origFetch,
      nowMs,
      classifyTrackKind,
      hasDrmSessionForPage,
      canAllocateBytes,
      scheduleStateBroadcast,
    } = ctx;

    const rangeStreams = new Map();

    function isLikelyMediaUrl(urlStr, contentType, bytes) {
      const ct = (contentType || '').toLowerCase();
      if (ct.includes('yt-ump') || ct.includes('protobuf') || ct.includes('json') || ct.includes('text/')) {
        return false;
      }
      if (ct.startsWith('video/') || ct.startsWith('audio/')) return true;
      const u = (urlStr || '').toLowerCase();
      if (u.includes('sabr=1') || u.includes('ump=1')) return false;
      if (u.includes('videoplayback')) return true;
      if (/\.(m4s|mp4|webm|m4a|m4v)(\?|$)/i.test(u)) return true;
      if (bytes && bytes.length >= 8) {
        if (FMP4 && FMP4.isIsoBmff(bytes)) return true;
        if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return true;
      }
      return false;
    }

    function inferRangeKind(mimeType, urlStr) {
      const k = classifyTrackKind(mimeType);
      if (k !== 'unknown') return k;
      const u = (urlStr || '').toLowerCase();
      if (u.includes('audio') || u.includes('mime=audio')) return 'audio';
      if (u.includes('video') || u.includes('mime=video')) return 'video';
      return 'unknown';
    }

    function getOrCreateRangeStream(parsed, opts) {
      let st = rangeStreams.get(parsed.streamKey);
      if (!st) {
        const mimeType = (opts.mimeType || parsed.mime || 'video/mp4').split(';')[0].trim();
        st = {
          streamKey: parsed.streamKey,
          templateUrl: opts.url,
          mode: parsed.hasQueryRange ? 'query-range' : 'header-range',
          mimeType,
          kind: inferRangeKind(mimeType, opts.url),
          totalLength: opts.totalLength || parsed.clen || 0,
          requestHeaders: opts.requestHeaders || {},
          credentials: opts.credentials || 'include',
          pageUrl: location.href,
          buffer: new RANGE.RangeBuffer(),
          cacheHits: 0,
          activeDownloading: false,
          createdAt: nowMs(),
          updatedAt: nowMs(),
        };
        rangeStreams.set(parsed.streamKey, st);
      } else {
        st.templateUrl = opts.url || st.templateUrl;
        if (opts.totalLength && opts.totalLength > st.totalLength) {
          st.totalLength = opts.totalLength;
        }
        if (parsed.clen && parsed.clen > st.totalLength) {
          st.totalLength = parsed.clen;
        }
        if (opts.mimeType) {
          const cleanMime = opts.mimeType.split(';')[0].trim();
          if (cleanMime.startsWith('video/') || cleanMime.startsWith('audio/')) {
            st.mimeType = cleanMime;
            st.kind = inferRangeKind(cleanMime, opts.url);
          }
        }
        st.updatedAt = nowMs();
      }
      return st;
    }

    function recordRangeChunk({ url, method, requestHeaders, credentials, contentType, contentRange, contentLength, bytes }) {
      if (!RANGE || !bytes || bytes.length === 0) return;
      if (method && method.toUpperCase() !== 'GET') return;
      if (hasDrmSessionForPage(location.href)) return;
      if (!isLikelyMediaUrl(url, contentType, bytes)) return;

      const parsed = RANGE.parseQueryRange(url);
      if (!parsed) return;

      const cr = RANGE.parseContentRange(contentRange);
      let start = null;
      let totalLength = parsed.clen || 0;

      if (cr) {
        start = cr.start;
        if (cr.total) totalLength = cr.total;
      } else if (parsed.range) {
        start = parsed.range.start;
      } else if (contentLength && Number(contentLength) === bytes.length) {
        start = 0;
        totalLength = bytes.length;
      } else {
        return;
      }

      if (start == null || !totalLength || totalLength < 1024) return;
      if (!canAllocateBytes(bytes.length)) return;

      const st = getOrCreateRangeStream(parsed, {
        url,
        mimeType: contentType || parsed.mime,
        totalLength,
        requestHeaders,
        credentials,
      });
      st.buffer.add(start, bytes);
      scheduleStateBroadcast();
    }

    function getMatchedRangeStreams(session) {
      if (!RANGE || !session || session.type !== 'mse' || session.drmProtected) {
        return { video: null, audio: null };
      }
      const candidates = [...rangeStreams.values()]
        .filter((st) => st.pageUrl === session.pageUrl && st.totalLength > 0)
        .sort((a, b) => b.updatedAt - a.updatedAt);

      let video = candidates.find((st) => st.kind === 'video') || null;
      const audio = candidates.find((st) => st.kind === 'audio') || null;

      if (!video && candidates.length > 0 && !audio) {
        video = candidates[0];
      }
      return { video, audio };
    }

    function canSessionFastDownload(session) {
      if (!session || session.drmProtected) return false;
      if (session.type === 'direct') return true;
      const matched = getMatchedRangeStreams(session);
      return Boolean(matched.video && matched.video.totalLength > 0);
    }

    function getSessionCacheHits(session) {
      if (!session || session.type !== 'mse') return 0;
      const matched = getMatchedRangeStreams(session);
      return (matched.video ? matched.video.cacheHits : 0) + (matched.audio ? matched.audio.cacheHits : 0);
    }

    function getTotalBytes() {
      let total = 0;
      for (const st of rangeStreams.values()) {
        total += st.buffer.getCoveredBytes();
      }
      return total;
    }

    function evictUntilUnderLimit(checkUnderLimit) {
      const oldStreams = [...rangeStreams.values()]
        .filter((st) => !st.activeDownloading)
        .sort((a, b) => a.updatedAt - b.updatedAt);
      for (const st of oldStreams) {
        st.buffer.clear();
        rangeStreams.delete(st.streamKey);
        if (checkUnderLimit()) return true;
      }
      return checkUnderLimit();
    }

    function wipeForPageUrl(pageUrl) {
      for (const [k, st] of rangeStreams.entries()) {
        if (st.pageUrl === pageUrl) {
          st.buffer.clear();
          rangeStreams.delete(k);
        }
      }
    }

    function clearAll() {
      for (const st of rangeStreams.values()) st.buffer.clear();
      rangeStreams.clear();
    }

    function installHooks() {
      // Hook window.fetch: passive Range observation + 0ms RAM serve-back
      if (RANGE && origFetch) {
        window.fetch = function hookedFetch(input, init) {
          try {
            const isReqObj = typeof Request !== 'undefined' && input instanceof Request;
            const url = isReqObj ? input.url : String(input || '');
            const method = ((init && init.method) || (isReqObj ? input.method : 'GET') || 'GET').toUpperCase();

            if (method === 'GET' && url && !url.startsWith('blob:') && !url.startsWith('data:')) {
              let rangeHeader = null;
              const reqHeadersObj = {};
              const rawHeaders = (init && init.headers) || (isReqObj ? input.headers : null);
              if (rawHeaders) {
                if (typeof Headers !== 'undefined' && rawHeaders instanceof Headers) {
                  rangeHeader = rawHeaders.get('range');
                  rawHeaders.forEach((v, k) => {
                    if (k.toLowerCase() !== 'range') reqHeadersObj[k] = v;
                  });
                } else if (Array.isArray(rawHeaders)) {
                  for (const [k, v] of rawHeaders) {
                    if (String(k).toLowerCase() === 'range') rangeHeader = v;
                    else reqHeadersObj[k] = v;
                  }
                } else if (typeof rawHeaders === 'object') {
                  for (const k of Object.keys(rawHeaders)) {
                    if (k.toLowerCase() === 'range') rangeHeader = rawHeaders[k];
                    else reqHeadersObj[k] = rawHeaders[k];
                  }
                }
              }

              const parsed = RANGE.parseQueryRange(url);
              if (parsed) {
                const existing = rangeStreams.get(parsed.streamKey);
                if (existing && existing.totalLength > 0 && typeof Response !== 'undefined') {
                  let reqStart = null;
                  let reqEnd = null;
                  if (parsed.range) {
                    reqStart = parsed.range.start;
                    reqEnd = Math.min(parsed.range.end, existing.totalLength - 1);
                  } else if (rangeHeader) {
                    const rh = RANGE.parseRangeHeader(rangeHeader);
                    if (rh) {
                      reqStart = rh.start;
                      reqEnd = rh.end != null
                        ? Math.min(rh.end, existing.totalLength - 1)
                        : existing.totalLength - 1;
                    }
                  }

                  if (reqStart != null && reqEnd != null && reqEnd >= reqStart) {
                    const cachedSlice = existing.buffer.readRange(reqStart, reqEnd);
                    if (cachedSlice) {
                      existing.cacheHits += 1;
                      existing.updatedAt = nowMs();
                      scheduleStateBroadcast();
                      const respHeaders = new Headers({
                        'Content-Type': existing.mimeType || 'application/octet-stream',
                        'Content-Length': String(cachedSlice.length),
                      });
                      const isPartial = existing.mode === 'header-range' || Boolean(rangeHeader);
                      if (isPartial) {
                        respHeaders.set(
                          'Content-Range',
                          `bytes ${reqStart}-${reqStart + cachedSlice.length - 1}/${existing.totalLength}`
                        );
                      }
                      return Promise.resolve(
                        new Response(cachedSlice, {
                          status: isPartial ? 206 : 200,
                          statusText: isPartial ? 'Partial Content' : 'OK',
                          headers: respHeaders,
                        })
                      );
                    }
                  }
                }

                const promise = origFetch(input, init);
                promise
                  .then((resp) => {
                    if (!resp || (!resp.ok && resp.status !== 206)) return;
                    const ct = resp.headers ? resp.headers.get('content-type') || '' : '';
                    const cr = resp.headers ? resp.headers.get('content-range') || '' : '';
                    const cl = resp.headers ? resp.headers.get('content-length') || '' : '';
                    if (!isLikelyMediaUrl(url, ct) && !cr) return;
                    if (!cr && !parsed.range && !cl) return;
                    if (typeof resp.clone !== 'function') return;
                    resp
                      .clone()
                      .arrayBuffer()
                      .then((ab) => {
                        recordRangeChunk({
                          url,
                          method,
                          requestHeaders: reqHeadersObj,
                          credentials: (init && init.credentials) || 'include',
                          contentType: ct,
                          contentRange: cr,
                          contentLength: cl,
                          bytes: new Uint8Array(ab),
                        });
                      })
                      .catch(() => {});
                  })
                  .catch(() => {});
                return promise;
              }
            }
          } catch (_err) {
            // Never break page fetch
          }
          return origFetch(input, init);
        };
      }

      // Hook XMLHttpRequest: passive Range observation + arraybuffer 0ms RAM serve-back
      if (RANGE && typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
        const origOpen = XMLHttpRequest.prototype.open;
        const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
        const origSend = XMLHttpRequest.prototype.send;
        const xhrMeta = new WeakMap();

        XMLHttpRequest.prototype.open = function hookedXhrOpen(method, url) {
          xhrMeta.set(this, {
            method: String(method || 'GET').toUpperCase(),
            url: String(url || ''),
            headers: {},
          });
          return origOpen.apply(this, arguments);
        };

        XMLHttpRequest.prototype.setRequestHeader = function hookedXhrHeader(k, v) {
          const m = xhrMeta.get(this);
          if (m) m.headers[String(k)] = String(v);
          return origSetHeader.apply(this, arguments);
        };

        XMLHttpRequest.prototype.send = function hookedXhrSend() {
          const m = xhrMeta.get(this);
          if (m && m.method === 'GET' && m.url && !m.url.startsWith('blob:')) {
            const parsed = RANGE.parseQueryRange(m.url);
            if (parsed) {
              const existing = rangeStreams.get(parsed.streamKey);
              const rangeHdr = m.headers.Range || m.headers.range || null;
              if (existing && existing.totalLength > 0 && this.responseType === 'arraybuffer') {
                let reqStart = null;
                let reqEnd = null;
                if (parsed.range) {
                  reqStart = parsed.range.start;
                  reqEnd = Math.min(parsed.range.end, existing.totalLength - 1);
                } else if (rangeHdr) {
                  const rh = RANGE.parseRangeHeader(rangeHdr);
                  if (rh) {
                    reqStart = rh.start;
                    reqEnd = rh.end != null
                      ? Math.min(rh.end, existing.totalLength - 1)
                      : existing.totalLength - 1;
                  }
                }
                if (reqStart != null && reqEnd != null && reqEnd >= reqStart) {
                  const cachedSlice = existing.buffer.readRange(reqStart, reqEnd);
                  if (cachedSlice) {
                    try {
                      existing.cacheHits += 1;
                      existing.updatedAt = nowMs();
                      scheduleStateBroadcast();
                      const isPartial = existing.mode === 'header-range' || Boolean(rangeHdr);
                      const ab = cachedSlice.buffer.slice(
                        cachedSlice.byteOffset,
                        cachedSlice.byteOffset + cachedSlice.byteLength
                      );
                      const crVal = `bytes ${reqStart}-${reqStart + cachedSlice.length - 1}/${existing.totalLength}`;
                      Object.defineProperty(this, 'readyState', { configurable: true, value: 4 });
                      Object.defineProperty(this, 'status', { configurable: true, value: isPartial ? 206 : 200 });
                      Object.defineProperty(this, 'statusText', { configurable: true, value: isPartial ? 'Partial Content' : 'OK' });
                      Object.defineProperty(this, 'response', { configurable: true, value: ab });
                      this.getResponseHeader = (name) => {
                        const n = String(name || '').toLowerCase();
                        if (n === 'content-type') return existing.mimeType || 'application/octet-stream';
                        if (n === 'content-length') return String(cachedSlice.length);
                        if (n === 'content-range' && isPartial) return crVal;
                        return null;
                      };
                      setTimeout(() => {
                        try {
                          this.dispatchEvent(new Event('readystatechange'));
                          this.dispatchEvent(new ProgressEvent('progress', { loaded: cachedSlice.length, total: cachedSlice.length, lengthComputable: true }));
                          this.dispatchEvent(new ProgressEvent('load', { loaded: cachedSlice.length, total: cachedSlice.length, lengthComputable: true }));
                          this.dispatchEvent(new ProgressEvent('loadend', { loaded: cachedSlice.length, total: cachedSlice.length, lengthComputable: true }));
                        } catch (_e) {
                          // Ignore synthetic event errors
                        }
                      }, 0);
                      return;
                    } catch (_err) {
                      // Fall back to real network request
                    }
                  }
                }
              }

              this.addEventListener('load', () => {
                try {
                  if (this.status !== 200 && this.status !== 206) return;
                  if (!(this.response instanceof ArrayBuffer)) return;
                  const ct = this.getResponseHeader('content-type') || '';
                  const cr = this.getResponseHeader('content-range') || '';
                  const cl = this.getResponseHeader('content-length') || '';
                  const cleanHeaders = { ...m.headers };
                  delete cleanHeaders.Range;
                  delete cleanHeaders.range;
                  recordRangeChunk({
                    url: m.url,
                    method: m.method,
                    requestHeaders: cleanHeaders,
                    credentials: this.withCredentials ? 'include' : 'same-origin',
                    contentType: ct,
                    contentRange: cr,
                    contentLength: cl,
                    bytes: new Uint8Array(this.response),
                  });
                } catch (_e) {
                  // Ignore
                }
              });
            }
          }
          return origSend.apply(this, arguments);
        };
      }
    }

    return {
      installHooks,
      getMatchedRangeStreams,
      canSessionFastDownload,
      getSessionCacheHits,
      getTotalBytes,
      evictUntilUnderLimit,
      wipeForPageUrl,
      clearAll,
    };
  }

  const api = { createRangeInterceptor };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_RANGE_HOOK__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
