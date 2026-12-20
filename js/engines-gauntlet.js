/* ZERO PROTOCOL · gauntlet engine: multi-stage boss fight composing other engines */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var U = ZP.ui, esc = U.esc, rich = U.rich, qs = U.qs, makeRoot = U.makeRoot;
  ZP.engines = ZP.engines || {};

  ZP.engines.gauntlet = {
    mount: function (container, level, api) {
      var d = level.data;
      var stages = d.stages || [];
      var root = makeRoot(container, 'gauntlet');
      var idx = 0, subHandle = null, stageDone = false, mountId = 0, stageCleanups = [];

      function runSubCleanups() {
        stageCleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
        stageCleanups = [];
      }
      function renderShell(st) {
        var dots = stages.map(function (s, i) {
          var cls = i < idx ? 'is-done' : (i === idx ? 'is-current' : '');
          return '<span class="gauntlet-dot ' + cls + '">' + (i < idx ? '✓' : (i + 1)) + '</span>';
        }).join('<i class="gauntlet-link" aria-hidden="true"></i>');
        root.innerHTML =
          '<div class="gauntlet-head">' +
            '<div class="gauntlet-top"><span class="mini-label">BOSS GAUNTLET // ' + stages.length + ' STAGES</span>' +
              '<div class="gauntlet-dots" aria-label="阶段进度">' + dots + '</div></div>' +
            '<div class="gauntlet-stage"><span class="gauntlet-no">STAGE ' + (idx + 1) + ' / ' + stages.length + '</span>' +
              '<h3 class="gauntlet-title">' + esc(st.label || ('阶段 ' + (idx + 1))) + '</h3>' +
              '<p class="gauntlet-prompt">' + rich(st.prompt || '完成当前阶段的谜题。') + '</p></div>' +
          '</div>' +
          '<div id="gauntlet-host" class="gauntlet-host"></div>';
      }

      function mountStage() {
        runSubCleanups();
        if (idx >= stages.length) return;
        var myId = ++mountId;
        stageDone = false;
        var st = stages[idx];
        renderShell(st);
        var host = qs(root, '#gauntlet-host');
        var subLevel = {
          id: level.id * 10 + idx, engine: st.engine, data: st.data,
          answer: st.answer == null ? 'OK' : st.answer, accept: st.accept || [], title: st.label || '', hints: []
        };
        var subApi = {
          level: subLevel, data: st.data,
          complete: function () {
            if (stageDone || myId !== mountId) return;
            stageDone = true;
            handleStageComplete();
          },
          reject: function (msg) { if (myId !== mountId) return; api.reject(msg); },
          info: function (msg) { if (myId !== mountId) return; api.info(msg); },
          flash: function (msg, kind) { if (myId !== mountId) return; api.flash(msg, kind); },
          check: function (v) { return ZP.checkAnswer(subLevel, v); },
          onCleanup: function (fn) { if (typeof fn === 'function') stageCleanups.push(fn); },
          isComplete: function () { return stageDone || !!(api.isComplete && api.isComplete()); }
        };
        try {
          var def = ZP.engines[st.engine];
          if (!def) throw new Error('未注册的阶段引擎 ' + st.engine);
          subHandle = def.mount(host, subLevel, subApi) || {};
        } catch (err) {
          if (global.console && console.error) console.error('[ZERO PROTOCOL] gauntlet stage error', err);
          host.innerHTML = '<div class="eng-error"><b>阶段加载失败</b><p>' + esc(err.message || String(err)) + '</p></div>';
          subHandle = null;
        }
      }

      function handleStageComplete() {
        var finished = idx + 1;
        if (idx >= stages.length - 1) {
          mountId++;
          api.complete();
          return;
        }
        api.flash('阶段 ' + finished + ' 突破！下一阶段防御已接管工作区。', 'ok');
        idx++;
        // remount on a fresh call stack so the old engine finishes its handler safely
        mountStage();
      }

      api.onCleanup(function () { mountId++; runSubCleanups(); });
      mountStage();

      return {
        solve: function () {
          var guard = 0;
          while (!(api.isComplete && api.isComplete()) && guard++ < stages.length * 3 + 6) {
            var handle = subHandle;
            if (!handle || typeof handle.solve !== 'function') break;
            stageDone = false;
            var before = idx;
            handle.solve();
            if (idx === before && !stageDone) break;
          }
        }
      };
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
