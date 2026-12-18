(() => {
  'use strict';
  const META_KEY = 'ai-study-hub-plan30-meta-v1';
  const pad = n => String(n).padStart(2, '0');
  const clone = x => JSON.parse(JSON.stringify(x));
  const modules = p => [...new Set(p.days.flatMap(d => d.tasks.map(t => t.module)))];
  const itemText = (p, i) => i.label || p.concepts[i.knowledge_id]?.title || i.knowledge_id;

  const CORE_P0_MODULES = new Set([
    'Python', '计算机网络', '操作系统', 'MySQL', 'Redis',
    'LLM', 'RAG', 'Agent', 'MCP', 'LangGraph', 'FastAPI', '系统设计'
  ]);
  const PRIORITY_META = {
    P0: { label: 'P0 必会', short: 'P0', cls: 'p-pri-p0', title: 'P0 必会：高频核心必考点' },
    P1: { label: 'P1 理解', short: 'P1', cls: 'p-pri-p1', title: 'P1 理解：重要工程与原理知识' },
    P2: { label: 'P2 了解', short: 'P2', cls: 'p-pri-p2', title: 'P2 了解：拓展与进阶视野' }
  };

  function readMeta() {
    try { return JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch { return {}; }
  }
  function writeMeta(m) {
    try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch {}
  }

  function validate(plan, changes = {}) {
    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw Error('安排格式无效');
    for (const [key, value] of Object.entries(changes)) {
      const day = plan.days[Number(key) - 1];
      if (!day || Object.keys(value || {}).length !== 2 || String(day.day) !== key || !Array.isArray(value?.tasks) || !Array.isArray(value.done)) throw Error('学习日无效');
      const ids = new Set();
      for (const t of value.tasks) {
        if (Object.keys(t).length !== 3 || typeof t.id !== 'string' || ids.has(t.id) || !(day.tasks.some(b => b.id === t.id) || new RegExp('^u' + key + '-[a-z0-9-]+$').test(t.id))
          || !modules(plan).includes(t.module) || !Array.isArray(t.items) || !t.items.length) throw Error('任务无效');
        ids.add(t.id);
        for (const item of t.items) {
          const c = plan.concepts[item.knowledge_id];
          const aliases = Array.isArray(c?.aliases) ? c.aliases : [];
          if (typeof item.knowledge_id !== 'string' || !c?.doc_id || c.module !== t.module || (item.label !== undefined && !aliases.includes(item.label))) throw Error('知识点引用无效');
        }
      }
      if (value.done.some(id => !ids.has(id)) || new Set(value.done).size !== value.done.length) throw Error('完成记录无效');
    }
  }

  function days(data) {
    return data.plan30.days.map(d => ({ ...d, done: [], ...data.progress.plan30_v1?.[d.day] }));
  }

  function stats(data) {
    const all = days(data);
    const done = all.reduce((s, d) => s + d.done.length, 0);
    const total = all.reduce((s, d) => s + d.tasks.length, 0);
    return { done, total, current: all.find(d => d.done.length < d.tasks.length)?.day };
  }

  function kpStats(data, metaOverride) {
    const all = days(data);
    const kpTotal = all.reduce((s, d) => s + d.tasks.reduce((a, t) => a + t.items.length, 0), 0);
    const meta = metaOverride || readMeta();
    const kpDoneMap = meta.kpDone || {};
    let kpDone = 0;
    for (const d of all) {
      for (const t of d.tasks) {
        const modDone = d.done.includes(t.id);
        for (const i of t.items) {
          if (modDone || kpDoneMap[`${d.day}:${t.id}:${i.knowledge_id}`]) kpDone++;
        }
      }
    }
    return { kpDone, kpTotal };
  }

  function timeBreakdown(totalMins) {
    const m = Math.max(30, Number(totalMins) || 180);
    if (m === 180) return [
      { label: '复习', mins: 20 },
      { label: '核心', mins: 80 },
      { label: '实践', mins: 50 },
      { label: '面试', mins: 20 },
      { label: '总结', mins: 10 }
    ];
    const weights = [
      { label: '复习', w: 20 },
      { label: '核心', w: 80 },
      { label: '实践', w: 50 },
      { label: '面试', w: 20 },
      { label: '总结', w: 10 }
    ];
    const parts = weights.map(x => ({ label: x.label, mins: Math.max(5, Math.round(m * x.w / 180)) }));
    const diff = m - parts.reduce((s, x) => s + x.mins, 0);
    parts[1].mins = Math.max(10, parts[1].mins + diff);
    return parts;
  }

  function todayDateLabel() {
    try {
      const now = new Date();
      const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()];
      return `${now.getMonth() + 1}月${now.getDate()}日 ${week}`;
    } catch {
      return '';
    }
  }

  function create({ root, data, save, open, toast, escape: esc, toolbar, bind, archive, badge, pending, dueCount, openReview, onModeChange }) {
    const plan = data.plan30;
    const catalogNodes = (data.catalog && Array.isArray(data.catalog.knowledge)) ? data.catalog.knowledge : [];
    const catalogById = new Map();
    const catalogByPath = new Map();
    for (const n of catalogNodes) {
      if (n.id) catalogById.set(n.id, n);
      for (const lid of (n.legacy_ids || [])) if (!catalogById.has(lid)) catalogById.set(lid, n);
      if (n.note_path) catalogByPath.set(n.note_path, n);
      if (n.legacy_note && !catalogByPath.has(n.legacy_note)) catalogByPath.set(n.legacy_note, n);
    }

    const filters = { phase: '', module: '', status: '', priority: '' };
    const meta = readMeta();
    meta.kpDone ||= {};
    meta.estMins ||= {};
    meta.kpMins ||= {};
    let viewMode = meta.viewMode === 'all' ? 'all' : 'today';
    let studyMode = meta.studyMode === 'light' ? 'light' : 'standard';
    let collapseDone = !!meta.collapseDone;
    let activeDay = Number(meta.activeDay) || stats(data).current || 1;
    let paused = !!meta.paused;
    let settingsOpen = false;
    let previewKey = '';
    const expanded = new Set(Array.isArray(meta.expandedDays) && meta.expandedDays.length ? meta.expandedDays : [activeDay]);
    expanded.add(activeDay);
    let busy = false, first = true, savedScroll = Number(meta.lastScroll) || 0;

    const persistMeta = () => {
      meta.viewMode = viewMode;
      meta.studyMode = studyMode;
      meta.collapseDone = collapseDone;
      meta.activeDay = activeDay;
      meta.paused = paused;
      meta.expandedDays = [...expanded];
      writeMeta(meta);
    };

    function resolveConcept(kid, dayPhase = 1, item = null) {
      const c = plan.concepts[kid] || {};
      const doc = plan.documents[item?.doc_id || c.doc_id] || {};
      const node = catalogById.get(c.catalog_id) || catalogById.get(doc.catalog_ids?.[0]) || catalogById.get(c.doc_id) || catalogById.get(kid) || (doc.path ? catalogByPath.get(doc.path) : null) || null;
      let priority = item?.priority || c.priority || node?.priority || '';
      if (!PRIORITY_META[priority]) {
        if (dayPhase <= 2 && CORE_P0_MODULES.has(c.module)) priority = 'P0';
        else if (dayPhase <= 4) priority = CORE_P0_MODULES.has(c.module) ? 'P1' : 'P2';
        else priority = 'P2';
      }
      const defaultMins = priority === 'P0' ? 20 : priority === 'P1' ? 15 : 10;
      const estMins = Number(meta.kpMins[kid]) || Number(item?.est_mins) || Number(c.est_mins) || Number(node?.estimated_minutes) || defaultMins;
      const summary = c.summary || node?.summary || `${c.module || '核心'}模块知识点 · 对应文档 ${(doc.path || '').split('/').pop() || '知识库'}`;
      const rawPrereqs = Array.isArray(c.prerequisites) ? c.prerequisites
        : (Array.isArray(doc.prerequisites) && doc.prerequisites.length ? doc.prerequisites
          : (Array.isArray(node?.prerequisites) ? node.prerequisites : []));
      const prerequisites = rawPrereqs.map(pid => {
        const pn = catalogById.get(pid);
        const pc = plan.concepts[pid];
        const pdoc = pc ? plan.documents[pc.doc_id] : null;
        return {
          id: pid,
          title: pn?.title || pc?.title || pid,
          path: pn?.note_path || pdoc?.path || '',
          anchor: pc?.anchor || ''
        };
      });
      return {
        concept: c,
        doc,
        node,
        path: doc.path || node?.note_path || '',
        anchor: item?.anchor || c.anchor || item?.heading || c.heading || '',
        heading: item?.heading || c.heading || item?.anchor || c.anchor || c.title || '',
        priority,
        estMins,
        summary,
        prerequisites
      };
    }

    const options = (values, v) => values.map(k => `<option ${k === v ? 'selected' : ''}>${esc(k)}</option>`).join('');
    const progress = (n, total) => `<progress max="${total || 1}" value="${n}" aria-label="完成 ${n} / ${total}"></progress>`;

    function itemMatches(item, dayPhase) {
      const info = resolveConcept(item.knowledge_id, dayPhase, item);
      if (studyMode === 'light' && info.priority === 'P2') return false;
      if (filters.priority === 'P0' && info.priority !== 'P0') return false;
      if (filters.priority === 'P0P1' && info.priority === 'P2') return false;
      if (filters.priority === 'P1' && info.priority !== 'P1') return false;
      if (filters.priority === 'P2' && info.priority !== 'P2') return false;
      return true;
    }

    function taskMatches(t, d) {
      if (filters.module && filters.module !== t.module) return false;
      const isDone = d.done.includes(t.id);
      if (filters.status && isDone !== (filters.status === 'done')) return false;
      return t.items.some(i => itemMatches(i, d.phase));
    }

    async function commit(day, tasks, done) {
      if (busy) return false;
      busy = true;
      const value = { tasks, done };
      root.setAttribute('aria-busy', 'true');
      try {
        validate(plan, { [day]: value });
        await save(day, value);
        badge();
        return true;
      } catch (err) {
        toast('未保存 · ' + err.message);
        return false;
      } finally {
        busy = false;
        root.removeAttribute('aria-busy');
      }
    }

    function openConceptTarget(kid, dayNum, taskId, label) {
      const info = resolveConcept(kid, plan.days[(dayNum || activeDay) - 1]?.phase || 1);
      if (!info.path) { toast('未找到关联文档'); return; }
      const title = label || info.concept.title || kid;
      const target = {
        anchor: info.anchor || '',
        heading: info.heading || title,
        knowledge_id: kid,
        day: Number(dayNum) || activeDay,
        task_id: taskId || ''
      };
      meta.lastVisited = {
        path: info.path,
        anchor: target.anchor,
        heading: target.heading,
        knowledge_id: kid,
        title,
        day: target.day
      };
      savedScroll = window.scrollY;
      meta.lastScroll = savedScroll;
      persistMeta();
      return open(info.path, target);
    }

    async function postponeUndone(curDayNum) {
      if (curDayNum >= plan.days.length) {
        toast('已是最后一天，无法继续顺延');
        return;
      }
      const allDays = days(data);
      const curDay = allDays[curDayNum - 1];
      const nextDay = allDays[curDayNum];
      if (!curDay || !nextDay) return;

      const undoneTasks = curDay.tasks.filter(t => !curDay.done.includes(t.id));
      if (!undoneTasks.length) {
        activeDay = nextDay.day;
        expanded.add(activeDay);
        settingsOpen = false;
        persistMeta();
        toast('今日任务已全部完成，已切换至 Day ' + pad(activeDay));
        render();
        return;
      }

      const nextTasks = clone(nextDay.tasks);
      const existingTaskIds = new Set(nextTasks.map(t => t.id));
      const existingKps = new Set(nextTasks.flatMap(t => t.items.map(i => i.knowledge_id)));
      let added = 0;

      for (const t of undoneTasks) {
        const carryId = 'u' + nextDay.day + '-carry-' + t.id.replace(/[^a-z0-9-]/gi, '').toLowerCase();
        if (existingTaskIds.has(carryId)) continue;
        const missingItems = t.items.filter(i => {
          const kKey = `${curDay.day}:${t.id}:${i.knowledge_id}`;
          return !meta.kpDone[kKey] && !existingKps.has(i.knowledge_id);
        });
        if (!missingItems.length) continue;
        nextTasks.push({ id: carryId, module: t.module, items: clone(missingItems) });
        existingTaskIds.add(carryId);
        missingItems.forEach(i => existingKps.add(i.knowledge_id));
        added++;
      }

      if (added > 0) {
        const ok = await commit(nextDay.day, nextTasks, nextDay.done);
        if (!ok) return;
      }

      activeDay = nextDay.day;
      expanded.add(activeDay);
      settingsOpen = false;
      persistMeta();
      toast(added > 0
        ? `已将 ${added} 组未完成任务顺延至 Day ${pad(activeDay)}`
        : `未完成项已在 Day ${pad(activeDay)} 中（已自动去重）`);
      render();
    }

    function previewCard(d, t, item) {
      const info = resolveConcept(item.knowledge_id, d.phase, item);
      const pm = PRIORITY_META[info.priority];
      const prereqHtml = info.prerequisites.length
        ? info.prerequisites.map(p => p.path
          ? `<button type="button" class="p-pre-chip" data-open-path="${esc(p.path)}" data-open-anchor="${esc(p.anchor)}" title="打开前置知识">${esc(p.title)}</button>`
          : `<span class="p-pre-chip static">${esc(p.title)}</span>`).join('')
        : '<span class="p-pre-none">无前置依赖，可直接开始</span>';
      return `<div class="p-preview-card" role="region" aria-label="知识点预览">
        <div class="p-preview-head">
          <div class="p-preview-title">
            <span class="p-pri-badge ${pm.cls}">${pm.label}</span>
            <strong>${esc(itemText(plan, item))}</strong>
            <span class="p-preview-mod">${esc(t.module)} · 约 ${info.estMins}m</span>
          </div>
          <div class="p-preview-actions">
            <button type="button" class="primary-btn p-preview-go" data-kp="${esc(item.knowledge_id)}" data-kp-day="${d.day}" data-kp-task="${esc(t.id)}">进入学习 →</button>
            <button type="button" data-act="close-preview" aria-label="关闭预览">✕</button>
          </div>
        </div>
        <p class="p-preview-summary">${esc(info.summary)}</p>
        <div class="p-preview-prereq"><span>前置知识：</span>${prereqHtml}</div>
      </div>`;
    }

    function row(t, d) {
      const checked = d.done.includes(t.id);
      const visibleItems = t.items.filter(i => itemMatches(i, d.phase));
      if (!visibleItems.length) return '';
      const rowMins = visibleItems.reduce((s, i) => s + resolveConcept(i.knowledge_id, d.phase, i).estMins, 0);
      let activePreviewItem = null;

      const chipsHtml = visibleItems.map(i => {
        const info = resolveConcept(i.knowledge_id, d.phase, i);
        const pm = PRIORITY_META[info.priority];
        const kKey = `${d.day}:${t.id}:${i.knowledge_id}`;
        const kDone = checked || !!meta.kpDone[kKey];
        if (previewKey === kKey) activePreviewItem = i;
        const tooltip = `${itemText(plan, i)}｜${pm.label} · ${info.estMins}m\n${info.summary.slice(0, 72)}`;
        return `<span class="p-kp-chip ${kDone ? 'kp-done' : ''} ${previewKey === kKey ? 'kp-previewing' : ''}">
          <input type="checkbox" class="p-kp-box" data-kp-check="${esc(kKey)}" data-kp-task="${esc(t.id)}" aria-label="完成 ${esc(itemText(plan, i))}" ${kDone ? 'checked' : ''}>
          <span class="p-pri-dot ${pm.cls}" title="${pm.title}">${pm.short}</span>
          <button type="button" class="p-kp-btn" data-kp="${esc(i.knowledge_id)}" data-kp-day="${d.day}" data-kp-task="${esc(t.id)}" title="${esc(tooltip)}">${esc(itemText(plan, i))}${info.path ? pending(info.path) : ''}</button>
          <button type="button" class="p-kp-min" data-edit-mins="${esc(i.knowledge_id)}" title="点击修改该知识点预计耗时">${info.estMins}m</button>
          <button type="button" class="p-kp-info" data-preview="${esc(kKey)}" aria-expanded="${previewKey === kKey}" title="预览知识点摘要与前置知识">ⓘ</button>
        </span>`;
      }).join('');

      return `<div class="p-row-wrap ${checked ? 'p-done' : ''}">
        <div class="p-row">
          <input type="checkbox" aria-label="Day ${pad(d.day)} ${esc(t.module)} ${esc(itemText(plan, t.items[0]))}" data-task="${esc(t.id)}" ${checked ? 'checked' : ''}>
          <div class="p-mod-col">
            <span class="p-module">${esc(t.module)}</span>
            <span class="p-mod-mins">${rowMins}m</span>
          </div>
          <div class="p-links">${chipsHtml}</div>
        </div>
        ${activePreviewItem ? previewCard(d, t, activePreviewItem) : ''}
      </div>`;
    }

    function dayView(d, forceExpand = false) {
      const matchedRows = d.tasks.filter(t => taskMatches(t, d));
      if (!matchedRows.length && (filters.status || filters.module || filters.priority || studyMode === 'light')) return '';
      const n = d.done.length, total = d.tasks.length;
      const isOpen = forceExpand || expanded.has(d.day);
      const mins = Number(meta.estMins[d.day]) || 180;
      const kpCount = d.tasks.reduce((s, t) => s + t.items.length, 0);
      const kpDone = d.tasks.reduce((s, t) => s + t.items.filter(i => d.done.includes(t.id) || meta.kpDone[`${d.day}:${t.id}:${i.knowledge_id}`]).length, 0);

      const todoRows = matchedRows.filter(t => !d.done.includes(t.id));
      const doneRows = matchedRows.filter(t => d.done.includes(t.id));
      let bodyHtml = '';
      if (isOpen) {
        if (!matchedRows.length) {
          bodyHtml = '<p class="p-empty-day">暂无任务，可在顶部「学习设置 → 编辑当前日任务」中添加</p>';
        } else {
          const showCollapsed = collapseDone && doneRows.length > 0 && filters.status !== 'done';
          bodyHtml = todoRows.map(t => row(t, d)).join('');
          if (showCollapsed) {
            bodyHtml += `<div class="p-done-fold">
              <button type="button" data-act="toggle-collapse-done">已折叠 ${doneRows.length} 组已完成任务 · 点击展开</button>
            </div>`;
          } else {
            bodyHtml += doneRows.map(t => row(t, d)).join('');
          }
        }
      }

      return `<section class="p-day" data-day="${d.day}">
        <div class="p-dayhead">
          <button type="button" data-act="fold" aria-expanded="${isOpen}" title="展开或折叠当天学习清单">
            <span class="p-arrow">›</span> Day ${pad(d.day)}
            <small>${esc(plan.phases[d.phase - 1])} · 计划 ${mins}m · 知识点 ${kpDone}/${kpCount}</small>
            ${progress(n, total)}<b>${n}/${total}</b>
          </button>
          <button type="button" data-act="copy" title="复制当天 Markdown 学习打卡清单">复制打卡</button>
          ${viewMode === 'all' ? `<button type="button" data-act="edit" title="编辑或拖拽调整当天任务安排">编辑</button>` : ''}
        </div>
        ${bodyHtml}
      </section>`;
    }

    function locate(day) {
      activeDay = Math.max(1, Math.min(plan.days.length, Number(day) || 1));
      expanded.add(activeDay);
      persistMeta();
      render();
      root.querySelector('[data-day="' + activeDay + '"]')?.scrollIntoView({ block: 'start' });
    }

    function render() {
      const { done, total, current } = stats(data);
      const { kpDone, kpTotal } = kpStats(data, meta);
      const curDayNum = Math.max(1, Math.min(plan.days.length, activeDay || current || 1));
      const allDays = days(data);
      const curDayObj = allDays[curDayNum - 1] || allDays[0];
      const curDone = curDayObj ? curDayObj.done.length : 0;
      const curTotal = curDayObj ? curDayObj.tasks.length : 0;
      const curPct = curTotal ? Math.round(curDone * 100 / curTotal) : 0;
      const curKpTotal = curDayObj ? curDayObj.tasks.reduce((s, t) => s + t.items.length, 0) : 0;
      const curKpDone = curDayObj ? curDayObj.tasks.reduce((s, t) => s + t.items.filter(i => curDayObj.done.includes(t.id) || meta.kpDone[`${curDayObj.day}:${t.id}:${i.knowledge_id}`]).length, 0) : 0;

      const due = typeof dueCount === 'function' ? dueCount() : 0;
      const last = meta.lastVisited || null;
      const percent = total ? Math.round(done * 100 / total) : 0;
      const kpPct = kpTotal ? Math.round(kpDone * 100 / kpTotal) : 0;
      const curMins = Number(meta.estMins[curDayNum]) || 180;
      const slots = timeBreakdown(curMins);

      const visible = viewMode === 'today'
        ? allDays.filter(d => d.day === curDayNum)
        : allDays.filter(d => !filters.phase || +filters.phase === d.phase);
      const content = visible.map(d => dayView(d, viewMode === 'today')).join('');
      const phaseName = curDayObj ? plan.phases[curDayObj.phase - 1] : plan.phases[0];
      const dateStr = todayDateLabel();

      const settingsPopover = settingsOpen ? `
        <div class="p-settings-popover" role="dialog" aria-label="学习设置">
          <div class="p-settings-head">
            <strong>学习设置</strong>
            <button type="button" data-act="close-settings" aria-label="关闭学习设置">✕</button>
          </div>
          <div class="p-settings-row">
            <label for="p30-set-day">当前学习日</label>
            <div class="p-settings-ctrl">
              <span>Day</span>
              <input id="p30-set-day" type="number" min="1" max="${plan.days.length}" value="${curDayNum}" data-meta="day">
              <button type="button" data-act="current" title="跳到首个未完成学习日">当前进度</button>
            </div>
          </div>
          <div class="p-settings-row">
            <label for="p30-set-mins">每日目标时长</label>
            <div class="p-settings-ctrl">
              <input id="p30-set-mins" type="number" min="30" max="600" step="15" value="${curMins}" data-meta="mins">
              <span>分钟</span>
              ${curMins !== 180 ? `<button type="button" data-act="reset-mins">3h</button>` : ''}
            </div>
          </div>
          <div class="p-settings-actions">
            <button type="button" data-act="postpone" title="将今日未完成任务去重顺延到下一天">⏭ 顺延今日未完成至 Day ${pad(Math.min(plan.days.length, curDayNum + 1))}</button>
            <button type="button" data-act="edit-cur" title="拖拽排序或增删当前日知识点">✎ 编辑 / 调整 Day ${pad(curDayNum)} 任务</button>
            <button type="button" data-act="pause" title="${paused ? '恢复计划' : '暂停计划并完整保留进度'}">${paused ? '▶ 恢复学习计划' : '⏸ 暂停学习计划'}</button>
          </div>
        </div>` : '';

      root.innerHTML = `<div class="p30">
        <header class="p-hero">
          <div class="p-hero-left">
            <div class="p-eyebrow">
              <span>${esc(dateStr)}</span>
              <span>·</span>
              <span>阶段 ${curDayObj?.phase || 1} · ${esc(phaseName)}</span>
              ${paused ? '<span class="p-status-pill warn">已暂停</span>' : ''}
              ${studyMode === 'light' ? '<span class="p-status-pill light">轻量模式</span>' : ''}
            </div>
            <h1>${viewMode === 'today' ? `今日学习 · Day ${pad(curDayNum)}` : '30 天系统学习计划'}</h1>
          </div>
          <div class="p-hero-right">
            <div class="p-seg" role="tablist" aria-label="计划视图切换">
              <button type="button" data-act="mode-today" class="${viewMode === 'today' ? 'active' : ''}" title="聚焦今日学习清单">今日学习</button>
              <button type="button" data-act="mode-all" class="${viewMode === 'all' ? 'active' : ''}" title="浏览完整 30 天计划">30 天总览</button>
            </div>
            <div class="p-settings-wrap">
              <button type="button" class="p-settings-btn ${settingsOpen ? 'open' : ''}" data-act="toggle-settings" aria-expanded="${settingsOpen}" title="调整学习日、每日时长、顺延未完成、暂停或编辑任务">⚙ 学习设置</button>
              ${settingsPopover}
            </div>
          </div>
        </header>

        <section class="p-summary-grid" aria-label="进度概览">
          <div class="p-stat-card today">
            <div class="p-stat-top">
              <span class="p-stat-label">今日进度 · Day ${pad(curDayNum)}</span>
              <strong class="p-stat-val">${curDone}/${curTotal} 模块 <b>${curPct}%</b></strong>
            </div>
            ${progress(curDone, curTotal)}
            <div class="p-stat-sub">知识点 ${curKpDone}/${curKpTotal} · 预计 ${curMins} 分钟</div>
          </div>
          <div class="p-stat-card overall">
            <div class="p-stat-top">
              <span class="p-stat-label">30 天整体进度</span>
              <strong class="p-stat-val">${done}/${total} 模块 <b>${percent}%</b></strong>
            </div>
            ${progress(done, total)}
            <div class="p-stat-sub">累计知识点 ${kpDone}/${kpTotal} (${kpPct}%) · ${current ? `进行至 Day ${pad(current)}` : '已全部完成'}</div>
          </div>
        </section>

        <div class="p-action-bar">
          <div class="p-action-primary">
            ${last ? `<button type="button" class="primary-btn p-continue-btn" data-act="continue-last" title="继续阅读上次打开的知识点">▶ 继续上次：${esc(last.title.slice(0, 18))}</button>` : ''}
            <button type="button" class="p-review-btn" data-act="go-review" title="进入间隔复习巩固今日到期内容">⚡ 今日待复习 <b>${due}</b></button>
            ${viewMode === 'today' ? `<div class="p-day-nav">
              <button type="button" data-act="prev-day" ${curDayNum <= 1 ? 'disabled' : ''} title="查看前一天">← Day ${pad(Math.max(1, curDayNum - 1))}</button>
              <button type="button" data-act="next-day" ${curDayNum >= plan.days.length ? 'disabled' : ''} title="查看下一天">Day ${pad(Math.min(plan.days.length, curDayNum + 1))} →</button>
            </div>` : ''}
          </div>
          <div class="p-time-guide" title="建议 ${curMins} 分钟时间分配，可在「学习设置」中修改每日时长">
            <span class="p-time-label">建议 ${curMins === 180 ? '3h' : curMins + 'm'} 分配：</span>
            ${slots.map(s => `<span class="p-time-pill">${s.label} <b>${s.mins}m</b></span>`).join('')}
          </div>
        </div>

        <div class="p-filters">
          ${viewMode === 'all' ? `<select aria-label="阶段" data-filter="phase" title="按学习阶段筛选"><option value="">全部阶段</option>${plan.phases.map((x, i) => `<option value="${i + 1}" ${+filters.phase === i + 1 ? 'selected' : ''}>${i + 1} · ${esc(x)}</option>`).join('')}</select>` : ''}
          <select aria-label="学习模块" data-filter="module" title="按知识模块筛选"><option value="">全部模块</option>${options(modules(plan), filters.module)}</select>
          <select aria-label="优先级" data-filter="priority" title="按 P0/P1/P2 优先级筛选">
            <option value="">全部优先级</option>
            <option value="P0" ${filters.priority === 'P0' ? 'selected' : ''}>仅 P0（必会）</option>
            <option value="P0P1" ${filters.priority === 'P0P1' ? 'selected' : ''}>P0 + P1</option>
            <option value="P1" ${filters.priority === 'P1' ? 'selected' : ''}>仅 P1（理解）</option>
            <option value="P2" ${filters.priority === 'P2' ? 'selected' : ''}>仅 P2（了解）</option>
          </select>
          <select aria-label="完成状态" data-filter="status" title="按完成状态筛选">
            <option value="">全部状态</option>
            <option value="todo" ${filters.status === 'todo' ? 'selected' : ''}>仅未完成</option>
            <option value="done" ${filters.status === 'done' ? 'selected' : ''}>已完成</option>
          </select>

          <button type="button" class="p-chip-toggle ${filters.priority === 'P0' ? 'active' : ''}" data-act="toggle-p0" title="一键仅看 P0 必会核心知识点">仅 P0</button>
          <button type="button" class="p-chip-toggle ${studyMode === 'light' ? 'active' : ''}" data-act="toggle-study-mode" title="轻量模式自动隐藏 P2 拓展项，聚焦核心必会">${studyMode === 'light' ? '轻量模式 ✓' : '标准模式'}</button>
          <button type="button" class="p-chip-toggle ${collapseDone ? 'active' : ''}" data-act="toggle-collapse-done" title="折叠已完成任务行，聚焦剩余待学">折叠已完成</button>

          ${viewMode === 'all' ? `<button type="button" data-act="expand" title="展开全部 30 天">全部展开</button><button type="button" data-act="collapse" title="折叠全部 30 天">全部折叠</button>` : ''}
        </div>

        ${content || '<div class="p-empty-state"><p>当前筛选条件下没有匹配的知识点</p><button type="button" data-act="reset-filters">重置筛选</button></div>'}
      </div>`;

      if (typeof bind === 'function') bind(root);
      if (savedScroll > 0) {
        const y = savedScroll;
        savedScroll = 0;
        requestAnimationFrame(() => window.scrollTo(0, y));
      } else if (first && viewMode === 'all' && current > 1 && !location.hash && !history.state?.hub) {
        requestAnimationFrame(() => locate(current));
      }
      first = false;
    }

    async function copy(d) {
      const text = [
        '## Day ' + pad(d.day) + ' · ' + plan.phases[d.phase - 1],
        '',
        ...d.tasks.map(t => '- [' + (d.done.includes(t.id) ? 'x' : ' ') + '] ' + t.module + '｜' + t.items.map(i => {
          const info = resolveConcept(i.knowledge_id, d.phase, i);
          return `[${info.priority}] ${itemText(plan, i)}`;
        }).join('、'))
      ].join('\n');
      try { await navigator.clipboard.writeText(text); }
      catch {
        const tmp = document.createElement('textarea');
        tmp.value = text;
        document.body.append(tmp);
        tmp.select();
        const ok = document.execCommand('copy');
        tmp.remove();
        if (!ok) return prompt('复制当天清单', text);
      }
      toast('已复制 Day ' + pad(d.day) + ' Markdown 打卡清单');
    }

    function edit(day) {
      const dlg = document.createElement('dialog');
      dlg.className = 'p30 p-edit';
      document.body.append(dlg);
      const tasks = clone(day.tasks);
      let selected = -1, dragFrom = -1;
      dlg.onclose = () => dlg.remove();
      function paint() {
        const t = tasks[selected];
        dlg.innerHTML = `<h2>Day ${pad(day.day)} · 调整安排（支持拖拽排序）</h2>
        ${tasks.map((x, i) => `<div class="p-editrow" data-i="${i}" draggable="true"><span class="p-drag-handle" title="拖拽调整顺序">⋮⋮</span><button data-a="pick" aria-pressed="${i === selected}">${esc(x.module)}｜${x.items.map(item => esc(itemText(plan, item))).join('、') || '请选择知识点'}</button>
        <button data-a="up" aria-label="上移" ${i === 0 ? 'disabled' : ''}>↑</button><button data-a="down" aria-label="下移" ${i === tasks.length - 1 ? 'disabled' : ''}>↓</button><button data-a="remove">删除</button></div>`).join('')}
        <button data-a="add">＋ 添加任务</button>
        ${t ? `<div class="p-picker"><select aria-label="任务模块">${options(modules(plan), t.module)}</select>
          <input type="search" placeholder="搜索本模块知识点" aria-label="搜索本模块知识点">
          <div class="p-selected">${t.items.map((x, i) => `<button data-remove="${i}">${esc(itemText(plan, x))} ×</button>`).join('')}</div><div class="p-results"></div></div>` : ''}
        <footer><button data-a="cancel">取消</button><button class="primary-btn" data-a="save">保存安排</button></footer>`;
        dlg.querySelectorAll('.p-editrow').forEach(r => {
          r.ondragstart = () => { dragFrom = Number(r.dataset.i); r.style.opacity = '0.5'; };
          r.ondragend = () => { r.style.opacity = ''; dragFrom = -1; };
          r.ondragover = e => { e.preventDefault(); };
          r.ondrop = e => {
            e.preventDefault();
            const to = Number(r.dataset.i);
            if (dragFrom >= 0 && to >= 0 && dragFrom !== to) {
              const [moved] = tasks.splice(dragFrom, 1);
              tasks.splice(to, 0, moved);
              selected = to;
              paint();
            }
          };
        });
        if (!t) return;
        const input = dlg.querySelector('input');
        dlg.querySelector('select').onchange = e => { t.module = e.target.value; t.items = []; paint(); };
        input.oninput = () => {
          dlg.querySelector('.p-results').innerHTML = Object.entries(plan.concepts)
            .filter(([id, c]) => c.module === t.module && !t.items.some(x => x.knowledge_id === id) &&
              [c.title, ...(c.aliases || [])].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))
            .map(([id, c]) => `<button data-add="${id}">＋ ${esc(c.title)}</button>`).join('') || '暂无其他匹配项';
        };
        input.oninput();
      }
      dlg.onclick = async e => {
        if (busy) return;
        const b = e.target.closest('button');
        if (!b) return;
        const i = Number(b.parentElement.dataset.i);
        const action = b.dataset.a;
        if (action === 'cancel') return dlg.close();
        if (action === 'save') {
          if (tasks.some(t => !t.items.length)) return dlg.querySelector('h2').textContent = '请给每组任务选择知识点';
          const done = day.done.filter(id => tasks.some(t => t.id === id && JSON.stringify(t.items) === JSON.stringify(day.tasks.find(old => old.id === id)?.items)));
          if (await commit(day.day, tasks, done)) {
            dlg.close();
            filters.module = filters.status = '';
            expanded.add(day.day);
            persistMeta();
            render();
          } else dlg.querySelector('h2').textContent = '保存失败，请重试';
          return;
        }
        if (action === 'pick') selected = i;
        if (action === 'remove') { tasks.splice(i, 1); selected = -1; }
        if (action === 'up' || action === 'down') {
          const j = i + (action === 'up' ? -1 : 1);
          [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
          selected = j;
        }
        if (action === 'add') {
          selected = tasks.length;
          tasks.push({ id: 'u' + day.day + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2), module: filters.module || 'Python', items: [] });
        }
        if (b.dataset.add) tasks[selected].items.push({ knowledge_id: b.dataset.add });
        if (b.dataset.remove !== undefined) tasks[selected].items.splice(+b.dataset.remove, 1);
        paint();
        if (action === 'add' || action === 'pick') dlg.querySelector('input').focus();
      };
      paint();
      dlg.showModal();
    }

    root.addEventListener('change', async e => {
      const field = e.target;
      if (!field.closest('.p30')) return;
      if (field.dataset.meta === 'day') {
        activeDay = Math.max(1, Math.min(plan.days.length, Number(field.value) || 1));
        expanded.add(activeDay);
        persistMeta();
        render();
        return;
      }
      if (field.dataset.meta === 'mins') {
        const v = Math.max(30, Math.min(600, Number(field.value) || 180));
        meta.estMins[activeDay] = v;
        persistMeta();
        render();
        return;
      }
      if (field.dataset.filter) {
        filters[field.dataset.filter] = field.value;
        if (viewMode === 'all') {
          expanded.clear();
          for (const d of days(data)) if (!filters.phase || +filters.phase === d.phase) expanded.add(d.day);
        }
        render();
        return;
      }
      if (field.dataset.kpCheck) {
        if (busy) { field.checked = !field.checked; return; }
        const d = days(data)[+field.closest('[data-day]').dataset.day - 1];
        const tid = field.dataset.kpTask;
        const task = d.tasks.find(x => x.id === tid);
        if (!task) return;
        if (field.checked) meta.kpDone[field.dataset.kpCheck] = true;
        else delete meta.kpDone[field.dataset.kpCheck];
        persistMeta();
        const allChecked = task.items.every(i => !!meta.kpDone[`${d.day}:${tid}:${i.knowledge_id}`]);
        const done = new Set(d.done);
        const wasDone = done.has(tid);
        if (allChecked && !wasDone) { done.add(tid); await commit(d.day, d.tasks, [...done]); }
        else if (!allChecked && wasDone) { done.delete(tid); await commit(d.day, d.tasks, [...done]); }
        else badge();
        if (root.querySelector('.p30')) render();
        return;
      }
      if (field.dataset.task) {
        if (busy) { field.checked = !field.checked; return; }
        const d = days(data)[+field.closest('[data-day]').dataset.day - 1];
        const tid = field.dataset.task;
        const task = d.tasks.find(x => x.id === tid);
        const done = new Set(d.done);
        if (field.checked) {
          done.add(tid);
          task?.items.forEach(i => { meta.kpDone[`${d.day}:${tid}:${i.knowledge_id}`] = true; });
        } else {
          done.delete(tid);
          task?.items.forEach(i => { delete meta.kpDone[`${d.day}:${tid}:${i.knowledge_id}`]; });
        }
        persistMeta();
        await commit(d.day, d.tasks, [...done]);
        if (root.querySelector('.p30')) render();
      }
    });

    root.addEventListener('click', e => {
      if (settingsOpen && !e.target.closest('.p-settings-wrap')) {
        settingsOpen = false;
        render();
      }
      const b = e.target.closest('.p30 button');
      if (!b || busy) return;

      if (b.dataset.kp) {
        return openConceptTarget(b.dataset.kp, Number(b.dataset.kpDay) || activeDay, b.dataset.kpTask || '', b.textContent.trim());
      }
      if (b.dataset.openPath) {
        savedScroll = window.scrollY;
        meta.lastScroll = savedScroll;
        persistMeta();
        return open(b.dataset.openPath, { anchor: b.dataset.openAnchor || '', heading: b.textContent.trim() });
      }
      if (b.dataset.preview) {
        previewKey = previewKey === b.dataset.preview ? '' : b.dataset.preview;
        render();
        return;
      }
      if (b.dataset.editMins) {
        const kid = b.dataset.editMins;
        const cur = resolveConcept(kid).estMins;
        const input = prompt(`修改「${plan.concepts[kid]?.title || kid}」预计学习分钟数（5-180）`, String(cur));
        if (input === null) return;
        const v = Math.max(5, Math.min(180, Math.round(Number(input) || cur)));
        meta.kpMins[kid] = v;
        persistMeta();
        toast(`已更新预计耗时为 ${v} 分钟`);
        render();
        return;
      }

      const d = days(data)[Number(b.closest('[data-day]')?.dataset.day) - 1];
      const curDayObj = days(data)[Math.max(0, Math.min(plan.days.length - 1, activeDay - 1))];
      switch (b.dataset.act) {
        case 'copy': return copy(d);
        case 'archive': return archive();
        case 'mode-today': viewMode = 'today'; settingsOpen = false; persistMeta(); onModeChange?.(viewMode); break;
        case 'mode-all': viewMode = 'all'; settingsOpen = false; expanded.add(activeDay); persistMeta(); onModeChange?.(viewMode); break;
        case 'toggle-settings': settingsOpen = !settingsOpen; break;
        case 'close-settings': settingsOpen = false; break;
        case 'close-preview': previewKey = ''; break;
        case 'reset-mins': delete meta.estMins[activeDay]; persistMeta(); toast('已恢复默认 3h（180m）'); break;
        case 'continue-last':
          if (meta.lastVisited) {
            savedScroll = window.scrollY;
            meta.lastScroll = savedScroll;
            persistMeta();
            return open(meta.lastVisited.path, {
              anchor: meta.lastVisited.anchor || '',
              heading: meta.lastVisited.heading || meta.lastVisited.title || '',
              knowledge_id: meta.lastVisited.knowledge_id || ''
            });
          }
          return;
        case 'go-review': if (typeof openReview === 'function') return openReview(); return;
        case 'postpone': return postponeUndone(activeDay);
        case 'pause': paused = !paused; settingsOpen = false; persistMeta(); toast(paused ? '已暂停学习计划，进度完整保留' : '已恢复学习计划'); break;
        case 'prev-day': activeDay = Math.max(1, activeDay - 1); expanded.add(activeDay); previewKey = ''; persistMeta(); break;
        case 'next-day': activeDay = Math.min(plan.days.length, activeDay + 1); expanded.add(activeDay); previewKey = ''; persistMeta(); break;
        case 'current': filters.phase = filters.module = filters.status = filters.priority = ''; settingsOpen = false; return locate(stats(data).current || 1);
        case 'reset-filters': filters.phase = filters.module = filters.status = filters.priority = ''; studyMode = 'standard'; persistMeta(); break;
        case 'toggle-p0': filters.priority = filters.priority === 'P0' ? '' : 'P0'; break;
        case 'toggle-study-mode': studyMode = studyMode === 'light' ? 'standard' : 'light'; persistMeta(); toast(studyMode === 'light' ? '已切换至轻量模式（隐藏 P2 拓展项）' : '已切换至标准模式（展示全部优先级）'); break;
        case 'toggle-collapse-done': collapseDone = !collapseDone; persistMeta(); break;
        case 'edit': return edit(d);
        case 'edit-cur': settingsOpen = false; render(); return edit(curDayObj);
        case 'fold': if (expanded.has(d.day)) expanded.delete(d.day); else expanded.add(d.day); persistMeta(); break;
        case 'expand': for (const x of plan.days) expanded.add(x.day); persistMeta(); break;
        case 'collapse': expanded.clear(); persistMeta(); break;
        default: return;
      }
      render();
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && (settingsOpen || previewKey)) {
          settingsOpen = false;
          previewKey = '';
          if (root.querySelector('.p30')) render();
        }
      });
    }

    return {
      render,
      setViewMode(m) { viewMode = m === 'all' ? 'all' : 'today'; persistMeta(); render(); },
      snapshot: () => ({
        filters: { ...filters },
        expanded: [...expanded],
        viewMode,
        studyMode,
        collapseDone,
        activeDay,
        scroll: window.scrollY
      }),
      restore(saved) {
        if (!saved) return;
        Object.assign(filters, saved.filters || {});
        expanded.clear();
        (saved.expanded || []).forEach(day => expanded.add(day));
        if (saved.viewMode) viewMode = saved.viewMode;
        if (saved.studyMode) studyMode = saved.studyMode;
        if (typeof saved.collapseDone === 'boolean') collapseDone = saved.collapseDone;
        if (saved.activeDay) activeDay = saved.activeDay;
        if (typeof saved.scroll === 'number') savedScroll = saved.scroll;
        first = false;
      }
    };
  }
  window.Plan30 = { create, stats, validate };
})();
