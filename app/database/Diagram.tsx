'use client';

import { useRef, useState, useLayoutEffect, type RefObject } from 'react';
import {
  ArrowUpRight,
  Download,
  Maximize,
  Minus,
  Plus,
  X,
  ChevronRight,
  MousePointerClick,
  Database,
} from 'lucide-react';
import {
  tables,
  links,
  width,
  height,
  cardHeight,
  cardWidth,
  tableCount,
  typeName,
  type Table,
} from './model';
import s from './diagram.module.css';

const ink = '#122f51',
  fk = '#2a68cb',
  app = '#8860bd';

function exportDiagram(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy
    .querySelectorAll('[opacity]')
    .forEach((el) => el.removeAttribute('opacity'));
  copy
    .querySelectorAll('[data-table] > rect:first-child')
    .forEach((el) => el.setAttribute('stroke', '#c4d5ea'));
  const file = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + 88}" viewBox="0 0 ${width} ${height + 88}">
  <rect width="100%" height="100%" fill="#f5f8fd"/>
  <g font-family="Arial,sans-serif" fill="${ink}"><text x="52" y="41" font-size="24" font-weight="bold">NutriCare / Database diagram</text>
  <text x="52" y="71" font-size="15">Supabase PostgreSQL    ·    Solid lines: foreign keys    ·    Dashed lines: application links    ·    PK: primary key    ·    FK: foreign key    ·    Auth and Storage show selected fields</text></g>
  <g transform="translate(0 88)" font-family="Arial,sans-serif">${copy.innerHTML}</g></svg>`;
  const a = document.createElement('a');
  const url = URL.createObjectURL(
    new Blob([file], { type: 'image/svg+xml;charset=utf-8' }),
  );
  a.href = url;
  a.download = 'NutriCare-database.svg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function TableCard({
  table,
  active,
  dim,
  open,
  hover,
}: {
  table: Table;
  active: boolean;
  dim: boolean;
  open: () => void;
  hover: (value: string) => void;
}) {
  const { name, x, y, icon: Icon, color, fields } = table;
  const [schema, id] = name.split('.');
  const h = cardHeight(table);
  return (
    <g
      data-table={name}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label={'Inspect ' + name}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      onPointerEnter={(e) => {
        if (!e.buttons && e.pointerType === 'mouse') hover(name);
      }}
      onPointerLeave={() => hover('')}
      opacity={dim ? 0.45 : 1}
    >
      <rect
        width={cardWidth}
        height={h}
        rx="13"
        fill="white"
        stroke={active ? color : '#c4d5ea'}
        strokeWidth={active ? 2.4 : 1.3}
      />
      <path
        d="M1 45 V14 Q1 1 14 1 H236 Q249 1 249 14 V45 Z"
        fill={color}
        fillOpacity=".085"
      />
      <Icon color={color} size={20} x={14} y={12} strokeWidth={2} />
      <text x="43" y="29" fontSize="17" fontWeight="700" fill={ink}>
        {id}
      </text>
      <text
        x="235"
        y="27"
        textAnchor="end"
        fontSize="12"
        fontWeight="600"
        fill={color}
      >
        {schema}
      </text>
      <path d="M0 45 H250" stroke="#dfe7f3" />
      {fields.map((field, i) => {
        const key = [field.pk ? 'PK' : '', field.reference ? 'FK' : '']
          .filter(Boolean)
          .join(' ');
        return (
          <g key={field.name} transform={`translate(0 ${65 + i * 25})`}>
            {key && (
              <text
                x="12"
                y="4"
                fontSize="11"
                fontWeight="700"
                fill={field.pk ? '#9a5704' : fk}
              >
                {key}
              </text>
            )}
            <text
              x="55"
              y="5"
              fontWeight={key ? 600 : 400}
              fill={ink}
              fontSize="14.5"
            >
              {field.name}
            </text>
            <text x="237" y="5" fontSize="13.5" fill="#516985" textAnchor="end">
              {typeName(field.type)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Details({
  table,
  select,
  close,
}: {
  table: Table;
  select: (t: Table) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.scrollTop = 0;
    el.querySelector('button')?.focus({ preventScroll: true });
  }, [table]);
  const related = links.filter((l) => l.from === table || l.to === table);
  return (
    <dialog
      ref={ref}
      aria-labelledby="table-heading"
      className={s.details}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className={s.row}>
          <table.icon color={table.color} />
          <h2 id="table-heading">{table.name}</h2>
          <button aria-label="Close details" onClick={close}>
            <X />
          </button>
        </div>
        <p>{table.description}</p>
        <h3>Columns</h3>
        {table.fields.map((c) => (
          <div key={c.name} className={s.field}>
            <strong>{c.name}</strong>
            <span>{typeName(c.type)}</span>
            <span>
              {c.pk ? 'PK ' : ''}
              {c.reference ? 'FK ' : ''}
              {table.name.startsWith('nc.') && !c.required ? 'Optional' : ''}
            </span>
          </div>
        ))}
        <h3>Relationships</h3>
        {related.length === 0 && (
          <p>This table has no declared links to other tables.</p>
        )}
        {related.map((l) => (
          <button
            key={l.source}
            className={s.relation}
            onClick={() => select(l.from === table ? l.to : l.from)}
          >
            <span>
              <small style={{ color: l.foreign ? fk : app }}>
                {l.foreign
                  ? l.source === 'nc.accounts.id'
                    ? 'Foreign key · One account per enrolled user'
                    : 'Foreign key · Many to one'
                  : 'Application link'}
              </small>
              {l.source.replace(/^nc\./, '')} → {l.target.replace(/^nc\./, '')}
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </dialog>
  );
}

function useViewport(area: RefObject<HTMLDivElement | null>) {
  const [scale, set] = useState(1);
  const current = useRef(1);
  const target = useRef<{ x: number; y: number } | null>(null);
  function fit() {
    const el = area.current!;
    current.current = Math.min(
      (el.clientWidth - 12) / width,
      (el.clientHeight - 12) / height,
      1.35,
    );
    target.current = null;
    set(current.current);
    el.scrollTo(0, 0);
  }
  function zoom(next: number, x?: number, y?: number) {
    const el = area.current!;
    const old = current.current;
    const z = Math.max(0.2, Math.min(2.4, next));
    const offset = (size: number, content: number) =>
      Math.max(0, (size - content * old) / 2);
    const cx = x ?? el.clientWidth / 2,
      cy = y ?? el.clientHeight / 2;
    target.current = {
      x: ((el.scrollLeft + cx - offset(el.clientWidth, width)) * z) / old - cx,
      y: ((el.scrollTop + cy - offset(el.clientHeight, height)) * z) / old - cy,
    };
    current.current = z;
    set(z);
  }
  useLayoutEffect(() => {
    const el = area.current!;
    // Start narrow screens on the account relationships at a readable size.
    // Fit always shows the complete diagram.
    const observer = new ResizeObserver(() => {
      if (el.clientWidth >= 900 && el.clientHeight >= 480) return fit();
      const initial = Math.min(
        0.96,
        Math.max(0.77, (el.clientHeight - 12) / height),
      );
      current.current = initial;
      target.current = { x: 505 * initial - el.clientWidth / 2, y: 0 };
      set(initial);
    });
    observer.observe(el);
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      zoom(
        current.current * Math.exp(-e.deltaY * 0.004),
        e.clientX - box.left,
        e.clientY - box.top,
      );
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, []);
  useLayoutEffect(() => {
    if (target.current)
      area.current?.scrollTo(target.current.x, target.current.y);
    target.current = null;
  }, [scale]);
  return { scale, fit, zoom };
}

export default function Diagram() {
  const svg = useRef<SVGSVGElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const { scale, fit, zoom } = useViewport(area);
  const [selected, select] = useState<Table | null>(null);
  const [hot, hover] = useState('');
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const moved = useRef(false);
  const open = (t: Table) => {
    hover('');
    select(t);
  };
  const active = (link: (typeof links)[number]) =>
    link.from.name === hot || link.to.name === hot;
  return (
    <main className={s.page}>
      <header>
        <a href="/" className={s.brand} aria-label="NutriCare home">
          <img src="/mark.svg" width="36" height="36" alt="" />
          NutriCare
        </a>
        <h1>Database diagram</h1>
        <a className={s.play} href="/playground">
          Playground <ArrowUpRight size={16} />
        </a>
        <button
          className={s.save}
          onClick={() => exportDiagram(svg.current!)}
          aria-label="Download SVG"
          title="Download SVG"
        >
          <Download size={17} />
          <span>Download SVG</span>
        </button>
      </header>
      <div className={s.tools}>
        <label>
          <Database size={17} />
          <select
            aria-label="Inspect a table"
            value=""
            onChange={(e) => {
              const t = tables.find((t) => t.name === e.target.value);
              if (t) open(t);
            }}
          >
            <option value="" disabled>
              Inspect a table
            </option>
            {tables.map((t) => (
              <option value={t.name} key={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <div className={s.legend}>
          <span>Foreign key</span>
          <span>Application link</span>
        </div>
        <div className={s.zoom}>
          <button
            aria-label="Zoom out"
            disabled={scale <= 0.2}
            onClick={() => zoom(scale / 1.25)}
          >
            <Minus size={17} />
          </button>
          <button aria-label="Actual size" onClick={() => zoom(1)}>
            {Math.round(scale * 100)}%
          </button>
          <button
            aria-label="Zoom in"
            disabled={scale >= 2.4}
            onClick={() => zoom(scale * 1.25)}
          >
            <Plus size={17} />
          </button>
          <button aria-label="Fit diagram" onClick={fit}>
            <Maximize size={16} />
            Fit
          </button>
        </div>
      </div>
      <div
        ref={area}
        className={s.area}
        role="region"
        aria-label="Database canvas"
        tabIndex={0}
        onPointerDown={(e) => {
          moved.current = false;
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: e.currentTarget.scrollLeft,
            top: e.currentTarget.scrollTop,
          };
        }}
        onPointerMove={(e) => {
          const point = drag.current;
          if (!point || !e.buttons) return;
          const dx = point.x - e.clientX,
            dy = point.y - e.clientY;
          if (!moved.current && Math.hypot(dx, dy) < 4) return;
          moved.current = true;
          hover('');
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.scrollTo(point.left + dx, point.top + dy);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (e.detail && moved.current) e.stopPropagation();
        }}
      >
        <svg
          ref={svg}
          width={width * scale}
          height={height * scale}
          viewBox={`0 0 ${width} ${height}`}
          aria-label="NutriCare entity relationship diagram"
        >
          <defs>
            {[fk, app].map((color, i) => (
              <marker
                key={color}
                id={'end' + i}
                markerWidth="8"
                markerHeight="8"
                orient="auto"
                refX="7"
                refY="4"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0 0 L8 4 L0 8Z" fill={color} />
              </marker>
            ))}
          </defs>
          {links.map((l) => (
            <path
              key={l.source}
              d={l.path}
              stroke={l.foreign ? fk : app}
              fill="none"
              strokeWidth={active(l) ? 3 : 2}
              opacity={!hot || active(l) ? 1 : 0.18}
              strokeDasharray={l.foreign ? undefined : '6 4'}
              markerEnd={'url(#end' + (l.foreign ? 0 : 1) + ')'}
            >
              <title>{l.source + ' \u2192 ' + l.target}</title>
            </path>
          ))}
          {tables.map((t) => (
            <TableCard
              key={t.name}
              table={t}
              hover={hover}
              active={hot === t.name}
              dim={
                !!hot &&
                t.name !== hot &&
                !links.some((l) => active(l) && (l.from === t || l.to === t))
              }
              open={() => open(t)}
            />
          ))}
        </svg>
      </div>
      <footer>
        <span>
          <MousePointerClick size={16} />
          Select a table for details
        </span>
        <span className={s.hint}>Swipe to explore</span>
        <span>PK · Primary key</span>
        <span>FK · Foreign key</span>
        <span>
          Supabase PostgreSQL · {tableCount} app tables · 2 service tables
        </span>
      </footer>
      {selected && (
        <Details table={selected} select={open} close={() => select(null)} />
      )}
    </main>
  );
}
