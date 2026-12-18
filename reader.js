// Feishu/Yuque-style 3-mode document reader + ProseMirror visual editor host.
// A history entry owns its scroll position. The source view stays mounted behind the reader.
(() => {
  const ANN_KEY = 'ai-study-hub-annotations-v1';
  const SCROLL_KEY = 'study-doc-scroll-v1';
  const TOC_KEY = 'study-doc-toc-collapsed';

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; }
  }

  // Shared annotations store (also readable by app-shell for centralized review)
  const StudyAnnotations = {
    key: ANN_KEY,
    list(path) {
      const all = readJson(ANN_KEY, []);
      if (!Array.isArray(all)) return [];
      const items = path ? all.filter(a => a && a.path === path) : all.filter(Boolean);
      return items.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    },
    add(entry) {
      const all = readJson(ANN_KEY, []);
      const list = Array.isArray(all) ? all : [];
      const item = {
        id: 'ann_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        path: String(entry.path || ''),
        title: String(entry.title || ''),
        quote: String(entry.quote || '').trim().slice(0, 600),
        note: String(entry.note || '').trim().slice(0, 2000),
        color: ['yellow', 'green', 'blue'].includes(entry.color) ? entry.color : 'yellow',
        heading: String(entry.heading || ''),
        created_at: Date.now()
      };
      list.unshift(item);
      writeJson(ANN_KEY, list);
      window.dispatchEvent(new CustomEvent('study-annotations-changed', { detail: { action: 'add', item } }));
      return item;
    },
    remove(id) {
      const all = readJson(ANN_KEY, []);
      if (!Array.isArray(all)) return false;
      const next = all.filter(a => a && a.id !== id);
      writeJson(ANN_KEY, next);
      window.dispatchEvent(new CustomEvent('study-annotations-changed', { detail: { action: 'remove', id } }));
      return true;
    },
    update(id, patch) {
      const all = readJson(ANN_KEY, []);
      if (!Array.isArray(all)) return null;
      let updated = null;
      const next = all.map(a => {
        if (!a || a.id !== id) return a;
        updated = { ...a, ...patch, id: a.id };
        return updated;
      });
      writeJson(ANN_KEY, next);
      window.dispatchEvent(new CustomEvent('study-annotations-changed', { detail: { action: 'update', item: updated } }));
      return updated;
    }
  };
  window.StudyAnnotations = StudyAnnotations;

  function readSavedScroll(path) {
    const map = readJson(SCROLL_KEY, {});
    const entry = map && typeof map === 'object' ? map[path] : null;
    return entry && typeof entry.y === 'number' ? entry.y : undefined;
  }
  function writeSavedScroll(path, y) {
    if (!path || typeof y !== 'number' || Number.isNaN(y)) return;
    const map = readJson(SCROLL_KEY, {});
    const next = map && typeof map === 'object' ? { ...map } : {};
    next[path] = { y: Math.max(0, Math.round(y)), t: Date.now() };
    const entries = Object.entries(next);
    if (entries.length > 200) {
      entries.sort((a, b) => (b[1]?.t || 0) - (a[1]?.t || 0));
      const trimmed = Object.fromEntries(entries.slice(0, 180));
      writeJson(SCROLL_KEY, trimmed);
    } else {
      writeJson(SCROLL_KEY, next);
    }
  }

  window.createDocumentPage = function (app) {
    const { state, esc, toast, fetchNote, saveNoteContent, enhance, markdown, statuses } = app;
    const root = document.getElementById('document-page');
    const title = document.title;
    const $ = selector => root.querySelector(selector);
    const button = (action, text, tip = '', extra = '') =>
      `<button type="button" data-doc="${action}"${tip ? ` title="${esc(tip)}" aria-label="${esc(tip)}" data-tip="${esc(tip)}"` : ''}${extra ? ' ' + extra : ''}>${text}</button>`;

    async function copyMarkdownText(text) {
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(text); return true; } catch {}
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px';
        document.body.append(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch { return false; }
    }

    function downloadMarkdown(path, text) {
      try {
        const name = (path.split('/').pop() || 'note.md').replace(/[^\w.\-\u4e00-\u9fa5]/g, '_');
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name.endsWith('.md') ? name : name + '.md';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
      } catch { return false; }
    }

    const prefix = '#/doc/';
    const base = () => location.pathname + location.search;
    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
    const route = (path, anchor, kid = '') => {
      const params = new URLSearchParams();
      if (anchor) params.set('section', anchor);
      if (kid) params.set('knowledge_id', kid);
      const qs = params.toString();
      return prefix + encodeURIComponent(path) + (qs ? '?' + qs : '');
    };
    const positions = new Map();
    let active = null, serial = 0, sourceKey, changed = false, saving = false, frame = 0;
    let wide = false;
    try { wide = localStorage.getItem('study-doc-wide') === '1'; } catch {}
    let showTools = false;
    try { showTools = localStorage.getItem('study-doc-toolbar') === '1'; } catch {}
    history.scrollRestoration = 'manual';

    const clean = s => String(s || '').replace(/[\s*#_`\-—–:：()（）\[\]【】.。,，?？!！]/g, '').toLowerCase();
    const slugify = s => String(s || '').trim().toLowerCase().replace(/[^\w\u4e00-\u9fa5\- ]/g, '').replace(/\s+/g, '-');

    function remember() {
      if (!active?.ready) return;
      positions.set(active.key, window.scrollY);
      if (active.path) writeSavedScroll(active.path, window.scrollY);
    }
    function persist() {
      remember();
      if (active && positions.has(active.key)) {
        try { sessionStorage.setItem('doc-y-' + active.key, String(positions.get(active.key))); } catch {}
      }
    }
    function position(key) {
      if (positions.has(key)) return positions.get(key);
      try { const y = sessionStorage.getItem('doc-y-' + key); if (y !== null) return Number(y); } catch {}
    }
    function dirty() { return !!active?.modified; }
    function leave() {
      if (saving || active?.inflight) { toast('请等保存完成'); return false; }
      return !dirty() || confirm('有未保存的修改，保留草稿并离开？');
    }
    function hide() {
      serial++;
      clearSelectionPop();
      destroy(active);
      active = null;
      root.hidden = true;
      root.replaceChildren();
      document.body.classList.remove('reading-doc');
      document.title = title;
    }
    function exitToView() {
      if (!active) {
        if (history.state?.hub) history.replaceState(null, '', base());
        sourceKey = null;
        return;
      }
      persist();
      hide();
      history.replaceState(null, '', base());
      sourceKey = null;
      changed = false;
    }
    async function flushBeforeLeave() {
      if (active?.editor && active.modified) {
        const ok = await save(active);
        if (!ok) return false;
      }
      return leave();
    }
    async function back() {
      if (!await flushBeforeLeave()) return;
      if (active) active.approved = true;
      if (history.state?.fromHub) history.back();
      else {
        exitToView();
        app.library();
      }
    }
    async function open(path, edit = true, anchorOrOpts = '') {
      if (!path) return;
      if (!await flushBeforeLeave()) return;
      persist();
      if (!active) {
        sourceKey = uid();
        history.replaceState({ hub: sourceKey, source: app.capture(), y: scrollY }, '', base());
      }
      let anchor = '', kid = '';
      if (anchorOrOpts && typeof anchorOrOpts === 'object') {
        anchor = anchorOrOpts.anchor || anchorOrOpts.heading || anchorOrOpts.section || '';
        kid = anchorOrOpts.knowledge_id || anchorOrOpts.kid || '';
      } else {
        anchor = String(anchorOrOpts || '');
      }
      const hash = route(path, anchor, kid);
      history.pushState({ fromHub: true, key: uid() }, '', hash);
      return show(hash, edit);
    }
    async function navigate() {
      if (active && active.hash === location.hash && active.key === history.state?.key) return;
      if (active && !active.approved && !leave()) {
        history.pushState(active.entry, '', active.hash);
        return;
      }
      persist();
      if (location.hash.startsWith(prefix)) return show(location.hash);
      if (!active && !history.state?.hub) return;
      const entry = history.state;
      hide();
      const token = serial;
      if (entry?.hub) {
        if (sourceKey !== entry.hub || changed) await app.restore(entry.source, sourceKey === entry.hub);
        if (token !== serial) return;
        sourceKey = entry.hub;
        changed = false;
        window.scrollTo(0, entry.y || 0);
      } else app.library();
    }

    function resolveAnchorFromQuery(doc, query) {
      const params = new URLSearchParams(query || '');
      const direct = params.get('section') || params.get('anchor') || params.get('heading') || '';
      const kid = params.get('knowledge_id') || params.get('kid') || '';
      doc.kid = kid;
      if (direct) return direct;
      if (!kid) return '';
      const concept = state.data?.plan30?.concepts?.[kid];
      if (concept) return concept.anchor || concept.heading || concept.section || concept.title || '';
      const kNode = state.data?.knowledge_catalog?.knowledge?.find(k => k.id === kid);
      if (kNode) return kNode.anchor || kNode.heading || kNode.title || '';
      return '';
    }

    function findNextPlanItem(doc) {
      const plan = state.data?.plan30;
      if (!plan?.days?.length || !plan.concepts) return null;
      const p30 = state.data.progress?.plan30_v1 || {};
      const meta = readJson('ai-study-hub-plan30-meta-v1', {});
      const kpDone = meta?.kpDone || {};
      const flat = [];
      for (const dayObj of plan.days) {
        const dState = p30[dayObj.day] || {};
        const doneTasks = new Set(dState.done || []);
        const tasks = dState.tasks || dayObj.tasks || [];
        for (const t of tasks) {
          const modDone = doneTasks.has(t.id);
          for (const item of (t.items || [])) {
            const c = plan.concepts[item.knowledge_id];
            if (!c?.doc_id) continue;
            flat.push({
              day: dayObj.day,
              taskId: t.id,
              kid: item.knowledge_id,
              title: item.label || c.title || item.knowledge_id,
              path: c.doc_id,
              anchor: item.anchor || item.heading || c.anchor || c.heading || '',
              done: modDone || !!kpDone[`${dayObj.day}:${t.id}:${item.knowledge_id}`]
            });
          }
        }
      }
      if (!flat.length) return null;
      let curIdx = -1;
      if (doc.kid) curIdx = flat.findIndex(x => x.kid === doc.kid);
      if (curIdx < 0) curIdx = flat.findIndex(x => x.path === doc.path);
      if (curIdx >= 0) {
        // Prefer next uncompleted item after current, else immediate next item
        for (let i = curIdx + 1; i < flat.length; i++) {
          if (!flat[i].done && (flat[i].path !== doc.path || flat[i].anchor !== doc.anchor)) return flat[i];
        }
        if (curIdx + 1 < flat.length) return flat[curIdx + 1];
      }
      // Fallback: first uncompleted item in the plan that isn't this exact doc
      const firstTodo = flat.find(x => !x.done && x.path !== doc.path);
      return firstTodo || null;
    }

    function findRelatedProjects(doc) {
      const projects = state.data?.projects;
      if (!Array.isArray(projects) || !projects.length) return [];
      const node = doc.node;
      const pIds = new Set(node?.project_ids || []);
      return projects.filter(p => {
        if (!p) return false;
        if (pIds.has(p.id)) return true;
        if (node?.id && Array.isArray(p.knowledge_ids) && p.knowledge_ids.includes(node.id)) return true;
        if (Array.isArray(p.note_paths) && p.note_paths.includes(doc.path)) return true;
        return false;
      });
    }

    async function show(hash, edit = true) {
      const token = ++serial;
      if (!history.state?.key) history.replaceState({ key: uid() }, '', location.href);
      clearSelectionPop();
      destroy(active);
      const doc = active = { hash, key: history.state.key, entry: history.state, readMode: 'full' };
      root.hidden = false;
      document.body.classList.add('reading-doc');
      root.classList.toggle('doc-wide', wide);
      root.innerHTML = '<header>' + button('back', '← 返回') + '正在读取文档…</header>';
      window.scrollTo(0, 0);
      try {
        const [encoded, query] = hash.slice(prefix.length).split('?');
        const path = decodeURIComponent(encoded);
        if (!path || !/\.md$/i.test(path) || path.split('/').some(part => !part || part === '..' || part === '.')) throw Error();
        const note = await fetchNote(path);
        if (token !== serial) return;
        if (note.rel_path !== path) throw Error();
        doc.note = note;
        doc.node = app.node(path);
        doc.path = path;
        doc.anchor = resolveAnchorFromQuery(doc, query);
        doc.planNext = findNextPlanItem(doc);
        doc.original = note.raw_markdown ?? note.markdown ?? '';
        doc.ready = true;
        await recover(doc, edit);
        if (active !== doc) return;
        if (!doc.editor) {
          draw();
        }
        const y = position(doc.key);
        const savedPathY = readSavedScroll(doc.path);
        if (doc.anchor && y === undefined) {
          requestAnimationFrame(() => { if (active === doc) jump(doc.anchor, true); });
        } else if (y !== undefined) {
          window.scrollTo(0, y);
        } else if (savedPathY !== undefined && savedPathY > 40) {
          window.scrollTo(0, savedPathY);
        }
        highlight();
      } catch (err) {
        if (token !== serial) return;
        root.innerHTML = '<header>' + button('back', '← 返回') + '文档暂时无法打开</header><div class="doc-paper">请确认文档存在，或在联网后重试。' + button('retry', '重新加载') + '</div>';
      }
    }

    function contentContainer() {
      return $('#kb-md-article') || $('#pm-host .ProseMirror');
    }

    function findAnchorTarget(text) {
      if (!text || !active) return null;
      const article = contentContainer();
      if (!article) return null;
      const targetClean = clean(text);
      const targetSlug = slugify(text);
      const headings = active.headings || [];
      // 1. Exact ID or exact cleaned heading text
      let hit = headings.find(h => h.id === text || clean(h.textContent) === targetClean || slugify(h.textContent) === targetSlug);
      // 2. Explicit <a id="..."> or any element with matching id
      if (!hit) {
        try { hit = article.querySelector(`[id="${CSS.escape(text)}"]`); } catch {}
      }
      // 3. Fuzzy / substring heading match
      if (!hit && targetClean.length >= 2) {
        hit = headings.find(h => {
          const hc = clean(h.textContent);
          return hc.includes(targetClean) || targetClean.includes(hc);
        });
      }
      return hit || null;
    }

    function flashElement(el) {
      if (!el) return;
      el.classList.remove('doc-anchor-flash');
      void el.offsetWidth;
      el.classList.add('doc-anchor-flash');
      clearTimeout(el._flashTimer);
      el._flashTimer = setTimeout(() => el.classList.remove('doc-anchor-flash'), 2100);
    }

    function jump(text, flash = true) {
      const target = findAnchorTarget(text);
      if (!target) return false;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      if (flash) flashElement(target);
      return true;
    }

    function rebuildToc(doc) {
      const article = contentContainer();
      const toc = $('#doc-toc');
      if (!article || !toc) return;
      doc.headings = [...article.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h =>
        !h.classList.contains('doc-dup-h1') &&
        !h.classList.contains('rm-hidden') &&
        !h.closest('details:not([open])') &&
        !h.closest('.doc-mode-banner')
      );
      const count = doc.headings.length;
      toc.innerHTML =
        `<div class="doc-toc-head"><span>目录 <small>(${count})</small></span><button type="button" class="doc-toc-close" data-doc="toc-close" title="收起目录" aria-label="收起目录">×</button></div>` +
        `<div class="doc-toc-list">${doc.headings.map((h, i) => {
          const text = h.dataset.rawTitle || h.textContent.replace(/[▾▸]\s*$/, '').trim();
          return `<button type="button" data-index="${i}" style="padding-left:${10 + 10 * Math.max(0, Number(h.tagName[1]) - 2)}px">${esc(text)}</button>`;
        }).join('') || '<p class="doc-toc-empty">本文暂无标题</p>'}</div>`;
      highlight();
    }

    function highlight() {
      const list = active?.headings;
      const tocList = $('#doc-toc .doc-toc-list');
      if (!list?.length || !tocList) return;
      const limit = ($('header')?.offsetHeight || 60) + 40;
      let index = 0;
      for (let i = 0; i < list.length; i++) {
        if (list[i].getBoundingClientRect().top > limit) break;
        index = i;
      }
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) index = list.length - 1;
      const current = tocList.children[index];
      if (!current || current.hasAttribute('aria-current')) return;
      tocList.querySelector('[aria-current]')?.removeAttribute('aria-current');
      current.setAttribute('aria-current', 'location');
      const toc = $('#doc-toc');
      if (toc && !toc.hidden) toc.scrollTop = Math.max(0, current.offsetTop - toc.clientHeight / 3);
    }

    function toggleToc(force, rememberPref = false) {
      const toc = $('#doc-toc');
      if (!toc) return;
      const nextHidden = force === undefined ? !toc.hidden : !force;
      toc.hidden = nextHidden;
      const btn = $('[data-doc=toc]');
      if (btn) btn.setAttribute('aria-expanded', String(!nextHidden));
      root.classList.toggle('doc-toc-open', !nextHidden);
      if (rememberPref && innerWidth >= 1240) {
        try { localStorage.setItem(TOC_KEY, nextHidden ? '1' : '0'); } catch {}
      }
      if (!nextHidden) {
        const cur = toc.querySelector('[aria-current]');
        if (cur) toc.scrollTop = Math.max(0, cur.offsetTop - toc.clientHeight / 3);
      }
    }

    function width() {
      root.classList.toggle('doc-wide', wide);
      const btn = $('[data-doc=width]');
      if (btn) btn.textContent = wide ? '标准宽度' : '宽屏';
    }

    // ---- Duplicate H1 removal ----
    function hideDuplicateH1(article, label) {
      const firstH1 = article.querySelector('h1');
      if (!firstH1) return;
      const isTop = firstH1 === article.firstElementChild || firstH1.compareDocumentPosition(article.firstElementChild) === 0;
      if (isTop || clean(firstH1.textContent) === clean(label)) {
        firstH1.classList.add('doc-dup-h1');
      }
    }

    // ---- Section folding (reading mode H2) ----
    function bindSectionFolding(article) {
      article.querySelectorAll(':scope > h2').forEach(h2 => {
        if (h2.querySelector('.doc-h-fold')) return;
        h2.dataset.rawTitle = h2.textContent.trim();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'doc-h-fold';
        btn.title = '折叠/展开此章节';
        btn.setAttribute('aria-label', '折叠或展开此章节');
        btn.textContent = '▾';
        btn.onclick = e => {
          e.stopPropagation();
          const collapsed = h2.classList.toggle('is-collapsed');
          btn.textContent = collapsed ? '▸' : '▾';
          let sib = h2.nextElementSibling;
          while (sib && !/^H[12]$/.test(sib.tagName)) {
            sib.classList.toggle('doc-sec-collapsed', collapsed);
            sib = sib.nextElementSibling;
          }
        };
        h2.append(btn);
      });
    }

    // ---- Three Reading Modes (fast / full / recite) without modifying original markdown ----
    function clearReadMode(article) {
      article.querySelectorAll('.doc-mode-banner').forEach(el => el.remove());
      article.querySelectorAll('details.doc-code-fold, details.doc-sec-fold, details.doc-recite-card').forEach(det => {
        const frag = document.createDocumentFragment();
        [...det.children].forEach(ch => {
          if (ch.tagName !== 'SUMMARY') frag.append(ch);
        });
        det.replaceWith(frag);
      });
      article.querySelectorAll('.rm-hidden').forEach(el => el.classList.remove('rm-hidden'));
      article.querySelectorAll('.doc-sec-collapsed').forEach(el => el.classList.remove('doc-sec-collapsed'));
      article.querySelectorAll('h2.is-collapsed').forEach(h => {
        h.classList.remove('is-collapsed');
        const b = h.querySelector('.doc-h-fold');
        if (b) b.textContent = '▾';
      });
    }

    function groupTopSections(article) {
      const sections = [];
      let current = { heading: null, nodes: [] };
      for (const child of [...article.children]) {
        if (child.classList.contains('doc-dup-h1') || child.classList.contains('doc-mode-banner')) continue;
        if (child.tagName === 'H2') {
          if (current.heading || current.nodes.length) sections.push(current);
          current = { heading: child, nodes: [] };
        } else {
          current.nodes.push(child);
        }
      }
      if (current.heading || current.nodes.length) sections.push(current);
      return sections;
    }

    function applyReadMode(doc, mode) {
      const article = $('#kb-md-article');
      if (!article || doc.mode) return;
      doc.readMode = mode;
      root.dataset.readMode = mode;
      root.querySelectorAll('[data-rmode]').forEach(b => {
        const on = b.dataset.rmode === mode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      clearFindHighlights(article);
      clearReadMode(article);

      if (mode === 'fast') {
        const banner = document.createElement('div');
        banner.className = 'doc-mode-banner';
        banner.innerHTML = '<span>⚡ <strong>快速理解模式</strong>：聚焦核心定义、大白话、面试怎么答与对比表，冗长代码块已折叠</span>' +
          '<div class="doc-mode-actions"><button type="button" data-fast="expand-code">展开代码</button><button type="button" data-rmode="full">切回完整学习</button></div>';
        article.prepend(banner);

        // 1. Fold lengthy code blocks (>= 7 lines or >= 260 chars), skip mermaid
        article.querySelectorAll('pre').forEach(pre => {
          if (pre.closest('.doc-code-fold') || pre.querySelector('code.language-mermaid')) return;
          const code = pre.querySelector('code');
          const txt = code?.textContent || pre.textContent || '';
          const lines = txt.trim().split('\n').length;
          if (lines >= 7 || txt.length >= 260) {
            const lang = code?.className.match(/language-([\w+-]+)/)?.[1] || 'code';
            const det = document.createElement('details');
            det.className = 'doc-code-fold';
            const sum = document.createElement('summary');
            sum.textContent = `展开代码块（${lines} 行 · ${lang}）`;
            pre.replaceWith(det);
            det.append(sum, pre);
          }
        });

        // 2. Fold verbose secondary sections while preserving core definition / plain / interview / tables
        const sections = groupTopSections(article);
        const secondaryRe = /参考资料|参考链接|延伸阅读|完整代码实现|环境搭建|附录|更多资料|课后练习|动手实践/i;
        sections.forEach(sec => {
          if (!sec.heading || !sec.nodes.length) return;
          const titleText = sec.heading.dataset.rawTitle || sec.heading.textContent;
          const hasTableOrCallout = sec.nodes.some(n => n.matches?.('table,.table-scroll,blockquote.semantic-callout') || n.querySelector?.('table,blockquote.semantic-callout'));
          if (secondaryRe.test(titleText) && !hasTableOrCallout) {
            const det = document.createElement('details');
            det.className = 'doc-sec-fold';
            const sum = document.createElement('summary');
            sum.textContent = `展开补充章节：${titleText}`;
            sec.heading.replaceWith(det);
            det.append(sum, sec.heading, ...sec.nodes);
          }
        });
      } else if (mode === 'recite') {
        const banner = document.createElement('div');
        banner.className = 'doc-mode-banner';
        banner.innerHTML = '<span>🎯 <strong>面试背诵模式</strong>：聚焦面试怎么答与高频追问，点击卡片检验掌握度</span>' +
          '<div class="doc-mode-actions"><button type="button" data-recite="expand">一键展开全部</button><button type="button" data-recite="collapse">一键收起全部</button><button type="button" data-rmode="full">完整学习</button></div>';
        article.prepend(banner);

        const sections = groupTopSections(article);
        const interviewSecRe = /面试|追问|高频|怎么答|八股|问答|Q&A|考点|自测|背诵/i;
        let cardCount = 0;

        // First mark existing <details> cards (like details.qa-card) as collapsed for self-testing
        article.querySelectorAll('details.qa-card').forEach(d => {
          d.open = false;
          cardCount++;
        });

        // Wrap "面试怎么答" callouts into flashcard details
        article.querySelectorAll('blockquote.callout-ans').forEach(bq => {
          if (bq.closest('details')) return;
          const det = document.createElement('details');
          det.className = 'doc-recite-card';
          const sum = document.createElement('summary');
          sum.textContent = '🎯 面试怎么答（点击展开标准话术）';
          bq.replaceWith(det);
          det.append(sum, bq);
          cardCount++;
        });

        // Check interview-focused sections
        const matchedSections = [];
        sections.forEach(sec => {
          const titleText = sec.heading ? (sec.heading.dataset.rawTitle || sec.heading.textContent) : '';
          const isInterview = interviewSecRe.test(titleText) || sec.nodes.some(n => n.matches?.('details.qa-card,details.doc-recite-card') || n.querySelector?.('details.qa-card,details.doc-recite-card'));
          if (isInterview) matchedSections.push(sec);
        });

        if (matchedSections.length > 0) {
          // Hide non-interview sections so user focuses purely on interview recitation
          const keepSet = new Set(matchedSections);
          sections.forEach(sec => {
            if (!keepSet.has(sec)) {
              if (sec.heading) sec.heading.classList.add('rm-hidden');
              sec.nodes.forEach(n => n.classList.add('rm-hidden'));
            } else if (sec.heading && interviewSecRe.test(sec.heading.dataset.rawTitle || sec.heading.textContent)) {
              // Inside an interview section, if there are no <details> yet, convert H3/H4 sub-blocks into cards
              const hasDetails = sec.nodes.some(n => n.tagName === 'DETAILS' || n.querySelector?.('details'));
              if (!hasDetails && sec.nodes.length) {
                const subGroups = [];
                let cur = null;
                for (const n of sec.nodes) {
                  if (/^H[34]$/.test(n.tagName)) {
                    if (cur) subGroups.push(cur);
                    cur = { q: n, body: [] };
                  } else if (cur) {
                    cur.body.push(n);
                  }
                }
                if (cur) subGroups.push(cur);
                if (subGroups.length) {
                  subGroups.forEach(g => {
                    const det = document.createElement('details');
                    det.className = 'doc-recite-card';
                    const sum = document.createElement('summary');
                    sum.textContent = g.q.textContent.trim();
                    g.q.replaceWith(det);
                    det.append(sum, g.q, ...g.body);
                    cardCount++;
                  });
                } else {
                  const det = document.createElement('details');
                  det.className = 'doc-recite-card';
                  const sum = document.createElement('summary');
                  sum.textContent = (sec.heading.dataset.rawTitle || sec.heading.textContent) + '（点击展开答案）';
                  sec.nodes[0].before(det);
                  det.append(sum, ...sec.nodes);
                  cardCount++;
                }
              }
            }
          });
        } else {
          // Fallback: turn every H2 section into a self-test recitation card
          sections.forEach(sec => {
            if (!sec.heading || !sec.nodes.length) return;
            const det = document.createElement('details');
            det.className = 'doc-recite-card';
            const sum = document.createElement('summary');
            sum.textContent = '❓ ' + (sec.heading.dataset.rawTitle || sec.heading.textContent) + '（点击展开检验记忆）';
            sec.heading.replaceWith(det);
            det.append(sum, sec.heading, ...sec.nodes);
            cardCount++;
          });
        }
      }

      rebuildToc(doc);
      applyAnnotationMarks(doc);
    }

    // ---- In-document Search (Reading Mode) ----
    let findHits = [], findIndex = -1;
    function clearFindHighlights(article) {
      if (!article) return;
      article.querySelectorAll('mark.doc-find-hit').forEach(mark => {
        const parent = mark.parentNode;
        if (!parent) return;
        parent.replaceChild(document.createTextNode(mark.textContent), mark);
        parent.normalize();
      });
      findHits = [];
      findIndex = -1;
    }
    function runDocFind(query) {
      const article = $('#kb-md-article');
      const countEl = $('.doc-find-count');
      if (!article) return;
      clearFindHighlights(article);
      const q = String(query || '').trim();
      if (!q) { if (countEl) countEl.textContent = ''; return; }
      const lowerQ = q.toLowerCase();
      const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p || p.closest('.doc-mode-banner,.code-copy-btn,.doc-h-fold,.katex,svg,script,style,.doc-dup-h1')) return NodeFilter.FILTER_REJECT;
          return node.nodeValue.toLowerCase().includes(lowerQ) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const textNode of nodes) {
        const val = textNode.nodeValue;
        const lower = val.toLowerCase();
        const frag = document.createDocumentFragment();
        let pos = 0, idx;
        while ((idx = lower.indexOf(lowerQ, pos)) >= 0) {
          if (idx > pos) frag.append(document.createTextNode(val.slice(pos, idx)));
          const mark = document.createElement('mark');
          mark.className = 'doc-find-hit';
          mark.textContent = val.slice(idx, idx + q.length);
          frag.append(mark);
          findHits.push(mark);
          pos = idx + q.length;
        }
        if (pos < val.length) frag.append(document.createTextNode(val.slice(pos)));
        textNode.replaceWith(frag);
      }
      if (findHits.length) {
        findIndex = 0;
        focusFindHit(0);
      } else if (countEl) {
        countEl.textContent = '0 / 0';
      }
    }
    function focusFindHit(idx) {
      if (!findHits.length) return;
      findHits.forEach(m => m.classList.remove('current'));
      findIndex = (idx + findHits.length) % findHits.length;
      const cur = findHits[findIndex];
      // Expand any collapsed details containing the match
      let det = cur.closest('details');
      while (det) { det.open = true; det = det.parentElement?.closest('details'); }
      cur.classList.add('current');
      cur.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const countEl = $('.doc-find-count');
      if (countEl) countEl.textContent = `${findIndex + 1} / ${findHits.length}`;
    }
    function toggleFindBar(force) {
      const bar = $('#doc-findbar');
      if (!bar || active?.mode) return;
      const showBar = force === undefined ? bar.hidden : !!force;
      bar.hidden = !showBar;
      if (showBar) {
        const inp = bar.querySelector('input');
        inp?.focus();
        inp?.select();
      } else {
        clearFindHighlights($('#kb-md-article'));
        const countEl = $('.doc-find-count');
        if (countEl) countEl.textContent = '';
      }
    }

    // ---- Text Selection Annotations (划词批注) ----
    let selPop = null;
    function clearSelectionPop() {
      if (selPop) { selPop.remove(); selPop = null; }
    }
    function nearestHeadingForNode(node) {
      let el = node?.nodeType === 1 ? node : node?.parentElement;
      const article = $('#kb-md-article');
      if (!article || !el) return '';
      while (el && el.parentElement !== article) el = el.parentElement;
      while (el) {
        if (/^H[1-6]$/.test(el.tagName)) return (el.dataset.rawTitle || el.textContent).trim();
        el = el.previousElementSibling;
      }
      return '';
    }
    function applyAnnotationMarks(doc) {
      const article = $('#kb-md-article');
      if (!article || !doc?.path) return;
      // Clear existing marks
      article.querySelectorAll('mark.doc-ann-mark').forEach(m => {
        const p = m.parentNode;
        if (!p) return;
        p.replaceChild(document.createTextNode(m.textContent), m);
        p.normalize();
      });
      const list = StudyAnnotations.list(doc.path);
      const badge = $('[data-doc=annotations]');
      if (badge) badge.innerHTML = list.length ? `批注 <span class="doc-badge">${list.length}</span>` : '批注';
      for (const ann of list) {
        if (!ann.quote || ann.quote.length < 2) continue;
        const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (!node.nodeValue || node.parentElement?.closest('mark.doc-ann-mark,.doc-mode-banner,.code-copy-btn,.katex,svg,script,style')) {
              return NodeFilter.FILTER_REJECT;
            }
            return node.nodeValue.includes(ann.quote) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
          }
        });
        if (walker.nextNode()) {
          const tn = walker.currentNode;
          const idx = tn.nodeValue.indexOf(ann.quote);
          if (idx >= 0) {
            const before = tn.nodeValue.slice(0, idx);
            const after = tn.nodeValue.slice(idx + ann.quote.length);
            const frag = document.createDocumentFragment();
            if (before) frag.append(document.createTextNode(before));
            const mark = document.createElement('mark');
            mark.className = 'doc-ann-mark';
            mark.dataset.annId = ann.id;
            mark.dataset.color = ann.color || 'yellow';
            mark.title = ann.note ? `批注：${ann.note}` : '已高亮（点击查看批注）';
            mark.textContent = ann.quote;
            frag.append(mark);
            if (after) frag.append(document.createTextNode(after));
            tn.replaceWith(frag);
          }
        }
      }
      renderAnnotationsDrawer(doc);
    }
    function renderAnnotationsDrawer(doc) {
      const drawer = $('#doc-ann-drawer');
      if (!drawer || !doc) return;
      const list = StudyAnnotations.list(doc.path);
      drawer.innerHTML =
        `<div class="doc-drawer-head"><strong>本文批注 (${list.length})</strong><button type="button" data-doc="ann-close" aria-label="关闭批注面板">×</button></div>` +
        `<div class="doc-ann-list">${list.length ? list.map(a => `
          <div class="doc-ann-item" data-ann-card="${esc(a.id)}" data-color="${esc(a.color || 'yellow')}">
            <div class="doc-ann-quote" data-ann-jump="${esc(a.id)}">“${esc(a.quote)}”</div>
            ${a.note ? `<div class="doc-ann-note">${esc(a.note)}</div>` : ''}
            <div class="doc-ann-meta">
              <span>${a.heading ? esc(a.heading) + ' · ' : ''}${new Date(a.created_at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
              <button type="button" class="doc-ann-del" data-ann-del="${esc(a.id)}">删除</button>
            </div>
          </div>`).join('') : '<p class="doc-toc-empty">选中正文任意文字即可添加划词批注，数据自动持久化到本机。</p>'}</div>`;
    }
    function openAnnotationComposer(doc, quote, heading, rect) {
      clearSelectionPop();
      selPop = document.createElement('div');
      selPop.className = 'doc-ann-composer';
      selPop.innerHTML = `
        <div class="doc-ann-comp-quote">“${esc(quote.slice(0, 120))}${quote.length > 120 ? '…' : ''}”</div>
        <textarea rows="3" placeholder="写下你的理解、易错点或面试记忆线索（可留空仅高亮）"></textarea>
        <div class="doc-ann-comp-bar">
          <div class="doc-ann-colors">
            <button type="button" data-c="yellow" class="active" title="暖黄高亮"></button>
            <button type="button" data-c="green" title="青绿高亮"></button>
            <button type="button" data-c="blue" title="浅蓝高亮"></button>
          </div>
          <div class="doc-ann-comp-btns">
            <button type="button" class="doc-ann-cancel">取消</button>
            <button type="button" class="doc-ann-save">保存批注</button>
          </div>
        </div>`;
      document.body.append(selPop);
      const pw = Math.min(340, innerWidth - 16);
      selPop.style.width = pw + 'px';
      const left = Math.max(8, Math.min(rect.left, innerWidth - pw - 8));
      const top = Math.min(innerHeight - 210, Math.max(70, rect.bottom + 8));
      selPop.style.left = left + 'px';
      selPop.style.top = top + 'px';
      let color = 'yellow';
      selPop.querySelectorAll('[data-c]').forEach(b => {
        b.onclick = () => {
          color = b.dataset.c;
          selPop.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('active', x === b));
        };
      });
      selPop.querySelector('.doc-ann-cancel').onclick = clearSelectionPop;
      selPop.querySelector('.doc-ann-save').onclick = () => {
        const note = selPop.querySelector('textarea').value.trim();
        StudyAnnotations.add({ path: doc.path, title: doc.label || doc.path, quote, note, color, heading });
        clearSelectionPop();
        window.getSelection?.()?.removeAllRanges();
        applyAnnotationMarks(doc);
        toast('批注已保存');
      };
      selPop.querySelector('textarea').focus();
    }

    // ---- Version History (per document, stored via StudyFiles) ----
    async function recordHistory(doc, markdownText) {
      try {
        const key = 'history:' + doc.path;
        const list = (await StudyFiles.file(key)) || [];
        const arr = Array.isArray(list) ? list : [];
        if (arr[0]?.markdown === markdownText) return;
        arr.unshift({ time: Date.now(), markdown: markdownText, chars: markdownText.replace(/\s/g, '').length });
        await StudyFiles.file(key, arr.slice(0, 15));
      } catch {}
    }
    async function openHistoryDrawer(doc) {
      const drawer = $('#doc-ann-drawer');
      if (!drawer) return;
      drawer.hidden = false;
      drawer.innerHTML = '<div class="doc-drawer-head"><strong>历史版本</strong><button type="button" data-doc="ann-close" aria-label="关闭">×</button></div><p class="doc-toc-empty">加载中…</p>';
      let list = [];
      try { list = (await StudyFiles.file('history:' + doc.path)) || []; } catch {}
      drawer.innerHTML =
        `<div class="doc-drawer-head"><strong>历史版本 (${list.length})</strong><button type="button" data-doc="ann-close" aria-label="关闭">×</button></div>` +
        `<div class="doc-ann-list">${list.length ? list.map((v, i) => `
          <div class="doc-ann-item">
            <div class="doc-ann-meta"><span>${new Date(v.time).toLocaleString('zh-CN')} · ${v.chars || 0} 字</span>
            <button type="button" class="doc-hist-restore" data-hist-idx="${i}">恢复此版</button></div>
            <div class="doc-ann-quote">${esc((v.markdown || '').slice(0, 140))}…</div>
          </div>`).join('') : '<p class="doc-toc-empty">暂无历史保存记录。每次编辑保存后会自动生成版本快照。</p>'}</div>`;
      drawer.querySelectorAll('[data-hist-idx]').forEach(btn => {
        btn.onclick = async () => {
          const snap = list[Number(btn.dataset.histIdx)];
          if (!snap || !confirm('恢复此历史版本并覆盖当前正文？')) return;
          try {
            const updated = await saveNoteContent(doc.path, snap.markdown, doc.original);
            doc.note = updated;
            doc.original = snap.markdown;
            changed = true;
            if (doc.editor) destroy(doc);
            draw();
            toast('已恢复所选历史版本');
          } catch (err) { toast(err?.message || '恢复失败'); }
        };
      });
    }

    function draw(mode = '') {
      const doc = active;
      const { note: n, node, path } = doc;
      doc.mode = mode;
      doc.modified = false;
      doc.headings = [];
      doc.original = n.raw_markdown ?? n.markdown ?? '';
      const section = state.data.sections.find(s => s.id === n.section);
      const siblings = section?.notes || [];
      const index = siblings.findIndex(item => item.rel_path === path);
      doc.prev = siblings[index - 1];
      doc.next = index >= 0 ? siblings[index + 1] : null;
      const heading = doc.original.match(/^#\s+(.+?)\s*$/m)?.[1]?.replace(/\*\*|`/g, '');
      const label = heading || node?.title || app.title(n.title) || n.title;
      doc.label = label;
      const statusVal = app.status(doc);
      const reset = n.is_edited && state.mode === 'cloud' && !n.is_custom;
      const rm = doc.readMode || 'full';
      const annCount = StudyAnnotations.list(path).length;
      const planNext = doc.planNext;
      const saveLabel = mode
        ? (state.mode === 'local' ? '已自动保存到本机' : '已自动保存到本浏览器')
        : '只读精读模式';
      document.title = label + ' · AI 求职学伴';
      root.dataset.readMode = mode ? 'edit' : rm;
      root.innerHTML = `<header class="feishu-doc-header">
        ${button('back', '← 返回', '返回上一页')}
        <div class="doc-name">
          <div class="doc-crumb"><small>${esc(section?.short || n.section || '知识库')}</small><strong title="${esc(label)}">${esc(label)}</strong></div>
          <span class="doc-save-pill pm-status" role="status">${saveLabel}</span>
        </div>
        <div class="doc-mode-seg" role="group" aria-label="文档模式切换">
          <button type="button" data-rmode="edit" class="${mode ? 'active' : ''}" aria-pressed="${!!mode}" title="飞书式在线直编：选中即加粗/标黄、直接粘贴图片、自动保存" data-tip="飞书直编：自动保存">飞书编辑</button>
          <button type="button" data-rmode="fast" class="${!mode && rm === 'fast' ? 'active' : ''}" aria-pressed="${!mode && rm === 'fast'}" title="聚焦核心定义、大白话、面试怎么答与对比表，折叠长代码" data-tip="快速理解：核心结论">快速理解</button>
          <button type="button" data-rmode="recite" class="${!mode && rm === 'recite' ? 'active' : ''}" aria-pressed="${!mode && rm === 'recite'}" title="聚焦面试怎么答与高频追问卡片，支持一键展开/收起" data-tip="面试背诵：高频追问">面试背诵</button>
        </div>
        <div class="doc-controls">
          <select class="doc-status-select" data-status="${esc(statusVal)}" aria-label="学习状态" title="切换当前文档学习状态" data-tip="切换学习状态">${Object.entries(statuses).map(([k, v]) => `<option value="${k}" ${statusVal === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
          ${mode
            ? `<button type="button" data-doc="toggle-tools" class="${showTools ? 'is-active' : ''}" aria-pressed="${showTools}" title="展开或收起顶部完整格式工具栏（平时选中文字即弹出悬浮条）" data-tip="展开/收起格式栏">格式栏</button>`
            : ''
          }
          ${button('find', '搜索', '文内搜索 (⌘F)')}
          <button type="button" data-doc="toc" aria-expanded="false" aria-controls="doc-toc" title="展开或收起右侧悬浮目录" aria-label="文档目录" data-tip="右侧悬浮目录">目录</button>
          ${button('width', '宽屏', '切换标准宽度与宽屏模式')}
          <details><summary title="更多文档操作" aria-label="更多文档操作" data-tip="更多操作">更多</summary><div>${button('copy-md', '复制 MD', '一键复制完整 Markdown 源码')}${mode ? button('import-md', '导入 MD', '导入本地 .md 文件到当前文档') : ''}${button('export-md', '导出 MD', '下载当前文档为 .md 文件')}${button('annotations', annCount ? `本文批注 (${annCount})` : '本文批注', '查看与管理本文划词批注')}${button('history', '历史版本', '查看与恢复本机历史版本')}${button('map', '转导图', '以思维导图形式查看本文')}${button('random', '随机阅读', '随机打开一篇知识点笔记')}${reset ? button('reset', '恢复原版', '清除本机修改并恢复原版文档') : ''}</div></details>
        </div></header>
        ${mode ? `<div class="pm-tools" role="toolbar" aria-label="文档编辑工具"${showTools ? '' : ' hidden'}></div>` : ''}
        <div id="doc-findbar" class="doc-findbar" hidden>
          <input type="search" placeholder="文内搜索关键词…" aria-label="文内搜索">
          <span class="doc-find-count"></span>
          <button type="button" data-find="prev" title="上一处 (Shift+Enter)">↑</button>
          <button type="button" data-find="next" title="下一处 (Enter)">↓</button>
          <button type="button" data-find="close" title="关闭 (Esc)">×</button>
        </div>
        <aside id="doc-toc" aria-label="文档目录" hidden></aside>
        <aside id="doc-ann-drawer" class="doc-ann-drawer" aria-label="批注与历史面板" hidden></aside>
        <div class="doc-paper">
          ${mode ? '<div id="pm-host"></div>' : `<article id="kb-md-article" class="md-body" title="">${markdown(n.markdown)}</article>`}
          <div id="doc-related"></div>
          <footer>
            <div class="doc-foot-left">${doc.prev ? button('prev', '← 上一篇', '阅读上一篇笔记') : button('back', '← 返回', '返回上一页')}</div>
            <div class="doc-foot-right">
              ${planNext ? button('plan-next', `计划下一知识点：${esc(planNext.title.slice(0, 18))}${planNext.title.length > 18 ? '…' : ''} →`, `一键进入30天计划下一知识点（Day ${planNext.day}）`, 'class="doc-plan-next-btn"') : ''}
              ${button('done', doc.next ? '标记已学，下一篇 →' : '标记已学并返回', '标记为已理解并继续')}
            </div>
          </footer>
        </div>`;
      width();
      const relEl = $('#doc-related');
      if (node && relEl) app.related(relEl, node);
      const relProjects = findRelatedProjects(doc);
      if (relProjects.length && relEl) {
        const sec = document.createElement('section');
        sec.className = 'knowledge-actions card doc-rel-projects';
        sec.innerHTML = `<h3>关联实战项目任务</h3><div class="doc-rel-proj-list">${relProjects.map(p =>
          `<button type="button" class="ghost-btn doc-proj-btn" data-open-project="${esc(p.id)}" title="前往项目实战视图">${esc(p.title || p.name || p.id)} →</button>`
        ).join('')}</div>`;
        relEl.append(sec);
      }
      const article = $('#kb-md-article');
      if (!mode && article) {
        StudyRender.typeset(article);
        enhance(root, article, null, null, label);
        hideDuplicateH1(article, label);
        bindSectionFolding(article);
        if (rm !== 'full') applyReadMode(doc, rm);
        else {
          rebuildToc(doc);
          applyAnnotationMarks(doc);
        }
        // Auto-open right floating TOC on wide desktop if >= 2 headings and not explicitly collapsed
        let userCollapsed = false;
        try { userCollapsed = localStorage.getItem(TOC_KEY) === '1'; } catch {}
        if (innerWidth >= 1240 && doc.headings.length >= 2 && !userCollapsed) {
          toggleToc(true, false);
        }
        // Bind find bar events
        const findInput = $('#doc-findbar input');
        if (findInput) {
          findInput.oninput = () => runDocFind(findInput.value);
          findInput.onkeydown = e => {
            if (e.key === 'Enter') { e.preventDefault(); focusFindHit(findIndex + (e.shiftKey ? -1 : 1)); }
            else if (e.key === 'Escape') { e.preventDefault(); toggleFindBar(false); }
          };
        }
        highlight();
      }
      $('header select').onchange = async e => {
        const select = e.target;
        const nextStatus = select.value;
        select.disabled = true;
        select.dataset.status = nextStatus;
        try { await app.setStatus(doc, nextStatus); changed = true; }
        catch { const prev = app.status(doc); select.value = prev; select.dataset.status = prev; toast('学习状态保存失败'); }
        finally { select.disabled = false; }
      };
    }

    const draftKey = doc => 'draft:' + state.mode + ':' + doc.path;
    function status(doc, text, error = false) {
      if (active !== doc || !doc.editor) return;
      const el = $('.pm-status');
      if (!el) return;
      el.textContent = text + ' · ' + doc.editor.count() + ' 字';
      el.classList.toggle('error', error);
    }
    function destroy(doc) {
      if (!doc) return;
      clearTimeout(doc.timer);
      clearTimeout(doc.checkpoint);
      if (doc.editor) {
        if (doc.modified) checkpoint(doc);
        doc.editor.destroy();
        doc.editor = null;
      }
    }
    function checkpoint(doc) {
      if (!doc.editor || !doc.modified) return;
      try {
        const draft = { base: doc.original, json: doc.editor.json(), time: Date.now() };
        const key = draftKey(doc);
        try { sessionStorage.setItem(key, JSON.stringify(draft)); } catch {}
        return StudyFiles.file(key, draft).catch(() => status(doc, '草稿存储失败', true));
      } catch { status(doc, '草稿存储失败', true); }
    }
    async function clearDraft(doc) {
      try { sessionStorage.removeItem(draftKey(doc)); } catch {}
      await StudyFiles.file(draftKey(doc), null);
    }
    async function begin(doc, draft) {
      if (doc.editor || doc.loading) return;
      doc.loading = true;
      clearSelectionPop();
      try {
        await StudyFiles.load();
        if (active !== doc) return;
        const y = scrollY;
        doc.beforeEdit = y;
        draw('visual');
        doc.rev = 0;
        const directory = doc.path.split('/').slice(0, -1).map(encodeURIComponent).join('/');
        const allNotes = (state.data?.sections || []).flatMap(s => (s.notes || []).map(x => ({
          title: app.title ? app.title(x.title) : x.title,
          path: x.rel_path,
          section: s.short || s.id
        })));
        const change = () => {
          if (!doc.editor || doc.editor.composing()) return;
          doc.rev++;
          doc.modified = true;
          status(doc, '正在自动保存…');
          clearTimeout(doc.timer);
          clearTimeout(doc.checkpoint);
          doc.checkpoint = setTimeout(() => checkpoint(doc), 140);
          doc.timer = setTimeout(() => save(doc), 800);
          clearTimeout(doc.tocTimer);
          doc.tocTimer = setTimeout(() => { if (active === doc && doc.editor) rebuildToc(doc); }, 500);
        };
        doc.editor = StudyEditor.mount($('#pm-host'), $('.pm-tools'), {
          source: doc.original,
          draft: draft?.json,
          onChange: change,
          onSave: () => save(doc),
          onExportMd: mdText => downloadMarkdown(doc.path, mdText),
          notes: allNotes,
          currentPath: doc.path,
          toast,
          resolveImage: src => state.mode === 'local' && !/^(https?:|data:|\/|\.\/kb-assets\/)/i.test(src) ? './kb-assets/' + directory + '/' + src : src
        });
        rebuildToc(doc);
        let userCollapsed = false;
        try { userCollapsed = localStorage.getItem(TOC_KEY) === '1'; } catch {}
        if (innerWidth >= 1240 && doc.headings.length >= 2 && !userCollapsed) {
          toggleToc(true, false);
        }
        window.scrollTo(0, y);
        status(doc, draft ? '已恢复草稿，自动保存就绪' : (state.mode === 'local' ? '已自动保存到本机' : '已自动保存到本浏览器'));
        doc.pendingDraft = null;
        if (draft) { doc.modified = true; doc.rev++; status(doc, '草稿待保存'); }
      } catch (err) {
        destroy(doc);
        if (active === doc) { draw(); toast(err.message || '编辑器加载失败，原文未改动'); }
      } finally { doc.loading = false; }
    }
    async function recover(doc, edit) {
      let draft;
      try {
        draft = await StudyFiles.file(draftKey(doc));
        const quick = JSON.parse(sessionStorage.getItem(draftKey(doc)) || 'null');
        if (quick && (!draft || quick.time > draft.time)) draft = quick;
      } catch {}
      if (active !== doc) return;
      if (draft?.json) {
        const promptText = draft.base === doc.original ? '发现未保存的草稿，是否恢复编辑？' : '正文版本已变化。是否打开旧草稿核对？保存将覆盖当前版本。';
        if (confirm(promptText)) return begin(doc, draft);
        if (confirm('确定删除这份草稿？')) await clearDraft(doc);
        else { doc.pendingDraft = draft; return; }
      }
      if (edit) return begin(doc);
    }
    async function save(doc, done = false) {
      if (!doc?.editor || active !== doc) return false;
      if (doc.editor.composing()) { doc.timer = setTimeout(() => save(doc, done), 300); return false; }
      clearTimeout(doc.timer);
      if (doc.inflight) {
        if (!await doc.inflight) return false;
        return save(doc, done);
      }
      const rev = doc.rev;
      if (doc.modified) {
        const persistEdit = async () => {
          try {
            await checkpoint(doc);
            const text = doc.editor.serialize();
            status(doc, '保存中');
            if (text !== doc.original) {
              const note = await saveNoteContent(doc.path, text, doc.original);
              await recordHistory(doc, text);
              doc.note = note; doc.original = text; changed = true;
            }
            if (doc.rev === rev) {
              doc.modified = false;
              await clearDraft(doc);
              if (doc.rev === rev) status(doc, state.mode === 'local' ? '已保存到本机' : '已保存到本浏览器');
            }
            return true;
          } catch (err) {
            const msg = err?.message || '保存失败，已保留草稿';
            status(doc, '保存失败：' + msg.slice(0, 24), true);
            toast(msg);
            return false;
          }
        };
        doc.inflight = persistEdit();
        const ok = await doc.inflight;
        doc.inflight = null;
        if (!ok) return false;
      } else status(doc, '已保存');
      if (done && doc.editor && active === doc) {
        if (doc.modified) return save(doc, true);
        const y = scrollY;
        destroy(doc); draw(); window.scrollTo(0, y); highlight();
      }
      return true;
    }
    async function resetNote() {
      const doc = active;
      if (!confirm('恢复原版将删除本设备上的个人修改，继续吗？')) return;
      saving = true;
      try { doc.note = await app.reset(doc.path); changed = true; draw(); toast('已恢复原版'); }
      catch { toast('恢复失败'); } finally { saving = false; }
    }

    // Double-click article body to enter visual editing mode
    root.addEventListener('dblclick', e => {
      const doc = active;
      if (!doc || doc.mode || saving) return;
      if (!e.target.closest('#kb-md-article')) return;
      if (e.target.closest('a,button,summary,input,textarea,img,pre,.doc-ann-mark,.doc-mode-banner,.doc-h-fold')) return;
      clearSelectionPop();
      begin(doc, doc.pendingDraft);
    });

    // Text selection -> floating annotation bubble
    root.addEventListener('mouseup', e => {
      const doc = active;
      if (!doc || doc.mode) return;
      if (!e.target.closest('#kb-md-article')) return;
      setTimeout(() => {
        if (active !== doc || doc.mode) return;
        const sel = window.getSelection?.();
        const text = sel?.toString().trim() || '';
        if (text.length < 2 || !sel.rangeCount) { clearSelectionPop(); return; }
        const range = sel.getRangeAt(0);
        const article = $('#kb-md-article');
        if (!article || !article.contains(range.commonAncestorContainer)) return;
        const rect = range.getBoundingClientRect();
        if (!rect.width && !rect.height) return;
        clearSelectionPop();
        selPop = document.createElement('div');
        selPop.className = 'doc-sel-pop';
        selPop.innerHTML = '<button type="button" data-sel="annotate">📝 批注</button><button type="button" data-sel="copy">📋 复制</button>';
        document.body.append(selPop);
        const left = Math.max(8, Math.min(rect.left + rect.width / 2 - 72, innerWidth - 160));
        const top = Math.max(68, rect.top - 42);
        selPop.style.left = left + 'px';
        selPop.style.top = top + 'px';
        const heading = nearestHeadingForNode(range.startContainer);
        selPop.onmousedown = ev => ev.preventDefault();
        selPop.onclick = ev => {
          const act = ev.target.closest('button')?.dataset.sel;
          if (act === 'copy') {
            copyMarkdownText(text).then(ok => toast(ok ? '已复制选中文本' : '复制失败'));
            clearSelectionPop();
          } else if (act === 'annotate') {
            openAnnotationComposer(doc, text, heading, rect);
          }
        };
      }, 10);
    });

    document.addEventListener('pointerdown', e => {
      if (selPop && !selPop.contains(e.target)) clearSelectionPop();
    });

    root.addEventListener('click', async e => {
      const doc = active;
      if (!doc || saving || e.target.closest('#pm-host,.pm-tools')) return;

      // Reading/Editing mode segmented switch (header or banner)
      const rmodeBtn = e.target.closest('[data-rmode]');
      if (rmodeBtn) {
        const nextMode = rmodeBtn.dataset.rmode;
        if (nextMode === 'edit') {
          if (!doc.mode) begin(doc, doc.pendingDraft);
        } else {
          if (doc.mode && doc.editor) {
            if (doc.modified) {
              const ok = await save(doc);
              if (!ok) return;
            }
            const y = scrollY;
            doc.readMode = nextMode;
            destroy(doc);
            draw();
            window.scrollTo(0, y);
            highlight();
          } else {
            applyReadMode(doc, nextMode);
          }
        }
        return;
      }
      // Recite expand/collapse all
      const reciteBtn = e.target.closest('[data-recite]');
      if (reciteBtn && !doc.mode) {
        const expand = reciteBtn.dataset.recite === 'expand';
        $('#kb-md-article')?.querySelectorAll('details.doc-recite-card, details.qa-card').forEach(d => { d.open = expand; });
        return;
      }
      // Fast mode expand all code blocks
      const fastBtn = e.target.closest('[data-fast]');
      if (fastBtn && !doc.mode) {
        const dets = [...($('#kb-md-article')?.querySelectorAll('details.doc-code-fold') || [])];
        const anyClosed = dets.some(d => !d.open);
        dets.forEach(d => { d.open = anyClosed; });
        fastBtn.textContent = anyClosed ? '收起代码' : '展开代码';
        return;
      }
      // Find bar actions
      const findBtn = e.target.closest('[data-find]');
      if (findBtn) {
        const act = findBtn.dataset.find;
        if (act === 'close') toggleFindBar(false);
        else if (act === 'prev') focusFindHit(findIndex - 1);
        else if (act === 'next') focusFindHit(findIndex + 1);
        return;
      }
      // Annotation mark click or drawer actions
      const annMark = e.target.closest('mark.doc-ann-mark');
      if (annMark) {
        const drawer = $('#doc-ann-drawer');
        if (drawer) {
          renderAnnotationsDrawer(doc);
          drawer.hidden = false;
          const card = drawer.querySelector(`[data-ann-card="${CSS.escape(annMark.dataset.annId)}"]`);
          if (card) { card.scrollIntoView({ block: 'nearest' }); flashElement(card); }
        }
        return;
      }
      const annDel = e.target.closest('[data-ann-del]');
      if (annDel) {
        StudyAnnotations.remove(annDel.dataset.annDel);
        applyAnnotationMarks(doc);
        toast('已删除批注');
        return;
      }
      const annJump = e.target.closest('[data-ann-jump]');
      if (annJump) {
        const mark = $(`mark.doc-ann-mark[data-ann-id="${CSS.escape(annJump.dataset.annJump)}"]`);
        if (mark) {
          mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
          flashElement(mark);
        }
        return;
      }
      // Related project jump
      const projBtn = e.target.closest('[data-open-project]');
      if (projBtn) {
        const pid = projBtn.dataset.openProject;
        exitToView();
        if (typeof app.openProject === 'function') app.openProject(pid);
        else document.querySelector('[data-view="projects"]')?.click();
        return;
      }

      const target = e.target.closest('button');
      if (!e.target.closest('details')) $('header details')?.removeAttribute('open');
      if (!e.target.closest('#doc-toc,[data-doc=toc]') && innerWidth < 1240) toggleToc(false);
      if (e.target.closest('article a') && !doc.mode) {
        const href = e.target.closest('a').getAttribute('href') || '';
        if (href.startsWith('#') && !href.startsWith(prefix)) {
          e.preventDefault();
          try { jump(decodeURIComponent(href.slice(1)), true); } catch {}
        } else if (/^[^:?#]+\.md(?:#.*)?$/i.test(href)) {
          e.preventDefault();
          try {
            const [part, anchor] = href.split('#');
            const url = new URL(part, 'https://notes.invalid/' + doc.path);
            const path = decodeURIComponent(url.pathname.slice(1));
            if (url.hostname === 'notes.invalid') open(path, true, decodeURIComponent(anchor || ''));
          } catch { toast('文档链接无效'); }
        }
      }
      if (!target || target.closest('article')) return;
      if (target.dataset.index !== undefined) {
        const h = doc.headings[+target.dataset.index];
        if (h) {
          h.scrollIntoView({ behavior: 'smooth', block: 'start' });
          flashElement(h);
        }
        if (innerWidth < 1240) toggleToc(false);
        highlight();
        return;
      }
      const action = target.dataset.doc;
      if (!action) return;
      $('header details')?.removeAttribute('open');
      switch (action) {
        case 'back': return back();
        case 'retry': return show(doc.hash);
        case 'width':
          wide = !wide;
          width();
          try { localStorage.setItem('study-doc-wide', wide ? '1' : '0'); } catch {}
          break;
        case 'toc': return toggleToc(undefined, true);
        case 'toc-close': return toggleToc(false, true);
        case 'toggle-tools': {
          showTools = !showTools;
          try { localStorage.setItem('study-doc-toolbar', showTools ? '1' : '0'); } catch {}
          const bar = $('.pm-tools');
          if (bar) bar.hidden = !showTools;
          target.classList.toggle('is-active', showTools);
          target.setAttribute('aria-pressed', String(showTools));
          return;
        }
        case 'find':
          if (doc.mode && doc.editor) return doc.editor.openFind?.();
          return toggleFindBar();
        case 'import-md':
          if (doc.mode && doc.editor) return doc.editor.importMd?.();
          return;
        case 'annotations': {
          const drawer = $('#doc-ann-drawer');
          if (!drawer) return;
          if (!drawer.hidden) { drawer.hidden = true; return; }
          renderAnnotationsDrawer(doc);
          drawer.hidden = false;
          return;
        }
        case 'ann-close': {
          const drawer = $('#doc-ann-drawer');
          if (drawer) drawer.hidden = true;
          return;
        }
        case 'history': return openHistoryDrawer(doc);
        case 'map': return app.map(doc.path);
        case 'random': return app.random();
        case 'prev': return open(doc.prev.rel_path);
        case 'plan-next':
          if (doc.planNext) {
            return open(doc.planNext.path, true, { anchor: doc.planNext.anchor, knowledge_id: doc.planNext.kid });
          }
          break;
        case 'done':
          target.disabled = true;
          try {
            if (statuses[app.status(doc)].rank < 2) await app.setStatus(doc, 'understood');
            changed = true;
            if (active === doc) doc.next ? open(doc.next.rel_path) : back();
          } catch { target.disabled = false; toast('学习状态保存失败'); }
          break;
        case 'edit': return begin(doc, doc.pendingDraft);
        case 'copy-md':
          if (doc.mode && doc.editor) return doc.editor.copyMd?.();
          return copyMarkdownText(doc.original || '').then(ok => toast(ok ? '已复制完整 Markdown 源码' : '复制失败，请检查浏览器剪贴板权限'));
        case 'export-md':
          if (doc.mode && doc.editor) return doc.editor.exportMd?.();
          return toast(downloadMarkdown(doc.path, doc.original || '') ? '已导出 Markdown 文件' : '导出失败');
        case 'finish': return save(doc, true);
        case 'save': return save(doc);
        case 'reset': return resetNote();
      }
    });

    root.addEventListener('mousedown', e => {
      if (!active?.mode || !active.editor) return;
      if (e.target.closest('header,.pm-tools,#doc-toc,#doc-related,footer,#doc-ann-drawer')) return;
      active.editor.ensureBottomLine?.(e);
    });

    // Global Cmd+V image paste into active Feishu live editor even if editor wasn't focused yet
    document.addEventListener('paste', e => {
      if (!active?.mode || !active.editor) return;
      const t = e.target;
      if (t && (t.closest?.('.ProseMirror') || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const data = e.clipboardData;
      if (!data) return;
      let file = Array.from(data.files || []).find(f => f.type.startsWith('image/'));
      if (!file && data.items) {
        const it = Array.from(data.items).find(x => x.kind === 'file' && x.type.startsWith('image/'));
        if (it) file = it.getAsFile();
      }
      if (file) {
        e.preventDefault();
        active.editor.focus();
        active.editor.pasteImage?.(file);
      }
    });

    window.addEventListener('keydown', e => {
      if (!active || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        if ($('#doc-findbar') && !$('#doc-findbar').hidden) toggleFindBar(false);
        if ($('#doc-ann-drawer') && !$('#doc-ann-drawer').hidden) $('#doc-ann-drawer').hidden = true;
        if (innerWidth < 1240) toggleToc(false);
        $('header details')?.removeAttribute('open');
        clearSelectionPop();
      }
      if (!e.defaultPrevented && !active.mode && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFindBar(true);
      }
      if (!e.defaultPrevented && active.mode && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!saving) save(active);
      }
    });

    window.addEventListener('scroll', () => {
      if (!active || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; remember(); highlight(); });
    }, { passive: true });
    window.addEventListener('pagehide', () => { persist(); if (active) checkpoint(active); });
    window.addEventListener('beforeunload', e => {
      persist();
      if (active) checkpoint(active);
      if (saving || dirty()) { e.preventDefault(); e.returnValue = ''; }
    });
    window.addEventListener('popstate', navigate);
    window.addEventListener('hashchange', () => { if (active?.hash !== location.hash && location.hash.startsWith(prefix)) navigate(); });
    return { open, exitToView, start: navigate, markChanged: () => changed = true };
  };
})();
