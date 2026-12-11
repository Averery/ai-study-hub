(() => {
  const STORAGE_PROGRESS_KEY = 'ai-study-hub-progress-v1';
  const STORAGE_CUSTOM_CARDS_KEY = 'ai-study-hub-custom-cards-v1';
  const STORAGE_NOTE_OVERRIDES_KEY = 'ai-study-hub-note-overrides-v1';
  const STORAGE_CUSTOM_NOTES_KEY = 'ai-study-hub-custom-notes-v1';

  const STATUS_META = {
    not_started: { label: '未学习', rank: 0, color: '#B8ACA0' },
    learning: { label: '学习中', rank: 1, color: '#4B8BE0' },
    understood: { label: '已理解', rank: 2, color: '#E09627' },
    practiced: { label: '已实践', rank: 3, color: '#8468DE' },
    mastered: { label: '已掌握', rank: 4, color: '#4FA365' },
  };

  const TAG_STYLE = {
    Python: 'green',
    MySQL: 'sky',
    Redis: 'peach',
    计网: 'sky',
    OS: 'lavender',
    Linux: 'gray',
    大模型: 'amber',
    RAG: 'lavender',
    Agent: 'amber',
    后端: 'peach',
    力扣100: 'green',
  };

  const LC_LEVELS = [
    { lvl: 0, label: '未开始' },
    { lvl: 1, label: '看懂思路' },
    { lvl: 2, label: '独立 AC' },
    { lvl: 3, label: '默写秒杀' },
  ];

  const VIEW_TITLES = {
    today: '21天每日任务',
    leetcode: '力扣 Hot 100',
    quiz: '面试做题',
    cards: '碎片刷卡',
    kb: '知识库与笔记',
    mindmap: '思维导图',
    learning: '系统学习与项目实战',
  };

  const QUIZ_CAT_COLOR = {
    'AI核心': 'amber',
    '后端与数据库': 'sky',
    '计网OS与Python': 'lavender',
    'HR面': 'peach',
  };

  const THEMES = [
    { id: 'mint', name: '浅薄荷奶绿（默认）', desc: '清爽干净，贴近图 1 + 图 2 呼吸感', dots: ['#F7FBF9', '#E9F7EF', '#4CAF73', '#5BB0AC'] },
    { id: 'butter', name: '浅奶油鹅黄', desc: '温柔治愈系，轻柔暖意不刺眼', dots: ['#FFFDFA', '#FFF7DE', '#DCA12E', '#76BA7B'] },
    { id: 'sakura', name: '浅樱花蜜桃', desc: '清甜浅粉，轻盈减压柔暖色', dots: ['#FFFCFD', '#FCEEF2', '#DE7890', '#F2B78B'] },
    { id: 'seasalt', name: '浅海盐冰蓝', desc: '清透海盐蓝+淡紫，专注安静', dots: ['#F8FBFF', '#EAF3FE', '#5290D6', '#9888E0'] },
    { id: 'dark', name: '深薄荷夜间护眼', desc: '睡前刷卡低亮度护眼深色', dots: ['#141918', '#1E2C27', '#63C789', '#4EA88F'] },
  ];

  const NOTE_TEMPLATES = {
    blank: (t) => `# ${t || '学习笔记'}\n\n## 核心要点\n\n- \n\n> **面试怎么答**：用 2~3 句话提炼最核心的表达。\n`,
    bagu: (t) => `# ${t || '高频面试题'}\n\n## 正式面试回答\n\n> **面试怎么答**：\n\n## 通俗理解\n\n- \n\n## 实际案例\n\n- \n\n## 常见追问\n\n1. \n2. \n`,
    daily: (t) => `# ${t || todayIso() + ' 学习心得'}\n\n## 今日收获\n\n- \n\n## 易错与待巩固\n\n- \n`,
  };

  const state = {
    mode: 'local', // 'local' | 'cloud'
    view: 'today',
    data: null,
    staticSearchIndex: [],
    noteCache: new Map(),
    // 21-day Plan & Micro-Lesson state
    planWeekFilter: 'ALL', // 'ALL' | '1' | '2' | '3'
    planOnlyTodo: false,
    collapsedDays: new Set(),
    activeLesson: null, // { dayNum, taskId }
    lessonEditing: false,
    // LeetCode Hot 100
    lcDiff: 'ALL',
    lcPattern: 'ALL',
    lcStatus: 'ALL',
    lcSearch: '',
    lcActiveId: null,
    lcEditingCode: false,
    lcFromPlan: null, // { dayNum, taskId } when jumped from a daily task
    // Knowledge Base
    kbSectionId: null,
    kbNotePath: null,
    kbNote: null,
    kbEditing: false,
    kbEditDraft: '',
    kbMobileShowReader: false,
    kbSearch: '',
    kbSearchResults: null,
    // Interview Quiz Bank (Unified Source of Truth)
    quizCat: 'ALL',
    quizExpOnly: false,
    quizStatus: 'ALL', // 'ALL' | '0' | '1' | '2' | '3'
    quizSearch: '',
    quizActiveId: null,
    quizRevealed: false,
    quizHintShown: false,
    quizEditingNote: false,
    // Flashcards (Powered directly by Quiz Bank)
    cardCategory: 'DUE', // 'DUE' | 'EXP' | 'ALL' | category name | 'FILTERED'
    cardFilteredIds: null,
    cardShuffleOrder: null,
    cardIndex: 0,
    cardFlipped: false,
    // Mind Map
    mmMode: 'roadmap',
    mmNotePath: '05-RAG开发/01-RAG全链路架构与优化实战手册.md',
    mmNoteData: null,
    mmSelectedNode: null,
    mmController: null,
  };

  // ---------- Helpers ----------
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function escapeHtml(s = '') {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function isMobileViewport() {
    return window.innerWidth <= 900;
  }

  function preprocessMarkdown(md = '') {
    const parts = String(md).split(/(```[\s\S]*?```|`[^`\n]+`)/g);
    return parts.map((seg, idx) => (idx % 2 === 1 ? seg : seg.replace(/\*\*([^\n*]+?)\*\*/g, '<strong>$1</strong>'))).join('');
  }

  function renderEditableMarkdown(md = '') {
    const raw = window.marked ? window.marked.parse(preprocessMarkdown(md)) : `<pre>${escapeHtml(md)}</pre>`;
    const template = document.createElement('template');
    template.innerHTML = raw;
    template.content.querySelectorAll('script,iframe,object,embed,form').forEach((node) => node.remove());
    template.content.querySelectorAll('*').forEach((node) => {
      [...node.attributes].forEach((attr) => {
        const key = attr.name.toLowerCase();
        if (key.startsWith('on') || key === 'style' || (['href','src'].includes(key) && /^\s*javascript:/i.test(attr.value))) node.removeAttribute(attr.name);
      });
    });
    return template.innerHTML;
  }

  function markdownEscapeText(text = '') {
    return String(text).replace(/([\\`*_{}\[\]])/g, '\\$1');
  }

  function markdownInline(node) {
    if (node.nodeType === Node.TEXT_NODE) return markdownEscapeText(node.nodeValue || '');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    const inner = [...node.childNodes].map(markdownInline).join('');
    if (tag === 'br') return '\n';
    if (tag === 'strong' || tag === 'b') return `**${inner}**`;
    if (tag === 'em' || tag === 'i') return `*${inner}*`;
    if (tag === 'code') return '`' + (node.textContent || '').replace(/`/g, '\\`') + '`';
    if (tag === 'a') return `[${inner}](${node.getAttribute('href') || ''})`;
    return inner;
  }

  function normalizeLegacyLessonMarkdown(markdown = '') {
    if (/^## (知识点细节|题目与回答|拓展知识)$/m.test(markdown)) return markdown;
    const section = (start, end) => {
      const a = markdown.search(new RegExp(`^##\\s+${start}[^\\n]*\\n`, 'm'));
      if (a < 0) return '';
      const head = markdown.slice(a).match(/^##\s+[^\n]*\n/);
      const from = a + (head ? head[0].length : 0);
      const tail = markdown.slice(from).match(new RegExp(`^##\\s+${end}[^\\n]*\\n`, 'm'));
      return markdown.slice(from, tail ? from + tail.index : markdown.length).trim();
    };
    const intro = section('一、', '二、');
    const detail = section('三、', '四、');
    const practical = section('四、', '五、');
    const expansion = section('五、', '六、');
    const answers = [];
    const blocks = markdown.match(/<details\b[\s\S]*?<\/details>/gi) || [];
    blocks.forEach((block) => {
      const q = (block.match(/<summary>([\s\S]*?)<\/summary>/i) || [,''])[1].replace(/<[^>]*>/g, '').trim();
      let a = (block.match(/<div class="qa-body">([\s\S]*?)<\/div>/i) || [,''])[1];
      a = a.replace(/<\/?(?:div|p|br)[^>]*>/gi, '\n').replace(/<[^>]*>/g, '').replace(/\n{3,}/g, '\n\n').trim();
      if (q && a) answers.push(`### ${q}\n\n${a}`);
    });
    const knowledge = [intro, detail, practical].filter(Boolean).join('\n\n');
    const qa = answers.join('\n\n') || '### 复述本节核心概念\n\n用自己的话概括原理，并说明它解决的问题。';
    const more = expansion || '联系相关概念复习，并核对适用条件与边界情况。';
    return `## 知识点细节\n\n${knowledge}\n\n## 题目与回答\n\n${qa}\n\n## 拓展知识\n\n${more}`;
  }

  function editableToMarkdown(root) {
    const block = (node) => {
      if (node.nodeType === Node.TEXT_NODE) return markdownEscapeText(node.nodeValue || '');
      if (node.nodeType !== Node.ELEMENT_NODE || node.matches('[data-reader-control]')) return '';
      const tag = node.tagName.toLowerCase();
      const inline = () => [...node.childNodes].map(markdownInline).join('').trim();
      if (/^h[1-6]$/.test(tag)) return '#'.repeat(Number(tag[1])) + ' ' + inline();
      if (tag === 'pre') {
        const code = node.querySelector('code');
        const lang = ((code && code.className) || '').match(/language-([\w+-]+)/);
        const text = (code || node).textContent.replace(/\n+$/, '');
        const fence = '`'.repeat(Math.max(3, ...((text.match(/`+/g) || []).map(x => x.length + 1))));
        return fence + (lang ? lang[1] : '') + '\n' + text + '\n' + fence;
      }
      if (tag === 'table') {
        const rows = [...node.querySelectorAll('tr')].map(tr => [...tr.children].map(cell => markdownInline(cell).trim().replace(/\|/g, '\\|').replace(/\n/g, '<br>')));
        if (!rows.length) return '';
        const line = cells => '| ' + cells.join(' | ') + ' |';
        return [line(rows[0]), line(rows[0].map(() => '---')), ...rows.slice(1).map(line)].join('\n');
      }
      if (tag === 'ul' || tag === 'ol') return [...node.children].map((li, i) => {
        const copy = li.cloneNode(true);
        const nested = [...copy.children].filter(x => /^(UL|OL)$/.test(x.tagName));
        nested.forEach(x => x.remove());
        const marker = tag === 'ol' ? `${i + 1}. ` : '- ';
        return marker + markdownInline(copy).trim() + nested.map(x => '\n' + block(x).split('\n').map(line => '    ' + line).join('\n')).join('');
      }).join('\n');
      if (tag === 'blockquote') return [...node.childNodes].map(block).join('\n\n').trim().split('\n').map(line => '> ' + line).join('\n');
      if (tag === 'hr') return '---';
      if (tag === 'img') return `![${node.alt || ''}](${node.getAttribute('src') || ''})`;
      if (tag === 'details') return node.outerHTML;
      if (node.classList.contains('table-scroll') || tag === 'div' || tag === 'section') return [...node.childNodes].map(block).filter(Boolean).join('\n\n');
      return inline();
    };
    return [...root.childNodes].map(block).filter(x => x.trim()).join('\n\n').trim() + '\n';
  }

  function decorateReadingBlocks(article) {
    article.querySelectorAll('table').forEach(table => {
      if (table.parentElement.classList.contains('table-scroll')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      wrap.tabIndex = 0;
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', '知识对比表，可横向滚动');
      table.before(wrap); wrap.append(table);
    });
    article.querySelectorAll('pre > code').forEach(code => {
      const pre = code.parentElement;
      const lang = (code.className.match(/language-([\w+-]+)/) || [,'text'])[1];
      if (lang === 'mermaid') return;
      pre.dataset.language = lang.toUpperCase();
      if (/^(python|py|sql|javascript|js|typescript|ts|bash|sh|json)$/.test(lang)) {
        const text = code.textContent;
        const tokens = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*|\/\/[^\n]*|--[^\n]*|\b(?:from|import|class|def|return|if|else|elif|for|while|in|not|and|or|is|None|True|False|async|await|try|except|finally|with|as|yield|raise|lambda|pass|break|continue|const|let|var|function|new|throw|SELECT|FROM|WHERE|JOIN|ON|AND|OR|GROUP|ORDER|BY|LIMIT|CREATE|TABLE|INDEX|UPDATE|SET|INSERT|INTO|VALUES|DELETE|EXPLAIN|NULL)\b|\b\d+(?:\.\d+)?\b)/g;
        let at = 0, html = '';
        for (const match of text.matchAll(tokens)) {
          const value = match[0];
          const kind = /^['"]/.test(value) ? 'string' : /^(#|\/\/|--)/.test(value) ? 'comment' : /^\d/.test(value) ? 'number' : 'keyword';
          html += escapeHtml(text.slice(at, match.index)) + `<span class="code-token-${kind}">${escapeHtml(value)}</span>`;
          at = match.index + value.length;
        }
        code.innerHTML = html + escapeHtml(text.slice(at));
      }
      if (pre.querySelector('[data-reader-control]')) return;
      const copy = document.createElement('button');
      copy.type = 'button'; copy.className = 'code-copy';
      copy.dataset.readerControl = 'copy'; copy.contentEditable = 'false';
      copy.textContent = '复制'; copy.setAttribute('aria-label', '复制代码');
      copy.onmousedown = event => event.preventDefault();
      copy.onclick = async event => {
        event.preventDefault(); event.stopPropagation();
        try { await navigator.clipboard.writeText(code.innerText); copy.textContent = '已复制'; }
        catch { copy.textContent = '请选中复制'; }
        setTimeout(() => { copy.textContent = '复制'; }, 1600);
      };
      pre.append(copy);
    });
    article.querySelectorAll('blockquote').forEach(quote => quote.classList.add('reading-callout'));
  }

  // ---------- Interactive Textbook Engine (Mermaid + TOC + Semantic Cards + Lightbox) ----------
  let mermaidRenderSeq = 0;

  function getMermaidThemeConfig() {
    const t = document.documentElement.getAttribute('data-theme') || 'mint';
    if (t === 'dark') {
      return {
        theme: 'base',
        themeVariables: {
          darkMode: true,
          background: '#18211E',
          primaryColor: '#233831',
          primaryTextColor: '#EAF4EF',
          primaryBorderColor: '#5CC684',
          secondaryColor: '#26323D',
          tertiaryColor: '#2D2A3A',
          lineColor: '#72B896',
          textColor: '#EAF4EF',
          fontSize: '14px',
        },
      };
    }
    const palettes = {
      mint: { bg: '#FFFFFF', pBg: '#EAF7F0', pBd: '#4CAF73', sBg: '#EEF5FD', tBg: '#FFF7E6', line: '#569B78', txt: '#1F3128' },
      butter: { bg: '#FFFFFF', pBg: '#FFF6DC', pBd: '#D99B26', sBg: '#EEF7EE', tBg: '#FFF0EC', line: '#B9872C', txt: '#332A1B' },
      sakura: { bg: '#FFFFFF', pBg: '#FDECF1', pBd: '#D96D88', sBg: '#FFF4E8', tBg: '#F3EEFC', line: '#B86E82', txt: '#352229' },
      seasalt: { bg: '#FFFFFF', pBg: '#EBF4FE', pBd: '#4D8BD6', sBg: '#F1EEFC', tBg: '#EAF7F1', line: '#5A84B8', txt: '#1E2C3E' },
    };
    const p = palettes[t] || palettes.mint;
    return {
      theme: 'base',
      themeVariables: {
        background: p.bg,
        primaryColor: p.pBg,
        primaryTextColor: p.txt,
        primaryBorderColor: p.pBd,
        secondaryColor: p.sBg,
        tertiaryColor: p.tBg,
        lineColor: p.line,
        textColor: p.txt,
        fontSize: '14px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
      },
    };
  }

  function openDiagramZoom(title, innerHtml) {
    const titleEl = document.getElementById('diagram-zoom-title');
    const stageEl = document.getElementById('diagram-zoom-stage');
    if (titleEl) titleEl.textContent = title || '原理图解放大查看';
    if (stageEl) stageEl.innerHTML = innerHtml;
    document.getElementById('modal-diagram-zoom')?.classList.add('open');
  }

  function enhanceTextbookArticle(rootEl, articleEl, tocSideEl, tocMobileEl, articleTitle = '') {
    if (!articleEl) return;
    decorateReadingBlocks(articleEl);

    // 1. Semantic Callout Styling on Blockquotes
    articleEl.querySelectorAll('blockquote').forEach((bq) => {
      const txt = (bq.textContent || '').trim();
      if (txt.startsWith('💡') || txt.includes('大白话')) bq.classList.add('semantic-callout', 'callout-tip');
      else if (txt.startsWith('⚠️') || txt.includes('避坑')) bq.classList.add('semantic-callout', 'callout-warn');
      else if (txt.startsWith('🔗') || txt.includes('相关拓展')) bq.classList.add('semantic-callout', 'callout-ext');
      else if (txt.startsWith('🎯') || txt.includes('面试怎么答')) bq.classList.add('semantic-callout', 'callout-ans');
      else if (txt.startsWith('📌') || txt.includes('本篇定位') || txt.includes('核心结论')) bq.classList.add('semantic-callout', 'callout-goal');
    });

    // 2. Auto Table of Contents (H2 + H3)
    const headings = Array.from(articleEl.querySelectorAll('h2, h3')).filter((h) => !h.closest('details.qa-card'));
    const tocItems = headings.map((h, i) => {
      const id = `sec-h-${i}-${Date.now().toString(36).slice(-3)}`;
      h.id = id;
      return { id, level: h.tagName === 'H3' ? 3 : 2, text: h.textContent.trim() };
    });

    const buildTocButtons = (items) => items.map((it) => `<button type="button" class="toc-link lvl-${it.level}" data-toc-target="${it.id}">${escapeHtml(it.text)}</button>`).join('');

    if (tocItems.length >= 2) {
      const btnsHtml = buildTocButtons(tocItems);
      if (tocSideEl) {
        tocSideEl.innerHTML = `<div class="article-toc-title">本篇知识目录</div><div class="toc-list">${btnsHtml}</div>`;
        tocSideEl.style.display = '';
      }
      if (tocMobileEl) {
        tocMobileEl.innerHTML = `<summary>📑 本篇章节目录（${tocItems.length} 节）</summary><div class="mobile-toc-inner"><div class="toc-list">${btnsHtml}</div></div>`;
        tocMobileEl.style.display = '';
      }
      rootEl.querySelectorAll('[data-toc-target]').forEach((btn) => {
        btn.onclick = () => {
          const target = document.getElementById(btn.getAttribute('data-toc-target'));
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (tocMobileEl) tocMobileEl.removeAttribute('open');
        };
      });
    } else {
      const layout = rootEl.querySelector('.article-layout');
      if (layout) layout.classList.add('no-toc');
      if (tocSideEl) tocSideEl.style.display = 'none';
      if (tocMobileEl) tocMobileEl.style.display = 'none';
    }

    // 3. Click-to-zoom for normal images
    articleEl.querySelectorAll('img').forEach((img) => {
      img.style.cursor = 'zoom-in';
      img.onclick = () => openDiagramZoom(img.alt || articleTitle || '配图放大查看', `<img src="${escapeHtml(img.getAttribute('src'))}" alt="${escapeHtml(img.alt || '')}" />`);
    });

    // 4. Render Mermaid diagrams offline & theme-aware
    const codeBlocks = Array.from(articleEl.querySelectorAll('pre > code.language-mermaid'));
    if (codeBlocks.length && window.mermaid) {
      try {
        const cfg = getMermaidThemeConfig();
        window.mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'loose',
          flowchart: { htmlLabels: false, curve: 'basis' },
          ...cfg,
        });
      } catch {}

      codeBlocks.forEach(async (codeEl, idx) => {
        const preEl = codeEl.parentElement;
        if (!preEl) return;
        const graphDef = (codeEl.textContent || '').trim();
        if (!graphDef) return;
        const card = document.createElement('div');
        card.className = 'mermaid-card';
        card.innerHTML = `
          <div class="mermaid-card-head">
            <span>📊 原理图解 ${codeBlocks.length > 1 ? idx + 1 : ''}</span>
            <button type="button" class="mermaid-zoom-btn">点击放大查看 ⤢</button>
          </div>
          <div class="mermaid-card-body"><span class="muted-text" style="font-size:12.5px;">正在绘制矢量图...</span></div>
        `;
        preEl.replaceWith(card);
        const bodyEl = card.querySelector('.mermaid-card-body');
        try {
          mermaidRenderSeq += 1;
          const uid = `mmd-${mermaidRenderSeq}-${idx}`;
          const { svg } = await window.mermaid.render(uid, graphDef);
          bodyEl.innerHTML = svg;
          const openZoom = () => openDiagramZoom(`${articleTitle ? articleTitle + ' · ' : ''}原理图解 ${codeBlocks.length > 1 ? idx + 1 : ''}`, svg);
          bodyEl.onclick = openZoom;
          card.querySelector('.mermaid-zoom-btn').onclick = openZoom;
        } catch (err) {
          bodyEl.innerHTML = `<pre style="margin:0;width:100%;font-size:12px;"><code>${escapeHtml(graphDef)}</code></pre>`;
        }
      });
    }
  }

  function readLS(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  }
  function writeLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function mergeCloudCustomNotesIntoSections(sections) {
    const customList = readLS(STORAGE_CUSTOM_NOTES_KEY, []);
    if (!customList.length) return sections;
    const cloned = sections.map((s) => ({ ...s, notes: [...s.notes] }));
    for (const cn of customList) {
      const sec = cloned.find((s) => s.id === cn.section) || cloned[0];
      if (!sec) continue;
      if (!sec.notes.some((n) => n.rel_path === cn.rel_path)) {
        sec.notes.unshift({
          title: cn.title, rel_path: cn.rel_path, section: sec.id,
          subfolder: '个人学习笔记', is_guide: true, is_custom: true,
          size: (cn.markdown || '').length, read_mins: Math.max(1, Math.round((cn.markdown || '').length / 600)),
        });
        sec.count = sec.notes.length;
      }
    }
    return cloned;
  }

  // ---------- Dual-Mode Data Adapter ----------
  async function loadBootstrap() {
    try {
      const res = await fetch('./api/bootstrap', { cache: 'no-store' });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        state.mode = 'local';
        return await res.json();
      }
    } catch {}

    const res = await fetch('./static_bundle/bootstrap.json?v=17', { cache: 'reload' });
    if (!res.ok) throw new Error('无法加载知识库数据');
    const bundle = await res.json();
    state.mode = 'cloud';
    state.staticSearchIndex = bundle.search_index || [];
    const savedProg = readLS(STORAGE_PROGRESS_KEY, {});
    const customQs = readLS(STORAGE_CUSTOM_CARDS_KEY, []);
    const baseQs = bundle.questions || [];
    const mergedQs = [...customQs, ...baseQs].map((q, i) => ({ ...q, num: i + 1 }));
    return {
      network: {
        local_url: window.location.origin + window.location.pathname,
        lan_urls: [window.location.href.split('#')[0]],
        tailscale_urls: [],
      },
      today: todayIso(),
      sections: mergeCloudCustomNotesIntoSections(bundle.sections || []),
      catalog: bundle.catalog || {},
      learning_plans: bundle.learning_plans || {plans:[]},
      projects: bundle.projects || {projects:[]},
      roadmap: bundle.roadmap || { tracks: [] },
      questions: mergedQs,
      hot100: bundle.hot100 || [],
      plan21: bundle.plan21 || { days: [], total_days: 21, total_tasks: 0 },
      progress: { ...(bundle.default_progress || {}), ...savedProg },
      note_map: bundle.note_map || {},
    };
  }

  async function togglePlanTask(taskId, done) {
    if (state.mode === 'local') {
      const res = await fetch('./api/plan21/toggle', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, done }),
      });
      state.data.progress = (await res.json()).progress;
      return;
    }
    const map = (state.data.progress.plan21_done = state.data.progress.plan21_done || {});
    if (done) map[taskId] = state.data.today || todayIso();
    else delete map[taskId];
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
  }

  async function saveLessonEdit(taskId, markdown) {
    if (state.mode === 'local') {
      const res = await fetch('./api/plan21/lesson_save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, markdown }),
      });
      state.data.progress = (await res.json()).progress;
      return;
    }
    const edits = (state.data.progress.plan21_lesson_edits = state.data.progress.plan21_lesson_edits || {});
    if (markdown.trim()) edits[taskId] = markdown;
    else delete edits[taskId];
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
  }

  async function fetchNote(relPath, forceRefresh = false) {
    if (!forceRefresh && state.noteCache.has(relPath)) return state.noteCache.get(relPath);
    if (state.mode === 'local') {
      const res = await fetch(`./api/note?path=${encodeURIComponent(relPath)}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Note not found');
      const note = await res.json();
      state.noteCache.set(relPath, note);
      return note;
    }
    const overrides = readLS(STORAGE_NOTE_OVERRIDES_KEY, {});
    const customHit = readLS(STORAGE_CUSTOM_NOTES_KEY, []).find((c) => c.rel_path === relPath);
    if (customHit) {
      const md = overrides[relPath] !== undefined ? overrides[relPath] : customHit.markdown;
      const note = { rel_path: relPath, title: customHit.title, section: customHit.section, markdown: md, raw_markdown: md, is_edited: true, is_custom: true };
      state.noteCache.set(relPath, note);
      return note;
    }
    const fileName = (state.data.note_map || {})[relPath];
    if (!fileName) throw new Error('Note not found in bundle');
    const res = await fetch(`./static_bundle/notes/${fileName}?v=17`, { cache: 'reload' });
    if (!res.ok) throw new Error('Note fetch failed');
    const note = await res.json();
    note.original_markdown = note.markdown;
    if (overrides[relPath] !== undefined) {
      note.markdown = overrides[relPath];
      note.raw_markdown = overrides[relPath];
      note.is_edited = true;
    } else {
      note.raw_markdown = note.markdown;
    }
    state.noteCache.set(relPath, note);
    return note;
  }

  async function saveNoteContent(relPath, newMarkdown) {
    if (state.mode === 'local') {
      const res = await fetch('./api/note/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rel_path: relPath, markdown: newMarkdown }) });
      if (!res.ok) throw new Error('保存失败');
      const json = await res.json();
      if (json.sections) state.data.sections = json.sections;
      state.noteCache.delete(relPath);
      return await fetchNote(relPath, true);
    }
    const overrides = readLS(STORAGE_NOTE_OVERRIDES_KEY, {});
    overrides[relPath] = newMarkdown;
    writeLS(STORAGE_NOTE_OVERRIDES_KEY, overrides);
    state.noteCache.delete(relPath);
    return await fetchNote(relPath, true);
  }

  async function createNewNote(section, title, markdown) {
    if (state.mode === 'local') {
      const res = await fetch('./api/note/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ section, title, markdown }) });
      if (!res.ok) throw new Error('创建失败');
      const json = await res.json();
      if (json.sections) state.data.sections = json.sections;
      return json.rel_path;
    }
    const safeTitle = title.replace(/[\\/:*?"<>|]+/g, '-').trim();
    const relPath = `${section}/个人学习笔记/${safeTitle}.md`;
    const customList = readLS(STORAGE_CUSTOM_NOTES_KEY, []).filter((c) => c.rel_path !== relPath);
    customList.unshift({ section, title: safeTitle, rel_path: relPath, markdown, created_at: todayIso() });
    writeLS(STORAGE_CUSTOM_NOTES_KEY, customList);
    const overrides = readLS(STORAGE_NOTE_OVERRIDES_KEY, {});
    overrides[relPath] = markdown;
    writeLS(STORAGE_NOTE_OVERRIDES_KEY, overrides);
    state.data.sections = mergeCloudCustomNotesIntoSections(state.data.sections);
    state.noteCache.delete(relPath);
    return relPath;
  }

  async function saveLeetcodeEntry(lcId, patch) {
    const key = String(lcId);
    if (state.mode === 'local') {
      const res = await fetch('./api/leetcode/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lc_id: key, ...patch }) });
      state.data.progress = (await res.json()).progress;
      return;
    }
    const lcMap = (state.data.progress.leetcode_user = state.data.progress.leetcode_user || {});
    lcMap[key] = { ...(lcMap[key] || {}), ...patch, updated_at: todayIso() };
    if(Number(patch.level)>=2)learningCore.event(state.data.progress,'lc-'+key,'practice',todayIso(),'lc-practice:'+key+':'+todayIso());
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
  }

  async function searchAll(query) {
    const q = query.trim();
    if (!q) return { notes: [], questions: [] };
    if (state.mode === 'local') {
      const res = await fetch(`./api/search?q=${encodeURIComponent(q)}`);
      return await res.json();
    }
    const ql = q.toLowerCase();
    const notes = [];
    for (const item of state.staticSearchIndex) {
      const tHit = item.title.toLowerCase().includes(ql);
      const idx = (item.text || '').toLowerCase().indexOf(ql);
      if (tHit || idx !== -1) {
        const snippet = idx !== -1 ? item.text.slice(Math.max(0, idx - 35), idx + q.length + 80).trim() : (item.text || '').slice(0, 110).trim();
        notes.push({ title: item.title, rel_path: item.rel_path, section: item.section, snippet, score: tHit ? 2 : 1 });
      }
    }
    notes.sort((a, b) => b.score - a.score || a.section.localeCompare(b.section));
    const questions = getAllQuestions().filter((c) => `${c.category} ${c.subtopic || ''} ${c.exp_tag || ''} ${c.title} ${c.answer} ${c.plain || ''}`.toLowerCase().includes(ql));
    return { notes: notes.slice(0, 30), questions: questions.slice(0, 25) };
  }

  async function updateItemStatus(id, status) {
    if (state.mode === 'local') {
      const res = await fetch('./api/progress/item', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
      state.data.progress = (await res.json()).progress;
      return;
    }
    (state.data.progress.item_status = state.data.progress.item_status || {})[id] = status;
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
  }

  async function updateNoteStatus(rel_path, status) {
    if (state.mode === 'local') {
      const res = await fetch('./api/progress/note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rel_path, status }) });
      state.data.progress = (await res.json()).progress;
      return;
    }
    (state.data.progress.note_status = state.data.progress.note_status || {})[rel_path] = status;
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
  }

  async function reviewFlashcard(id, rating) {
    const today = state.data.today || todayIso();
    if (state.mode === 'local') {
      const res = await fetch('./api/flashcards/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, rating }) });
      const json = await res.json();
      state.data.progress = json.progress;
      return json.srs;
    }
    const srs = (state.data.progress.flashcard_srs = state.data.progress.flashcard_srs || {});
    const cur = srs[id] || { reps: 0, interval: 0 };
    srs[id] = learningCore.review(cur,rating,today);
    const question=getAllQuestions().find(q=>q.id===id);
    for(const kid of question?.knowledge_ids||[]) learningCore.event(state.data.progress,kid,rating,today,'review:'+id+':'+Date.now()+':'+kid);
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
    return srs[id];
  }

  async function addQuestion(payload) {
    if (state.mode === 'local') {
      const res = await fetch('./api/questions/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (json.questions) state.data.questions = json.questions;
      return json.question;
    }
    const isExp = !!payload.is_interview_exp;
    const newQ = {
      id: `q-custom-${Date.now()}`,
      num: 1,
      title: payload.title.trim(),
      category: payload.category || 'AI核心',
      subtopic: (payload.subtopic || '').trim() || '自定义补充',
      is_interview_exp: isExp,
      exp_tag: isExp ? ((payload.exp_tag || '').trim() || '面经·自定义重点') : '',
      answer: payload.answer.trim(),
      plain: (payload.plain || '').trim(),
      source_file: '手动录入',
      is_private: payload.category === 'HR面',
    };
    writeLS(STORAGE_CUSTOM_CARDS_KEY, [newQ, ...readLS(STORAGE_CUSTOM_CARDS_KEY, [])]);
    state.data.questions.unshift(newQ);
    state.data.questions.forEach((q, idx) => { q.num = idx + 1; });
    return newQ;
  }

  async function saveQuestionUser(qid, patch) {
    if (state.mode === 'local') {
      const res = await fetch('./api/questions/user_update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: qid, ...patch }) });
      const json = await res.json();
      if (json.progress) state.data.progress = json.progress;
      return json.entry;
    }
    const qMap = (state.data.progress.question_user = state.data.progress.question_user || {});
    qMap[qid] = { ...(qMap[qid] || {}), ...patch, updated_at: todayIso() };
    writeLS(STORAGE_PROGRESS_KEY, state.data.progress);
    return qMap[qid];
  }

  async function importProgressObj(incoming) {
    if (state.mode === 'local') {
      const res = await fetch('./api/progress/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ progress: incoming }) });
      if (!res.ok) throw new Error('Import failed');
      const json = await res.json();
      state.data.progress = json.progress;
      if (json.sections) state.data.sections = json.sections;
      if (json.questions) state.data.questions = json.questions;
      state.noteCache.clear();
      return;
    }
    state.data.progress = learningCore.merge(state.data.progress,incoming,state.data.catalog);
    if (incoming.note_overrides && typeof incoming.note_overrides==='object') writeLS(STORAGE_NOTE_OVERRIDES_KEY,{...readLS(STORAGE_NOTE_OVERRIDES_KEY,{}),...incoming.note_overrides});
    const dedupe=(current,extra,key)=>[...new Map([...current,...extra].map(x=>[x[key],x])).values()];
    if(Array.isArray(incoming.custom_questions)) writeLS(STORAGE_CUSTOM_CARDS_KEY,dedupe(readLS(STORAGE_CUSTOM_CARDS_KEY,[]),incoming.custom_questions,'id'));
    if(Array.isArray(incoming.custom_notes)) writeLS(STORAGE_CUSTOM_NOTES_KEY,dedupe(readLS(STORAGE_CUSTOM_NOTES_KEY,[]),incoming.custom_notes,'rel_path'));
    writeLS(STORAGE_PROGRESS_KEY,state.data.progress);
    state.data.questions=dedupe(state.data.questions, incoming.custom_questions||[],'id');
    state.data.sections=mergeCloudCustomNotesIntoSections(state.data.sections);
    state.noteCache.clear();
  }


  // ---------- Unified curriculum, projects, evidence and study paths ----------
  const learningCore = window.StudyLearning;
  const knowledgeNodes = () => state.data.catalog?.knowledge || [];
  const nodeById = id => knowledgeNodes().find(n=>n.id===id);
  const knowledgeStatus = n => state.data.progress.item_status?.[n.id] || state.data.progress.knowledge_progress?.[n.id]?.status || state.data.progress.note_status?.[n.note_path] || 'not_started';
  const academyToolbar = () => `<div class="academy-tools"><button class="ghost-btn" data-academy="atlas">知识体系</button><button class="ghost-btn" data-academy="projects">项目实战</button><button class="ghost-btn" data-academy="weak">薄弱与错题</button><button class="ghost-btn" data-academy="mock">模拟面试</button></div>`;
  function bindAcademy(root) {
    root.querySelectorAll('[data-academy]').forEach(b=>b.onclick=()=>{state.studyScreen=b.dataset.academy;state.selectedKnowledge=null;switchView('learning');});
    root.querySelectorAll('[data-knowledge]').forEach(b=>b.onclick=()=>openKnowledge(b.dataset.knowledge));
    root.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>{state.selectedProject=b.dataset.project;state.studyScreen='projects';switchView('learning');});
    root.querySelectorAll('[data-kquestion]').forEach(b=>b.onclick=()=>openQuizQuestion(b.dataset.kquestion));
  }
  async function learningEvent(id,kind) {
    const eventId = 'ev-'+Date.now()+'-'+Math.random().toString(36).slice(2);
    if (state.mode==='local') {
      const response=await fetch('./api/learning/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({knowledge_id:id,kind,event_id:eventId})});
      if(!response.ok) throw Error('记录失败');
      state.data.progress=(await response.json()).progress;
    } else {
      learningCore.event(state.data.progress,id,kind,todayIso(),eventId);
      writeLS(STORAGE_PROGRESS_KEY,state.data.progress);
    }
  }
  async function learningSettings(patch,projects) {
    if(state.mode==='local') {
      const r=await fetch('./api/learning/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({settings:patch,project_progress:projects||{}})});
      if(!r.ok)throw Error('保存设置失败');state.data.progress=(await r.json()).progress;
    } else {
      Object.assign(state.data.progress.learning_settings ||= {},patch);
      Object.assign(state.data.progress.project_progress ||= {},projects||{});
      writeLS(STORAGE_PROGRESS_KEY,state.data.progress);
    }
  }
  function renderLearningDashboard(el) {
    const settings=state.data.progress.learning_settings||{mode:'120',day:1};
    const plans=state.data.learning_plans?.plans||[];
    const plan=plans.find(p=>p.id===settings.mode)||plans[2];
    if(!plan){el.textContent='学习路径尚未生成';return;}
    const dayNumber=Math.max(1,Math.min(plan.days.length,Number(settings.day)||1));
    const day=plan.days[dayNumber-1];
    const all=knowledgeNodes(),started=all.filter(n=>knowledgeStatus(n)!=='not_started').length;
    const weak=learningCore.weak(state.data.catalog,state.data.progress).slice(0,4);
    const due=getAllQuestions().filter(q=>state.data.progress.flashcard_srs?.[q.id]?.next_due<=todayIso());
    const titles={algorithm:'算法练习',foundations:'计算机基础',ai:'AI 专业知识',project:'项目实践',review:'复习与复述'};
    const cards=ids=>ids.map(id=>{const n=nodeById(id);return n?`<button class="knowledge-row" data-knowledge="${escapeHtml(id)}"><span class="tag ${n.priority==='P0'?'green':'gray'}">${n.priority}</span><span>${escapeHtml(n.title)}</span><small>${STATUS_META[knowledgeStatus(n)]?.label||'未学习'} →</small></button>`:'';}).join('');
    el.innerHTML=`<div class="study-hero"><div class="lesson-eyebrow">SYSTEMATIC LEARNING / 每日 3 小时</div><h1>从原理到工程，建立可验证的能力</h1><p>16 个能力领域 · 依赖驱动学习 · 算法、后端与 AI 同步推进。短期冲刺用于复习，系统路径用于补齐基础。</p>${academyToolbar()}<div class="learning-controls"><label>学习模式 <select id="study-mode">${plans.map(p=>`<option value="${p.id}" ${p.id===plan.id?'selected':''}>${escapeHtml(p.title)}</option>`).join('')}</select></label><label>学习日 <input id="study-day" type="number" min="1" max="${plan.days.length}" value="${dayNumber}"></label><button class="ghost-btn" id="open-legacy-plan">原 21 天任务与笔记</button></div></div>
    <div class="study-metrics"><div><strong>${all.length}</strong><small>已建知识条目</small></div><div><strong>${started}</strong><small>已有学习记录（非掌握率）</small></div><div><strong>${due.length}</strong><small>已安排且到期的复习题</small></div><div><strong>180 分钟</strong><small>每日预算</small></div></div>
    <div class="budget-strip">${day.activities.map(a=>`<span>${titles[a.kind]} <b>${a.minutes} 分钟</b></span>`).join('')}</div><p class="muted-text">${escapeHtml(day.note)} 可按科研安排暂停学习日；模式切换保留各项掌握度。</p>
    <div class="study-columns"><section class="card"><h2>Day ${dayNumber} · 原理与基础</h2>${cards(day.knowledge_ids)||'<p>今天整理已学原理，补做代码与边界测试。</p>'}<h3>算法练习</h3>${cards(day.algorithm_ids)}<button class="primary-btn" data-project="${day.project_id}">进入今天的项目实践 →</button></section>
    <section class="card"><h2>复习与薄弱点</h2>${cards(weak.length?weak.map(n=>n.id):day.review_knowledge_ids)}<button class="ghost-btn" id="study-due">复习已到期题目 (${due.length})</button>${day.mock_interview?'<p class="tag amber">今天安排阶段模拟面试</p><button class="primary-btn" data-academy="mock">开始模拟面试</button>':''}<p class="muted-text">掌握建议基于分日答题、实践自评和模拟记录，阅读打钩不会直接算已掌握。</p><button class="primary-btn" id="study-next">完成安排，进入下一学习日 →</button></section></div>`;
    bindAcademy(el);
    el.querySelector('#study-mode').onchange=async e=>{await learningSettings({mode:e.target.value,day:1});renderCurrentView();};
    el.querySelector('#study-day').onchange=async e=>{await learningSettings({day:Math.max(1,Math.min(plan.days.length,Number(e.target.value)||1))});renderCurrentView();};
    el.querySelector('#open-legacy-plan').onclick=()=>{state.legacyPlan=true;renderPlan21();};
    el.querySelector('#study-next').onclick=async()=>{await learningSettings({day:Math.min(plan.days.length,dayNumber+1)});renderCurrentView();};
    el.querySelector('#study-due').onclick=()=>{state.cardCategory='DUE';switchView('cards');};
  }
  async function openKnowledge(id) {
    const n=nodeById(id);if(!n){showToast('知识 ID 不存在');return;}
    state.selectedKnowledge=id;state.studyScreen='knowledge';state.knowledgeEditing=false;
    switchView('learning');
    try {const note=await fetchNote(n.note_path);if(state.selectedKnowledge===id){state.academyNote=note;renderAcademy();}}
    catch {document.getElementById('view-learning').textContent='正文读取失败，请重试或检查离线缓存。';}
  }
  function renderKnowledgeAtlas(el) {
    const modules=state.data.catalog.modules;const filter=state.atlasFilter||{};
    let nodes=knowledgeNodes().filter(n=>(!filter.module||filter.module===n.module_id)&&(!filter.priority||filter.priority===n.priority)&&(!filter.status||knowledgeStatus(n)===filter.status));
    const query=(filter.query||'').trim().toLowerCase();if(query)nodes=nodes.filter(n=>`${n.id} ${n.title} ${n.search_text||n.summary}`.toLowerCase().includes(query));
    el.innerHTML=`<div class="study-hero"><div class="lesson-eyebrow">KNOWLEDGE ATLAS / 统一知识体系</div><h1>从知识地图进入每一个原理</h1><p>一级领域 → 二级专题 → 独立知识点。P0 核心、P1 进阶、P2 拓展；内容覆盖与个人掌握分别统计。</p>${academyToolbar()}</div>
    <form id="atlas-filter" class="atlas-filters"><input name="query" aria-label="全局知识搜索" placeholder="搜索正文、标题或稳定 ID，例如 Read View / mysql-readview" value="${escapeHtml(filter.query||'')}"><select name="module" aria-label="知识领域"><option value="">全部领域</option>${modules.map(m=>`<option value="${m.id}" ${filter.module===m.id?'selected':''}>${escapeHtml(m.title)}</option>`).join('')}</select><select name="priority" aria-label="知识优先级"><option value="">全部优先级</option>${['P0','P1','P2'].map(p=>`<option ${filter.priority===p?'selected':''}>${p}</option>`).join('')}</select><select name="status" aria-label="知识掌握度"><option value="">全部状态</option>${Object.entries(STATUS_META).map(([k,v])=>`<option value="${k}" ${filter.status===k?'selected':''}>${v.label}</option>`).join('')}</select><button class="primary-btn">搜索与筛选</button></form>
    <div class="reader-toolbar"><p class="muted-text">匹配 ${nodes.length} / ${knowledgeNodes().length} 个知识点；有正文不代表已经掌握。</p><button class="ghost-btn" id="legacy-library">原始资料与个人笔记</button></div>
    ${modules.map(m=>{const subset=nodes.filter(n=>n.module_id===m.id);if(!subset.length)return '';const started=subset.filter(n=>knowledgeStatus(n)!=='not_started').length;return `<section class="card atlas-module"><div class="reader-toolbar"><h2>${m.order.toString().padStart(2,'0')} · ${escapeHtml(m.title)}</h2><span class="tag gray">正文 ${subset.length}/${subset.length} · 已学 ${started}/${subset.length}</span></div>${m.topics.map(t=>{const children=subset.filter(n=>n.topic_id===t.id);return children.length?`<details class="atlas-topic" ${query||filter.module?'open':''}><summary>${escapeHtml(t.title)} <small>${children.length} 个知识点</small></summary><div class="atlas-leaves">${children.map(n=>`<button class="knowledge-row" data-knowledge="${escapeHtml(n.id)}"><span class="tag ${n.priority==='P0'?'green':n.priority==='P1'?'sky':'gray'}">${n.priority}</span><span><b>${escapeHtml(n.title)}</b><small>${escapeHtml(n.id)} · ${n.prerequisites.length} 项前置</small></span><small>${STATUS_META[knowledgeStatus(n)]?.label}</small></button>`).join('')}</div></details>`:'';}).join('')}</section>`;}).join('')||'<p class="card">没有匹配项，可以缩短关键词或清除筛选。</p>'}`;
    bindAcademy(el);el.querySelector('#atlas-filter').onsubmit=e=>{e.preventDefault();state.atlasFilter=Object.fromEntries(new FormData(e.target));renderKnowledgeAtlas(el);};
    el.querySelector('#legacy-library').onclick=()=>{state.legacyKB=true;state.kbNote=null;switchView('kb');};
  }
  function renderAcademy() {
    const el=document.getElementById('view-learning');
    if(state.studyScreen==='atlas'||!state.studyScreen){renderKnowledgeAtlas(el);return;}
    if(state.studyScreen==='knowledge') {
      const n=nodeById(state.selectedKnowledge);const note=state.academyNote;
      if(!n||!note||note.rel_path!==n.note_path){el.innerHTML='<p class="card">正在读取知识正文…</p>';return;}
      const evidence=state.data.progress.knowledge_progress?.[n.id]||{};
      const prereqs=n.prerequisites.filter(id=>['not_started','learning'].includes(knowledgeStatus(nodeById(id))));
      el.innerHTML=`<div class="kb-reader-panel">${academyToolbar()}<div class="lesson-cover"><div class="lesson-eyebrow">${escapeHtml(n.priority)} / ${escapeHtml(n.id)}</div><h1>${escapeHtml(n.title)}</h1><p>${escapeHtml(n.version_scope)}</p></div>
      ${prereqs.length?`<div class="card"><b>建议先补齐前置知识</b>${prereqs.map(id=>`<button class="ghost-btn" data-knowledge="${id}">${escapeHtml(nodeById(id).title)}</button>`).join('')}</div>`:''}
      <div class="reader-toolbar"><div class="mastery-bar">${Object.entries(STATUS_META).map(([k,v])=>`<button class="m-pill ${knowledgeStatus(n)===k?'active':''}" data-knowledge-status="${k}">${v.label}</button>`).join('')}</div><button class="ghost-btn" id="academy-edit">${state.knowledgeEditing?'保存正文':'直接编辑正文'}</button></div>
      <p class="muted-text">分日答对 ${evidence.correct_dates?.length||0} 次 · 实践自评 ${evidence.practice||0} 次 · 模拟记录 ${evidence.mock||0} 次。自动建议：${STATUS_META[evidence.status||'not_started']?.label}；手动标记独立保留。</p>
      <article id="academy-article" class="md-body ${state.knowledgeEditing?'lesson-wysiwyg':''}" ${state.knowledgeEditing?'contenteditable="true" role="textbox" aria-label="编辑知识正文"':''}>${renderEditableMarkdown(note.markdown)}</article>
      <section class="knowledge-actions card"><h3>用练习验证理解</h3>${n.question_ids.slice(0,5).map(id=>`<button class="ghost-btn" data-kquestion="${escapeHtml(id)}">${escapeHtml(getAllQuestions().find(q=>q.id===id)?.title||'对应面试题')} →</button>`).join('')}<button class="ghost-btn" id="academy-read">记录本次学习</button><button class="ghost-btn" id="academy-practice">记录代码实践（自评）</button><button class="ghost-btn" id="academy-lc" ${n.lc_idx?'':'hidden'}>打开力扣代码记录</button><h3>相关知识与项目</h3>${n.related_ids.map(id=>`<button class="ghost-btn" data-knowledge="${id}">${escapeHtml(nodeById(id).title)}</button>`).join('')}${n.project_ids.map(id=>`<button class="ghost-btn" data-project="${id}">项目：${escapeHtml(state.data.projects.projects.find(p=>p.id===id)?.title||id)}</button>`).join('')}</section></div>`;
      const article=el.querySelector('#academy-article');
      if(state.knowledgeEditing)decorateReadingBlocks(article);else enhanceTextbookArticle(el,article,null,null,n.title);
      bindAcademy(el);
      el.querySelectorAll('[data-knowledge-status]').forEach(b=>b.onclick=async()=>{await updateItemStatus(n.id,b.dataset.knowledgeStatus);renderAcademy();});
      el.querySelector('#academy-read').onclick=async()=>{await learningEvent(n.id,'read');showToast('已记录学习，掌握度由练习证据逐步完善');renderAcademy();};
      el.querySelector('#academy-practice').onclick=async()=>{await learningEvent(n.id,'practice');showToast('已记录实践自评，未自动判定代码正确');renderAcademy();};
      el.querySelector('#academy-edit').onclick=async()=>{if(state.knowledgeEditing){state.academyNote=await saveNoteContent(n.note_path,editableToMarkdown(article));state.knowledgeEditing=false;}else state.knowledgeEditing=true;renderAcademy();};
      el.querySelector('#academy-lc').onclick=()=>{state.lcActiveId=n.lc_idx;switchView('leetcode');};
      return;
    }
    if(state.studyScreen==='projects') {
      const projects=state.data.projects?.projects||[];const p=projects.find(p=>p.id===state.selectedProject);
      el.innerHTML=`<div class="study-hero"><h1>项目实战 · 从接口到交付</h1><p>阶段验收与知识关联同步推进。离线核心已配测试；真实框架、模型与生产容量需独立验证。</p>${academyToolbar()}</div>${p?`<div class="card"><button class="ghost-btn" id="project-back">← 全部项目</button><h2>${escapeHtml(p.title)}</h2><div>${p.milestones.map(m=>`<label class="project-milestone"><input type="checkbox" data-milestone="${m.id}" ${state.data.progress.project_progress?.[m.id]?'checked':''}>${escapeHtml(m.title)}（自评完成）</label>`).join('')}</div><p>${p.code_files.map(file=>`<a href="./${file}" target="_blank" rel="noopener">查看/下载 ${escapeHtml(file)}</a>`).join(' · ')}</p><div class="md-body" id="project-article">${renderEditableMarkdown(p.markdown)}</div></div>`:projects.map(p=>`<section class="card project-card"><span class="tag green">PROJECT ${p.order}</span><h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(p.validation_scope)}</p><p>${p.milestones.map(m=>escapeHtml(m.title)).join(' → ')}</p><button class="primary-btn" data-project="${p.id}">需求、架构、代码与验收 →</button></section>`).join('')}`;
      bindAcademy(el);if(p){el.querySelector('#project-back').onclick=()=>{state.selectedProject=null;renderAcademy();};el.querySelectorAll('[data-milestone]').forEach(box=>box.onchange=async()=>{await learningSettings({}, {[box.dataset.milestone]:box.checked?todayIso():false});});enhanceTextbookArticle(el,el.querySelector('#project-article'),null,null,p.title);}return;
    }
    if(state.studyScreen==='weak') {
      const weak=learningCore.weak(state.data.catalog,state.data.progress);
      const wrong=getAllQuestions().filter(q=>state.data.progress.flashcard_srs?.[q.id]?.last_rating==='again');
      el.innerHTML=`<div class="study-hero"><h1>薄弱分析与错题归纳</h1><p>按最近遗忘、累计错误与优先级排序；尚未开始的知识不冒充“薄弱诊断”。</p>${academyToolbar()}</div><div class="study-columns"><section class="card"><h2>知识薄弱项</h2>${weak.slice(0,20).map(n=>`<button class="knowledge-row" data-knowledge="${n.id}"><span>${escapeHtml(n.title)}</span><small>忘记 ${n.evidence.wrong||0} 次 · 最近 ${escapeHtml(n.evidence.last_date)}</small></button>`).join('')||'<p>还没有学习证据，先完成原理阅读与答题。</p>'}</section><section class="card"><h2>最近错题</h2>${wrong.map(q=>`<button class="knowledge-row" data-kquestion="${q.id}">${escapeHtml(q.title)}</button>`).join('')||'<p>目前没有标记为“忘了”的题目。</p>'}<p>归纳错误时记录：概念混淆、边界遗漏、实现错误或证据缺失，再回到对应原理。</p></section></div>`;bindAcademy(el);return;
    }
    if(state.studyScreen==='mock') {
      const weak=learningCore.weak(state.data.catalog,state.data.progress);
      const candidates=[...new Map([...weak,...knowledgeNodes().filter(n=>n.priority==='P0'&&!n.lc_id)].map(n=>[n.id,n])).values()];
      state.mockIds ||= candidates.slice(0,3).map(n=>n.question_ids[0]);
      const index=state.mockIndex||0,q=getAllQuestions().find(q=>q.id===state.mockIds[index]);
      el.innerHTML=`<div class="study-hero"><h1>阶段模拟面试 · 递进追问</h1><p>先独立口述，再展开参考。评分为自评记录，工作台不冒充自动评审。</p>${academyToolbar()}</div><section class="card">${q?`<span class="tag gray">${index+1} / ${state.mockIds.length}</span><h2>${escapeHtml(q.title)}</h2><textarea class="textarea" aria-label="模拟面试口述草稿" placeholder="先写下你的思路（草稿不自动保存）" rows="5"></textarea><details><summary>展开专业答案与追问</summary><div class="md-body">${renderEditableMarkdown(q.answer)}${(q.followups||[]).map(f=>`<h3>${escapeHtml(f.question)}</h3>${renderEditableMarkdown(f.answer)}`).join('')}</div></details><div class="reader-toolbar"><button class="srs-btn" data-mock-rate="again">未答出</button><button class="srs-btn" data-mock-rate="hard">有遗漏</button><button class="srs-btn" data-mock-rate="good">能解释并举例</button></div>`:'<h2>本轮已完成</h2><p>回答已进入统一复习记录，按薄弱项继续补基础。</p><button class="primary-btn" id="mock-restart">重新选题</button>'}</section>`;bindAcademy(el);
      el.querySelectorAll('[data-mock-rate]').forEach(b=>b.onclick=async()=>{await reviewFlashcard(q.id,b.dataset.mockRate);for(const id of q.knowledge_ids||[])await learningEvent(id,'mock');state.mockIndex=index+1;renderAcademy();});
      const restart=el.querySelector('#mock-restart');if(restart)restart.onclick=()=>{state.mockIds=null;state.mockIndex=0;renderAcademy();};
    }
  }

  // ---------- Metrics ----------
  function getPlanStats() {
    const days = (state.data.plan21 && state.data.plan21.days) || [];
    const doneMap = (state.data.progress && state.data.progress.plan21_done) || {};
    let totalTasks = 0, doneTasks = 0, doneDays = 0;
    let firstTodo = null;
    for (const d of days) {
      let dayDone = 0;
      for (const t of d.tasks) {
        totalTasks++;
        if (doneMap[t.id]) {
          doneTasks++;
          dayDone++;
        } else if (!firstTodo) {
          firstTodo = { day: d, task: t };
        }
      }
      if (dayDone === d.tasks.length && d.tasks.length > 0) doneDays++;
    }
    const currentDayNum = firstTodo ? firstTodo.day.day : (days.length || 1);
    return { totalTasks, doneTasks, doneDays, totalDays: days.length, firstTodo, currentDayNum };
  }

  function getAllQuestions() {
    const raw = (state.data && state.data.questions) || [];
    const uMap = (state.data && state.data.progress && state.data.progress.question_user) || {};
    return raw.map((q) => {
      const u = uMap[q.id];
      if (!u) return q;
      const isExp = typeof u.is_interview_exp === 'boolean' ? u.is_interview_exp : !!q.is_interview_exp;
      const expTag = isExp ? ((u.exp_tag || q.exp_tag || '面经·重点').trim()) : '';
      return { ...q, is_interview_exp: isExp, exp_tag: expTag, user_note: u.note || '' };
    });
  }

  function getQuestionMasteryLevel(qid) {
    const rec = ((state.data && state.data.progress && state.data.progress.flashcard_srs) || {})[qid];
    if (!rec) return 0;
    if (rec.last_rating === 'good') return 3;
    if (rec.last_rating === 'hard') return 2;
    return 1;
  }

  function getQuizMasteredCount() {
    const qs = getAllQuestions();
    return qs.filter((q) => getQuestionMasteryLevel(q.id) >= 3).length;
  }

  function getDueCards() {
    const qs = getAllQuestions();
    const srs = (state.data.progress && state.data.progress.flashcard_srs) || {};
    const today = state.data.today || todayIso();
    // Prioritize reviewed-but-due (again/hard) first, then 🔥 面经重点, then rest
    const due = qs.filter((q) => { const rec = srs[q.id]; return !!rec && !!rec.next_due && rec.next_due <= today; });
    due.sort((a, b) => {
      const ra = srs[a.id], rb = srs[b.id];
      const pa = ra ? (ra.last_rating === 'again' ? 0 : 1) : (a.is_interview_exp ? 2 : 3);
      const pb = rb ? (rb.last_rating === 'again' ? 0 : 1) : (b.is_interview_exp ? 2 : 3);
      return pa - pb || (a.num || 0) - (b.num || 0);
    });
    return due;
  }

  function getFilteredCards() {
    const qs = getAllQuestions();
    let list;
    if (state.cardCategory === 'FILTERED' && Array.isArray(state.cardFilteredIds)) {
      const idSet = new Set(state.cardFilteredIds);
      list = qs.filter((q) => idSet.has(q.id));
    } else if (state.cardCategory === 'DUE') {
      list = getDueCards();
    } else if (state.cardCategory === 'NEW') {
      list = qs.filter(q=>!state.data.progress.flashcard_srs?.[q.id]);
    } else if (state.cardCategory === 'EXP') {
      list = qs.filter((q) => q.is_interview_exp);
    } else if (state.cardCategory === 'ALL') {
      list = qs;
    } else {
      list = qs.filter((q) => q.category === state.cardCategory);
    }
    if (state.cardShuffleOrder && state.cardShuffleOrder.length) {
      const orderMap = new Map(state.cardShuffleOrder.map((id, idx) => [id, idx]));
      list = [...list].sort((a, b) => (orderMap.has(a.id) ? orderMap.get(a.id) : 99999) - (orderMap.has(b.id) ? orderMap.get(b.id) : 99999));
    }
    return list;
  }

  function getLcMasteredCount() {
    const lcMap = (state.data.progress && state.data.progress.leetcode_user) || {};
    return Object.values(lcMap).filter((v) => (v.level || 0) >= 2).length;
  }

  function updateBadges() {
    const dueCount = getDueCards().length;
    const totalNotes = state.data.sections.reduce((acc, s) => acc + s.count, 0);
    const lcDone = getLcMasteredCount();
    const ps = getPlanStats();
    const qs = getAllQuestions();
    const qDone = getQuizMasteredCount();
    document.getElementById('side-plan-badge').textContent = state.data.catalog ? `D${state.data.progress.learning_settings?.day||1}/${state.data.progress.learning_settings?.mode||'120'}` : `${ps.doneTasks}/${ps.totalTasks}`;
    document.getElementById('side-lc-badge').textContent = `${lcDone}/100`;
    const qBadge = document.getElementById('side-quiz-badge');
    if (qBadge) qBadge.textContent = `${qDone}/${qs.length}`;
    document.getElementById('side-kb-badge').textContent = totalNotes;
    document.getElementById('side-kb-badge').title = '知识正文、历史资料与个人笔记的文章总数';
    document.getElementById('side-due-badge').textContent = dueCount;
    document.getElementById('tab-due-dot').classList.toggle('show', dueCount > 0);
    const sub = document.getElementById('brand-mode-sub');
    if (sub) sub.textContent = state.mode === 'cloud' ? '系统学习 · 浏览器本地存储' : '系统学习 · 本机文件存储';
  }

  // ---------- Navigation ----------
  function switchView(view) {
    state.view = view;
    if (view === 'today') state.legacyPlan = false;
    if (view !== 'leetcode') state.lcFromPlan = null;
    if (view === 'kb') { state.kbMobileShowReader = false; state.kbEditing = false; }
    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    document.getElementById(`view-${view}`).classList.add('active');
    document.querySelectorAll('.nav-btn, .tab-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));
    document.getElementById('mobile-header-title').textContent = VIEW_TITLES[view] || 'AI 求职学伴';
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openQuizWithFilter(category = 'ALL', keyword = '', expOnly = false) {
    state.quizCat = category || 'ALL';
    state.quizSearch = keyword || '';
    state.quizExpOnly = !!expOnly;
    state.quizStatus = 'ALL';
    state.quizActiveId = null;
    state.quizRevealed = false;
    state.quizHintShown = false;
    state.quizEditingNote = false;
    switchView('quiz');
  }

  function openQuizQuestion(qid) {
    state.quizActiveId = qid;
    state.quizRevealed = false;
    state.quizHintShown = false;
    state.quizEditingNote = false;
    switchView('quiz');
  }

  function renderCurrentView() {
    if (!state.data) return;
    updateBadges();
    if (state.view === 'today') renderPlan21();
    else if (state.view === 'leetcode') renderLeetCode();
    else if (state.view === 'quiz') renderQuiz();
    else if (state.view === 'cards') renderCards();
    else if (state.view === 'kb') renderKB();
    else if (state.view === 'mindmap') renderMindMapView();
    else if (state.view === 'learning') renderAcademy();
  }

  function openPlanTask(dayObj, task) {
    state.activeLesson = { dayNum: dayObj.day, taskId: task.id };
    state.lessonEditing = true;
    renderPlan21();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function openNoteByPath(relPath, startEditing = false) {
    state.view = 'kb';
    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    document.getElementById('view-kb').classList.add('active');
    document.querySelectorAll('.nav-btn, .tab-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === 'kb'));
    document.getElementById('mobile-header-title').textContent = VIEW_TITLES.kb;
    state.kbNotePath = relPath;
    state.kbMobileShowReader = true;
    state.kbEditing = startEditing;
    state.kbNote = { loading: true, rel_path: relPath };
    renderKB();
    try {
      const note = await fetchNote(relPath);
      state.kbNote = note;
      state.kbSectionId = note.section;
      state.kbEditDraft = note.raw_markdown || note.markdown || '';
      renderKB();
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch {
      state.kbNote = null;
      state.kbMobileShowReader = false;
      showToast('未找到该笔记');
      renderKB();
    }
  }

  function openNoteAsMindMap(relPath) {
    state.mmMode = 'note';
    state.mmNotePath = relPath;
    state.mmNoteData = null;
    state.mmSelectedNode = null;
    switchView('mindmap');
  }

  // ---------- VIEW 1: 21-DAY SPIRAL CHECKLIST & BITE-SIZED LESSON ----------
  function renderPlan21() {
    const el = document.getElementById('view-today');
    if (state.data.catalog && !state.activeLesson && !state.legacyPlan) { renderLearningDashboard(el); return; }
    const days = (state.data.plan21 && state.data.plan21.days) || [];
    const doneMap = (state.data.progress && state.data.progress.plan21_done) || {};
    const lessonEdits = (state.data.progress && state.data.progress.plan21_lesson_edits) || {};

    // Subview B: Single-Topic Micro-Lesson Page (Image 2 Clean Editorial Style!)
    if (state.activeLesson) {
      const dayObj = days.find((d) => d.day === state.activeLesson.dayNum);
      const tIdx = dayObj ? dayObj.tasks.findIndex((t) => t.id === state.activeLesson.taskId) : -1;
      const task = tIdx >= 0 ? dayObj.tasks[tIdx] : null;
      if (!dayObj || !task) { state.activeLesson = null; renderPlan21(); return; }

      const isDone = !!doneMap[task.id];
      const hasEdit = typeof lessonEdits[task.id] === 'string' && lessonEdits[task.id].trim().length > 0;
      const canonical = nodeById(task.knowledge_ids?.[0]);
      const mdContent = hasEdit ? normalizeLegacyLessonMarkdown(lessonEdits[task.id]) : ((canonical?.search_text || task.markdown || '').replace(/^# [^\n]+\n+/,''));
      const tagCol = TAG_STYLE[task.tag] || 'green';

      // Determine next task in this day (or next day's first task)
      let nextPair = null;
      if (tIdx + 1 < dayObj.tasks.length) {
        nextPair = { dayObj, task: dayObj.tasks[tIdx + 1] };
      } else {
        const nextDay = days.find((d) => d.day === dayObj.day + 1);
        if (nextDay && nextDay.tasks.length) nextPair = { dayObj: nextDay, task: nextDay.tasks[0] };
      }

      if (state.lessonEditing) {
        el.innerHTML = `
          <div class="kb-reader-panel lesson-wysiwyg-panel">
            <div class="reader-toolbar">
              <button class="ghost-btn" id="btn-ls-cancel">返回任务</button>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="ghost-btn" data-md-command="bold"><strong>B</strong></button>
                <button type="button" class="ghost-btn" data-md-command="italic"><em>I</em></button>
                <button type="button" class="ghost-btn" data-md-command="insertUnorderedList">• 列表</button>
                ${task.type === 'leetcode' ? `<button type="button" class="ghost-btn green" id="btn-ls-practice">打开题目与代码 →</button>` : ''}
                ${hasEdit ? `<button class="ghost-btn" id="btn-ls-reset">恢复课程原文</button>` : ''}
                <button class="primary-btn" id="btn-ls-save">保存笔记</button>
              </div>
            </div>
            <header class="lesson-cover">
              <div class="lesson-eyebrow">DAY ${dayObj.day} <span> / </span> ${escapeHtml(task.tag)} <span> / </span> 学习笔记</div>
              <h1>${escapeHtml(task.title)}</h1>
              <p>${escapeHtml(task.plain || task.summary || '')}</p>
              <div class="lesson-cover-meta"><span>◷ 约 ${Math.max(3, Math.round(mdContent.length / 260))} 分钟</span><span>知识讲解 · 例题拆解 · 延伸阅读</span>${hasEdit ? '<span>个人笔记</span>' : ''}</div>
            </header>
            <nav class="lesson-section-nav" aria-label="本课目录"></nav>
            <p class="muted-text lesson-editor-hint">点击正文即可编辑 · 表格可横向浏览 · 代码保留缩进 · 修改后点击保存</p>
            <article class="md-body lesson-wysiwyg" id="ls-md-wysiwyg" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true">${renderEditableMarkdown(mdContent)}</article>
          </div>`;
        const editor = document.getElementById('ls-md-wysiwyg');
        decorateReadingBlocks(editor);
        const nav = el.querySelector('.lesson-section-nav');
        editor.querySelectorAll('h2').forEach((heading, i) => {
          heading.id = `lesson-section-${i}`;
          const button = document.createElement('button');
          button.type = 'button'; button.textContent = `0${i + 1}  ${heading.textContent}`;
          button.onclick = () => heading.scrollIntoView({behavior: 'smooth', block: 'start'});
          nav.append(button);
        });
        editor.addEventListener('keydown', event => {
          const selection = window.getSelection();
          const node = selection && selection.anchorNode;
          const element = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
          if (element && element.closest('pre') && (event.key === 'Tab' || event.key === 'Enter')) {
            event.preventDefault(); document.execCommand('insertText', false, event.key === 'Tab' ? '    ' : '\n');
          }
        });
        editor.addEventListener('paste', event => {
          event.preventDefault();
          document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
        });
        document.getElementById('btn-ls-cancel').onclick = () => { state.lessonEditing = false; renderPlan21(); };
        el.querySelectorAll('[data-md-command]').forEach((button) => {
          button.addEventListener('mousedown', (event) => event.preventDefault());
          button.onclick = () => { editor.focus(); document.execCommand(button.dataset.mdCommand, false, null); };
        });
        editor.addEventListener('click', (event) => { if (event.target.closest('a')) { event.preventDefault(); showToast('阅读模式中可打开链接；点击保存笔记进入阅读'); } });
        document.getElementById('btn-ls-save').onclick = async () => {
          await saveLessonEdit(task.id, editableToMarkdown(editor));
          state.lessonEditing = false;
          showToast('学习笔记已保存');
          renderPlan21();
        };
        const reset = document.getElementById('btn-ls-reset');
        if (reset) reset.onclick = async () => { await saveLessonEdit(task.id, ''); state.lessonEditing = false; showToast('已恢复课程原文'); renderPlan21(); };
        const practice = document.getElementById('btn-ls-practice');
        if (practice) practice.onclick = () => {
          state.lcActiveId = task.lc_idx;
          state.lcEditingCode = false;
          state.lcFromPlan = { dayNum: dayObj.day, taskId: task.id, dayTitle: dayObj.title };
          state.view = 'leetcode';
          document.querySelectorAll('.view').forEach((view) => view.classList.remove('active'));
          document.getElementById('view-leetcode').classList.add('active');
          document.querySelectorAll('.nav-btn, .tab-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === 'leetcode'));
          document.getElementById('mobile-header-title').textContent = `Day ${dayObj.day} · 力扣`;
          renderLeetCode();
          window.scrollTo({ top: 0, behavior: 'instant' });
        };
        return;
      }

      const htmlBody = renderEditableMarkdown(mdContent);
      const estMins = Math.max(task.mins || 5, Math.round(mdContent.length / 320));
      const kwList = Array.isArray(task.keywords) ? task.keywords : [];

      el.innerHTML = `
        <div class="kb-reader-panel">
          <div class="reader-toolbar">
            <button class="ghost-btn" id="btn-ls-back">← 返回 Day ${dayObj.day} 清单</button>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button class="ghost-btn warm" id="btn-ls-edit">编辑/补充笔记</button>
              ${task.related_quiz ? `<button class="ghost-btn green" id="btn-ls-quiz">刷对应面试题 →</button>` : ''}
              ${task.related_note ? `<button class="ghost-btn" id="btn-ls-full">看深入长文 ↗</button>` : ''}
            </div>
          </div>

          <div class="article-summary-card">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="tag ${tagCol}">${escapeHtml(task.tag)}</span>
              <span class="tag gray">Day ${dayObj.day} · 第 ${tIdx + 1}/4 项</span>
              <span class="tag gray">深度精读约 ${estMins} 分钟</span>
              ${hasEdit ? `<span class="tag green">已补充个人笔记</span>` : ''}
              ${isDone ? `<span class="tag green">✓ 已打钩完成</span>` : ''}
            </div>
            <h1 style="margin:10px 0 6px;font-size:23px;line-height:1.35;">${escapeHtml(task.title)}</h1>
            <div class="article-summary-goal">${escapeHtml(task.summary || task.plain)}</div>
            ${kwList.length ? `<div class="article-kw-row">${kwList.map((kw) => `<span class="tag gray" style="font-size:11.5px;"># ${escapeHtml(kw)}</span>`).join('')}</div>` : ''}
          </div>

          <details class="mobile-toc" id="ls-toc-mobile"></details>

          <div class="article-layout">
            <div class="article-main">
              <article class="md-body" id="ls-md-article">${htmlBody}</article>
            </div>
            <aside class="article-toc-side" id="ls-toc-side"></aside>
          </div>

          <div class="lesson-footer-bar">
            <button class="ghost-btn" id="btn-ls-toggle">${isDone ? '取消打钩' : '仅打钩返回清单'}</button>
            <button class="primary-btn" id="btn-ls-done-next" style="padding:11px 22px;font-size:14.5px;">
              ${nextPair
                ? `✓ 学完打钩，进入下一项（${nextPair.dayObj.day === dayObj.day ? nextPair.task.tag : 'Day ' + nextPair.dayObj.day}）→`
                : '✓ 全部 21 天通关打钩！'}
            </button>
          </div>
        </div>
      `;

      enhanceTextbookArticle(
        el,
        document.getElementById('ls-md-article'),
        document.getElementById('ls-toc-side'),
        document.getElementById('ls-toc-mobile'),
        task.title,
      );

      document.getElementById('btn-ls-back').onclick = () => { state.activeLesson = null; renderPlan21(); };
      document.getElementById('btn-ls-edit').onclick = () => { state.lessonEditing = true; renderPlan21(); };
      const fullBtn = document.getElementById('btn-ls-full');
      if (fullBtn) fullBtn.onclick = () => openNoteByPath(task.related_note);
      const quizBtn = document.getElementById('btn-ls-quiz');
      if (quizBtn && task.related_quiz) quizBtn.onclick = () => openQuizWithFilter(task.related_quiz.category, task.related_quiz.keyword);

      document.getElementById('btn-ls-toggle').onclick = async () => {
        await togglePlanTask(task.id, !isDone);
        showToast(!isDone ? '已打钩完成！' : '已取消打钩');
        state.activeLesson = null;
        renderPlan21();
        updateBadges();
      };

      document.getElementById('btn-ls-done-next').onclick = async () => {
        if (!isDone) await togglePlanTask(task.id, true);
        updateBadges();
        const updatedDone = state.data.progress.plan21_done || {};
        const dayFinished = dayObj.tasks.every((t) => updatedDone[t.id]);
        if (dayFinished && (!nextPair || nextPair.dayObj.day !== dayObj.day)) {
          showToast(`太棒了！Day ${dayObj.day} 全部 4 项已通关！`);
          state.activeLesson = null;
          renderPlan21();
        } else if (nextPair) {
          showToast('已打钩，继续下一项！');
          openPlanTask(nextPair.dayObj, nextPair.task);
        } else {
          showToast('恭喜完成全部 21 天速通！');
          state.activeLesson = null;
          renderPlan21();
        }
      };
      return;
    }

    // Subview A: Homepage 21-Day Checklist (Super Clean, Freshman-Friendly!)
    const ps = getPlanStats();
    const pct = ps.totalTasks ? Math.round((ps.doneTasks / ps.totalTasks) * 100) : 0;

    const visibleDays = days.filter((d) => {
      if (state.planWeekFilter !== 'ALL' && String(d.week) !== state.planWeekFilter) return false;
      if (state.planOnlyTodo && d.tasks.every((t) => doneMap[t.id])) return false;
      return true;
    });

    el.innerHTML = `
      <div class="plan-hero">
        <div class="plan-hero-top">
          <div>
            <h1 class="plan-hero-title">21 天 AI 应用高频速通</h1>
            <div class="muted-text">每天 4 条螺旋递进任务（Python/八股 + 大模型/RAG/Agent + 力扣100），点进去学完直接打钩，不怕中断！</div>
          </div>
          <span class="tag green" style="padding:6px 14px;font-size:13px;">已通关 ${ps.doneDays} / ${ps.totalDays} 天</span>
        </div>

        <div class="plan-stats-line">
          <span>总进度：已完成 ${ps.doneTasks} / ${ps.totalTasks} 个知识点</span>
          <span style="color:var(--primary);">${pct}%</span>
        </div>
        <div class="progress-bar" style="margin:0;"><div class="progress-fill" style="width:${pct}%;background:var(--primary);"></div></div>

        ${ps.firstTodo ? `
          <div class="plan-next-bar">
            <div style="min-width:0;">
              <div style="font-size:12px;color:var(--text-2);font-weight:600;">下一步就点这里（Day ${ps.firstTodo.day.day}）</div>
              <div style="font-size:15px;font-weight:750;margin-top:2px;">[${escapeHtml(ps.firstTodo.task.tag)}] ${escapeHtml(ps.firstTodo.task.title)}</div>
            </div>
            <button class="primary-btn" id="btn-hero-start-next" style="flex-shrink:0;">立即学习这一节 →</button>
          </div>
        ` : `
          <div class="plan-next-bar">
            <div style="font-weight:750;color:var(--green);">全部 21 天 84 个核心任务已通关！去刷力扣 100 和碎片闪卡巩固吧！</div>
          </div>
        `}
      </div>

      <div class="pill-row">
        <button class="pill-btn ${state.planWeekFilter === 'ALL' ? 'active' : ''}" data-wk="ALL">全部 21 天</button>
        <button class="pill-btn ${state.planWeekFilter === '1' ? 'active' : ''}" data-wk="1">第 1 周 · 全局破冰 (Day 1–7)</button>
        <button class="pill-btn ${state.planWeekFilter === '2' ? 'active' : ''}" data-wk="2">第 2 周 · 框架深入 (Day 8–14)</button>
        <button class="pill-btn ${state.planWeekFilter === '3' ? 'active' : ''}" data-wk="3">第 3 周 · 进阶冲刺 (Day 15–21)</button>
        <button class="pill-btn warm ${state.planOnlyTodo ? 'active' : ''}" id="btn-toggle-todo">${state.planOnlyTodo ? '✓ 仅看未完成' : '仅看未完成'}</button>
      </div>

      ${visibleDays.length === 0 ? `<div class="card" style="text-align:center;padding:36px;"><p class="muted-text">当前筛选下的任务都完成啦！</p></div>` : visibleDays.map((d) => {
        const doneCnt = d.tasks.filter((t) => doneMap[t.id]).length;
        const allDone = doneCnt === d.tasks.length;
        const isCurrent = d.day === ps.currentDayNum;
        const isCollapsed = state.collapsedDays.has(d.day);

        return `
          <div class="day-card ${isCurrent ? 'current-day' : ''} ${allDone ? 'all-done' : ''}">
            <div class="day-head" data-toggle-day="${d.day}">
              <div class="day-head-left">
                <span class="day-num-pill">Day ${d.day}</span>
                <div style="min-width:0;">
                  <div class="day-title">${escapeHtml(d.title)}${isCurrent ? ' <span class="tag" style="margin-left:6px;font-size:11px;">当前进度</span>' : ''}</div>
                  <div class="day-goal">${escapeHtml(d.goal)}</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                <span class="tag ${allDone ? 'green' : doneCnt > 0 ? 'amber' : 'gray'}">${allDone ? '✓ 已通关' : `${doneCnt} / ${d.tasks.length}`}</span>
                <span style="color:var(--text-3);font-size:13px;">${isCollapsed ? '▸' : '▾'}</span>
              </div>
            </div>

            ${!isCollapsed ? `
              <div class="task-list">
                ${d.tasks.map((t) => {
                  const checked = !!doneMap[t.id];
                  const tCol = TAG_STYLE[t.tag] || 'green';
                  return `
                    <div class="task-row ${checked ? 'done' : ''}" data-open-day="${d.day}" data-open-task="${escapeHtml(t.id)}">
                      <button class="chk-circle ${checked ? 'checked' : ''}" data-chk-id="${escapeHtml(t.id)}" title="${checked ? '取消打钩' : '直接打钩'}">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      </button>
                      <div class="task-body">
                        <div class="task-title-line">
                          <span class="tag ${tCol}" style="font-size:11px;padding:2px 8px;">${escapeHtml(t.tag)}</span>
                          <span class="task-name">${escapeHtml(t.title)}</span>
                          <span style="font-size:11.5px;color:var(--text-3);">${t.mins}分钟</span>
                        </div>
                        <div class="task-sub">${escapeHtml(t.plain)}</div>
                      </div>
                      <span class="task-go">${t.type === 'leetcode' ? '去刷题 ›' : '去学习 ›'}</span>
                    </div>`;
                }).join('')}
              </div>
            ` : ''}
          </div>`;
      }).join('')}
    `;

    const startNext = document.getElementById('btn-hero-start-next');
    if (startNext && ps.firstTodo) startNext.onclick = () => openPlanTask(ps.firstTodo.day, ps.firstTodo.task);

    el.querySelectorAll('[data-wk]').forEach((b) => {
      b.onclick = () => { state.planWeekFilter = b.getAttribute('data-wk'); renderPlan21(); };
    });
    document.getElementById('btn-toggle-todo').onclick = () => { state.planOnlyTodo = !state.planOnlyTodo; renderPlan21(); };

    el.querySelectorAll('[data-toggle-day]').forEach((h) => {
      h.onclick = () => {
        const dNum = Number(h.getAttribute('data-toggle-day'));
        if (state.collapsedDays.has(dNum)) state.collapsedDays.delete(dNum);
        else state.collapsedDays.add(dNum);
        renderPlan21();
      };
    });

    el.querySelectorAll('[data-chk-id]').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const tid = btn.getAttribute('data-chk-id');
        const nextVal = !doneMap[tid];
        await togglePlanTask(tid, nextVal);
        showToast(nextVal ? '✓ 已打钩完成！' : '已取消打钩');
        renderPlan21();
        updateBadges();
      };
    });

    el.querySelectorAll('[data-open-task]').forEach((row) => {
      row.onclick = () => {
        const dNum = Number(row.getAttribute('data-open-day'));
        const tid = row.getAttribute('data-open-task');
        const dayObj = days.find((d) => d.day === dNum);
        const task = dayObj && dayObj.tasks.find((t) => t.id === tid);
        if (dayObj && task) openPlanTask(dayObj, task);
      };
    });
  }

  // ---------- VIEW 2: LEETCODE HOT 100 ----------
  function renderDots3(lvl) {
    const c1 = lvl >= 1 ? (lvl === 1 ? 'lit-1' : 'lit-2') : '';
    const c2 = lvl >= 2 ? 'lit-2' : '';
    const c3 = lvl >= 3 ? 'lit-3' : '';
    return `<span class="dots-3" title="${LC_LEVELS[lvl]?.label || '未开始'}"><span class="d-dot ${c1}"></span><span class="d-dot ${c2}"></span><span class="d-dot ${c3}"></span></span>`;
  }

  function renderLeetCode() {
    const el = document.getElementById('view-leetcode');
    const all = state.data.hot100 || [];
    const lcUser = (state.data.progress && state.data.progress.leetcode_user) || {};
    const doneMap = (state.data.progress && state.data.progress.plan21_done) || {};

    if (state.lcActiveId != null) {
      const idxInAll = all.findIndex((p) => p.idx === state.lcActiveId);
      const prob = all[idxInAll];
      if (!prob) { state.lcActiveId = null; renderLeetCode(); return; }

      const userRec = lcUser[String(prob.lc_id)] || {};
      const lvl = userRec.level || 0;
      const hasCustomCode = typeof userRec.code === 'string' && userRec.code.trim().length > 0 && userRec.code.trim() !== prob.code.trim();
      const displayCode = (typeof userRec.code === 'string' && userRec.code.trim()) ? userRec.code : prob.code;
      const userNote = userRec.note || '';
      const fromPlan = state.lcFromPlan;
      const planTaskDone = fromPlan ? !!doneMap[fromPlan.taskId] : false;

      el.innerHTML = `
        ${fromPlan ? `
          <div class="lc-from-day-banner">
            <div><strong>Day ${fromPlan.dayNum} 每日任务</strong> · 刷完这题直接点右侧打钩返回清单</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="ghost-btn" id="lc-ret-plan">← 返回 Day ${fromPlan.dayNum}</button>
              <button class="primary-btn" id="lc-done-ret-plan">${planTaskDone ? '✓ 已打钩，返回清单' : '✓ 刷完打钩并返回清单'}</button>
            </div>
          </div>
        ` : ''}

        <div class="reader-toolbar" style="border:none;padding-bottom:6px;margin-bottom:8px;">
          <button class="ghost-btn" id="lc-back-list">← 返回完整题库</button>
          <a class="ghost-btn warm" href="${escapeHtml(prob.url)}" target="_blank" rel="noopener" style="text-decoration:none;">去力扣原题 ↗</a>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <div>
              <div class="muted-text">Hot 100 · 第 ${prob.idx} 题（LC ${prob.lc_id}）</div>
              <h2 style="margin:4px 0 0;font-size:22px;">${escapeHtml(prob.title)}</h2>
            </div>
            ${renderDots3(lvl)}
          </div>

          <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;">
            <span class="tag ${prob.difficulty === '简单' ? 'green' : prob.difficulty === '中等' ? 'amber' : 'peach'}">${escapeHtml(prob.difficulty)}</span>
            <span class="tag gray">${escapeHtml(prob.pattern)}</span>
            <span class="tag sky">时间 ${escapeHtml(prob.time_complexity)}</span>
            <span class="tag lavender">空间 ${escapeHtml(prob.space_complexity)}</span>
          </div>

          <div class="lc-level-bar">
            ${LC_LEVELS.map((lv) => `<button class="lc-lvl-btn ${lvl === lv.lvl ? 'active' : ''}" data-lvl="${lv.lvl}">${lv.lvl === 0 ? '未开始' : lv.lvl + '·' + lv.label}</button>`).join('')}
          </div>

          <div class="callout coral">
            <div class="callout-label">题目描述</div>
            <div class="callout-text">${escapeHtml(prob.desc)}</div>
          </div>

          <div class="callout">
            <div class="callout-label">速记方法 / 10 秒记忆口诀</div>
            <div class="callout-text"><strong>${escapeHtml(prob.mnemonic)}</strong></div>
          </div>

          <div class="callout green">
            <div class="callout-label">核心题解思路</div>
            <div class="callout-text">${escapeHtml(prob.idea)}</div>
          </div>

          <div style="margin-top:18px;">
            <div class="section-header" style="margin-bottom:10px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="margin:0;font-size:16px;">Python 代码</h3>
                <span class="tag ${hasCustomCode ? 'green' : 'gray'}">${hasCustomCode ? '我的专属版本' : '参考标准版本'}</span>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                ${!state.lcEditingCode ? `
                  <button class="ghost-btn warm" id="lc-btn-edit-code">编辑我的版本</button>
                  <button class="ghost-btn" id="lc-btn-copy-code">复制代码</button>
                ` : `
                  ${hasCustomCode ? `<button class="ghost-btn" id="lc-btn-reset-code">恢复参考代码</button>` : ''}
                  <button class="ghost-btn" id="lc-btn-cancel-code">取消</button>
                  <button class="primary-btn" id="lc-btn-save-code">保存我的代码</button>
                `}
              </div>
            </div>

            ${state.lcEditingCode ? `
              <textarea class="code-editor-area" id="lc-code-ta" spellcheck="false">${escapeHtml(displayCode)}</textarea>
              <label class="field-label">我的个人易错备注</label>
              <input class="input" id="lc-note-inp" value="${escapeHtml(userNote)}" placeholder="例如：别忘了回溯存答案要 path.copy()！" />
            ` : `
              <div class="md-body"><pre><code>${escapeHtml(displayCode)}</code></pre></div>
              ${userNote ? `<div class="callout" style="margin-top:10px;"><div class="callout-label">我的个人易错备注</div><div class="callout-text">${escapeHtml(userNote)}</div></div>` : ''}
            `}
          </div>

          <div style="display:flex;justify-content:space-between;margin-top:20px;padding-top:14px;border-top:1px solid var(--border);">
            <button class="ghost-btn" id="lc-prev-prob" ${idxInAll <= 0 ? 'disabled style="opacity:0.45;"' : ''}>← 上一题</button>
            <button class="ghost-btn" id="lc-next-prob" ${idxInAll >= all.length - 1 ? 'disabled style="opacity:0.45;"' : ''}>下一题 →</button>
          </div>
        </div>
      `;

      const retBtn = document.getElementById('lc-ret-plan');
      if (retBtn) retBtn.onclick = () => { state.lcFromPlan = null; switchView('today'); };
      const doneRetBtn = document.getElementById('lc-done-ret-plan');
      if (doneRetBtn && fromPlan) {
        doneRetBtn.onclick = async () => {
          await togglePlanTask(fromPlan.taskId, true);
          if (lvl < 1) await saveLeetcodeEntry(prob.lc_id, { level: 1 });
          showToast(`Day ${fromPlan.dayNum} 刷题任务已打钩！`);
          state.lcFromPlan = null;
          switchView('today');
        };
      }

      document.getElementById('lc-back-list').onclick = () => { state.lcActiveId = null; state.lcEditingCode = false; state.lcFromPlan = null; renderLeetCode(); };
      el.querySelectorAll('.lc-lvl-btn').forEach((b) => {
        b.onclick = async () => {
          const nextLvl = Number(b.getAttribute('data-lvl'));
          await saveLeetcodeEntry(prob.lc_id, { level: nextLvl });
          showToast(`已标记：${LC_LEVELS[nextLvl].label}`);
          renderLeetCode();
          updateBadges();
        };
      });
      const editBtn = document.getElementById('lc-btn-edit-code');
      if (editBtn) editBtn.onclick = () => { state.lcEditingCode = true; renderLeetCode(); };
      const copyBtn = document.getElementById('lc-btn-copy-code');
      if (copyBtn) copyBtn.onclick = () => { navigator.clipboard?.writeText(displayCode); showToast('Python 代码已复制'); };
      const cancelBtn = document.getElementById('lc-btn-cancel-code');
      if (cancelBtn) cancelBtn.onclick = () => { state.lcEditingCode = false; renderLeetCode(); };
      const ta = document.getElementById('lc-code-ta');
      if (ta) {
        ta.addEventListener('keydown', (e) => {
          if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 4; }
        });
      }
      const saveBtn = document.getElementById('lc-btn-save-code');
      if (saveBtn) saveBtn.onclick = async () => {
        await saveLeetcodeEntry(prob.lc_id, { code: document.getElementById('lc-code-ta').value, note: document.getElementById('lc-note-inp').value });
        state.lcEditingCode = false; showToast('已记住你的专属版本代码！'); renderLeetCode();
      };
      const resetBtn = document.getElementById('lc-btn-reset-code');
      if (resetBtn) resetBtn.onclick = async () => { await saveLeetcodeEntry(prob.lc_id, { code: prob.code }); state.lcEditingCode = false; showToast('已恢复参考标准代码'); renderLeetCode(); };
      const prevBtn = document.getElementById('lc-prev-prob');
      if (prevBtn && idxInAll > 0) prevBtn.onclick = () => { state.lcActiveId = all[idxInAll - 1].idx; state.lcEditingCode = false; renderLeetCode(); window.scrollTo(0, 0); };
      const nextBtn = document.getElementById('lc-next-prob');
      if (nextBtn && idxInAll < all.length - 1) nextBtn.onclick = () => { state.lcActiveId = all[idxInAll + 1].idx; state.lcEditingCode = false; renderLeetCode(); window.scrollTo(0, 0); };
      return;
    }

    const patterns = [...new Set(all.map((p) => p.pattern))];
    const filtered = all.filter((p) => {
      if (state.lcDiff !== 'ALL' && p.difficulty !== state.lcDiff) return false;
      if (state.lcPattern !== 'ALL' && p.pattern !== state.lcPattern) return false;
      const lvl = (lcUser[String(p.lc_id)] && lcUser[String(p.lc_id)].level) || 0;
      if (state.lcStatus !== 'ALL' && String(lvl) !== state.lcStatus) return false;
      if (state.lcSearch.trim()) {
        const q = state.lcSearch.trim().toLowerCase();
        if (!`${p.idx} ${p.lc_id} ${p.title} ${p.pattern} ${p.mnemonic}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    el.innerHTML = `
      <div class="lc-header">
        <div>
          <h2 class="lc-big-title">完整题库 · 力扣 Hot 100</h2>
          <div class="muted-text" style="margin-top:3px;">只刷最经典的 100 题，每题自带速记口诀与可编辑个人专属 Python 代码</div>
        </div>
        <span class="tag green" style="padding:6px 14px;font-size:13px;">已独立掌握 ${getLcMasteredCount()} / ${all.length}</span>
      </div>

      <div class="search-bar" style="margin-bottom:10px;">
        <input class="input" id="lc-search-inp" value="${escapeHtml(state.lcSearch)}" placeholder="搜索题号、题名或模式（如 146、LRU、双指针、接雨水）..." />
        ${state.lcSearch ? `<button class="ghost-btn" id="lc-clear-search" style="flex-shrink:0;">清空</button>` : ''}
      </div>

      <div class="lc-filters">
        <select class="lc-select" id="lc-f-diff">
          <option value="ALL" ${state.lcDiff === 'ALL' ? 'selected' : ''}>全部难度</option>
          <option value="简单" ${state.lcDiff === '简单' ? 'selected' : ''}>简单</option>
          <option value="中等" ${state.lcDiff === '中等' ? 'selected' : ''}>中等</option>
          <option value="困难" ${state.lcDiff === '困难' ? 'selected' : ''}>困难</option>
        </select>
        <select class="lc-select" id="lc-f-pat">
          <option value="ALL" ${state.lcPattern === 'ALL' ? 'selected' : ''}>全部模式</option>
          ${patterns.map((pt) => `<option value="${escapeHtml(pt)}" ${state.lcPattern === pt ? 'selected' : ''}>${escapeHtml(pt)}</option>`).join('')}
        </select>
        <select class="lc-select" id="lc-f-st">
          <option value="ALL" ${state.lcStatus === 'ALL' ? 'selected' : ''}>全部状态</option>
          <option value="0" ${state.lcStatus === '0' ? 'selected' : ''}>未开始</option>
          <option value="1" ${state.lcStatus === '1' ? 'selected' : ''}>看懂思路</option>
          <option value="2" ${state.lcStatus === '2' ? 'selected' : ''}>独立 AC</option>
          <option value="3" ${state.lcStatus === '3' ? 'selected' : ''}>默写秒杀</option>
        </select>
        <span class="lc-count">${filtered.length} 题</span>
      </div>

      <div class="lc-list-card">
        ${filtered.length === 0 ? `<div style="padding:36px;text-align:center;" class="muted-text">没有符合条件的题目</div>` : filtered.map((p) => {
          const rec = lcUser[String(p.lc_id)] || {};
          const lvl = rec.level || 0;
          const customized = typeof rec.code === 'string' && rec.code.trim() && rec.code.trim() !== p.code.trim();
          return `
            <div class="lc-row" data-lc-idx="${p.idx}">
              <span class="lc-idx">${p.idx}</span>
              <div class="lc-row-main">
                <div class="lc-row-title">
                  <span>${escapeHtml(p.title)}</span>
                  ${customized ? `<span class="tag green" style="font-size:10.5px;padding:1px 7px;">自定代码</span>` : ''}
                </div>
                <div class="lc-row-meta">
                  <span class="diff-${p.difficulty}">${p.difficulty}</span>
                  <span style="color:var(--text-2);">${escapeHtml(p.pattern)}</span>
                  <span style="color:var(--text-3);">LC ${p.lc_id}</span>
                </div>
              </div>
              ${renderDots3(lvl)}
              <span class="lc-chevron">›</span>
            </div>`;
        }).join('')}
      </div>
    `;

    const sInp = document.getElementById('lc-search-inp');
    if (sInp) sInp.oninput = (e) => { state.lcSearch = e.target.value; renderLeetCode(); const r = document.getElementById('lc-search-inp'); if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); } };
    const clr = document.getElementById('lc-clear-search');
    if (clr) clr.onclick = () => { state.lcSearch = ''; renderLeetCode(); };
    document.getElementById('lc-f-diff').onchange = (e) => { state.lcDiff = e.target.value; renderLeetCode(); };
    document.getElementById('lc-f-pat').onchange = (e) => { state.lcPattern = e.target.value; renderLeetCode(); };
    document.getElementById('lc-f-st').onchange = (e) => { state.lcStatus = e.target.value; renderLeetCode(); };
    el.querySelectorAll('.lc-row').forEach((row) => {
      row.onclick = () => { state.lcActiveId = Number(row.getAttribute('data-lc-idx')); state.lcEditingCode = false; state.lcFromPlan = null; renderLeetCode(); window.scrollTo(0, 0); };
    });
  }

  // ---------- VIEW 3: INTERVIEW QUIZ BANK (UNIFIED PRACTICE + SELF-TEST) ----------
  function getFilteredQuizList() {
    const all = getAllQuestions();
    return all.filter((q) => {
      if (state.quizCat !== 'ALL' && q.category !== state.quizCat) return false;
      if (state.quizExpOnly && !q.is_interview_exp) return false;
      const lvl = getQuestionMasteryLevel(q.id);
      if (state.quizStatus !== 'ALL' && String(lvl) !== state.quizStatus) return false;
      if (state.quizSearch.trim()) {
        const kw = state.quizSearch.trim().toLowerCase();
        const hay = `${q.num} ${q.title} ${q.category} ${q.subtopic || ''} ${q.exp_tag || ''} ${q.plain || ''} ${q.answer}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function renderQuiz() {
    const el = document.getElementById('view-quiz');
    const all = getAllQuestions();
    const filtered = getFilteredQuizList();
    const srsMap = (state.data.progress && state.data.progress.flashcard_srs) || {};
    const expTotal = all.filter((q) => q.is_interview_exp).length;
    const masteredTotal = getQuizMasteredCount();

    // Detail Self-Test View
    if (state.quizActiveId) {
      const q = all.find((item) => item.id === state.quizActiveId);
      if (!q) {
        state.quizActiveId = null;
        renderQuiz();
        return;
      }
      const navList = filtered.some((x) => x.id === q.id) ? filtered : all;
      const curIdx = navList.findIndex((x) => x.id === q.id);
      const lvl = getQuestionMasteryLevel(q.id);
      const srs = srsMap[q.id];
      const catColor = QUIZ_CAT_COLOR[q.category] || 'green';
      const ansHtml = renderEditableMarkdown(q.answer);

      el.innerHTML = `
        <div class="reader-toolbar" style="border:none;padding-bottom:6px;margin-bottom:8px;">
          <button class="ghost-btn" id="qz-back-list">← 返回面试题库</button>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button class="ghost-btn" id="qz-random-next">🎲 随机抽题</button>
            <button class="quiz-exp-pill ${q.is_interview_exp ? 'active' : ''}" id="qz-toggle-exp" style="padding:6px 12px;font-size:12.5px;">
              ${q.is_interview_exp ? '🔥 已划面经重点' : '+ 划为面经重点'}
            </button>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
              <span class="tag gray">#${q.num}</span>
              <span class="tag ${catColor}">${escapeHtml(q.category)}</span>
              ${q.subtopic ? `<span class="tag gray">${escapeHtml(q.subtopic)}</span>` : ''}
              ${q.is_interview_exp ? `<span class="tag exp-hot" id="qz-edit-exp-tag" title="点击修改面经来源标签" style="cursor:pointer;">🔥 ${escapeHtml(q.exp_tag || '面经重点')} ✎</span>` : ''}
            </div>
            ${renderDots3(lvl)}
          </div>

          <h2 style="margin:6px 0 8px;font-size:21px;line-height:1.45;">${escapeHtml(q.title)}</h2>
          <div class="muted-text" style="font-size:12.5px;margin-bottom:10px;">
            ${srs ? `上次复习：${srs.last_review} · 间隔 ${srs.interval} 天 · 下次复习 ${srs.next_due}` : '尚未刷过 · 建议先口述 30 秒再看参考答案'}
          </div>

          ${!state.quizRevealed ? `
            <div class="quiz-veil">
              <div class="quiz-veil-title">先别看答案，试着在心里口述一遍！</div>
              <div class="quiz-veil-sub">建议按「一句话结论 → 核心原理/做法 → 实战场景或追问」的 3 步结构在脑海里过一遍，再点下方对照标准答案。</div>
              ${q.plain && state.quizHintShown ? `
                <div class="callout green" style="width:100%;max-width:560px;text-align:left;margin:4px 0 0;">
                  <div class="callout-label">一句话思路提示</div>
                  <div class="callout-text">${escapeHtml(q.plain)}</div>
                </div>
              ` : ''}
              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
                ${q.plain && !state.quizHintShown ? `<button class="ghost-btn" id="qz-show-hint">先看一句话提示</button>` : ''}
                <button class="primary-btn" id="qz-reveal-btn" style="padding:11px 24px;font-size:14.5px;">揭晓参考答案</button>
              </div>
            </div>
          ` : `
            ${q.plain ? `
              <div class="callout green" style="margin-top:12px;">
                <div class="callout-label">一句话速记 / 大白话</div>
                <div class="callout-text">${escapeHtml(q.plain)}</div>
              </div>
            ` : ''}

            <article class="md-body" style="margin-top:12px;">${ansHtml}</article>

            <div class="quiz-note-box">
              <div class="section-header" style="margin-bottom:8px;">
                <strong style="font-size:14px;">我的口述笔记 / 个人速记</strong>
                ${!state.quizEditingNote
                  ? `<button class="ghost-btn warm" id="qz-edit-note" style="padding:4px 11px;font-size:12.5px;">${q.user_note ? '编辑笔记' : '+ 写下我的口述版'}</button>`
                  : `<div style="display:flex;gap:6px;"><button class="ghost-btn" id="qz-cancel-note" style="padding:4px 11px;font-size:12.5px;">取消</button><button class="primary-btn" id="qz-save-note" style="padding:4px 12px;font-size:12.5px;">保存笔记</button></div>`}
              </div>
              ${state.quizEditingNote ? `
                <textarea class="textarea" id="qz-note-ta" rows="4" placeholder="把这道题浓缩成你面试时 30 秒顺口能讲出来的版本、或记下自己卡壳的点...">${escapeHtml(q.user_note || '')}</textarea>
              ` : (q.user_note
                ? `<div style="font-size:14px;line-height:1.7;white-space:pre-wrap;">${escapeHtml(q.user_note)}</div>`
                : `<div class="muted-text" style="font-size:13px;">还没有个人笔记——刷完题把容易忘的关键词记在这里，闪卡背面也会自动显示！</div>`)}
            </div>

            <div style="margin-top:18px;">
              <div class="muted-text" style="font-size:12.5px;margin-bottom:6px;text-align:center;">给这道题打标（自动同步至碎片刷卡艾宾浩斯计划）：</div>
              <div class="srs-actions" style="margin-top:0;">
                <button class="srs-btn again" data-qrate="again">忘了<small>1 天后优先复刷</small></button>
                <button class="srs-btn hard" data-qrate="hard">有点模糊<small>3 天后复刷</small></button>
                <button class="srs-btn good" data-qrate="good">已记住<small>拉长间隔</small></button>
              </div>
            </div>
          `}

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;padding-top:14px;border-top:1px solid var(--border);">
            <button class="ghost-btn" id="qz-prev" ${curIdx <= 0 ? 'disabled style="opacity:0.45;"' : ''}>← 上一题</button>
            <span class="muted-text" style="font-size:12.5px;">${curIdx + 1} / ${navList.length}</span>
            <button class="ghost-btn" id="qz-next" ${curIdx >= navList.length - 1 ? 'disabled style="opacity:0.45;"' : ''}>下一题 →</button>
          </div>
        </div>
      `;

      document.getElementById('qz-back-list').onclick = () => { state.quizActiveId = null; state.quizRevealed = false; state.quizHintShown = false; state.quizEditingNote = false; renderQuiz(); };
      document.getElementById('qz-random-next').onclick = () => {
        const pool = navList.length > 1 ? navList.filter((x) => x.id !== q.id) : navList;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) { state.quizActiveId = pick.id; state.quizRevealed = false; state.quizHintShown = false; state.quizEditingNote = false; renderQuiz(); window.scrollTo(0, 0); }
      };
      document.getElementById('qz-toggle-exp').onclick = async () => {
        const nextExp = !q.is_interview_exp;
        const nextTag = nextExp ? (q.exp_tag || '面经·自定义重点') : '';
        await saveQuestionUser(q.id, { is_interview_exp: nextExp, exp_tag: nextTag });
        showToast(nextExp ? '已划为 🔥 面经重点！' : '已取消面经重点标记');
        renderQuiz();
      };
      const editExpTagBtn = document.getElementById('qz-edit-exp-tag');
      if (editExpTagBtn) {
        editExpTagBtn.onclick = async () => {
          const val = window.prompt('修改面经来源标签（如：面经·字节一面 / 面经·腾讯）：', q.exp_tag || '面经·高频真题');
          if (val !== null && val.trim()) {
            await saveQuestionUser(q.id, { is_interview_exp: true, exp_tag: val.trim() });
            showToast('面经来源标签已更新');
            renderQuiz();
          }
        };
      }
      const hintBtn = document.getElementById('qz-show-hint');
      if (hintBtn) hintBtn.onclick = () => { state.quizHintShown = true; renderQuiz(); };
      const revBtn = document.getElementById('qz-reveal-btn');
      if (revBtn) revBtn.onclick = () => { state.quizRevealed = true; renderQuiz(); };
      const editNoteBtn = document.getElementById('qz-edit-note');
      if (editNoteBtn) editNoteBtn.onclick = () => { state.quizEditingNote = true; renderQuiz(); };
      const cancelNoteBtn = document.getElementById('qz-cancel-note');
      if (cancelNoteBtn) cancelNoteBtn.onclick = () => { state.quizEditingNote = false; renderQuiz(); };
      const saveNoteBtn = document.getElementById('qz-save-note');
      if (saveNoteBtn) {
        saveNoteBtn.onclick = async () => {
          await saveQuestionUser(q.id, { note: document.getElementById('qz-note-ta').value });
          state.quizEditingNote = false;
          showToast('个人口述笔记已保存（闪卡同步生效）！');
          renderQuiz();
        };
      }
      const context=document.createElement('section');context.className='card';
      context.innerHTML=`<h3>回到知识原理</h3>${(q.knowledge_ids||[]).map(id=>`<button class="ghost-btn" data-knowledge="${escapeHtml(id)}">${escapeHtml(nodeById(id)?.title||id)} →</button>`).join('')||'<p class="muted-text">此历史题的精确知识映射待核对，可在知识体系中搜索题目关键词。</p>'}${state.quizRevealed?(q.followups||[]).map(f=>`<details class="qa-card"><summary>${escapeHtml(f.question)}</summary><div class="md-body">${renderEditableMarkdown(f.answer)}</div></details>`).join(''):''}`;
      el.append(context);bindAcademy(context);decorateReadingBlocks(el);
      el.querySelectorAll('[data-qrate]').forEach((b) => {
        b.onclick = async () => {
          const rec = await reviewFlashcard(q.id, b.dataset.qrate);
          updateBadges();
          showToast(`已记录掌握度 · ${rec.interval} 天后自动推送复刷`);
          if (b.dataset.qrate === 'again') { renderQuiz(); return; }
          if (curIdx < navList.length - 1) {
            state.quizActiveId = navList[curIdx + 1].id;
            state.quizRevealed = false;
            state.quizHintShown = false;
            state.quizEditingNote = false;
            renderQuiz();
            window.scrollTo(0, 0);
          } else {
            renderQuiz();
          }
        };
      });
      const prevBtn = document.getElementById('qz-prev');
      if (prevBtn && curIdx > 0) prevBtn.onclick = () => { state.quizActiveId = navList[curIdx - 1].id; state.quizRevealed = false; state.quizHintShown = false; state.quizEditingNote = false; renderQuiz(); window.scrollTo(0, 0); };
      const nextBtn = document.getElementById('qz-next');
      if (nextBtn && curIdx < navList.length - 1) nextBtn.onclick = () => { state.quizActiveId = navList[curIdx + 1].id; state.quizRevealed = false; state.quizHintShown = false; state.quizEditingNote = false; renderQuiz(); window.scrollTo(0, 0); };
      return;
    }

    // List View (Clean Image-1 Style)
    const cats = [...new Set(all.map((q) => q.category))];
    el.innerHTML = `
      <div class="lc-header">
        <div>
          <h2 class="lc-big-title">面试题库 · 分类自测</h2>
          <div class="muted-text" style="margin-top:3px;">全部面试题已从知识库独立拆出 · 带 <strong style="color:#C4471E;">🔥 面经标签</strong> 为重点题 · 与碎片刷卡完全联动</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="tag green" style="padding:6px 13px;font-size:12.5px;">已记住 ${masteredTotal} / ${all.length}</span>
          <button class="ghost-btn" id="qz-random-pick">🎲 随机抽题</button>
          <button class="primary-btn" id="qz-open-add">+ 录入新题</button>
        </div>
      </div>

      <div class="search-bar" style="margin-bottom:10px;">
        <input class="input" id="qz-search-inp" value="${escapeHtml(state.quizSearch)}" placeholder="搜索题目、关键词或大厂（如 字节、Harness、MCP、RAG、MVCC、Redis）..." />
        ${state.quizSearch ? `<button class="ghost-btn" id="qz-clear-search" style="flex-shrink:0;">清空</button>` : ''}
      </div>

      <div class="lc-filters">
        <select class="lc-select" id="qz-f-cat">
          <option value="ALL" ${state.quizCat === 'ALL' ? 'selected' : ''}>全部分类 (${all.length})</option>
          ${cats.map((c) => `<option value="${escapeHtml(c)}" ${state.quizCat === c ? 'selected' : ''}>${escapeHtml(c)} (${all.filter((x) => x.category === c).length})</option>`).join('')}
        </select>

        <button class="quiz-exp-pill ${state.quizExpOnly ? 'active' : ''}" id="qz-f-exp">
          🔥 仅看面经重点 (${expTotal})
        </button>

        <select class="lc-select" id="qz-f-st">
          <option value="ALL" ${state.quizStatus === 'ALL' ? 'selected' : ''}>全部状态</option>
          <option value="0" ${state.quizStatus === '0' ? 'selected' : ''}>未刷过</option>
          <option value="1" ${state.quizStatus === '1' ? 'selected' : ''}>忘了(待复刷)</option>
          <option value="2" ${state.quizStatus === '2' ? 'selected' : ''}>有点模糊</option>
          <option value="3" ${state.quizStatus === '3' ? 'selected' : ''}>已记住</option>
        </select>

        ${filtered.length ? `<button class="ghost-btn warm" id="qz-drill-cards" style="padding:7px 13px;font-size:12.5px;">⚡ 用当前 ${filtered.length} 题去刷卡</button>` : ''}
        <span class="lc-count">${filtered.length} 题</span>
      </div>

      <div class="lc-list-card">
        ${filtered.length === 0 ? `<div style="padding:36px;text-align:center;" class="muted-text">没有符合条件的面试题，试着切换筛选条件或点击右上角「+ 录入新题」</div>` : filtered.map((q) => {
          const lvl = getQuestionMasteryLevel(q.id);
          const catColor = QUIZ_CAT_COLOR[q.category] || 'green';
          return `
            <div class="lc-row ${q.is_interview_exp ? 'quiz-row-exp' : ''}" data-qid="${escapeHtml(q.id)}">
              <span class="lc-idx">${q.num}</span>
              <div class="lc-row-main">
                <div class="lc-row-title">
                  <span>${escapeHtml(q.title)}</span>
                </div>
                <div class="lc-row-meta" style="flex-wrap:wrap;gap:6px;margin-top:4px;">
                  <span class="tag ${catColor}" style="font-size:11px;padding:1px 8px;">${escapeHtml(q.category)}</span>
                  ${q.subtopic ? `<span style="color:var(--text-2);font-size:12px;">${escapeHtml(q.subtopic)}</span>` : ''}
                  ${q.is_interview_exp ? `<span class="tag exp-hot" style="font-size:11px;padding:1px 8px;">🔥 ${escapeHtml(q.exp_tag || '面经重点')}</span>` : ''}
                  ${q.user_note ? `<span class="tag green" style="font-size:10.5px;padding:1px 7px;">有笔记</span>` : ''}
                </div>
              </div>
              ${renderDots3(lvl)}
              <span class="lc-chevron">›</span>
            </div>`;
        }).join('')}
      </div>
    `;

    const sInp = document.getElementById('qz-search-inp');
    if (sInp) sInp.oninput = (e) => { state.quizSearch = e.target.value; renderQuiz(); const r = document.getElementById('qz-search-inp'); if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); } };
    const clr = document.getElementById('qz-clear-search');
    if (clr) clr.onclick = () => { state.quizSearch = ''; renderQuiz(); };
    document.getElementById('qz-f-cat').onchange = (e) => { state.quizCat = e.target.value; renderQuiz(); };
    document.getElementById('qz-f-exp').onclick = () => { state.quizExpOnly = !state.quizExpOnly; renderQuiz(); };
    document.getElementById('qz-f-st').onchange = (e) => { state.quizStatus = e.target.value; renderQuiz(); };
    document.getElementById('qz-open-add').onclick = () => openAddQuestionModal();
    document.getElementById('qz-random-pick').onclick = () => {
      const pool = filtered.length ? filtered : all;
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      state.quizActiveId = pick.id; state.quizRevealed = false; state.quizHintShown = false; state.quizEditingNote = false;
      renderQuiz(); window.scrollTo(0, 0);
    };
    const drillBtn = document.getElementById('qz-drill-cards');
    if (drillBtn) {
      drillBtn.onclick = () => {
        state.cardCategory = 'FILTERED';
        state.cardFilteredIds = filtered.map((x) => x.id);
        state.cardShuffleOrder = null;
        state.cardIndex = 0;
        state.cardFlipped = false;
        switchView('cards');
        showToast(`已载入当前筛选的 ${filtered.length} 道题进入闪卡模式！`);
      };
    }
    el.querySelectorAll('.lc-row[data-qid]').forEach((row) => {
      row.onclick = () => {
        state.quizActiveId = row.getAttribute('data-qid');
        state.quizRevealed = false;
        state.quizHintShown = false;
        state.quizEditingNote = false;
        renderQuiz();
        window.scrollTo(0, 0);
      };
    });
  }

  // ---------- VIEW 4: KNOWLEDGE BASE (BAGU-SITE CLEAN 2-COL GRID + EDITORIAL READER) ----------
  function cleanNoteTitle(title = '') {
    return String(title).replace(/^\d+[-_\.、\s]+/, '').trim() || title;
  }

  function isNoteLearned(noteStatus, relPath) {
    const st = noteStatus[relPath] || 'not_started';
    return st === 'understood' || st === 'practiced' || st === 'mastered';
  }

  function renderKB() {
    const el = document.getElementById('view-kb');
    if (state.data.catalog && !state.kbNote && !state.legacyKB) { renderKnowledgeAtlas(el); return; }
    const { sections, progress } = state.data;
    const noteStatus = progress.note_status || {};
    const totalNotes = sections.reduce((acc, s) => acc + s.count, 0);

    // Default chapter -> A1-Agent基础 (or first core section)
    if (!state.kbSectionId || !sections.some((s) => s.id === state.kbSectionId)) {
      state.kbSectionId = (sections.find((s) => s.id === 'A1-Agent基础') || sections[0])?.id;
    }
    const curSec = sections.find((s) => s.id === state.kbSectionId) || sections[0];

    // Core + Backend stats for the sidebar footer counter
    const mainSections = sections.filter((s) => s.group !== 'archive');
    const archiveSections = sections.filter((s) => s.group === 'archive');
    const mainAllNotes = mainSections.flatMap((s) => s.notes);
    const mainLearnedCount = mainAllNotes.filter((n) => isNoteLearned(noteStatus, n.rel_path)).length;

    // Search results mode
    const searchBarHtml = `
      <div class="search-bar" style="margin-bottom:14px;">
        <input class="input" id="kb-search-input" value="${escapeHtml(state.kbSearch)}" placeholder="搜索全部 ${totalNotes} 篇知识库与 ${getAllQuestions().length} 道面试题..." />
        ${state.kbSearch ? `<button class="ghost-btn" id="btn-clear-search" style="white-space:nowrap;flex-shrink:0;">清空</button>` : ''}
      </div>
    `;

    if (state.kbSearch && state.kbSearchResults) {
      const notes = state.kbSearchResults.notes || [];
      const matchedQs = state.kbSearchResults.questions || state.kbSearchResults.flashcards || [];
      el.innerHTML = `
        <div class="kb-top-bar">
          <h2 style="margin:0;font-size:20px;">搜索结果</h2>
          <button class="primary-btn" id="btn-kb-new-note" style="flex-shrink:0;white-space:nowrap;">+ 记新笔记</button>
        </div>
        ${searchBarHtml}
        <div class="card">
          <h3 style="margin:0 0 12px;">匹配知识库 (${notes.length})</h3>
          ${notes.length === 0 ? '<p class="muted-text">没有找到相关知识库文章</p>' : `
            <div class="note-list">
              ${notes.map((h) => `<div class="note-row" data-path="${escapeHtml(h.rel_path)}"><div><div class="note-row-title">${escapeHtml(cleanNoteTitle(h.title))}</div><div class="note-row-sub">${escapeHtml(h.section)} · ${escapeHtml(h.snippet)}</div></div></div>`).join('')}
            </div>`}
        </div>
        ${matchedQs.length ? `
          <div class="card">
            <h3 style="margin:0 0 12px;">匹配面试题 (${matchedQs.length})</h3>
            <div class="note-list">
              ${matchedQs.map((c) => `<div class="note-row" data-qhit="${escapeHtml(c.id)}"><div><div class="note-row-title">${escapeHtml(c.title || c.front)} ${c.is_interview_exp ? `<span class="tag exp-hot" style="font-size:10.5px;padding:1px 7px;margin-left:4px;">🔥 ${escapeHtml(c.exp_tag || '面经')}</span>` : ''}</div><div class="note-row-sub">${escapeHtml(c.category)} · ${escapeHtml(c.subtopic || '')}</div></div></div>`).join('')}
            </div>
          </div>` : ''}
      `;
      bindSearchBar();
      document.getElementById('btn-kb-new-note').onclick = openNewNoteModal;
      el.querySelectorAll('.note-row[data-path]').forEach((r) => { r.onclick = () => { state.kbSearch = ''; state.kbSearchResults = null; openNoteByPath(r.dataset.path); }; });
      el.querySelectorAll('.note-row[data-qhit]').forEach((r) => { r.onclick = () => { state.kbSearch = ''; state.kbSearchResults = null; openQuizQuestion(r.dataset.qhit); }; });
      return;
    }

    // ---------- MODE B: EDITORIAL READING SCREEN (bagu-site Image 2) ----------
    if (state.kbMobileShowReader && state.kbNote) {
      const secForNote = sections.find((s) => s.id === (state.kbNote.section || state.kbSectionId)) || curSec;
      const siblings = secForNote ? secForNote.notes : [];
      const curIdx = siblings.findIndex((x) => x.rel_path === state.kbNote.rel_path);
      const prevNote = curIdx > 0 ? siblings[curIdx - 1] : null;
      const nextNote = curIdx >= 0 && curIdx < siblings.length - 1 ? siblings[curIdx + 1] : null;

      let mainReaderHtml = `<div class="bagu-reader-card"><p class="muted-text">正在加载知识点...</p></div>`;
      if (!state.kbNote.loading) {
        const n = state.kbNote;
        const learned = isNoteLearned(noteStatus, n.rel_path);
        const displayTitle = cleanNoteTitle(n.title);

        if (state.kbEditing) {
          mainReaderHtml = `
            <div class="bagu-reader-card">
              <div class="reader-toolbar">
                <div style="display:flex;align-items:center;gap:8px;">
                  <button class="ghost-btn" id="btn-cancel-edit">取消编辑</button>
                  <span class="tag warm">正在编辑：${escapeHtml(displayTitle)}</span>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${n.is_edited && state.mode === 'cloud' && !n.is_custom ? `<button class="ghost-btn" id="btn-reset-note">恢复原版</button>` : ''}
                  <button class="primary-btn" id="btn-save-note">保存笔记</button>
                </div>
              </div>
              <div class="editor-toolbar">
                <button class="ed-tool-btn" data-ins="\n## 小节标题\n">H2 标题</button>
                <button class="ed-tool-btn" data-ins="**重点内容**">加粗</button>
                <button class="ed-tool-btn" data-ins="\n> **🎯 面试怎么答**：\n">面试怎么答框</button>
                <button class="ed-tool-btn" data-ins="\n\`\`\`python\n# 代码\n\`\`\`\n">Python代码块</button>
                <button class="ed-tool-btn" data-ins="\n- 要点 1\n- 要点 2\n">要点列表</button>
              </div>
              <textarea class="textarea code-font" id="kb-md-editor" rows="24">${escapeHtml(state.kbEditDraft)}</textarea>
            </div>`;
        } else {
          const htmlContent = renderEditableMarkdown(n.markdown);
          const estMins = Math.max(3, minReadMins(n.markdown || ''));
          mainReaderHtml = `
            <div class="bagu-reader-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--bagu-border);">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="tag green">${escapeHtml(secForNote ? secForNote.short : '')}</span>
                  <span class="tag gray">约 ${estMins} 分钟</span>
                  ${learned ? `<span class="bagu-status-pill done">✓ 已学</span>` : `<span class="bagu-status-pill">未学</span>`}
                  ${n.is_edited ? `<span class="tag amber">已个人修改</span>` : ''}
                </div>
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  <button class="ghost-btn warm" id="btn-start-edit" style="padding:5px 12px;font-size:12.5px;">编辑笔记</button>
                  <button class="ghost-btn" id="btn-note-to-mm" style="padding:5px 12px;font-size:12.5px;">转导图</button>
                </div>
              </div>
              <details class="mobile-toc" id="kb-toc-mobile"></details>
              <div class="article-layout">
                <div class="article-main">
                  <article class="md-body" id="kb-md-article">${htmlContent}</article>
                </div>
                <aside class="article-toc-side" id="kb-toc-side"></aside>
              </div>
              <div class="lesson-footer-bar" style="margin-top:26px;">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${prevNote ? `<button class="ghost-btn" id="btn-kb-prev">← 上一篇</button>` : `<button class="ghost-btn" id="btn-kb-back-bottom">← 返回本章卡片</button>`}
                  <button class="ghost-btn" id="btn-kb-toggle-done">${learned ? '取消已学' : '仅标为已学'}</button>
                </div>
                ${nextNote
                  ? `<button class="primary-btn" id="btn-kb-done-next" style="background:var(--bagu-green);padding:10px 20px;">✓ 标记已学，下一篇 →</button>`
                  : `<button class="primary-btn" id="btn-kb-done-next" style="background:var(--bagu-green);padding:10px 20px;">✓ 本章全部学完，返回目录</button>`}
              </div>
            </div>`;
        }
      }

      el.innerHTML = `
        <div class="bagu-read-topbar">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <button class="ghost-btn" id="btn-kb-back-grid" style="padding:6px 12px;flex-shrink:0;">← 返回</button>
            <span class="muted-text" style="font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">阅读 · <strong style="color:var(--text);">${escapeHtml(cleanNoteTitle(state.kbNote.title || ''))}</strong></span>
          </div>
          <div style="display:flex;gap:7px;flex-shrink:0;">
            <button class="ghost-btn" id="btn-kb-read-random" style="padding:5px 11px;font-size:12.5px;">🎲 摇一题</button>
          </div>
        </div>
        <div class="bagu-read-shell">
          <aside class="bagu-sibling-panel">
            <div class="bagu-sibling-head">
              <div style="font-size:11.5px;color:var(--text-3);font-weight:700;">本章知识点</div>
              <div style="font-size:16px;font-weight:800;margin-top:2px;">${escapeHtml(secForNote ? secForNote.short : '')}</div>
            </div>
            ${siblings.map((sib, idx) => {
              const isActive = sib.rel_path === state.kbNote.rel_path;
              const isDone = isNoteLearned(noteStatus, sib.rel_path);
              return `
                <div class="bagu-sibling-row ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-sib-path="${escapeHtml(sib.rel_path)}">
                  <span class="bagu-sib-num">${isDone && !isActive ? '✓' : idx + 1}</span>
                  <span>${escapeHtml(cleanNoteTitle(sib.title))}</span>
                </div>`;
            }).join('')}
          </aside>
          <div>${mainReaderHtml}</div>
        </div>
      `;

      document.getElementById('btn-kb-back-grid').onclick = () => { state.kbMobileShowReader = false; state.kbEditing = false; renderKB(); window.scrollTo(0, 0); };
      const backBot = document.getElementById('btn-kb-back-bottom');
      if (backBot) backBot.onclick = () => { state.kbMobileShowReader = false; state.kbEditing = false; renderKB(); window.scrollTo(0, 0); };
      document.getElementById('btn-kb-read-random').onclick = () => pickRandomKnowledgeNote(mainAllNotes, noteStatus);
      el.querySelectorAll('[data-sib-path]').forEach((row) => {
        row.onclick = () => openNoteByPath(row.getAttribute('data-sib-path'), false);
      });
      const prevBtn = document.getElementById('btn-kb-prev');
      if (prevBtn && prevNote) prevBtn.onclick = () => openNoteByPath(prevNote.rel_path, false);
      const togBtn = document.getElementById('btn-kb-toggle-done');
      if (togBtn && state.kbNote && !state.kbNote.loading) {
        togBtn.onclick = async () => {
          const curLearned = isNoteLearned(noteStatus, state.kbNote.rel_path);
          await updateNoteStatus(state.kbNote.rel_path, curLearned ? 'not_started' : 'mastered');
          showToast(curLearned ? '已恢复为未学' : '已标记为已学！');
          renderKB();
        };
      }
      const doneNextBtn = document.getElementById('btn-kb-done-next');
      if (doneNextBtn && state.kbNote && !state.kbNote.loading) {
        doneNextBtn.onclick = async () => {
          if (!isNoteLearned(noteStatus, state.kbNote.rel_path)) {
            await updateNoteStatus(state.kbNote.rel_path, 'mastered');
          }
          if (nextNote) {
            showToast('已标为已学，继续下一篇！');
            openNoteByPath(nextNote.rel_path, false);
          } else {
            showToast('恭喜学完本章全部知识点！');
            state.kbMobileShowReader = false;
            renderKB();
          }
        };
      }
      const editBtn = document.getElementById('btn-start-edit');
      if (editBtn && state.kbNote) editBtn.onclick = () => { state.kbEditing = true; state.kbEditDraft = state.kbNote.raw_markdown || state.kbNote.markdown || ''; renderKB(); };
      const cancelEdit = document.getElementById('btn-cancel-edit');
      if (cancelEdit) cancelEdit.onclick = () => { state.kbEditing = false; renderKB(); };
      const saveBtn = document.getElementById('btn-save-note');
      if (saveBtn && state.kbNote) saveBtn.onclick = async () => {
        const text = document.getElementById('kb-md-editor').value;
        try { state.kbNote = await saveNoteContent(state.kbNote.rel_path, text); state.kbEditDraft = text; state.kbEditing = false; showToast(state.mode === 'local' ? '已实时保存到本地 Markdown！' : '已保存修改到本设备！'); renderKB(); }
        catch { showToast('保存失败'); }
      };
      const resetBtn = document.getElementById('btn-reset-note');
      if (resetBtn && state.kbNote) resetBtn.onclick = async () => {
        const ov = readLS(STORAGE_NOTE_OVERRIDES_KEY, {}); delete ov[state.kbNote.rel_path]; writeLS(STORAGE_NOTE_OVERRIDES_KEY, ov);
        state.noteCache.delete(state.kbNote.rel_path); state.kbNote = await fetchNote(state.kbNote.rel_path, true); state.kbEditing = false; showToast('已恢复原版笔记'); renderKB();
      };
      el.querySelectorAll('.ed-tool-btn').forEach((b) => {
        b.onclick = () => { const ta = document.getElementById('kb-md-editor'); if (!ta) return; const ins = b.getAttribute('data-ins'); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + ins + ta.value.slice(ta.selectionEnd); ta.focus(); ta.selectionStart = ta.selectionEnd = s + ins.length; };
      });
      const mmBtn = document.getElementById('btn-note-to-mm');
      if (mmBtn && state.kbNote) mmBtn.onclick = () => openNoteAsMindMap(state.kbNote.rel_path);
      if (state.kbNote && !state.kbNote.loading && !state.kbEditing) {
        enhanceTextbookArticle(
          el,
          document.getElementById('kb-md-article'),
          document.getElementById('kb-toc-side'),
          document.getElementById('kb-toc-mobile'),
          cleanNoteTitle(state.kbNote.title),
        );
      }
      return;
    }

    // ---------- MODE A: CHAPTER 2-COLUMN CARD GRID (bagu-site Screenshot) ----------
    const groupedMain = [];
    for (const s of mainSections) {
      const gl = s.group_label || '核心章节';
      let bucket = groupedMain.find((g) => g.label === gl);
      if (!bucket) { bucket = { label: gl, items: [] }; groupedMain.push(bucket); }
      bucket.items.push(s);
    }

    const renderSideChapterBtn = (s) => {
      const doneCnt = s.notes.filter((n) => isNoteLearned(noteStatus, n.rel_path)).length;
      return `
        <button class="bagu-nav-item ${s.id === state.kbSectionId ? 'active' : ''}" data-sec-pill="${escapeHtml(s.id)}">
          <span>${escapeHtml(s.short)}</span>
          <span class="bagu-nav-count">${doneCnt}/${s.count}</span>
        </button>`;
    };

    const curNotes = curSec ? curSec.notes : [];
    const curDone = curNotes.filter((n) => isNoteLearned(noteStatus, n.rel_path)).length;
    const curPct = curNotes.length ? Math.round((curDone / curNotes.length) * 100) : 0;
    const isArchiveActive = archiveSections.some((s) => s.id === state.kbSectionId);

    el.innerHTML = `
      <div class="bagu-mobile-sec-bar">
        ${mainSections.map((s) => `<button class="kb-sec-pill ${s.id === state.kbSectionId ? 'active' : ''}" data-sec-pill="${escapeHtml(s.id)}">${escapeHtml(s.short)} (${s.count})</button>`).join('')}
        ${archiveSections.map((s) => `<button class="kb-sec-pill ${s.id === state.kbSectionId ? 'active' : ''}" data-sec-pill="${escapeHtml(s.id)}">📦 ${escapeHtml(s.short)}</button>`).join('')}
      </div>

      <div class="bagu-shell">
        <aside class="bagu-sidebar">
          <div class="bagu-side-scroll">
            ${groupedMain.map((g) => `
              <div class="bagu-group-label">${escapeHtml(g.label)}</div>
              ${g.items.map(renderSideChapterBtn).join('')}
            `).join('')}

            ${archiveSections.length ? `
              <details class="bagu-archive-details" ${isArchiveActive ? 'open' : ''}>
                <summary>历史长文与语雀归档 (${archiveSections.reduce((a, s) => a + s.count, 0)})</summary>
                <div style="margin-top:6px;">
                  ${archiveSections.map(renderSideChapterBtn).join('')}
                </div>
              </details>
            ` : ''}
          </div>

          <div class="bagu-side-footer">
            <div class="bagu-stat-box">
              <span>主线已学</span>
              <span><strong>${mainLearnedCount}</strong> / ${mainAllNotes.length}</span>
            </div>
            <button class="bagu-random-btn" id="btn-bagu-random">🎲 随机摇题</button>
            <div style="display:flex;gap:6px;">
              <button class="ghost-btn" id="btn-kb-open-mm" style="flex:1;padding:6px;font-size:12px;">思维导图</button>
              <button class="primary-btn" id="btn-kb-new-note" style="flex:1;padding:6px;font-size:12px;">+ 记笔记</button>
            </div>
          </div>
        </aside>

        <div class="bagu-main">
          ${searchBarHtml}
          <div class="bagu-hero">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <h1>${escapeHtml(curSec ? curSec.short : '知识库')}</h1>
                <p class="bagu-hero-desc">${escapeHtml(curSec ? curSec.desc : '')}</p>
              </div>
              <button class="bagu-random-btn" id="btn-bagu-random-mob" style="width:auto;padding:7px 14px;font-size:13px;">🎲 随机摇一题</button>
            </div>
            <div class="bagu-hero-stats">
              <span>${curNotes.length} 个知识点</span>
              <span>已学 ${curDone} 个</span>
              <span>完成 ${curPct}%</span>
            </div>
            <div class="bagu-prog-track"><div class="bagu-prog-fill" style="width:${curPct}%;"></div></div>
          </div>

          <div class="bagu-card-grid">
            ${curNotes.map((n, idx) => {
              const done = isNoteLearned(noteStatus, n.rel_path);
              return `
                <div class="bagu-topic-card ${done ? 'done' : ''}" data-ch-path="${escapeHtml(n.rel_path)}">
                  <span class="bagu-num-circle">${done ? '✓' : idx + 1}</span>
                  <div class="bagu-card-mid">
                    <div class="bagu-card-title">${escapeHtml(cleanNoteTitle(n.title))}</div>
                    <div class="bagu-card-meta">约 ${n.read_mins || 6} 分钟${n.subfolder && n.subfolder !== '核心精编' ? ` · ${escapeHtml(n.subfolder)}` : ''}</div>
                  </div>
                  <span class="bagu-status-pill ${done ? 'done' : ''}">${done ? '已学' : '未学'}</span>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    bindSearchBar();
    const newBtn = document.getElementById('btn-kb-new-note');
    if (newBtn) newBtn.onclick = openNewNoteModal;
    const kbMmBtn = document.getElementById('btn-kb-open-mm');
    if (kbMmBtn) kbMmBtn.onclick = () => switchView('mindmap');
    const rnd1 = document.getElementById('btn-bagu-random');
    if (rnd1) rnd1.onclick = () => pickRandomKnowledgeNote(mainAllNotes, noteStatus);
    const rnd2 = document.getElementById('btn-bagu-random-mob');
    if (rnd2) rnd2.onclick = () => pickRandomKnowledgeNote(curNotes.length ? curNotes : mainAllNotes, noteStatus);
    el.querySelectorAll('[data-sec-pill]').forEach((b) => {
      b.onclick = () => {
        state.kbSectionId = b.getAttribute('data-sec-pill');
        state.kbNote = null;
        state.kbEditing = false;
        state.kbMobileShowReader = false;
        renderKB();
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
    });
    el.querySelectorAll('[data-ch-path]').forEach((item) => {
      item.onclick = () => openNoteByPath(item.getAttribute('data-ch-path'), false);
    });
  }

  function minReadMins(md = '') {
    return Math.max(3, Math.min(18, Math.round(md.length / 360)));
  }

  function pickRandomKnowledgeNote(pool, noteStatus) {
    if (!pool || !pool.length) return;
    const unlearned = pool.filter((n) => !isNoteLearned(noteStatus, n.rel_path));
    const targetPool = unlearned.length ? unlearned : pool;
    const pick = targetPool[Math.floor(Math.random() * targetPool.length)];
    if (pick) {
      showToast(`🎲 随机抽中：${cleanNoteTitle(pick.title)}`);
      openNoteByPath(pick.rel_path, false);
    }
  }

  let searchTimer = null;
  function bindSearchBar() {
    const inp = document.getElementById('kb-search-input');
    if (inp) {
      inp.oninput = (e) => {
        state.kbSearch = e.target.value; clearTimeout(searchTimer);
        if (!state.kbSearch.trim()) { state.kbSearchResults = null; renderKB(); return; }
        searchTimer = setTimeout(async () => { state.kbSearchResults = await searchAll(state.kbSearch.trim()); renderKB(); const r = document.getElementById('kb-search-input'); if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); } }, 220);
      };
    }
    const clearBtn = document.getElementById('btn-clear-search');
    if (clearBtn) clearBtn.onclick = () => { state.kbSearch = ''; state.kbSearchResults = null; renderKB(); };
  }

  // ---------- VIEW 4: MIND MAP (PURE 6 FRAMEWORKS + KB + SINGLE NOTE) ----------
  function buildRoadmapMindTree() {
    const itemStatus = (state.data.progress && state.data.progress.item_status) || {};
    const cols = ['#4CAF73', '#5BB0AC', '#5290D6', '#846EDB', '#DCA12E', '#DE7890'];
    return {
      id: 'rm-root',
      label: '16 大岗位能力领域',
      fullLabel: 'AI 应用与 Python 后端 · 16 大岗位能力领域',
      color: '#4CAF73',
      children: state.data.roadmap.tracks.map((t, idx) => {
        const c = cols[idx % cols.length];
        return {
          id: `track-${t.id}`,
          label: t.name,
          fullLabel: `${t.name}：${t.desc}`,
          color: c,
          meta: { type: 'track', track: t },
          children: t.items.map((item) => ({
            id: `item-${item.id}`,
            label: item.title.length > 22 ? item.title.slice(0, 21) + '…' : item.title,
            fullLabel: item.title,
            color: c,
            status: itemStatus[item.id] || 'not_started',
            meta: { type: 'roadmap-item', item, track: t },
            children: [],
          })),
        };
      }),
    };
  }

  function buildKBMindTree() {
    const noteStatus = (state.data.progress && state.data.progress.note_status) || {};
    const palette = ['#4CAF73', '#5BB0AC', '#5290D6', '#846EDB', '#DCA12E', '#DE7890', '#67B884'];
    const coreSecs = state.data.sections.filter((s) => s.group !== 'archive');
    return {
      id: 'kb-root',
      label: '知识库结构导图',
      fullLabel: '核心板块知识库结构图',
      color: '#4CAF73',
      children: coreSecs.map((sec, idx) => {
        const col = palette[idx % palette.length];
        return {
          id: `sec-${sec.id}`,
          label: `${sec.short} (${sec.count})`,
          fullLabel: `${sec.short} — ${sec.desc}`,
          color: col,
          meta: { type: 'section', section: sec },
          children: sec.notes.slice(0, 18).map((n) => ({
            id: `note-${n.rel_path}`,
            label: n.title.length > 21 ? n.title.slice(0, 20) + '…' : n.title,
            fullLabel: n.title,
            color: col,
            status: noteStatus[n.rel_path] || 'not_started',
            meta: { type: 'kb-note', note: n },
            children: [],
          })),
        };
      }),
    };
  }

  function renderMindMapDetail() {
    const box = document.getElementById('mm-detail-slot');
    if (!box) return;
    const node = state.mmSelectedNode;
    if (!node) {
      box.innerHTML = `<div class="muted-text" style="margin-top:10px;text-align:center;">拖拽画布平移、滚轮/双指缩放；点击任意节点查看详情或改掌握度，点节点右侧 <code>+N / −</code> 折叠分支。</div>`;
      return;
    }
    const meta = node.meta || {};
    if (meta.type === 'roadmap-item') {
      const item = meta.item;
      const curSt = (state.data.progress.item_status || {})[item.id] || 'not_started';
      box.innerHTML = `
        <div class="mm-detail-card">
          <div class="section-header" style="margin-bottom:6px;">
            <strong style="font-size:15.5px;">${escapeHtml(item.title)}</strong>
            <span class="tag amber">${item.priority}</span>
          </div>
          <div class="muted-text" style="margin-bottom:10px;">验收标准：${escapeHtml(item.acceptance)}</div>
          <div class="mastery-bar" style="margin:6px 0 12px;">
            ${Object.entries(STATUS_META).map(([k, m]) => `<button class="m-pill ${curSt === k ? 'active' : ''}" data-mm-item-st="${k}">${m.label}</button>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${item.note_path ? `<button class="primary-btn" id="mm-open-item-note">打开关联笔记</button><button class="ghost-btn" id="mm-note-outline">本篇大纲导图</button>` : ''}
            ${item.quiz_filter ? `<button class="${item.note_path ? 'ghost-btn warm' : 'primary-btn'}" id="mm-open-item-quiz">去刷对应面试题 →</button>` : ''}
          </div>
        </div>`;
      box.querySelectorAll('[data-mm-item-st]').forEach((b) => {
        b.onclick = async () => { await updateItemStatus(item.id, b.getAttribute('data-mm-item-st')); showToast('已更新掌握度'); renderMindMapCanvas(false); renderMindMapDetail(); };
      });
      const openNoteBtn = document.getElementById('mm-open-item-note');
      if (openNoteBtn) openNoteBtn.onclick = () => openNoteByPath(item.note_path);
      const outlineBtn = document.getElementById('mm-note-outline');
      if (outlineBtn) outlineBtn.onclick = () => openNoteAsMindMap(item.note_path);
      const openQuizBtn = document.getElementById('mm-open-item-quiz');
      if (openQuizBtn && item.quiz_filter) openQuizBtn.onclick = () => openQuizWithFilter(item.quiz_filter.category, item.quiz_filter.keyword);
      return;
    }
    if (meta.type === 'kb-note') {
      const n = meta.note;
      const curSt = (state.data.progress.note_status || {})[n.rel_path] || 'not_started';
      box.innerHTML = `
        <div class="mm-detail-card">
          <div class="section-header" style="margin-bottom:6px;">
            <strong style="font-size:15.5px;">${escapeHtml(n.title)}</strong>
            <span class="tag gray">约 ${n.read_mins} 分钟</span>
          </div>
          <div class="mastery-bar" style="margin:6px 0 12px;">
            ${Object.entries(STATUS_META).map(([k, m]) => `<button class="m-pill ${curSt === k ? 'active' : ''}" data-mm-note-st="${k}">${m.label}</button>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="primary-btn" id="mm-open-kb-note">阅读全文</button>
            <button class="ghost-btn" id="mm-turn-outline">解析本篇标题导图</button>
          </div>
        </div>`;
      box.querySelectorAll('[data-mm-note-st]').forEach((b) => {
        b.onclick = async () => { await updateNoteStatus(n.rel_path, b.getAttribute('data-mm-note-st')); showToast('已更新掌握度'); renderMindMapCanvas(false); renderMindMapDetail(); };
      });
      document.getElementById('mm-open-kb-note').onclick = () => openNoteByPath(n.rel_path);
      document.getElementById('mm-turn-outline').onclick = () => openNoteAsMindMap(n.rel_path);
      return;
    }
    box.innerHTML = `
      <div class="mm-detail-card">
        <div style="font-weight:700;font-size:15px;margin-bottom:4px;">${escapeHtml(node.fullLabel || node.label)}</div>
        ${meta.detail ? `<div class="muted-text" style="margin-bottom:8px;">${escapeHtml(meta.detail)}</div>` : ''}
        ${state.mmMode === 'note' && state.mmNotePath ? `<button class="primary-btn" id="mm-jump-cur-note">打开本篇完整笔记</button>` : ''}
      </div>`;
    const jmp = document.getElementById('mm-jump-cur-note');
    if (jmp) jmp.onclick = () => openNoteByPath(state.mmNotePath);
  }

  async function renderMindMapCanvas(resetView = true) {
    const wrap = document.getElementById('mm-canvas-wrap');
    if (!wrap || !window.StudyMindMap) return;
    if (!state.mmController || state.mmController.container !== wrap) {
      state.mmController = new window.StudyMindMap.MindMapController(wrap, { onSelectNode: (node) => { state.mmSelectedNode = node; renderMindMapDetail(); } });
    }
    let tree = null, defaultDepth = 2;
    if (state.mmMode === 'roadmap') { tree = buildRoadmapMindTree(); defaultDepth = 2; }
    else if (state.mmMode === 'kb') { tree = buildKBMindTree(); defaultDepth = 1; }
    else {
      if (!state.mmNoteData || state.mmNoteData.rel_path !== state.mmNotePath) {
        wrap.innerHTML = `<div style="display:grid;place-items:center;height:100%;" class="muted-text">正在解析思维导图...</div>`;
        try { state.mmNoteData = await fetchNote(state.mmNotePath); }
        catch { wrap.innerHTML = `<div style="display:grid;place-items:center;height:100%;" class="muted-text">无法加载该笔记</div>`; return; }
      }
      tree = window.StudyMindMap.parseMarkdownToTree(state.mmNoteData.title, state.mmNoteData.markdown);
      defaultDepth = 3;
    }
    if (resetView) state.mmController.setTree(tree, defaultDepth);
    else { state.mmController.tree = tree; state.mmController.render(); }
  }

  function renderMindMapView() {
    const el = document.getElementById('view-mindmap');
    const allNotes = state.data.sections.flatMap((s) => s.notes);
    if (!allNotes.some((n) => n.rel_path === state.mmNotePath) && allNotes.length) state.mmNotePath = allNotes[0].rel_path;

    el.innerHTML = `
      <div class="section-header"><h2>交互式知识思维导图</h2></div>
      <div class="pill-row">
        <button class="pill-btn ${state.mmMode === 'roadmap' ? 'active' : ''}" data-mm-mode="roadmap">16 大能力领域全景导图</button>
        <button class="pill-btn ${state.mmMode === 'kb' ? 'active' : ''}" data-mm-mode="kb">知识库板块导图</button>
        <button class="pill-btn ${state.mmMode === 'note' ? 'active' : ''}" data-mm-mode="note">单篇笔记自动转导图</button>
      </div>
      ${state.mmMode === 'note' ? `
        <div class="mm-note-picker">
          <select class="input" id="mm-note-select">
            ${state.data.sections.map((sec) => `<optgroup label="${escapeHtml(sec.short)}">${sec.notes.map((n) => `<option value="${escapeHtml(n.rel_path)}" ${n.rel_path === state.mmNotePath ? 'selected' : ''}>${escapeHtml(n.title)}</option>`).join('')}</optgroup>`).join('')}
          </select>
          <button class="ghost-btn" id="mm-open-selected-note" style="white-space:nowrap;flex-shrink:0;">读全文</button>
        </div>
      ` : ''}
      <div class="mm-toolbar">
        <div class="mm-legend">${Object.entries(STATUS_META).map(([, m]) => `<span class="mm-legend-item"><span class="mm-dot" style="background:${m.color};"></span>${m.label}</span>`).join('')}</div>
        <div class="mm-controls">
          <button class="ghost-btn" id="mm-zoom-in">放大</button>
          <button class="ghost-btn" id="mm-zoom-out">缩小</button>
          <button class="ghost-btn" id="mm-fit">居中</button>
          <button class="ghost-btn" id="mm-expand">全展</button>
          <button class="ghost-btn" id="mm-collapse">收起</button>
          <button class="ghost-btn warm" id="mm-export">导出 SVG</button>
        </div>
      </div>
      <div class="mm-canvas-wrap" id="mm-canvas-wrap"></div>
      <div id="mm-detail-slot"></div>
    `;

    el.querySelectorAll('[data-mm-mode]').forEach((b) => { b.onclick = () => { state.mmMode = b.getAttribute('data-mm-mode'); state.mmSelectedNode = null; renderMindMapView(); }; });
    const noteSel = document.getElementById('mm-note-select');
    if (noteSel) noteSel.onchange = () => { state.mmNotePath = noteSel.value; state.mmNoteData = null; state.mmSelectedNode = null; renderMindMapCanvas(true); renderMindMapDetail(); };
    const openSel = document.getElementById('mm-open-selected-note');
    if (openSel) openSel.onclick = () => openNoteByPath(state.mmNotePath);
    document.getElementById('mm-zoom-in').onclick = () => state.mmController?.zoomBy(1.18);
    document.getElementById('mm-zoom-out').onclick = () => state.mmController?.zoomBy(0.84);
    document.getElementById('mm-fit').onclick = () => state.mmController?.fitToView();
    document.getElementById('mm-expand').onclick = () => state.mmController?.expandAll();
    document.getElementById('mm-collapse').onclick = () => state.mmController?.collapseToLevel(1);
    document.getElementById('mm-export').onclick = () => { state.mmController?.exportSVG(`ai-study-${state.mmMode}-mindmap.svg`); showToast('已下载高清 SVG 思维导图！'); };
    renderMindMapCanvas(true);
    renderMindMapDetail();
  }

  // ---------- VIEW 5: FLASHCARDS (100% POWERED BY UNIFIED QUIZ BANK) ----------
  function renderCards() {
    const el = document.getElementById('view-cards');
    const allQs = getAllQuestions();
    const dueCount = getDueCards().length;
    const expCount = allQs.filter((q) => q.is_interview_exp).length;
    const categories = [...new Set(allQs.map((q) => q.category))];
    const list = getFilteredCards();

    if (state.cardIndex >= list.length) state.cardIndex = 0;
    const card = list[state.cardIndex];

    const pills = [
      `<button class="pill-btn warm ${state.cardCategory === 'DUE' ? 'active' : ''}" data-cat="DUE">今日待复习 (${dueCount})</button>`,
      `<button class="pill-btn ${state.cardCategory === 'NEW' ? 'active' : ''}" data-cat="NEW">未学新卡 (${allQs.filter(q=>!state.data.progress.flashcard_srs?.[q.id]).length})</button>`,
      `<button class="quiz-exp-pill ${state.cardCategory === 'EXP' ? 'active' : ''}" data-cat="EXP" style="padding:6px 13px;font-size:12.5px;">🔥 仅刷面经重点 (${expCount})</button>`,
      `<button class="pill-btn ${state.cardCategory === 'ALL' ? 'active' : ''}" data-cat="ALL">全部题库 (${allQs.length})</button>`,
      ...(state.cardCategory === 'FILTERED' && state.cardFilteredIds ? [`<button class="pill-btn active" data-cat="FILTERED">⚡ 题库筛选 (${state.cardFilteredIds.length})</button>`] : []),
      ...categories.map((cat) => `<button class="pill-btn ${state.cardCategory === cat ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} (${allQs.filter((x) => x.category === cat).length})</button>`),
    ].join('');

    let bodyHtml = '';
    if (!card) {
      bodyHtml = `
        <div class="card" style="text-align:center;padding:42px 20px;">
          <h3 style="margin:0 0 8px;">${state.cardCategory === 'DUE' ? '目前没有已安排且到期的复习卡' : '当前分组没有匹配卡片'}</h3>
          <p class="muted-text">可以切到「🔥 仅刷面经重点」或「全部题库」继续巩固，也可以去「面试做题」按关键词筛选。</p>
          <div style="margin-top:16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="primary-btn" id="btn-browse-exp-cards">🔥 刷 ${expCount} 道面经重点卡</button>
            <button class="ghost-btn" id="btn-browse-all-cards">浏览全部 ${allQs.length} 道题</button>
            <button class="ghost-btn" id="btn-back-quiz">去面试题库列表</button>
          </div>
        </div>`;
    } else {
      const srs = (state.data.progress.flashcard_srs || {})[card.id];
      const catColor = QUIZ_CAT_COLOR[card.category] || 'green';
      const ansHtml = renderEditableMarkdown(card.answer);
      bodyHtml = `
        <div class="flashcard-stage">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="muted-text">进度：${state.cardIndex + 1} / ${list.length}${state.cardShuffleOrder ? ' · 随机乱序中' : ''}</span>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="muted-text">${srs ? `上次复习：${srs.last_review}（间隔 ${srs.interval} 天）` : '尚未复习过'}</span>
              <button class="ghost-btn" id="btn-shuffle-cards" style="padding:4px 10px;font-size:12px;">${state.cardShuffleOrder ? '恢复顺序' : '🎲 随机乱序'}</button>
            </div>
          </div>
          <div class="fc-card" id="fc-card-box">
            <div>
              <div class="fc-meta">
                <span class="tag gray">#${card.num}</span>
                <span class="tag ${catColor}">${escapeHtml(card.category)}</span>
                ${card.subtopic ? `<span class="tag gray">${escapeHtml(card.subtopic)}</span>` : ''}
                ${card.is_interview_exp ? `<span class="tag exp-hot">🔥 ${escapeHtml(card.exp_tag || '面经重点')}</span>` : ''}
              </div>
              <div class="fc-question">${escapeHtml(card.title)}</div>
            </div>
            ${!state.cardFlipped ? `<div class="fc-hint">先在心里复述 15 秒，再点击卡片查看参考答案</div>` : `
              <div class="fc-answer-block">
                ${card.plain ? `<div class="fc-box plain"><div class="fc-box-title">一句话大白话</div><div>${escapeHtml(card.plain)}</div></div>` : ''}
                ${card.user_note ? `<div class="fc-box example"><div class="fc-box-title">我的口述笔记</div><div style="white-space:pre-wrap;">${escapeHtml(card.user_note)}</div></div>` : ''}
                <div class="fc-box">
                  <div class="fc-box-title">参考答案</div>
                  <div class="md-body fc-md-answer">${ansHtml}</div>
                </div>
                <button class="ghost-btn green" id="btn-card-to-quiz" style="align-self:flex-start;">在题库中展开 / 写口述笔记 ↗</button>
              </div>`}
          </div>
          ${state.cardFlipped ? `
            <div class="srs-actions">
              <button class="srs-btn again" data-rate="again">忘了<small>1 天后优先复刷</small></button>
              <button class="srs-btn hard" data-rate="hard">有点模糊<small>3 天后复刷</small></button>
              <button class="srs-btn good" data-rate="good">已记住<small>拉长间隔</small></button>
            </div>` : `
            <div style="display:flex;justify-content:space-between;margin-top:12px;">
              <button class="ghost-btn" id="btn-prev-card">← 上一张</button>
              <button class="primary-btn" id="btn-flip-card">查看答案</button>
              <button class="ghost-btn" id="btn-next-card">下一张 →</button>
            </div>`}
        </div>`;
    }

    el.innerHTML = `
      <div class="section-header">
        <div>
          <h2 style="margin:0;">碎片化刷卡（直连全部 ${allQs.length} 道面试题）</h2>
          <div class="muted-text" style="font-size:12.5px;margin-top:2px;">题源与掌握度实时同步自「面试做题」页面，可一键专刷 🔥 面经重点</div>
        </div>
        <button class="ghost-btn warm" id="btn-open-add-card" style="flex-shrink:0;">+ 录入新题</button>
      </div>
      <div class="pill-row">${pills}</div>
      ${bodyHtml}
    `;

    el.querySelectorAll('[data-cat]').forEach((b) => {
      b.onclick = () => {
        state.cardCategory = b.dataset.cat;
        if (state.cardCategory !== 'FILTERED') state.cardFilteredIds = null;
        state.cardShuffleOrder = null;
        state.cardIndex = 0;
        state.cardFlipped = false;
        renderCards();
      };
    });
    document.getElementById('btn-open-add-card').onclick = () => openAddQuestionModal();
    const browseExp = document.getElementById('btn-browse-exp-cards');
    if (browseExp) browseExp.onclick = () => { state.cardCategory = 'EXP'; state.cardIndex = 0; state.cardFlipped = false; renderCards(); };
    const browseAll = document.getElementById('btn-browse-all-cards');
    if (browseAll) browseAll.onclick = () => { state.cardCategory = 'ALL'; state.cardIndex = 0; state.cardFlipped = false; renderCards(); };
    const backQuiz = document.getElementById('btn-back-quiz');
    if (backQuiz) backQuiz.onclick = () => switchView('quiz');
    const shufBtn = document.getElementById('btn-shuffle-cards');
    if (shufBtn) {
      shufBtn.onclick = () => {
        if (state.cardShuffleOrder) {
          state.cardShuffleOrder = null;
          showToast('已恢复题号顺序');
        } else {
          const ids = list.map((x) => x.id);
          for (let i = ids.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ids[i], ids[j]] = [ids[j], ids[i]];
          }
          state.cardShuffleOrder = ids;
          showToast('已随机打乱当前题组！');
        }
        state.cardIndex = 0;
        state.cardFlipped = false;
        renderCards();
      };
    }
    const cardBox = document.getElementById('fc-card-box');
    if (cardBox) cardBox.onclick = (e) => { if (e.target.closest('#btn-card-to-quiz') || e.target.closest('.fc-md-answer')) return; state.cardFlipped = !state.cardFlipped; renderCards(); };
    const flipBtn = document.getElementById('btn-flip-card');
    if (flipBtn) flipBtn.onclick = () => { state.cardFlipped = true; renderCards(); };
    const prevBtn = document.getElementById('btn-prev-card');
    if (prevBtn) prevBtn.onclick = () => { state.cardIndex = (state.cardIndex - 1 + list.length) % list.length; state.cardFlipped = false; renderCards(); };
    const nextBtn = document.getElementById('btn-next-card');
    if (nextBtn) nextBtn.onclick = () => { state.cardIndex = (state.cardIndex + 1) % list.length; state.cardFlipped = false; renderCards(); };
    const toQuizBtn = document.getElementById('btn-card-to-quiz');
    if (toQuizBtn && card) toQuizBtn.onclick = (e) => { e.stopPropagation(); state.quizActiveId = card.id; state.quizRevealed = true; state.quizEditingNote = false; switchView('quiz'); };
    el.querySelectorAll('.srs-btn').forEach((b) => {
      b.onclick = async () => {
        const srsRec = await reviewFlashcard(card.id, b.dataset.rate);
        state.cardFlipped = false;
        if (state.cardCategory !== 'DUE') state.cardIndex = (state.cardIndex + 1) % Math.max(1, list.length);
        showToast(`已排期：${srsRec.interval} 天后再次复习`);
        renderCards();
        updateBadges();
      };
    });
  }

  function openAddQuestionModal() {
    const expChk = document.getElementById('fc-exp-check');
    const expWrap = document.getElementById('fc-exp-tag-wrap');
    if (expChk && expWrap) {
      expChk.checked = state.quizExpOnly || state.cardCategory === 'EXP';
      expWrap.style.display = expChk.checked ? 'block' : 'none';
    }
    const catSel = document.getElementById('fc-cat-input');
    if (catSel && state.quizCat && state.quizCat !== 'ALL') {
      catSel.value = state.quizCat;
    }
    document.getElementById('modal-add-card').classList.add('open');
  }

  // ---------- Modals & Themes ----------
  function applyTheme(id) {
    const valid = THEMES.some((t) => t.id === id) ? id : 'mint';
    document.documentElement.setAttribute('data-theme', valid);
    localStorage.setItem('study-theme-v2', valid);
    if (state.view === 'mindmap' && state.mmController) state.mmController.render();
    else if (state.data && (state.view === 'kb' || (state.view === 'today' && state.activeLesson))) renderCurrentView();
  }
  function initTheme() { applyTheme(localStorage.getItem('study-theme-v2') || 'mint'); }

  function openThemeModal() {
    const cur = document.documentElement.getAttribute('data-theme') || 'mint';
    const body = document.getElementById('theme-modal-body');
    body.innerHTML = `<div class="theme-grid">${THEMES.map((t) => `
      <button class="theme-option ${cur === t.id ? 'active' : ''}" data-pick-theme="${t.id}">
        <div><div style="font-weight:700;font-size:14.5px;">${t.name}</div><div class="muted-text" style="font-size:12px;">${t.desc}</div></div>
        <div class="theme-swatches">${t.dots.map((c) => `<span class="sw-dot" style="background:${c};"></span>`).join('')}</div>
      </button>`).join('')}</div>`;
    body.querySelectorAll('[data-pick-theme]').forEach((btn) => {
      btn.onclick = () => { const p = btn.getAttribute('data-pick-theme'); applyTheme(p); const f = THEMES.find((x) => x.id === p); showToast(`已切换：${f ? f.name : p}`); openThemeModal(); };
    });
    document.getElementById('modal-theme').classList.add('open');
  }

  function openNewNoteModal() {
    const sel = document.getElementById('nn-section');
    sel.innerHTML = state.data.sections.filter((s) => s.group !== 'archive').map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === state.kbSectionId ? 'selected' : ''}>${escapeHtml(s.short)}</option>`).join('');
    document.getElementById('nn-title').value = '';
    document.getElementById('nn-content').value = NOTE_TEMPLATES.blank('');
    document.querySelectorAll('#nn-tpl-pills .pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.tpl === 'blank'));
    document.getElementById('modal-new-note').classList.add('open');
  }

  function openQRModal() {
    const net = state.data.network;
    const primaryUrl = state.mode === 'cloud' ? window.location.href.split('#')[0] : ((net.lan_urls && net.lan_urls[0]) || net.local_url);
    let qrSvg = '';
    if (window.qrcode) { const qr = window.qrcode(0, 'M'); qr.addData(primaryUrl); qr.make(); qrSvg = qr.createSvgTag({ cellSize: 5, margin: 2 }); }
    const body = document.getElementById('qr-modal-body');
    body.innerHTML = `
      <p class="muted-text" style="margin-top:0;">${state.mode === 'cloud' ? '公网 HTTPS 域名：手机流量或 Wi-Fi 扫码即用，点「添加到主屏幕」像原生 App 一样顺手。' : '手机和 Mac 同 Wi-Fi 扫码打开，或直接访问你的云端永久域名。'}</p>
      <div class="qr-box">${qrSvg}</div>
      <div class="url-pill"><span>${escapeHtml(primaryUrl)}</span><button class="ghost-btn copy-url" data-url="${escapeHtml(primaryUrl)}" style="padding:4px 10px;font-size:12px;flex-shrink:0;">复制</button></div>`;
    body.querySelectorAll('.copy-url').forEach((b) => { b.onclick = () => { navigator.clipboard?.writeText(b.dataset.url); showToast('网址已复制'); }; });
    document.getElementById('modal-qr').classList.add('open');
  }

  async function openSyncModal() {
    const body = document.getElementById('sync-modal-body');
    const exportPayload = state.mode === 'local'
      ? await (await fetch('./api/backup/export',{cache:'no-store'})).json()
      : {...state.data.progress, note_overrides:readLS(STORAGE_NOTE_OVERRIDES_KEY,{}),custom_questions:readLS(STORAGE_CUSTOM_CARDS_KEY,[]),custom_notes:readLS(STORAGE_CUSTOM_NOTES_KEY,[])};
    const progJson = JSON.stringify(exportPayload, null, 2);
    body.innerHTML = `
      <p class="muted-text" style="margin-top:0;">${state.mode === 'cloud' ? '云端版自动保存你的 21 天打钩进度、力扣专属代码、闪卡与笔记修改。点下方复制 JSON 可随时同步回 Mac 本地或发给 AI 导师。' : 'Mac 本地版自动实时落盘。把手机端导出的 JSON 贴进来点合并，进度与笔记立刻同步！'}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="primary-btn" id="btn-copy-prog">复制完整进度 JSON</button>
        <button class="ghost-btn" id="btn-dl-prog">下载备份文件</button>
      </div>
      <label class="field-label">导入其他设备的进度 JSON（自动合并）</label>
      <textarea class="textarea code-font" id="sync-import-text" rows="5" placeholder='粘贴 JSON 内容...'></textarea>
      <div class="modal-actions"><button class="ghost-btn close-modal" data-close="modal-sync">关闭</button><button class="primary-btn" id="btn-do-import">合并导入</button></div>`;
    document.getElementById('btn-copy-prog').onclick = () => { navigator.clipboard?.writeText(progJson); showToast('进度与笔记 JSON 已复制！'); };
    document.getElementById('btn-dl-prog').onclick = () => { const blob = new Blob([progJson], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `study-backup-${todayIso()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    document.getElementById('btn-do-import').onclick = async () => { try { await importProgressObj(JSON.parse(document.getElementById('sync-import-text').value)); document.getElementById('modal-sync').classList.remove('open'); showToast('同步合并成功！'); renderCurrentView(); } catch { showToast('JSON 格式有误'); } };
    body.querySelectorAll('.close-modal').forEach((b) => { b.onclick = () => document.getElementById(b.dataset.close).classList.remove('open'); });
    document.getElementById('modal-sync').classList.add('open');
  }

  async function init() {
    initTheme();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
    document.querySelectorAll('.nav-btn, .tab-btn').forEach((b) => { b.onclick = () => switchView(b.dataset.view); });
    const sideMm = document.getElementById('btn-side-mindmap');
    if (sideMm) sideMm.onclick = () => switchView('mindmap');
    const mobMm = document.getElementById('btn-mobile-mindmap');
    if (mobMm) mobMm.onclick = () => switchView('mindmap');
    const expChk = document.getElementById('fc-exp-check');
    if (expChk) expChk.onchange = () => {
      const wrap = document.getElementById('fc-exp-tag-wrap');
      if (wrap) wrap.style.display = expChk.checked ? 'block' : 'none';
    };
    document.getElementById('btn-open-qr').onclick = openQRModal;
    document.getElementById('btn-open-sync').onclick = openSyncModal;
    document.getElementById('btn-mobile-sync').onclick = openSyncModal;
    document.getElementById('btn-toggle-theme').onclick = openThemeModal;
    document.getElementById('btn-mobile-theme').onclick = openThemeModal;
    document.getElementById('btn-side-new-note').onclick = openNewNoteModal;
    document.getElementById('btn-mobile-new-note').onclick = openNewNoteModal;
    document.querySelectorAll('.close-modal').forEach((b) => { b.onclick = () => document.getElementById(b.dataset.close).classList.remove('open'); });
    document.querySelectorAll('.modal-backdrop').forEach((m) => { m.onclick = (e) => { if (e.target === m) m.classList.remove('open'); }; });

    document.querySelectorAll('#nn-tpl-pills .pill-btn').forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll('#nn-tpl-pills .pill-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        document.getElementById('nn-content').value = NOTE_TEMPLATES[b.dataset.tpl](document.getElementById('nn-title').value.trim());
      };
    });

    document.getElementById('btn-create-note-submit').onclick = async () => {
      const section = document.getElementById('nn-section').value;
      const title = document.getElementById('nn-title').value.trim();
      const content = document.getElementById('nn-content').value;
      if (!title) { showToast('请先输入笔记标题'); return; }
      try { const relPath = await createNewNote(section, title, content); document.getElementById('modal-new-note').classList.remove('open'); showToast('新笔记已创建！'); await openNoteByPath(relPath, false); }
      catch { showToast('创建笔记失败'); }
    };

    document.getElementById('btn-save-card').onclick = async () => {
      const isExp = !!document.getElementById('fc-exp-check')?.checked;
      const payload = {
        category: document.getElementById('fc-cat-input').value,
        subtopic: document.getElementById('fc-sub-input')?.value || '',
        is_interview_exp: isExp,
        exp_tag: isExp ? (document.getElementById('fc-exp-tag-input')?.value || '面经·自定义重点') : '',
        title: document.getElementById('fc-front-input').value,
        answer: document.getElementById('fc-answer-input').value,
        plain: document.getElementById('fc-plain-input').value,
      };
      if (!payload.title.trim() || !payload.answer.trim()) { showToast('请填写面试题目和参考答案'); return; }
      const savedQ = await addQuestion(payload);
      ['fc-sub-input', 'fc-exp-tag-input', 'fc-front-input', 'fc-answer-input', 'fc-plain-input'].forEach((id) => {
        const node = document.getElementById(id);
        if (node) node.value = '';
      });
      document.getElementById('modal-add-card').classList.remove('open');
      showToast('新面试题已保存（做题页与闪卡已同步）！');
      if (state.view === 'quiz' && savedQ) {
        state.quizActiveId = savedQ.id;
        state.quizRevealed = false;
      } else {
        state.cardCategory = isExp ? 'EXP' : 'ALL';
        state.cardIndex = 0;
        state.cardFlipped = false;
      }
      renderCurrentView();
    };

    try {
      state.data = await loadBootstrap();
      if(state.mode==='cloud' && !localStorage.getItem('ai-study-hub-backup-before-v2')) {
        const backup={};
        for(const key of [STORAGE_PROGRESS_KEY,STORAGE_CUSTOM_CARDS_KEY,STORAGE_NOTE_OVERRIDES_KEY,STORAGE_CUSTOM_NOTES_KEY]) backup[key]=localStorage.getItem(key);
        localStorage.setItem('ai-study-hub-backup-before-v2',JSON.stringify(backup));
      }
      state.data.progress=learningCore.migrate(state.data.progress,state.data.catalog);
      renderCurrentView();
    } catch (e) {
      document.getElementById('view-today').innerHTML = `<div class="card"><h3>无法加载学习数据</h3><p class="muted-text">${escapeHtml(e.message)}</p></div>`;
    }
  }

  init();
})();
