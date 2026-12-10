/**
 * [INPUT]: 依赖 window.__VB_FMP4__ 的混流与 mfhd 重编号能力；依赖 window.__VB_RANGE__ 的并发补全下载能力；依赖 mse-hook 注入的会话与状态广播回调
 * [OUTPUT]: 向 window.__VB_EXPORTER__ 导出 createSessionExporter，提供单/双轨导出、Range 加速下载、离线保存与 Blob 下载确认机制
 * [POS]: src/injected 的媒体导出与离线任务编排层；被 mse-hook.js 实例化调用，无 DOM Hook 职责
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
(function initSessionExporter(globalScope) {
  'use strict';

  function createSessionExporter(ctx) {
    const {
      FMP4,
      RANGE,
      MSG_FROM_MAIN,
      origFetch,
      settings,
      nowMs,
      sanitizeFilename,
      getPageTitle,
      getExtensionFromMime,
      isSessionReady,
      getBestRepresentation,
      getTrackTotalBytes,
      getMatchedRangeStreams,
      broadcastState,
      scheduleStateBroadcast,
    } = ctx;

    let downloadReqSeq = 0;
    const pendingDownloads = new Map();

    function fallbackAnchorDownload(url, filename) {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      (document.body || document.documentElement).appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1000);
    }

    function triggerBlobDownload(blob, filename) {
      const url = URL.createObjectURL(blob);
      const requestId = `dl_${nowMs()}_${++downloadReqSeq}`;

      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          if (pendingDownloads.has(requestId)) {
            pendingDownloads.delete(requestId);
            fallbackAnchorDownload(url, filename);
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
            resolve({ ok: true, method: 'anchor' });
          }
        }, 350);

        pendingDownloads.set(requestId, (result) => {
          clearTimeout(timer);
          if (!result || !result.ok) {
            fallbackAnchorDownload(url, filename);
          }
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
          resolve(result || { ok: true });
        });

        window.postMessage(
          {
            source: MSG_FROM_MAIN,
            type: 'DOWNLOAD_BLOB_URL',
            payload: { url, filename, requestId },
          },
          '*'
        );
      });
    }

    function resolveDownloadResult(payload) {
      if (!payload || !payload.requestId) return;
      const cb = pendingDownloads.get(payload.requestId);
      if (cb) {
        pendingDownloads.delete(payload.requestId);
        cb(payload);
      }
    }

    function buildTrackBlobParts(track) {
      const bestRep = getBestRepresentation(track);
      if ((track.isFmp4 || track.isWebm) && bestRep && bestRep.initBytes && bestRep.fragments.length > 0) {
        const sorted = bestRep.fragments.slice().sort((a, b) => {
          if (a.decodeTime == null || b.decodeTime == null) return 0;
          return a.decodeTime - b.decodeTime;
        });
        if (track.isFmp4 && FMP4 && typeof FMP4.rewriteFragmentHeaders === 'function') {
          return [
            bestRep.initBytes,
            ...sorted.map((f, idx) => FMP4.rewriteFragmentHeaders(f.bytes, null, idx + 1)),
          ];
        }
        return [bestRep.initBytes, ...sorted.map((f) => f.bytes)];
      }
      if (track.rawChunks.length > 0) {
        return track.rawChunks;
      }
      if (bestRep) {
        const parts = [];
        if (bestRep.initBytes) parts.push(bestRep.initBytes);
        for (const f of bestRep.fragments) parts.push(f.bytes);
        return parts;
      }
      return [];
    }

    async function fastDownloadSession(session, opts = {}) {
      if (!session || session.drmProtected || session.downloading || session.saving) return;
      if (session.type === 'direct') {
        return exportSession(session, { ...opts, complete: true });
      }

      const matched = getMatchedRangeStreams(session);
      if (!RANGE || !origFetch || !matched.video || !matched.video.totalLength) {
        return exportSession(session, opts);
      }

      const streamsToFetch = [matched.video];
      if (matched.audio && matched.audio.totalLength > 0) {
        streamsToFetch.push(matched.audio);
      }

      const totalExpected = streamsToFetch.reduce((sum, st) => sum + st.totalLength, 0);
      const baseName = sanitizeFilename(opts.customFilename || session.title || getPageTitle());
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

      session.downloading = true;
      session.queuedForSave = false;
      session.lastError = null;
      session.abortController = controller;
      session.downloadSpeedBps = 0;
      const initialLoaded = streamsToFetch.reduce((sum, st) => sum + st.buffer.getCoveredBytes(), 0);
      session.downloadRatio = totalExpected > 0 ? Math.min(1, initialLoaded / totalExpected) : 0;
      for (const st of streamsToFetch) st.activeDownloading = true;
      broadcastState();

      const perStreamSpeed = new Map();
      const updateProgress = (st, info) => {
        perStreamSpeed.set(st.streamKey, info.speedBps || 0);
        const loaded = streamsToFetch.reduce((sum, s) => sum + s.buffer.getCoveredBytes(), 0);
        session.downloadRatio = totalExpected > 0 ? Math.min(1, loaded / totalExpected) : 0;
        let speedSum = 0;
        for (const v of perStreamSpeed.values()) speedSum += v;
        session.downloadSpeedBps = speedSum;
        scheduleStateBroadcast();
      };

      try {
        await Promise.all(
          streamsToFetch.map((st) =>
            RANGE.downloadStreamComplete(st, {
              fetchImpl: origFetch,
              chunkSize: 2 * 1024 * 1024,
              concurrency: 3,
              signal: controller ? controller.signal : undefined,
              onProgress: (info) => updateProgress(st, info),
            })
          )
        );

        if (session.drmProtected) return;

        session.downloadRatio = 1;
        session.saving = true;
        broadcastState();

        const savedFiles = [];
        const vStream = matched.video;
        const aStream = matched.audio && matched.audio.totalLength > 0 ? matched.audio : null;

        let muxed = false;
        if (
          settings.autoMuxFmp4 &&
          FMP4 &&
          vStream &&
          aStream &&
          vStream.mimeType.includes('mp4') &&
          aStream.mimeType.includes('mp4')
        ) {
          try {
            const vBytes = vStream.buffer.toUint8Array(vStream.totalLength);
            const aBytes = aStream.buffer.toUint8Array(aStream.totalLength);
            if (FMP4.isIsoBmff(vBytes) && FMP4.isIsoBmff(aBytes)) {
              const vIns = FMP4.inspectChunk(vBytes);
              const aIns = FMP4.inspectChunk(aBytes);
              if (
                vIns.initBytes &&
                aIns.initBytes &&
                vIns.fragments.length > 0 &&
                aIns.fragments.length > 0
              ) {
                const muxedParts = FMP4.muxFmp4Tracks(
                  { initBytes: vIns.initBytes, timescale: vIns.timescale || 1, fragments: vIns.fragments },
                  { initBytes: aIns.initBytes, timescale: aIns.timescale || 1, fragments: aIns.fragments }
                );
                const blob = new Blob(muxedParts, { type: 'video/mp4' });
                const filename = `${baseName}.mp4`;
                await triggerBlobDownload(blob, filename);
                savedFiles.push(filename);
                muxed = true;
              }
            }
          } catch (muxErr) {
            console.warn('[Video Browser] fast-download fMP4 mux fallback:', muxErr);
          }
        }

        if (!muxed) {
          if (vStream && aStream) {
            const vExt = getExtensionFromMime(vStream.mimeType, 'video');
            const aExt = getExtensionFromMime(aStream.mimeType, 'audio');
            const vBlob = new Blob(vStream.buffer.toBlobParts(vStream.totalLength), {
              type: vStream.mimeType || 'video/mp4',
            });
            const aBlob = new Blob(aStream.buffer.toBlobParts(aStream.totalLength), {
              type: aStream.mimeType || 'audio/mp4',
            });
            const vName = `${baseName}_video.${vExt}`;
            const aName = `${baseName}_audio.${aExt}`;
            await triggerBlobDownload(vBlob, vName);
            await triggerBlobDownload(aBlob, aName);
            savedFiles.push(vName, aName);
          } else if (vStream) {
            const vExt = getExtensionFromMime(vStream.mimeType, 'video');
            const vBlob = new Blob(vStream.buffer.toBlobParts(vStream.totalLength), {
              type: vStream.mimeType || 'video/mp4',
            });
            const vName = `${baseName}.${vExt}`;
            await triggerBlobDownload(vBlob, vName);
            savedFiles.push(vName);
          }
        }

        if (savedFiles.length > 0) {
          session.saved = true;
          session.savedComplete = true;
          session.savedFiles = savedFiles;
          session.savedTrigger = 'fast-download';
          session.savedAt = nowMs();
        }
      } catch (err) {
        if (err && err.name === 'AbortError') {
          session.lastError = null;
        } else {
          session.lastError = String(err && err.message ? err.message : err);
        }
      } finally {
        for (const st of streamsToFetch) st.activeDownloading = false;
        session.downloading = false;
        session.saving = false;
        session.downloadSpeedBps = 0;
        session.abortController = null;
        broadcastState();
      }
    }

    async function exportSession(session, opts = {}) {
      if (!session || session.drmProtected || session.saving) return;
      session.saving = true;
      session.lastError = null;
      scheduleStateBroadcast();

      const baseName = sanitizeFilename(opts.customFilename || session.title || getPageTitle());
      const savedFiles = [];
      const completeNow = Boolean(opts.complete || isSessionReady(session));

      try {
        if (session.type === 'direct') {
          const ext = getExtensionFromMime('', 'video');
          const filename = `${baseName}.${ext}`;
          let downloadedViaBlob = false;
          if (origFetch) {
            try {
              const resp = await origFetch(session.srcUrl, {
                cache: 'force-cache',
                credentials: 'include',
              });
              if (resp.ok) {
                const blob = await resp.blob();
                if (blob.size >= 1024) {
                  const ct = resp.headers.get('content-type') || blob.type || 'video/mp4';
                  const realExt = getExtensionFromMime(ct, 'video');
                  const realName = `${baseName}.${realExt}`;
                  await triggerBlobDownload(blob, realName);
                  savedFiles.push(realName);
                  downloadedViaBlob = true;
                }
              }
            } catch (_err) {
              // CORS-restricted direct media -> background chrome.downloads
            }
          }

          if (!downloadedViaBlob) {
            window.postMessage(
              {
                source: MSG_FROM_MAIN,
                type: 'DOWNLOAD_URL',
                payload: {
                  url: session.srcUrl,
                  filename,
                  sessionId: session.id,
                },
              },
              '*'
            );
            savedFiles.push(filename);
          }
        } else {
          const activeTracks = session.tracks.filter((t) => getTrackTotalBytes(t) > 0);
          const videoTracks = activeTracks.filter((t) => t.kind === 'video');
          const audioTracks = activeTracks.filter((t) => t.kind === 'audio');

          videoTracks.sort((a, b) => getTrackTotalBytes(b) - getTrackTotalBytes(a));
          audioTracks.sort((a, b) => getTrackTotalBytes(b) - getTrackTotalBytes(a));

          const primaryVideo = videoTracks[0] || null;
          const primaryAudio = audioTracks[0] || null;
          const vRep = primaryVideo ? getBestRepresentation(primaryVideo) : null;
          const aRep = primaryAudio ? getBestRepresentation(primaryAudio) : null;

          let muxed = false;
          if (
            settings.autoMuxFmp4 &&
            FMP4 &&
            primaryVideo &&
            primaryAudio &&
            primaryVideo.isFmp4 &&
            primaryAudio.isFmp4 &&
            vRep &&
            aRep &&
            vRep.initBytes &&
            aRep.initBytes &&
            vRep.fragments.length > 0 &&
            aRep.fragments.length > 0
          ) {
            try {
              const muxedParts = FMP4.muxFmp4Tracks(vRep, aRep);
              const blob = new Blob(muxedParts, { type: 'video/mp4' });
              const filename = `${baseName}.mp4`;
              await triggerBlobDownload(blob, filename);
              savedFiles.push(filename);
              muxed = true;
            } catch (muxErr) {
              console.warn('[Video Browser] fMP4 mux fallback to separate tracks:', muxErr);
            }
          }

          if (!muxed) {
            if (primaryVideo && primaryAudio) {
              const vExt = getExtensionFromMime(primaryVideo.mimeType, 'video');
              const aExt = getExtensionFromMime(primaryAudio.mimeType, 'audio');
              const vBlob = new Blob(buildTrackBlobParts(primaryVideo), {
                type: primaryVideo.mimeType.split(';')[0] || 'video/mp4',
              });
              const aBlob = new Blob(buildTrackBlobParts(primaryAudio), {
                type: primaryAudio.mimeType.split(';')[0] || 'audio/mp4',
              });
              const vName = `${baseName}_video.${vExt}`;
              const aName = `${baseName}_audio.${aExt}`;
              await triggerBlobDownload(vBlob, vName);
              await triggerBlobDownload(aBlob, aName);
              savedFiles.push(vName, aName);
            } else {
              const single = primaryVideo || primaryAudio || activeTracks[0];
              if (single) {
                const ext = getExtensionFromMime(single.mimeType, single.kind);
                const blob = new Blob(buildTrackBlobParts(single), {
                  type: single.mimeType.split(';')[0] || 'video/mp4',
                });
                const filename = `${baseName}.${ext}`;
                await triggerBlobDownload(blob, filename);
                savedFiles.push(filename);
              }
            }
          }
        }

        if (savedFiles.length > 0) {
          session.saved = true;
          if (completeNow) {
            session.savedComplete = true;
            session.queuedForSave = false;
          }
          session.savedFiles = savedFiles;
          session.savedTrigger = opts.trigger || 'manual';
          session.savedAt = nowMs();
        }
      } catch (err) {
        session.lastError = String(err && err.message ? err.message : err);
      } finally {
        session.saving = false;
        broadcastState();
      }
    }

    function offlineSaveSession(session, opts = {}) {
      if (!session || session.drmProtected) return;
      const baseName = sanitizeFilename(opts.customFilename || session.title || getPageTitle());

      if (session.type === 'direct' && session.srcUrl) {
        const ext = getExtensionFromMime('', 'video');
        window.postMessage(
          {
            source: MSG_FROM_MAIN,
            type: 'OFFLINE_DOWNLOAD_URLS',
            payload: {
              title: baseName,
              items: [{ url: session.srcUrl, filename: `${baseName}.${ext}` }],
            },
          },
          '*'
        );
        session.saved = true;
        session.savedComplete = true;
        session.savedTrigger = 'offline-native';
        broadcastState();
        return;
      }

      const matched = getMatchedRangeStreams(session);
      if (RANGE && matched.video && matched.video.totalLength > 0) {
        const items = [];
        const buildFullUrl = (st) =>
          st.mode === 'query-range'
            ? RANGE.buildQueryRangeUrl(st.templateUrl, 0, st.totalLength - 1)
            : st.templateUrl;

        if (matched.audio && matched.audio.totalLength > 0) {
          const vExt = getExtensionFromMime(matched.video.mimeType, 'video');
          const aExt = getExtensionFromMime(matched.audio.mimeType, 'audio');
          items.push({ url: buildFullUrl(matched.video), filename: `${baseName}_video.${vExt}` });
          items.push({ url: buildFullUrl(matched.audio), filename: `${baseName}_audio.${aExt}` });
        } else {
          const vExt = getExtensionFromMime(matched.video.mimeType, 'video');
          items.push({ url: buildFullUrl(matched.video), filename: `${baseName}.${vExt}` });
        }

        window.postMessage(
          {
            source: MSG_FROM_MAIN,
            type: 'OFFLINE_DOWNLOAD_URLS',
            payload: { title: baseName, items },
          },
          '*'
        );
        session.saved = true;
        session.savedComplete = true;
        session.savedTrigger = 'offline-native';
        broadcastState();
        return;
      }

      window.postMessage(
        {
          source: MSG_FROM_MAIN,
          type: 'START_OFFLINE_TAB',
          payload: {
            pageUrl: session.pageUrl || location.href,
            title: baseName,
            sessionId: session.id,
          },
        },
        '*'
      );
    }

    return {
      buildTrackBlobParts,
      resolveDownloadResult,
      fastDownloadSession,
      exportSession,
      offlineSaveSession,
    };
  }

  const api = { createSessionExporter };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_EXPORTER__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
