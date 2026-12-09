/**
 * TFlow Mobile —— 原型公共脚本
 *
 * 三个职责：
 *   1. 图标库（内联 SVG，不依赖任何字体或 CDN，离线可看）
 *   2. 状态栏 / 底部 Tab 的重复结构生成
 *   3. 底部弹层、Toast、返回按钮的交互
 *
 * 页面里用 `<i data-icon="home" data-size="22"></i>` 占位，脚本启动时替换成 SVG。
 */

(function () {
  'use strict';

  /* ==========================================================================
     图标：24 × 24 画布，1.6 描边，圆头圆角（线性风格，与 PC 端线性图标统一）
     ========================================================================== */

  var P = {
    home: '<path d="M3.5 10.2 12 3.6l8.5 6.6V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z"/>',
    todo: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M8 12.2l2.6 2.6L16 9.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M18 8.6a6 6 0 1 0-12 0c0 4.2-1.6 5.6-1.6 5.6h15.2S18 12.8 18 8.6Z"/><path d="M10.2 18.2a2 2 0 0 0 3.6 0"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.2c.6-3.6 3.6-5.6 7.2-5.6s6.6 2 7.2 5.6"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    more: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
    close: '<path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/>',
    right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    down: '<path d="M5.5 9.5 12 16l6.5-6.5"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.5 20.5"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 2"/>',
    file: '<path d="M13.6 3.6H7a1.6 1.6 0 0 0-1.6 1.6v13.6A1.6 1.6 0 0 0 7 20.4h10a1.6 1.6 0 0 0 1.6-1.6V8.6z"/><path d="M13.4 3.6v5h5"/>',
    attach: '<path d="M19.4 11.2 12 18.6a4.2 4.2 0 0 1-6-6l7.8-7.8a2.8 2.8 0 0 1 4 4l-7.8 7.8a1.4 1.4 0 0 1-2-2l7.2-7.1"/>',
    flow: '<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><circle cx="18" cy="12" r="2.6"/><path d="M6 9.1v5.8M8.6 6.5h4.4a2.4 2.4 0 0 1 2.4 2.4v.5M8.6 17.5H13a2.4 2.4 0 0 0 2.4-2.4v-.5"/>',
    filter: '<path d="M3.8 5.6h16.4l-6.4 7.6v5.6l-3.6 2v-7.6z"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.8"/>',
    reject: '<path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/>',
    send: '<path d="M20.4 3.6 3.6 10.4l6.6 2.6 2.6 6.6z"/><path d="M20.4 3.6 10.2 13"/>',
    upload: '<path d="M12 16.4V4.6M7.4 9.2 12 4.6l4.6 4.6"/><path d="M4.6 16.4v2.2a1.6 1.6 0 0 0 1.6 1.6h11.6a1.6 1.6 0 0 0 1.6-1.6v-2.2"/>',
    scan: '<path d="M4 8.4V5.6A1.6 1.6 0 0 1 5.6 4h2.8M15.6 4h2.8A1.6 1.6 0 0 1 20 5.6v2.8M20 15.6v2.8a1.6 1.6 0 0 1-1.6 1.6h-2.8M8.4 20H5.6A1.6 1.6 0 0 1 4 18.4v-2.8"/><path d="M4 12h16"/>',
    phone: '<path d="M8.2 3.6h7.6a1.6 1.6 0 0 1 1.6 1.6v13.6a1.6 1.6 0 0 1-1.6 1.6H8.2a1.6 1.6 0 0 1-1.6-1.6V5.2a1.6 1.6 0 0 1 1.6-1.6Z"/><path d="M10.4 17.4h3.2"/>',
    lock: '<rect x="4.6" y="10.4" width="14.8" height="10" rx="2.2"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8"/>',
    setting: '<circle cx="12" cy="12" r="3"/><path d="M19.4 14.2a1.5 1.5 0 0 0 .3 1.7l.1.1a1.8 1.8 0 1 1-2.6 2.6l-.1-.1a1.5 1.5 0 0 0-1.7-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-1-1.4 1.5 1.5 0 0 0-1.7.3l-.1.1a1.8 1.8 0 1 1-2.6-2.6l.1-.1a1.5 1.5 0 0 0 .3-1.7 1.5 1.5 0 0 0-1.4-.9h-.2a1.8 1.8 0 1 1 0-3.6h.1a1.5 1.5 0 0 0 1.4-1 1.5 1.5 0 0 0-.3-1.7l-.1-.1a1.8 1.8 0 1 1 2.6-2.6l.1.1a1.5 1.5 0 0 0 1.7.3h.1a1.5 1.5 0 0 0 .9-1.4v-.2a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.7-.3l.1-.1a1.8 1.8 0 1 1 2.6 2.6l-.1.1a1.5 1.5 0 0 0-.3 1.7v.1a1.5 1.5 0 0 0 1.4.9h.2a1.8 1.8 0 1 1 0 3.6h-.1a1.5 1.5 0 0 0-1.4.9Z"/>',
    logout: '<path d="M14.4 16.6v2a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.6V5.4a1.6 1.6 0 0 1 1.6-1.6h7.2a1.6 1.6 0 0 1 1.6 1.6v2"/><path d="M9.6 12h10.8M16.8 8.4 20.4 12l-3.6 3.6"/>',
    help: '<circle cx="12" cy="12" r="8.4"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
    inbox: '<path d="M20.4 13.2v4.6a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6v-4.6"/><path d="M3.6 13.2 6 5.2a1.6 1.6 0 0 1 1.5-1.1h9a1.6 1.6 0 0 1 1.5 1.1l2.4 8"/><path d="M3.6 13.2h4.2l1 2.4h6.4l1-2.4h4.2"/>',
    building: '<path d="M4.6 20.4V5.2a1.6 1.6 0 0 1 1.6-1.6h7.6a1.6 1.6 0 0 1 1.6 1.6v15.2"/><path d="M15.4 9.2h2.4a1.6 1.6 0 0 1 1.6 1.6v9.6"/><path d="M8.2 7.6h3.6M8.2 11.6h3.6M8.2 15.6h3.6"/>',
    chart: '<path d="M4.4 20.4h15.2"/><rect x="6.2" y="11" width="3.2" height="6.4" rx="1"/><rect x="11.4" y="6.4" width="3.2" height="11" rx="1"/><rect x="16.6" y="13.4" width="3.2" height="4" rx="1"/>',
    arrowUp: '<path d="M12 19V5M5.6 11.4 12 5l6.4 6.4"/>',
    calendar: '<rect x="4" y="5.6" width="16" height="14.8" rx="2.2"/><path d="M4 10h16M8.4 3.6v3.8M15.6 3.6v3.8"/>',
    eye: '<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    edit: '<path d="M16.6 4.6a2.1 2.1 0 0 1 3 3L9.2 18l-4 1 1-4Z"/>',
    checkCircle: '<circle cx="12" cy="12" r="8.4"/><path d="M8.4 12.2 11 14.8l4.6-4.8"/>',
    xCircle: '<circle cx="12" cy="12" r="8.4"/><path d="M9.4 9.4l5.2 5.2M14.6 9.4l-5.2 5.2"/>',
    minusCircle: '<circle cx="12" cy="12" r="8.4"/><path d="M8.4 12h7.2"/>',
    swap: '<path d="M6.4 8.4h12l-3-3M17.6 15.6h-12l3 3"/>',
    folder: '<path d="M3.6 7.2a1.6 1.6 0 0 1 1.6-1.6h3.6l2 2.4h7.6a1.6 1.6 0 0 1 1.6 1.6v8.6a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6Z"/>',
    chat: '<path d="M20.2 11.4c0 4.1-3.7 7.4-8.2 7.4-1 0-2-.2-2.9-.5L4.2 20l1.3-3.9a7 7 0 0 1-1.5-4.4c0-4.1 3.7-7.4 8.2-7.4s8 3.3 8 7.1Z"/><circle cx="8.8" cy="11.4" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="11.4" r="1" fill="currentColor" stroke="none"/><circle cx="15.2" cy="11.4" r="1" fill="currentColor" stroke="none"/>'
  };

  var FILLED = {
    home: '<path d="M3.2 10.4 12 3.4l8.8 7V19a2 2 0 0 1-2 2h-3.9v-6H9.1v6H5.2a2 2 0 0 1-2-2z"/>',
    todo: '<path d="M6.6 2.8h10.8a3.4 3.4 0 0 1 3.4 3.4v11.6a3.4 3.4 0 0 1-3.4 3.4H6.6a3.4 3.4 0 0 1-3.4-3.4V6.2a3.4 3.4 0 0 1 3.4-3.4Zm10.1 6.6a1.1 1.1 0 0 0-1.6-1.5l-4.4 4.4-1.9-1.9a1.1 1.1 0 0 0-1.6 1.5l2.7 2.7a1.1 1.1 0 0 0 1.6 0z"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 7.6v8.8M7.6 12h8.8" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
    bell: '<path d="M12 2.6a6.6 6.6 0 0 0-6.6 6.6c0 4.6-1.8 6.2-1.8 6.2h16.8s-1.8-1.6-1.8-6.2A6.6 6.6 0 0 0 12 2.6Z"/><path d="M9.9 18.6a2.3 2.3 0 0 0 4.2 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.4 20.6c.5-3.9 3.7-6 7.6-6s7.1 2.1 7.6 6z"/>'
  };

  function icon(name, size, opts) {
    opts = opts || {};
    var filled = opts.filled && FILLED[name];
    var body = filled ? FILLED[name] : P[name] || P.file;
    var attrs = filled
      ? 'fill="currentColor" stroke="none"'
      : 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" ' + attrs +
      ' aria-hidden="true" style="display:block">' + body + '</svg>'
    );
  }

  /* ==========================================================================
     iOS 状态栏
     ========================================================================== */

  function statusbar(invert) {
    return (
      '<div class="statusbar' + (invert ? ' statusbar--invert' : '') + '">' +
      '<span class="num">9:41</span>' +
      '<span class="sb-right">' +
      // 信号
      '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor" aria-hidden="true">' +
      '<rect x="0" y="7.5" width="3" height="3.5" rx="1"/><rect x="4.6" y="5.2" width="3" height="5.8" rx="1"/>' +
      '<rect x="9.2" y="2.8" width="3" height="8.2" rx="1"/><rect x="13.8" y="0" width="3" height="11" rx="1"/>' +
      '</svg>' +
      // WiFi
      '<svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M1 3.4a9.6 9.6 0 0 1 13 0"/><path d="M3.6 6a6 6 0 0 1 7.8 0"/><path d="M6.2 8.6a2.4 2.4 0 0 1 2.6 0"/>' +
      '</svg>' +
      // 电池
      '<svg width="25" height="12" viewBox="0 0 25 12" aria-hidden="true">' +
      '<rect x="0.6" y="0.6" width="21" height="10.8" rx="3" fill="none" stroke="currentColor" stroke-opacity=".38"/>' +
      '<rect x="2.4" y="2.4" width="15" height="7.2" rx="1.8" fill="currentColor"/>' +
      '<path d="M23.2 4.2v3.6a2 2 0 0 0 0-3.6z" fill="currentColor" fill-opacity=".45"/>' +
      '</svg>' +
      '</span></div>'
    );
  }

  /* ==========================================================================
     底部 Tab
     ========================================================================== */

  var TABS = [
    { key: 'home', icon: 'home', label: '工作台', href: 'home.html' },
    { key: 'todo', icon: 'todo', label: '待办', href: 'todo.html', badge: '12' },
    { key: 'start', icon: 'plus', label: '发起', href: 'start.html' },
    { key: 'message', icon: 'bell', label: '消息', href: 'message.html', badge: '3' },
    { key: 'mine', icon: 'user', label: '我的', href: 'mine.html' }
  ];

  function tabbar(active) {
    return TABS.map(function (t) {
      var on = t.key === active;
      return (
        '<a class="tabbar__item' + (on ? ' is-active' : '') + '" href="' + t.href + '">' +
        (on && t.icon !== 'plus' ? icon(t.icon, 24, { filled: true }) : icon(t.icon, 24)) +
        (t.badge && !on
          ? '<span class="tabbar__badge">' + t.badge + '</span>'
          : '') +
        '<span>' + t.label + '</span></a>'
      );
    }).join('');
  }

  /* ==========================================================================
     Toast
     ========================================================================== */

  function toast(text, type) {
    var el = document.createElement('div');
    var bg = type === 'success' ? 'rgba(22,163,74,.95)' : 'rgba(15,23,42,.88)';
    el.textContent = text;
    el.style.cssText =
      'position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) scale(.94);' +
      'background:' + bg + ';color:#fff;font-size:13px;padding:10px 16px;border-radius:10px;' +
      'z-index:99;opacity:0;transition:all .22s;max-width:76%;text-align:center;line-height:1.5;' +
      'box-shadow:0 8px 24px rgba(15,23,42,.18)';
    document.querySelector('.screen').appendChild(el);
    requestAnimationFrame(function () {
      el.style.opacity = '1';
      el.style.transform = 'translate(-50%,-50%) scale(1)';
    });
    setTimeout(function () {
      el.style.opacity = '0';
      setTimeout(function () {
        el.remove();
      }, 240);
    }, 1500);
  }

  /* ==========================================================================
     启动
     ========================================================================== */

  function boot() {
    // 图标占位替换
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      var size = parseInt(el.getAttribute('data-size') || '22', 10);
      var filled = el.hasAttribute('data-filled');
      el.outerHTML = icon(el.getAttribute('data-icon'), size, { filled: filled });
    });

    // 状态栏
    document.querySelectorAll('[data-statusbar]').forEach(function (el) {
      el.outerHTML = statusbar(el.hasAttribute('data-invert'));
    });

    // 底部 Tab
    document.querySelectorAll('[data-tabbar]').forEach(function (el) {
      el.className = 'tabbar';
      el.innerHTML = tabbar(el.getAttribute('data-tabbar'));
    });

    // 弹层开关
    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-open]');
      if (opener) {
        var target = document.querySelector(opener.getAttribute('data-open'));
        if (target) target.classList.add('is-open');
        return;
      }
      var closer = e.target.closest('[data-close]');
      if (closer) {
        var sheet = closer.closest('.sheet-layer');
        if (sheet) sheet.classList.remove('is-open');
        return;
      }
      // 点遮罩关闭
      if (e.target.classList.contains('sheet-mask')) {
        e.target.closest('.sheet-layer').classList.remove('is-open');
        return;
      }
      // 返回
      var back = e.target.closest('[data-back]');
      if (back) {
        var fallback = back.getAttribute('data-back');
        if (history.length > 1) history.back();
        else if (fallback && fallback !== 'back') location.href = fallback;
      }
    });

    // 演示用的提交反馈
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-toast]');
      if (el) {
        e.preventDefault();
        toast(el.getAttribute('data-toast'), el.getAttribute('data-toast-type'));
      }
    });

    // ---- 走查辅助 ----
    // ?scroll=600 让长页面直接滚到指定位置（截图 / 评审时用，不影响正常浏览）
    var params = new URLSearchParams(location.search);
    var scrollTop = params.get('scroll');
    if (scrollTop) {
      var body = document.querySelector('.screen-body');
      if (body) body.scrollTop = parseInt(scrollTop, 10) || 0;
    }

    // #sheet-pass 直接展开某个底部弹层（便于单独截图或分享弹层状态）
    if (location.hash) {
      var target;
      try {
        target = document.querySelector(location.hash);
      } catch (err) {
        target = null;
      }
      if (target && target.classList.contains('sheet-layer')) {
        target.classList.add('is-open');
      }
    }
  }

  window.TF = { icon: icon, toast: toast, statusbar: statusbar, tabbar: tabbar };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
