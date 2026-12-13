/* 实操训练 · 知识点—题目映射图谱（原生 SVG，无外部依赖） */
(function () {
  'use strict';
  var D = window.PRACTICE_MAP;
  if (!D) { return; }
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('kmapSvg');
  if (!svg) { return; }
  var W = 1200, H = 560;
  var linksG = document.getElementById('kmapLinks');
  var nodesG = document.getElementById('kmapNodes');
  var detail = document.getElementById('kmapDetail');
  var search = document.getElementById('kmapSearch');
  var countEl = document.getElementById('kmapCount');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.kmap-chips button'));
  var resetBtn = document.getElementById('kmapReset');

  function el(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) { n.textContent = text; }
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function modColor(id) {
    for (var i = 0; i < D.modules.length; i++) { if (D.modules[i].id === id) { return D.modules[i].color; } }
    return '#2563eb';
  }

  var nodes = [], links = [], byId = {}, adj = {};
  function addNode(n) {
    n.ox = n.x; n.oy = n.y;
    nodes.push(n); byId[n.id] = n;
    adj[n.id] = { nodes: {}, links: {} };
    return n;
  }
  function addLink(from, to, color, width, type) {
    var id = 'LNK' + links.length;
    links.push({ id: id, from: from, to: to, color: color, width: width, type: type });
    adj[from].nodes[to] = true; adj[from].links[id] = true;
    adj[to].nodes[from] = true; adj[to].links[id] = true;
  }

  // 布局：模块 → 知识点（两列）→ 次课
  var pointNode = {}, lessonNode = {};
  D.points.forEach(function (p, i) {
    var col = i < 14 ? 0 : 1, row = i < 14 ? i : i - 14;
    var n = addNode({
      id: p.id, type: 'point', label: p.code + ' ' + p.short,
      sub: p.theoryOnly ? '理论题承载' : p.questions.length + ' 题',
      color: modColor(p.module), x: col === 0 ? 400 : 640, y: 44 + row * 35,
      w: 158, h: 26, data: p
    });
    pointNode[p.id] = n;
  });
  D.modules.forEach(function (m, i) {
    var pts = D.points.filter(function (p) { return p.module === m.id; });
    var ys = pts.map(function (p) { return pointNode[p.id].y; });
    var y = ys.reduce(function (a, b) { return a + b; }, 0) / ys.length;
    addNode({
      id: m.id, type: 'module', label: m.label,
      sub: pts.length + ' 个知识点', color: m.color, x: 82, y: y,
      w: 132, h: 46, data: m
    });
  });
  D.lessons.forEach(function (l, i) {
    var n = addNode({
      id: l.id, type: 'lesson', label: '第' + l.no + '次 · ' + l.label,
      sub: l.title, color: modColor(l.mod), x: 1035, y: 50 + i * 62,
      w: 172, h: 38, data: l
    });
    lessonNode[l.id] = n;
  });

  D.points.forEach(function (p) {
    addLink(p.module, p.id, modColor(p.module), 1.3, 'mp');
    if (p.theoryOnly) { return; }
    var counts = {};
    p.questions.forEach(function (q) { counts['L' + q.lesson] = (counts['L' + q.lesson] || 0) + 1; });
    Object.keys(counts).forEach(function (lid) {
      if (!lessonNode[lid]) { return; }
      addLink(p.id, lid, modColor(p.module), 1 + Math.min(4, counts[lid]) * 0.38, 'pl');
    });
  });

  // 渲染
  links.forEach(function (l) {
    l.el = el('path', {
      'class': 'kmap-link', 'data-id': l.id, d: '',
      stroke: l.color, 'stroke-width': l.width, 'stroke-opacity': .42
    });
    linksG.appendChild(l.el);
  });
  nodes.forEach(function (n) {
    var g = el('g', {
      'class': 'kmap-node', 'data-id': n.id, transform: 'translate(' + n.x + ',' + n.y + ')',
      tabindex: '0', role: 'button', 'aria-label': n.label + '，' + n.sub
    });
    var rx = n.type === 'point' ? 8 : 11;
    g.appendChild(el('rect', {
      'class': 'box', x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h, rx: rx,
      fill: n.color, 'fill-opacity': n.type === 'point' ? .94 : .88, stroke: n.color
    }));
    g.appendChild(el('text', {
      'text-anchor': 'middle', 'font-size': n.type === 'module' ? 13 : (n.type === 'lesson' ? 12 : 11),
      y: n.type === 'lesson' ? -3 : 4
    }, n.label));
    if (n.type !== 'point') {
      g.appendChild(el('text', { 'class': 'sub', 'text-anchor': 'middle', y: n.type === 'module' ? 19 : 13 }, n.sub));
    }
    var title = el('title', {}, n.label + '｜' + n.sub + (n.type === 'point' ? '｜' + n.data.full : ''));
    g.insertBefore(title, g.firstChild);
    n.el = g;
    nodesG.appendChild(g);
  });

  function linkPath(l) {
    var a = byId[l.from], b = byId[l.to];
    var x1 = a.x + a.w / 2, y1 = a.y, x2 = b.x - b.w / 2, y2 = b.y;
    var dx = Math.max(46, (x2 - x1) / 2);
    return 'M' + x1 + ',' + y1 + ' C' + (x1 + dx) + ',' + y1 + ' ' + (x2 - dx) + ',' + y2 + ' ' + x2 + ',' + y2;
  }
  function updateLinks() {
    links.forEach(function (l) { l.el.setAttribute('d', linkPath(l)); });
  }
  function place(n) { n.el.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')'); }
  updateLinks();

  // 题目链接
  function qLink(q) {
    var m = /(\d+)\s*[-－—]\s*(\d+)/.exec(q.no || '');
    var href = './' + q.page + (m ? '#e' + m[1] + '-' + m[2] : '');
    return '<a href="' + esc(href) + '" target="_blank" rel="noopener" title="' + esc(q.title) + '">' + esc(q.no) + '</a>';
  }
  function emptyDetail() {
    detail.innerHTML = '<div class="kmap-detail-empty">拖动节点可重新排版；点击任一模块、知识点或次课节点，下方列出对应题目。虚线流动表示大纲考点向实操题的映射方向。</div>';
  }

  var locked = null;
  function renderDetail(n) {
    if (!n) { emptyDetail(); return; }
    if (n.type === 'point') {
      var p = n.data;
      var desc = p.theoryOnly
        ? '理论题承载：属单选 20 分中的在线办公概念，离线实操步骤不调用云端功能。'
        : esc(p.questions.length) + ' 道实操题 · 涉及 ' + p.lessons.length + ' 次课';
      var html = '<h4>' + esc(p.code) + ' · ' + esc(p.full) + '</h4>'
        + '<div class="kmap-desc"><span class="kmap-tag">' + esc(modColorName(p.module)) + '</span>'
        + desc + '</div>';
      if (!p.theoryOnly) {
        html += '<div class="kmap-qs">' + p.questions.slice(0, 14).map(qLink).join('')
          + (p.questions.length > 14 ? '<span class="kmap-tag">+' + (p.questions.length - 14) + ' 题</span>' : '')
          + '</div>';
      }
      detail.innerHTML = html;
      return;
    }
    if (n.type === 'module') {
      var pts = D.points.filter(function (p) { return p.module === n.id; });
      detail.innerHTML = '<h4>' + esc(n.label) + '</h4><div class="kmap-desc">' + pts.length
        + ' 个大纲知识点 · ' + pts.reduce(function (s, p) { return s + p.questions.length; }, 0)
        + ' 条知识点—题目关联</div><div class="kmap-qs">'
        + pts.map(function (p) { return '<span class="kmap-tag">' + esc(p.code) + ' ' + esc(p.short) + '</span>'; }).join('')
        + '</div>';
      return;
    }
    var l = n.data;
    var qs = [], seen = {};
    D.points.forEach(function (p) {
      p.questions.forEach(function (q) {
        if (q.lesson === l.no && !seen[q.no]) { seen[q.no] = 1; qs.push(q); }
      });
    });
    detail.innerHTML = '<h4>第' + l.no + '次课 · ' + esc(l.label) + '：' + esc(l.title) + '</h4>'
      + '<div class="kmap-desc">' + qs.length + ' 道题参与知识点映射；点击左侧知识点可查看其对应题号。</div>'
      + '<div class="kmap-qs">' + qs.map(qLink).join('') + '</div>';
  }
  function modColorName(id) {
    for (var i = 0; i < D.modules.length; i++) { if (D.modules[i].id === id) { return D.modules[i].label; } }
    return id;
  }
  function focus(id) {
    nodes.forEach(function (n) {
      var on = (n.id === id) || !!adj[id].nodes[n.id];
      n.el.classList.toggle('dim', !on);
      n.el.classList.toggle('hover', n.id === id);
    });
    links.forEach(function (l) {
      var on = !!adj[id].links[l.id];
      l.el.classList.toggle('dim', !on);
      l.el.classList.toggle('focus', on);
    });
    renderDetail(byId[id]);
  }
  function clearFocus() {
    nodes.forEach(function (n) { n.el.classList.remove('dim', 'hover'); });
    links.forEach(function (l) { l.el.classList.remove('dim', 'focus'); });
    locked = null; emptyDetail();
  }

  var suppressClick = 0;
  nodes.forEach(function (n) {
    n.el.addEventListener('mouseenter', function () { if (!locked) { focus(n.id); } });
    n.el.addEventListener('mouseleave', function () { if (!locked) { clearFocus(); } });
    n.el.addEventListener('click', function (e) {
      if (Date.now() < suppressClick) { e.stopPropagation(); return; }
      e.stopPropagation();
      locked = n.id; focus(n.id);
    });
    n.el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); locked = n.id; focus(n.id); }
    });
    n.el.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      pt = pt.matrixTransform(svg.getScreenCTM().inverse());
      var drag = { n: n, dx: pt.x - n.x, dy: pt.y - n.y, moved: false };
      n.el.setPointerCapture(e.pointerId);
      function move(ev) {
        var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
        p = p.matrixTransform(svg.getScreenCTM().inverse());
        var nx = Math.max(60, Math.min(W - 60, p.x - drag.dx));
        var ny = Math.max(18, Math.min(H - 18, p.y - drag.dy));
        if (Math.abs(nx - n.x) + Math.abs(ny - n.y) > 1) { drag.moved = true; }
        n.x = nx; n.y = ny; place(n); updateLinks();
      }
      function up(ev) {
        n.el.releasePointerCapture(e.pointerId);
        n.el.removeEventListener('pointermove', move);
        n.el.removeEventListener('pointerup', up);
        if (drag.moved) { suppressClick = Date.now() + 180; }
      }
      n.el.addEventListener('pointermove', move);
      n.el.addEventListener('pointerup', up);
    });
  });
  svg.addEventListener('click', function () { clearFocus(); });

  // 筛选
  var activeMod = 'all';
  function visiblePoint(p) {
    if (activeMod !== 'all' && p.module !== activeMod) { return false; }
    var kw = (search.value || '').trim().toLowerCase();
    if (!kw) { return true; }
    var hay = [p.code, p.short, p.full, modColorName(p.module)]
      .concat(p.lessons.map(function (id) { return byId[id] ? byId[id].label : id; }))
      .concat(p.questions.map(function (q) { return q.no + ' ' + q.title; })).join(' ').toLowerCase();
    return hay.indexOf(kw) >= 0;
  }
  function applyFilter() {
    var pts = D.points.filter(visiblePoint);
    var vmods = {}, vlessons = {}, vq = {};
    pts.forEach(function (p) {
      vmods[p.module] = true;
      p.lessons.forEach(function (l) { vlessons[l] = true; });
      p.questions.forEach(function (q) { vq[q.page + '#' + q.no] = true; });
    });
    nodes.forEach(function (n) {
      var ok = n.type === 'module' ? !!vmods[n.id] : (n.type === 'point' ? pts.indexOf(n.data) >= 0 : !!vlessons[n.id]);
      n.el.style.display = ok ? '' : 'none';
    });
    links.forEach(function (l) {
      l.el.style.display = (byId[l.from].el.style.display !== 'none' && byId[l.to].el.style.display !== 'none') ? '' : 'none';
    });
    countEl.textContent = '显示 ' + pts.length + ' / ' + D.meta.totalPoints + ' 知识点 · '
      + Object.keys(vq).length + ' / ' + D.meta.totalQuestions + ' 题';
    if (locked && byId[locked].el.style.display === 'none') { clearFocus(); }
  }
  search.addEventListener('input', applyFilter);
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on'); activeMod = b.getAttribute('data-kmod'); applyFilter();
    });
  });

  // 重置布局（动画）
  resetBtn.addEventListener('click', function () {
    var start = nodes.map(function (n) { return { n: n, x: n.x, y: n.y }; });
    var t0 = null, dur = 520;
    function frame(t) {
      if (t0 === null) { t0 = t; }
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      start.forEach(function (s) { s.n.x = s.x + (s.n.ox - s.x) * e; s.n.y = s.y + (s.n.oy - s.y) * e; place(s.n); });
      updateLinks();
      if (k < 1) { requestAnimationFrame(frame); }
    }
    requestAnimationFrame(frame);
  });

  emptyDetail();
  applyFilter();
})();
