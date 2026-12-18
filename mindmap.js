/**
 * 交互式 SVG 思维导图引擎（零外部依赖，桌面 + 手机双端顺滑缩放/拖拽/折叠/导出）
 * 支持三种视图：
 * 1) 求职知识体系全景导图（实时关联 5 级掌握度颜色）
 * 2) 知识库分板块结构导图
 * 3) 任意单篇 Markdown 笔记自动解析大纲导图
 */
(function (global) {
  const STATUS_COLORS = {
    not_started: '#B8ACA0',
    learning: '#4E8EE0',
    understood: '#E59B2D',
    practiced: '#8A6EE0',
    mastered: '#56A669',
  };

  function measureLabelWidth(text, fontSize) {
    let units = 0;
    for (const ch of String(text || '')) {
      units += ch.charCodeAt(0) > 255 ? 1.05 : 0.6;
    }
    return Math.min(300, Math.max(78, Math.ceil(units * fontSize) + 34));
  }

  function truncateLabel(text, maxChars = 22) {
    const s = String(text || '').trim();
    return s.length > maxChars ? s.slice(0, maxChars - 1) + '…' : s;
  }

  function countDescendants(node) {
    if (!node.children || !node.children.length) return 0;
    let total = node.children.length;
    for (const c of node.children) total += countDescendants(c);
    return total;
  }

  /**
   * 从 Markdown 自动解析思维导图树（支持 #/##/###/#### 标题与核心加粗要点）
   */
  function parseMarkdownToTree(title, markdown) {
    const root = {
      id: 'md-root',
      label: truncateLabel(title, 20),
      fullLabel: title,
      color: '#2563eb',
      depth: 0,
      children: [],
      meta: { type: 'md-root' },
    };

    const lines = String(markdown || '').split('\n');
    const stack = [{ level: 0, node: root }];
    let idSeq = 1;
    let inCode = false;
    const palette = ['#4CAF73', '#5BB0AC', '#5290D6', '#846EDB', '#DCA12E', '#DE7890', '#67B884'];
    let h2Index = 0;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (line.startsWith('```')) {
        inCode = !inCode;
        continue;
      }
      if (inCode || !line) continue;

      const hm = line.match(/^(#{1,4})\s+(.+)$/);
      if (hm) {
        const level = hm[1].length;
        const clean = hm[2]
          .replace(/<[^>]+>/g, '')
          .replace(/[*`#]/g, '')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .trim();
        if (!clean || (level === 1 && idSeq === 1)) continue;
        while (stack.length > 1 && stack[stack.length - 1].level >= level) {
          stack.pop();
        }
        const parent = stack[stack.length - 1].node;
        const color = parent.depth === 0 ? palette[(h2Index++) % palette.length] : parent.color;
        const node = {
          id: `md-${idSeq++}`,
          label: truncateLabel(clean, 24),
          fullLabel: clean,
          color,
          depth: parent.depth + 1,
          children: [],
          meta: { type: 'md-heading', level },
        };
        parent.children.push(node);
        stack.push({ level, node });
        continue;
      }

      // Extract concise bold bullet points as leaf nodes (cap per heading to keep map clean)
      const bm = line.match(/^[-*]\s+\*\*([^*]{2,42})\*\*(?:[:：]?\s*(.*))?$/);
      if (bm && stack.length > 1) {
        const parent = stack[stack.length - 1].node;
        if (parent.children.length < 7 && parent.depth <= 3) {
          const heading = bm[1].replace(/<[^>]+>/g, '').trim();
          const detail = (bm[2] || '').replace(/<[^>]+>/g, '').replace(/[*`]/g, '').trim();
          parent.children.push({
            id: `md-${idSeq++}`,
            label: truncateLabel(heading, 22),
            fullLabel: detail ? `${heading}：${detail}` : heading,
            color: parent.color,
            depth: parent.depth + 1,
            children: [],
            meta: { type: 'md-bullet', detail },
          });
        }
      }
    }

    if (root.children.length === 0) {
      root.children.push({
        id: 'md-empty',
        label: '本篇无多级标题结构',
        fullLabel: '本篇笔记未包含 Markdown 标题（## / ###），可直接阅读全文',
        color: '#64748b',
        depth: 1,
        children: [],
        meta: { type: 'info' },
      });
    }
    return root;
  }

  /**
   * 计算整棵可见树的二维坐标
   */
  function layoutTree(root, collapsedSet) {
    const ROW_H = 44;
    const COL_GAP = 54;
    let nextY = 0;

    function walk(node, depth, x) {
      const isRoot = depth === 0;
      const fontSize = isRoot ? 15 : depth === 1 ? 13.5 : 12.5;
      const w = measureLabelWidth(node.label, fontSize) + (node.status ? 14 : 0);
      const h = isRoot ? 40 : depth === 1 ? 34 : 30;
      const hasChildren = !!(node.children && node.children.length);
      const collapsed = hasChildren && collapsedSet.has(node.id);

      const layoutNode = {
        ...node,
        depth,
        x,
        w,
        h,
        fontSize,
        hasChildren,
        collapsed,
        hiddenCount: collapsed ? countDescendants(node) : 0,
        visibleChildren: [],
      };

      if (!hasChildren || collapsed) {
        layoutNode.y = nextY;
        nextY += ROW_H;
      } else {
        const childX = x + w + COL_GAP;
        for (const c of node.children) {
          layoutNode.visibleChildren.push(walk(c, depth + 1, childX));
        }
        const first = layoutNode.visibleChildren[0];
        const last = layoutNode.visibleChildren[layoutNode.visibleChildren.length - 1];
        layoutNode.y = (first.y + last.y) / 2;
        if (depth === 1) nextY += 12; // extra breathing space between main branches
      }
      return layoutNode;
    }

    const laidOut = walk(root, 0, 36);
    const nodes = [];
    const edges = [];

    function flatten(n) {
      nodes.push(n);
      for (const c of n.visibleChildren) {
        edges.push({ from: n, to: c, color: c.color || n.color || '#2563eb' });
        flatten(c);
      }
    }
    flatten(laidOut);

    let maxX = 400;
    let maxY = 300;
    for (const n of nodes) {
      maxX = Math.max(maxX, n.x + n.w + 80);
      maxY = Math.max(maxY, n.y + n.h + 60);
    }

    return { root: laidOut, nodes, edges, width: maxX, height: maxY };
  }

  class MindMapController {
    constructor(containerEl, opts = {}) {
      this.container = containerEl;
      this.onSelectNode = opts.onSelectNode || (() => {});
      this.collapsed = new Set();
      this.selectedId = null;
      this.tree = null;
      this.scale = 1;
      this.tx = 20;
      this.ty = 20;
      this.dragging = false;
      this.dragMoved = false;
      this.lastPt = null;
      this.pinchDist = null;
      this.svgEl = null;
      this.viewportG = null;
      this._bindContainerEvents();
    }

    setTree(tree, defaultCollapseDepth = 2) {
      this.tree = tree;
      this.collapsed.clear();
      if (defaultCollapseDepth != null) {
        const visit = (n, d) => {
          if (d >= defaultCollapseDepth && n.children && n.children.length) {
            this.collapsed.add(n.id);
          }
          (n.children || []).forEach((c) => visit(c, d + 1));
        };
        visit(tree, 0);
      }
      this.render();
      this.fitToView();
    }

    expandAll() {
      this.collapsed.clear();
      this.render();
      this.fitToView();
    }

    collapseToLevel(level = 1) {
      this.collapsed.clear();
      if (!this.tree) return;
      const visit = (n, d) => {
        if (d >= level && n.children && n.children.length) {
          this.collapsed.add(n.id);
        }
        (n.children || []).forEach((c) => visit(c, d + 1));
      };
      visit(this.tree, 0);
      this.render();
      this.fitToView();
    }

    zoomBy(factor) {
      const rect = this.container.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.min(2.2, Math.max(0.35, this.scale * factor));
      const ratio = nextScale / this.scale;
      this.tx = cx - (cx - this.tx) * ratio;
      this.ty = cy - (cy - this.ty) * ratio;
      this.scale = nextScale;
      this._applyTransform();
    }

    fitToView() {
      if (!this.lastLayout) return;
      const rect = this.container.getBoundingClientRect();
      const vw = Math.max(300, rect.width || 600);
      const vh = Math.max(320, rect.height || 480);
      const sx = (vw - 24) / this.lastLayout.width;
      const sy = (vh - 24) / this.lastLayout.height;
      this.scale = Math.min(1.05, Math.max(0.45, Math.min(sx, sy)));
      this.tx = 16;
      this.ty = Math.max(16, (vh - this.lastLayout.height * this.scale) / 2);
      this._applyTransform();
    }

    exportSVG(filename = 'mindmap.svg') {
      if (!this.lastLayout) return;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const bg = isDark ? '#0b1120' : '#ffffff';
      const svgMarkup = this._buildSvgMarkup(this.lastLayout, true, bg);
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    _applyTransform() {
      if (this.viewportG) {
        this.viewportG.setAttribute('transform', `translate(${this.tx.toFixed(1)}, ${this.ty.toFixed(1)}) scale(${this.scale.toFixed(3)})`);
      }
    }

    _esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    _buildSvgMarkup(layout, standalone = false, bg = '') {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const cs = getComputedStyle(document.documentElement);
      const rootAccent = (cs.getPropertyValue('--primary') || '#4CAF73').trim();
      const cardBg = isDark ? '#1C2321' : '#FFFFFF';
      const textColor = isDark ? '#EDF5F1' : '#1F2D27';
      const borderColor = isDark ? '#313E3A' : '#DFECE6';

      const edgesSvg = layout.edges.map(({ from, to, color }) => {
        const x1 = from.x + from.w;
        const y1 = from.y + from.h / 2;
        const x2 = to.x;
        const y2 = to.y + to.h / 2;
        const mx = x1 + (x2 - x1) * 0.52;
        return `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${to.depth === 1 ? 2.5 : 1.8}" stroke-opacity="0.7" />`;
      }).join('');

      const nodesSvg = layout.nodes.map((n) => {
        const isRoot = n.depth === 0;
        const isBranch = n.depth === 1;
        const isSelected = n.id === this.selectedId;
        const fill = isRoot ? rootAccent : isBranch ? n.color : cardBg;
        const stroke = isSelected ? '#E59B2D' : (isRoot || isBranch ? fill : (n.color || borderColor));
        const strokeW = isSelected ? 2.6 : (isRoot || isBranch ? 1.5 : 1.3);
        const labelColor = isRoot || isBranch ? '#ffffff' : textColor;
        const rx = isRoot ? 15 : isBranch ? 13 : 10;

        const dotX = n.x + 12;
        const dotY = n.y + n.h / 2;
        const statusDot = n.status
          ? `<circle cx="${dotX}" cy="${dotY}" r="4.5" fill="${STATUS_COLORS[n.status] || STATUS_COLORS.not_started}" />`
          : '';
        const textX = n.status ? n.x + 23 : n.x + 13;
        const textY = n.y + n.h / 2 + 4.5;

        let toggleBtn = '';
        if (n.hasChildren && !isRoot) {
          const tx = n.x + n.w + 11;
          const ty = n.y + n.h / 2;
          const badgeText = n.collapsed ? `+${n.hiddenCount}` : '−';
          const badgeW = n.collapsed ? 26 : 18;
          toggleBtn = `
            <g class="mm-toggle" data-toggle-id="${this._esc(n.id)}" style="cursor:pointer;">
              <rect x="${tx - badgeW / 2}" y="${ty - 9}" width="${badgeW}" height="18" rx="9" fill="${n.collapsed ? (n.color || '#2563eb') : cardBg}" stroke="${n.color || '#64748b'}" stroke-width="1.4" />
              <text x="${tx}" y="${ty + 3.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${n.collapsed ? '#fff' : (n.color || textColor)}">${badgeText}</text>
            </g>`;
        }

        return `
          <g class="mm-node" data-node-id="${this._esc(n.id)}" style="cursor:pointer;">
            <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
            ${statusDot}
            <text x="${textX}" y="${textY}" font-size="${n.fontSize}" font-weight="${isRoot || isBranch ? 700 : 500}" fill="${labelColor}" font-family="-apple-system, BlinkMacSystemFont, PingFang SC, sans-serif">${this._esc(n.label)}</text>
          </g>
          ${toggleBtn}
        `;
      }).join('');

      if (standalone) {
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}"><rect width="100%" height="100%" fill="${bg}"/><g>${edgesSvg}${nodesSvg}</g></svg>`;
      }

      return `
        <svg class="mm-svg" width="100%" height="100%">
          <g class="mm-viewport" transform="translate(${this.tx}, ${this.ty}) scale(${this.scale})">
            ${edgesSvg}
            ${nodesSvg}
          </g>
        </svg>
      `;
    }

    render() {
      if (!this.tree) return;
      const layout = layoutTree(this.tree, this.collapsed);
      this.lastLayout = layout;
      this.nodeMap = new Map(layout.nodes.map((n) => [n.id, n]));
      this.container.innerHTML = this._buildSvgMarkup(layout, false);
      this.svgEl = this.container.querySelector('.mm-svg');
      this.viewportG = this.container.querySelector('.mm-viewport');
    }

    _bindContainerEvents() {
      const el = this.container;

      el.addEventListener('mousedown', (e) => {
        if (e.target.closest('.mm-toggle')) return;
        this.dragging = true;
        this.dragMoved = false;
        this.lastPt = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.dragging || !this.lastPt) return;
        const dx = e.clientX - this.lastPt.x;
        const dy = e.clientY - this.lastPt.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.dragMoved = true;
        this.tx += dx;
        this.ty += dy;
        this.lastPt = { x: e.clientX, y: e.clientY };
        this._applyTransform();
      });

      window.addEventListener('mouseup', () => {
        this.dragging = false;
      });

      el.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        this.zoomBy(factor);
      }, { passive: false });

      // Touch pan + pinch zoom for mobile
      el.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          this.dragging = true;
          this.dragMoved = false;
          this.pinchDist = null;
          this.lastPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length === 2) {
          this.dragging = false;
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      el.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1 && this.dragging && this.lastPt) {
          e.preventDefault();
          const dx = e.touches[0].clientX - this.lastPt.x;
          const dy = e.touches[0].clientY - this.lastPt.y;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) this.dragMoved = true;
          this.tx += dx;
          this.ty += dy;
          this.lastPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          this._applyTransform();
        } else if (e.touches.length === 2 && this.pinchDist) {
          e.preventDefault();
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          if (dist > 10) {
            this.zoomBy(dist / this.pinchDist);
            this.pinchDist = dist;
          }
        }
      }, { passive: false });

      el.addEventListener('touchend', () => {
        this.dragging = false;
        this.pinchDist = null;
      });

      el.addEventListener('click', (e) => {
        if (this.dragMoved) return;
        const toggle = e.target.closest('.mm-toggle');
        if (toggle) {
          const id = toggle.getAttribute('data-toggle-id');
          if (this.collapsed.has(id)) this.collapsed.delete(id);
          else this.collapsed.add(id);
          this.render();
          return;
        }
        const nodeEl = e.target.closest('.mm-node');
        if (nodeEl) {
          const id = nodeEl.getAttribute('data-node-id');
          const node = this.nodeMap && this.nodeMap.get(id);
          if (node) {
            this.selectedId = id;
            this.render();
            this.onSelectNode(node);
          }
        }
      });
    }
  }

  global.StudyMindMap = {
    MindMapController,
    parseMarkdownToTree,
  };
})(window);
