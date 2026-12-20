/* Technical Competency Map — renders ./data.json (publication-safe content only). */
(function () {
  'use strict';

  var MARKS = {
    '●': 'Described as implemented or carried out',
    '△': 'Design level, or partial involvement',
    '?': 'Details still being documented',
    '—': 'No record for this area'
  };
  var KIND = { ai: 'AI step', rule: 'Rule-based step', human: 'Human review', data: 'Data', app: 'Application' };
  var LEVEL = { direct: 'Used in this project', related: 'Related concept', design: 'Considered in design', unconfirmed: 'To be confirmed' };

  var D, P = {}, C = {}, S = {}, K = {}, A = {}, AREA_ORDER = [];
  var areaFilter = 'all';

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function list(items) { items = arr(items); return items.length ? '<ul>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : ''; }
  function tags(names, cls) { return names.length ? '<ul class="tags">' + names.map(function (n, i) { return '<li><span class="tag' + (cls && cls[i] ? ' ' + cls[i] : '') + '">' + esc(n) + '</span></li>'; }).join('') + '</ul>' : ''; }
  function capTags(ids) { ids = arr(ids).filter(function (c) { return C[c]; }).sort(function (x, y) { return AREA_ORDER.indexOf(C[x].areaId) - AREA_ORDER.indexOf(C[y].areaId); }); return tags(ids.map(function (c) { return C[c].name; }), ids.map(function (c) { return 'a-' + C[c].areaId; })); }
  // Break area names onto two lines before the last word, so every header wraps the same way.
  function twoLines(name) { var w = String(name).split(' '); return w.length > 1 ? esc(w.slice(0, -1).join(' ')) + '<br>' + esc(w[w.length - 1]) : esc(name); }
  var GROUP_ORDER = ['snowflake', 'tool', 'practice'];
  function stackTags(ids) { ids = arr(ids).filter(function (s) { return S[s]; }).sort(function (x, y) { return GROUP_ORDER.indexOf(S[x].group) - GROUP_ORDER.indexOf(S[y].group); }); return tags(ids.map(function (s) { return S[s].name; }), ids.map(function (s) { return 's-' + (S[s].group || 'tool'); })); }
  function norm(s) { return String(s || '').toLowerCase(); }
  function projectAreas(p) {
    var a = {};
    arr(p.capabilityIds).forEach(function (c) { if (C[c]) a[C[c].areaId] = 1; });
    Object.keys(p.areaMarks || {}).forEach(function (k) { if (p.areaMarks[k].mark === '●') a[k] = 1; });
    return Object.keys(a);
  }

  // 01 ─ capability overview
  function renderAreas() {
    $('#area-grid').innerHTML = D.areas.map(function (a) {
      var caps = D.capabilities.filter(function (c) { return c.areaId === a.id; }).map(function (c) { return c.id; });
      return '<article class="area a-' + esc(a.id) + '"><h3><span class="area-dot" aria-hidden="true"></span>' + esc(a.name) + '</h3><p>' + esc(a.summary) + '</p>' + capTags(caps) +
        '<p class="area-projects"><button type="button" class="btn-link" data-area="' + esc(a.id) + '">See examples</button></p></article>';
    }).join('');
  }

  // 02 ─ projects
  function renderProjectFilter() {
    var opts = [['all', 'All']].concat(D.areas.map(function (a) { return [a.id, a.name]; }));
    $('#project-filter').innerHTML = opts.map(function (o) {
      return '<button type="button" class="chip" data-filter="' + esc(o[0]) + '" aria-pressed="' + (areaFilter === o[0]) + '">' + (o[0] !== 'all' ? '<span class="area-dot a-' + esc(o[0]) + '" aria-hidden="true"></span>' : '') + esc(o[1]) + '</button>';
    }).join('');
  }

  function projectCard(p) {
    var head = '<article class="card" id="project-' + esc(p.id) + '"><h3>' + esc(p.title) + '</h3><p class="summary">' + esc(p.summary) + '</p>';
    if (!p.contribution) return head + capTags(p.capabilityIds) + '</article>';
    return head +
      '<dl><div><dt>Problem</dt><dd>' + esc(p.problem) + '</dd></div><div><dt>My contribution</dt><dd>' + esc(p.contribution) + '</dd></div></dl>' +
      capTags(p.capabilityIds) +
      '<details class="more"><summary><span class="when-closed">Read more</span><span class="when-open">Show less</span></summary><div class="more-body">' +
      '<div><h4>Implementation</h4>' + list(p.implementation) + '</div>' +
      (arr(p.stackIds).length ? '<div><h4>Stack</h4>' + stackTags(p.stackIds) + '</div>' : '') +
      arr(p.notes).map(function (n) { return '<div><h4>' + esc(n.label || 'Note') + '</h4><p class="note">' + esc(n.text || n) + '</p></div>'; }).join('') +
      '</div></details></article>';
  }

  function renderProjects() {
    var items = D.projects.filter(function (p) { return areaFilter === 'all' || projectAreas(p).indexOf(areaFilter) >= 0; });
    $('#project-list').innerHTML = items.map(projectCard).join('');
    var n = items.length + ' entr' + (items.length === 1 ? 'y' : 'ies');
    $('#project-count').textContent = areaFilter === 'all' ? 'Showing all ' + n : 'Showing ' + n + ' · ' + A[areaFilter].name;
    $all('#project-filter .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === areaFilter)); });
  }

  // 03 ─ matrix
  function renderMatrix() {
    var used = {}; arr(D.projects).forEach(function (p) { Object.keys(p.areaMarks || {}).forEach(function (k) { used[p.areaMarks[k].mark] = 1; }); });
    $('#matrix-legend').innerHTML = Object.keys(MARKS).filter(function (k) { return used[k]; }).map(function (k) { return '<li><strong aria-hidden="true">' + k + '</strong>' + esc(MARKS[k]) + '</li>'; }).join('');
    var head = '<tr><th scope="col">Project</th>' + D.areas.map(function (a) { return '<th scope="col"><span class="area-dot a-' + esc(a.id) + '" aria-hidden="true"></span>' + twoLines(a.name) + '</th>'; }).join('') + '</tr>';
    var rows = D.projects.map(function (p) {
      return '<tr><th scope="row"><button type="button" class="row-btn" aria-expanded="false" data-row="' + esc(p.id) + '">' + esc(p.title) + '</button></th>' +
        D.areas.map(function (a) {
          var m = (p.areaMarks[a.id] || { mark: '—' }).mark;
          return '<td class="mark"><span aria-hidden="true">' + esc(m) + '</span><span class="visually-hidden">' + esc(MARKS[m]) + '</span></td>';
        }).join('') + '</tr>';
    }).join('');
    var cards = D.projects.map(function (p) {
      return '<details class="mcard"><summary><span>' + esc(p.title) + '</span><span class="marks" aria-hidden="true">' +
        D.areas.map(function (a) { return (p.areaMarks[a.id] || { mark: '—' }).mark; }).join('') + '</span></summary>' + basisList(p) + '</details>';
    }).join('');
    $('#matrix-body').innerHTML = '<div class="matrix-wrap"><table><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div><div class="matrix-cards">' + cards + '</div>';
  }

  function basisList(p) {
    return '<dl>' + D.areas.map(function (a) {
      var m = p.areaMarks[a.id] || { mark: '—' };
      return '<dt>' + esc(a.name) + '</dt><dd>' + esc(m.mark) + ' ' + esc(m.note || MARKS[m.mark]) + '</dd>';
    }).join('') + '</dl>';
  }

  // 04 ─ stack
  function stackText(s) {
    var parts = [s.name, s.use, s.capability, s.note].concat(arr(s.aliases));
    arr(s.projectIds).forEach(function (id) { if (P[id]) parts.push(P[id].title); });
    arr(s.conceptIds).forEach(function (id) { if (K[id]) { parts.push(K[id].name); parts = parts.concat(arr(K[id].aliases)); } });
    return norm(parts.join(' '));
  }

  function renderStackLegend() {
    var el = $('#stack-legend'); if (!el || !arr(D.stackGroups).length) return;
    el.innerHTML = D.stackGroups.map(function (g) { return '<li><span class="tag s-' + esc(g.id) + '">' + esc(g.name) + '</span></li>'; }).join('');
  }

  function renderStack() {
    var q = norm($('#stack-q').value).trim();
    var items = D.stack.filter(function (s) {
      if (!q) return true;
      var t = s._t || (s._t = stackText(s));
      return q.split(/\s+/).every(function (w) { return t.indexOf(w) >= 0; });
    });
    var nPractice = D.stack.filter(function (s) { return s.group === 'practice'; }).length, nTech = D.stack.length - nPractice;
    $('#stack-count').textContent = q ? items.length + ' of ' + D.stack.length + ' entries match' : nTech + ' tools & platforms · ' + nPractice + ' patterns & practices';
    if (!items.length) {
      $('#stack-list').innerHTML = '<div class="empty"><span>Nothing matches that search.</span><button type="button" class="btn-link" id="stack-clear">Clear search</button></div>';
      return;
    }
    $('#stack-list').innerHTML = items.map(function (s) {
      var projs = arr(s.projectIds).filter(function (id) { return P[id]; }).map(function (id) { return P[id].title; });
      var cons = arr(s.conceptIds).filter(function (id) { return K[id]; }).map(function (id) { return K[id].name; });
      return '<details class="stack-item"><summary><span class="stack-name"><span class="area-dot s-' + esc(s.group || 'tool') + '" aria-hidden="true"></span>' + esc(s.name) + '</span><span class="stack-use">' + esc(s.use) + '</span></summary>' +
        '<dl class="stack-body"><dt>Capability</dt><dd>' + esc(s.capability) + '</dd>' +
        (projs.length ? '<dt>Projects</dt><dd>' + esc(projs.join(', ')) + '</dd>' : '') +
        (cons.length ? '<dt>Concepts</dt><dd>' + esc(cons.join(', ')) + '</dd>' : '') +
        (s.note ? '<dt>Note</dt><dd>' + esc(s.note) + '</dd>' : '') + '</dl></details>';
    }).join('');
  }

  // SVG helpers (network + architecture diagrams)
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent, text) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // Greedy word wrap by character budget (SVG text has no wrapping).
  function wrapWords(text, max) {
    var lines = [], line = '';
    String(text).split(' ').forEach(function (w) {
      if (line && (line + ' ' + w).length > max) { lines.push(line); line = w; } else { line = line ? line + ' ' + w : w; }
    });
    if (line) lines.push(line);
    return lines;
  }

  // 01 ─ capability network: projects in the middle, capabilities grouped by area on the sides.
  var netMode = '', netWidth = 0, netPin = null, netSel = null;
  function renderNetwork(force) {
    var host = $('#cap-net-wrap'); if (!host) return;
    var cw = Math.floor(host.clientWidth); if (!cw) return;
    var mode = cw >= 820 ? 'wide' : cw >= 560 ? 'narrow' : 'focus';
    if (!force && mode === netMode && (mode === 'wide' || cw === netWidth)) return;
    netMode = mode; netWidth = cw;
    var svg = $('#cap-net'); while (svg.firstChild) svg.removeChild(svg.firstChild);
    var picker = $('#cap-net-picker');
    picker.hidden = mode !== 'focus';
    host.classList.toggle('is-focus-mode', mode === 'focus');
    if (mode === 'focus') { renderNetFocus(svg, cw); return; }
    var edgesG = svgEl('g', {}, svg), pos = {}, pp = {}, W, H;
    var caps = D.capabilities, projs = D.projects;

    function capNode(c, x, y, anchor, lines, fs) {
      var g = svgEl('g', { class: 'net-node net-cap', 'data-k': 'c:' + c.id, tabindex: 0, role: 'button', 'aria-label': c.name + ' (capability)' }, svg);
      var dx = anchor === 'end' ? 10 : -10;
      svgEl('circle', { cx: x + dx, cy: y - 4, r: 4, class: 'nd-' + c.areaId }, g);
      lines.forEach(function (l, i) { svgEl('text', { x: x + (anchor === 'end' ? -4 : 4), y: y + i * (fs + 3), 'text-anchor': anchor, style: 'font-size:' + fs + 'px' }, g, l); });
      pos[c.id] = { x: x + dx, y: y - 4, area: c.areaId };
    }

    if (mode === 'wide') {
      W = 1110;
      var colY = function (areaIds, x, anchor) {
        var y = 24;
        areaIds.forEach(function (aid) {
          svgEl('text', { x: x, y: y, 'text-anchor': anchor, class: 'net-area nt-' + aid }, svg, A[aid].short || A[aid].name);
          y += 22;
          caps.filter(function (c) { return c.areaId === aid; }).forEach(function (c) { capNode(c, x, y, anchor, [c.name], 13); y += 25; });
          y += 26;
        });
        return y;
      };
      var half = Math.ceil(AREA_ORDER.length / 2);
      H = Math.max(colY(AREA_ORDER.slice(0, half), 250, 'end'), colY(AREA_ORDER.slice(half), W - 250, 'start')) - 20;
      var PW = 250, gap = (H - 60) / Math.max(1, projs.length - 1);
      projs.forEach(function (p, i) {
        var y = 30 + i * gap;
        var g = svgEl('g', { class: 'net-node net-proj', 'data-k': 'p:' + p.id, tabindex: 0, role: 'button', 'aria-label': p.title + ' (project)' }, svg);
        svgEl('rect', { x: W / 2 - PW / 2, y: y - 17, width: PW, height: 34, rx: 17 }, g);
        svgEl('text', { x: W / 2, y: y + 5, 'text-anchor': 'middle' }, g, p.title);
        pp[p.id] = { l: W / 2 - PW / 2, r: W / 2 + PW / 2, y: y };
      });
    } else {
      W = cw;
      var PWn = Math.min(200, Math.round(W * 0.4)), dotX = PWn + Math.max(46, Math.round((W - PWn - 240) * 0.6)), labelChars = Math.max(12, Math.floor((W - dotX - 8) / 6.4));
      var y = 16;
      AREA_ORDER.forEach(function (aid) {
        wrapWords(A[aid].name, Math.floor((W - dotX + 10) / 6.6)).forEach(function (l) { svgEl('text', { x: dotX - 4, y: y, class: 'net-area nt-' + aid, style: 'font-size:10px' }, svg, l); y += 14; });
        y += 6;
        caps.filter(function (c) { return c.areaId === aid; }).forEach(function (c) {
          var lines = wrapWords(c.name, labelChars);
          capNode(c, dotX + 10, y, 'start', lines, 12);
          y += 21 + (lines.length - 1) * 15;
        });
        y += 16;
      });
      H = y - 10;
      var chars = Math.max(10, Math.floor((PWn - 16) / 6.6)), gapn = (H - 60) / Math.max(1, projs.length - 1);
      projs.forEach(function (p, i) {
        var lines = wrapWords(p.title, chars), cy = 30 + i * gapn, h = 14 + lines.length * 15;
        var g = svgEl('g', { class: 'net-node net-proj', 'data-k': 'p:' + p.id, tabindex: 0, role: 'button', 'aria-label': p.title + ' (project)' }, svg);
        svgEl('rect', { x: 1, y: cy - h / 2, width: PWn - 2, height: h, rx: 8 }, g);
        lines.forEach(function (l, j) { svgEl('text', { x: 10, y: cy - h / 2 + 18 + j * 15, style: 'font-size:13px' }, g, l); });
        pp[p.id] = { l: 1, r: PWn - 1, y: cy };
      });
    }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    projs.forEach(function (p) {
      arr(p.capabilityIds).forEach(function (cid) {
        var c = pos[cid], q = pp[p.id]; if (!c) return;
        var ex = c.x < q.l ? q.l : q.r, sx = c.x < q.l ? c.x + 5 : c.x - 5, mx = (sx + ex) / 2;
        svgEl('path', { class: 'net-edge na-' + c.area, d: 'M' + sx + ',' + c.y + ' C' + mx + ',' + c.y + ' ' + mx + ',' + q.y + ' ' + ex + ',' + q.y, 'data-p': p.id, 'data-c': cid }, edgesG);
      });
    });

    $all('.net-node', svg).forEach(function (g) {
      var k = g.getAttribute('data-k');
      g.addEventListener('mouseenter', function () { netFocus(k); });
      g.addEventListener('mouseleave', function () { netFocus(netPin); });
      g.addEventListener('focus', function () { netFocus(k); });
      g.addEventListener('blur', function () { netFocus(netPin); });
      g.addEventListener('click', function () { netPin = netPin === k ? null : k; netFocus(netPin); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); netPin = netPin === k ? null : k; netFocus(netPin); } });
    });
    netFocus(netPin);
  }

  // Phones: one project at a time, fanned out to only the capabilities it used.
  function renderNetFocus(svg, W) {
    if (!netSel || !P[netSel]) netSel = D.projects[0].id;
    var picker = $('#cap-net-picker');
    picker.innerHTML = D.projects.map(function (p) { return '<button type="button" class="chip" data-net="' + esc(p.id) + '" aria-pressed="' + (p.id === netSel) + '">' + esc(p.title) + '</button>'; }).join('');
    var p = P[netSel];
    var ids = arr(p.capabilityIds).filter(function (c) { return C[c]; }).sort(function (x, y) { return AREA_ORDER.indexOf(C[x].areaId) - AREA_ORDER.indexOf(C[y].areaId); });
    var PW = Math.round(W * 0.38), dotX = PW + Math.max(40, Math.round(W * 0.12)), chars = Math.max(10, Math.floor((W - dotX - 14) / 7.4));
    var edgesG = svgEl('g', {}, svg), y = 14, last = '', rows = [];
    ids.forEach(function (cid) {
      var c = C[cid];
      if (c.areaId !== last) {
        if (last) y += 12;
        wrapWords(A[c.areaId].name, Math.floor((W - dotX + 6) / 6.6)).forEach(function (l) { svgEl('text', { x: dotX - 4, y: y, class: 'net-area nt-' + c.areaId, style: 'font-size:10px' }, svg, l); y += 14; });
        y += 8; last = c.areaId;
      }
      var lines = wrapWords(c.name, chars);
      var g = svgEl('g', { class: 'net-cap' }, svg);
      svgEl('circle', { cx: dotX, cy: y - 5, r: 4.5, class: 'nd-' + c.areaId }, g);
      lines.forEach(function (l, i) { svgEl('text', { x: dotX + 12, y: y + i * 18, style: 'font-size:15px;fill:var(--ink)' }, g, l); });
      rows.push({ y: y - 5, area: c.areaId });
      y += 30 + (lines.length - 1) * 18;
    });
    var H = Math.max(y - 12, 90), cy = H / 2;
    var tl = wrapWords(p.title, Math.max(8, Math.floor((PW - 20) / 7.6))), h = 18 + tl.length * 19;
    var pg = svgEl('g', { class: 'net-proj' }, svg);
    svgEl('rect', { x: 1, y: cy - h / 2, width: PW - 2, height: h, rx: 10 }, pg);
    tl.forEach(function (l, j) { svgEl('text', { x: 12, y: cy - h / 2 + 23 + j * 19, style: 'font-size:16px' }, pg, l); });
    rows.forEach(function (r) {
      var sx = PW - 1, ex = dotX - 5, mx = (sx + ex) / 2;
      svgEl('path', { class: 'net-edge is-solid na-' + r.area, d: 'M' + sx + ',' + cy + ' C' + mx + ',' + cy + ' ' + mx + ',' + r.y + ' ' + ex + ',' + r.y }, edgesG);
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    $('#cap-net-caption').innerHTML = esc(p.summary) + ' <a href="#project-' + esc(p.id) + '" data-goto="' + esc(p.id) + '">View project →</a>';
  }

  function netFocus(k) {
    if (netMode === 'focus') return;
    var svg = $('#cap-net'), cap = $('#cap-net-caption');
    $all('.on', svg).forEach(function (e) { e.classList.remove('on'); });
    if (!k) { svg.classList.remove('is-focus'); cap.textContent = 'Select a project or capability to trace its connections.'; return; }
    svg.classList.add('is-focus');
    var t = k.slice(0, 1), id = k.slice(2), other = [];
    var node = $('[data-k="' + k + '"]', svg); if (node) node.classList.add('on');
    $all('.net-edge', svg).forEach(function (e) {
      if (e.getAttribute(t === 'p' ? 'data-p' : 'data-c') !== id) return;
      e.classList.add('on');
      var o = t === 'p' ? e.getAttribute('data-c') : e.getAttribute('data-p');
      other.push(o);
      var on = $('[data-k="' + (t === 'p' ? 'c:' : 'p:') + o + '"]', svg); if (on) on.classList.add('on');
    });
    function projLink(pid) { return '<a href="#project-' + esc(pid) + '" data-goto="' + esc(pid) + '">' + esc(P[pid].title) + '</a>'; }
    if (t === 'p') {
      cap.innerHTML = '<span class="net-cap-name">' + esc(P[id].title) + '</span> draws on ' + esc(other.map(function (c) { return C[c].name; }).join(', ')) + '. <a href="#project-' + esc(id) + '" data-goto="' + esc(id) + '">View project →</a>';
    } else {
      cap.innerHTML = '<span class="net-cap-name">' + esc(C[id].name) + '</span> shows up in ' + other.map(projLink).join(', ') + '.';
    }
  }

  // 05 ─ architecture: SVG flow diagrams on wide screens, stacked boxes below 1080px.
  var WHO = { data: 'Source', ai: 'Model', rule: 'Rules', human: 'Person', app: 'App' };
  function archSvg(a) {
    var NW = 150, NH = 66, GX = 34, LH = 108, labelled = a.lanes.some(function (l) { return l.label; });
    // Every diagram shares one viewBox width (widest diagram + lane labels), so boxes render at the same size.
    var X0 = labelled ? 112 : 0, cols = Math.max.apply(null, D.architectures.map(function (x) { return Math.max.apply(null, x.lanes.map(function (l) { return l.steps.length; })); }));
    var W = 112 + cols * NW + (cols - 1) * GX + 2, band = a.deciders && a.lanes.length === 1;
    var H = a.lanes.length * LH - (LH - NH) + 4 + (band ? 46 : 0);
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': a.title + ' flow diagram' });
    var mid = 'ah-' + a.id, defs = svgEl('defs', {}, svg);
    var m = svgEl('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    svgEl('path', { d: 'M0,0 L10,5 L0,10 z', class: 'arrowhead' }, m);
    function at(li, si) { return { x: X0 + si * (NW + GX), y: 2 + li * LH }; }
    var linksG = svgEl('g', {}, svg);
    a.lanes.forEach(function (l, li) {
      var y = at(li, 0).y;
      if (l.label) svgEl('text', { x: 0, y: y + NH / 2 + 4, class: 'as-lane' }, svg, l.label);
      l.steps.forEach(function (s, si) {
        var p = at(li, si);
        if (si) svgEl('path', { class: 'as-arrow', d: 'M' + (p.x - GX + 2) + ',' + (p.y + NH / 2) + ' L' + (p.x - 3) + ',' + (p.y + NH / 2), 'marker-end': 'url(#' + mid + ')' }, svg);
        var k = KIND[s.kind] ? s.kind : 'app';
        var g = svgEl('g', { class: 'as-node ak-' + k }, svg);
        svgEl('rect', { x: p.x, y: p.y, width: NW, height: NH, rx: 5, class: 'as-box' }, g);
        svgEl('rect', { x: p.x, y: p.y, width: 4, height: NH, class: 'as-bar' }, g);
        svgEl('text', { x: p.x + 12, y: p.y + 16, class: 'as-kind' }, g, KIND[k]);
        wrapWords(s.label, 20).slice(0, 3).forEach(function (t, i) { svgEl('text', { x: p.x + 12, y: p.y + 32 + i * 14, class: 'as-label' }, g, t); });
      });
    });
    arr(a.links).forEach(function (ln) {
      var f = at(ln.from[0], ln.from[1]), t = at(ln.to[0], ln.to[1]), fx = f.x + NW / 2, tx = t.x + NW / 2, gy, d;
      if (ln.to[0] < ln.from[0]) { gy = f.y - 14; d = 'M' + fx + ',' + f.y + ' L' + fx + ',' + gy + ' L' + tx + ',' + gy + ' L' + tx + ',' + (t.y + NH + 3); }
      else { gy = t.y - 14; d = 'M' + fx + ',' + (f.y + NH) + ' L' + fx + ',' + gy + ' L' + tx + ',' + gy + ' L' + tx + ',' + (t.y - 3); }
      svgEl('path', { class: 'as-link', d: d, 'marker-end': 'url(#' + mid + ')' }, linksG);
      if (ln.label) svgEl('text', { x: (fx + tx) / 2, y: gy - 5, 'text-anchor': 'middle', class: 'as-link-label' }, svg, ln.label);
    });
    if (band) {
      var by = NH + 20, steps = a.lanes[0].steps, runs = [];
      steps.forEach(function (s, i) { var w = WHO[s.kind] || 'App'; if (runs.length && runs[runs.length - 1].who === w) runs[runs.length - 1].end = i; else runs.push({ who: w, kind: s.kind, start: i, end: i }); });
      runs.forEach(function (r) {
        var x1 = at(0, r.start).x - (r.start ? GX / 2 : 0), x2 = at(0, r.end).x + NW + (r.end < steps.length - 1 ? GX / 2 : 0);
        svgEl('rect', { x: x1, y: by, width: x2 - x1, height: 22, class: 'as-band ab-' + r.kind }, svg);
        svgEl('text', { x: (x1 + x2) / 2, y: by + 15, 'text-anchor': 'middle', class: 'as-band-label ab-' + r.kind }, svg, r.who);
      });
    }
    return svg;
  }

  function linkNotes(a) {
    return arr(a.links).map(function (ln) {
      var f = a.lanes[ln.from[0]].steps[ln.from[1]].label, t = a.lanes[ln.to[0]].steps[ln.to[1]].label;
      return f + ' → ' + t + (ln.label ? ' (' + ln.label + ')' : '');
    });
  }

  function renderArch() {
    $('#arch-legend').innerHTML = Object.keys(KIND).map(function (k) { return '<li><span class="node k-' + k + '">' + esc(KIND[k]) + '</span></li>'; }).join('');
    $('#arch-list').innerHTML = D.architectures.map(function (a, i) {
      var cols = Math.max.apply(null, a.lanes.map(function (l) { return l.steps.length; }));
      var cross = linkNotes(a);
      return '<details class="arch" style="--cols:' + cols + '"' + (i === 0 ? ' open' : '') + '><summary><h3>' + esc(a.title) + '</h3><span>' + esc(a.description) + '</span></summary><div class="arch-body">' +
        '<div class="arch-svg" data-arch="' + esc(a.id) + '"></div><div class="arch-html">' +
        a.lanes.map(function (l) {
          return '<div class="lane">' + (l.label ? '<p class="lane-label">' + esc(l.label) + '</p>' : '') + '<ol class="flow">' +
            l.steps.map(function (s) { var k = KIND[s.kind] ? s.kind : 'app'; return '<li><span class="node k-' + k + '"><small>' + esc(KIND[k]) + '</small>' + esc(s.label) + '</span></li>'; }).join('') +
            '</ol></div>';
        }).join('') + (cross.length ? '<div class="arch-notes arch-cross"><p class="lane-label">Across lanes</p>' + list(cross) + '</div>' : '') + '</div>' +
        (arr(a.notes).length ? '<div class="arch-notes">' + list(a.notes) + '</div>' : '') + '</div></details>';
    }).join('') +
      (arr(D.patterns).length ? '<div class="patterns"><h3>Shared patterns (conceptual, not system links)</h3><ul>' +
        D.patterns.map(function (p) { return '<li><strong>' + esc(p.pair) + '</strong> — ' + esc(p.concepts) + '</li>'; }).join('') + '</ul></div>' : '');
    D.architectures.forEach(function (a) { var host = $('.arch-svg[data-arch="' + a.id + '"]'); if (host) host.appendChild(archSvg(a)); });
  }

  // 06 ─ concepts
  function renderConcepts() {
    $('#concept-list').innerHTML = D.concepts.map(function (k) {
      var links = arr(k.projectLinks).filter(function (l) { return P[l.projectId]; }).map(function (l) {
        return '<li><a href="#project-' + esc(l.projectId) + '" data-goto="' + esc(l.projectId) + '">' + esc(P[l.projectId].title) + '</a> <span class="lvl">' + esc(LEVEL[l.level] || l.level) + '</span></li>';
      }).join('');
      var rel = arr(k.relatedIds).filter(function (r) { return K[r]; }).map(function (r) { return K[r].name; });
      return '<details class="concept" id="concept-' + esc(k.id) + '"><summary><h3>' + esc(k.name) + '</h3><span class="def">' + esc(k.definition) + '</span></summary>' +
        '<div class="concept-body"><div><h4>In practice</h4><p>' + esc(k.inPractice) + '</p></div>' +
        (links ? '<div><h4>Where it shows up</h4><ul>' + links + '</ul></div>' : '') +
        (k.question ? '<div><h4>The question I ask</h4><p>' + esc(k.question) + '</p></div>' : '') +
        (rel.length ? '<div><h4>Related</h4>' + tags(rel) + '</div>' : '') + '</div></details>';
    }).join('');
  }

  // events
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-filter],[data-area],[data-row],#stack-clear,[data-goto],[data-net]');
      if (!t) return;
      if (t.dataset.net) { netSel = t.dataset.net; renderNetwork(true); var b = $('#cap-net-picker [data-net="' + netSel + '"]'); if (b) b.focus({ preventScroll: true }); return; }
      if (t.dataset.filter) { areaFilter = t.dataset.filter; renderProjects(); }
      else if (t.dataset.area) { areaFilter = t.dataset.area; renderProjects(); $('#projects').scrollIntoView(); $('#project-filter .chip[aria-pressed="true"]').focus({ preventScroll: true }); }
      else if (t.dataset.row) { toggleRow(t); }
      else if (t.id === 'stack-clear') { $('#stack-q').value = ''; renderStack(); $('#stack-q').focus(); }
      else if (t.dataset.goto) {
        if (areaFilter !== 'all' && projectAreas(P[t.dataset.goto]).indexOf(areaFilter) < 0) { areaFilter = 'all'; renderProjects(); }
      }
    });
    var timer;
    $('#stack-q').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(renderStack, 100); });
  }

  function toggleRow(btn) {
    var tr = btn.closest('tr'), next = tr.nextElementSibling, open = btn.getAttribute('aria-expanded') === 'true';
    if (next && next.classList.contains('detail-row')) next.remove();
    btn.setAttribute('aria-expanded', String(!open));
    if (open) return;
    var p = P[btn.dataset.row];
    tr.insertAdjacentHTML('afterend', '<tr class="detail-row"><td colspan="' + (D.areas.length + 1) + '">' + basisList(p) +
      '<p><a class="btn-link" href="#project-' + esc(p.id) + '" data-goto="' + esc(p.id) + '">View project →</a></p></td></tr>');
  }

  function spy() {
    if (!('IntersectionObserver' in window)) return;
    var links = {}; $all('.subnav-list a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          $all('.subnav-list a').forEach(function (x) { x.removeAttribute('aria-current'); });
          links[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    Object.keys(links).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  function init(data) {
    D = data;
    D.projects.forEach(function (p) { P[p.id] = p; });
    D.capabilities.forEach(function (c) { C[c.id] = c; });
    D.stack.forEach(function (s) { S[s.id] = s; });
    D.concepts.forEach(function (k) { K[k.id] = k; });
    D.areas.forEach(function (a) { A[a.id] = a; AREA_ORDER.push(a.id); });
    if (D.meta.updatedAt) $('#footer-updated').textContent = 'Seoul · KR · Updated ' + D.meta.updatedAt;
    renderNetwork(); renderAreas(); renderProjectFilter(); renderProjects(); renderMatrix(); renderStackLegend(); renderStack(); renderArch(); renderConcepts();
    bind(); spy();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(renderNetwork, 150); });
    if (location.hash) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
  }

  $('#year').textContent = new Date().getFullYear();
  fetch('data.json?v=20261220a').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(init).catch(function () {
    $('#main').insertAdjacentHTML('afterbegin', '<p class="noscript">The project data could not be loaded. Please refresh the page.</p>');
  });
})();
