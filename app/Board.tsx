'use client';
import { useState, useEffect, useRef } from 'react';
import {
  GitFork,
  Layers,
  ChevronDown,
  X,
  ChevronUp,
  Search,
  ArrowLeft,
  ArrowRight,
  Download,
  Share2,
  Check,
  Workflow,
  LayoutGrid,
  Database,
  ArrowUpRight,
} from 'lucide-react';
import Canvas from './Canvas';
import {
  boards,
  frames,
  number,
  shot,
  names,
  roles,
  byId,
  asset,
  neighbors,
  type Frame,
} from './model';

function Inspect({
  node,
  open,
  close,
  focus,
}: {
  node: Frame;
  open: (n: Frame) => void;
  close: () => void;
  focus: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const b = boards[node.board];

  const back = node.from ? byId.get(node.from) : undefined;
  const next = neighbors(node);
  const [part, setPart] = useState(1);
  const wheel = useRef(0);
  const start = useRef<[number, number] | null>(null);
  const scroll = (amount: number) =>
    setPart((p) => Math.max(1, Math.min(node.pages, p + amount)));
  const [copied, mark] = useState(false);
  const share = async () => {
    if (location.protocol === 'file:') {
      await navigator.clipboard.writeText(
        node.title + ' · ' + b.title + ' #' + node.id,
      );
    } else await navigator.clipboard.writeText(location.href);
    mark(true);
    setTimeout(() => mark(false), 1800);
  };
  const jump = (step: number) => {
    const dest = frames[node.index + step];
    if (dest) open(dest);
  };
  return (
    <dialog
      ref={modal}
      aria-label="Screenshot viewer"
      onCancel={close}
      onClick={(e) => {
        if (e.target === modal.current) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          scroll(e.key === 'ArrowDown' ? 1 : -1);
        }
        if (e.key === 'ArrowLeft') jump(-1);
        if (e.key === 'ArrowRight') jump(1);
      }}
    >
      <div className="inspector">
        <div
          className="preview"
          onWheel={(e) => {
            if (Math.abs(e.deltaY) < 8 || Date.now() - wheel.current < 280)
              return;
            wheel.current = Date.now();
            scroll(e.deltaY > 0 ? 1 : -1);
          }}
          onTouchStart={(e) => {
            start.current =
              e.touches.length === 1
                ? [e.touches[0].clientX, e.touches[0].clientY]
                : null;
          }}
          onTouchEnd={(e) => {
            if (!start.current) return;
            const dx = e.changedTouches[0].clientX - start.current[0],
              dy = e.changedTouches[0].clientY - start.current[1];
            start.current = null;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy))
              jump(dx < 0 ? 1 : -1);
            else if (Math.abs(dy) > 55) scroll(dy < 0 ? 1 : -1);
          }}
        >
          <img
            alt={node.title + ' screenshot ' + part}
            src={shot(node, part)}
          />
          {node.pages > 1 && (
            <div className="parts">
              <button
                title="Scroll up"
                disabled={part === 1}
                onClick={() => scroll(-1)}
              >
                <ChevronUp />
              </button>
              <span aria-live="polite">
                {part} / {node.pages}
              </span>
              <button
                title="Scroll down"
                disabled={part === node.pages}
                onClick={() => scroll(1)}
              >
                <ChevronDown />
              </button>
            </div>
          )}
        </div>
        <div className="info">
          <div className="row">
            <small>
              {names[b.role]} / {number(node.index)}
            </small>
            <button className="square" title="Close" onClick={close}>
              <X />
            </button>
          </div>
          <h2>{node.title}</h2>
          <p>{b.title}</p>
          <div className="row actions">
            <button title="Show flow" onClick={focus}>
              <Workflow /> Show flow
            </button>
            <a
              title="Download screenshot"
              href={shot(node, part)}
              download={node.id + (part > 1 ? '-' + part : '') + '.webp'}
            >
              <Download />
            </a>
            <button
              title="Copy reference"
              onClick={() =>
                share().catch(() => window.prompt('Copy link', location.href))
              }
            >
              {copied ? <Check /> : <Share2 />}
            </button>
          </div>
          <div className="paths" key={node.id}>
            {back && (
              <>
                <small>From</small>
                <button onClick={() => open(back)}>
                  <ArrowLeft />
                  {back.title}
                </button>
              </>
            )}
            <small>Destinations</small>
            {next.map((n) => (
              <button key={n.id} onClick={() => open(n)}>
                {n.role !== node.role ? names[n.role] + ' / ' : ''}
                {n.title}
                <ArrowUpRight />
              </button>
            ))}
            {!next.length && <p>End of this branch</p>}
          </div>
          <div className="row pageNav">
            <button
              title="Previous screen"
              disabled={node.index === 0}
              onClick={() => jump(-1)}
            >
              <ArrowLeft />
            </button>
            {node.index + 1} / {frames.length}
            <button
              title="Next screen"
              disabled={node.index + 1 === frames.length}
              onClick={() => jump(1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function Board({ home }: { home?: string }) {
  const [index, setIndex] = useState(0),
    [target, setTarget] = useState<Frame>(),
    [wires, wire] = useState(true);
  const [grid, all] = useState(false),
    [query, search] = useState(''),
    [selected, select] = useState<Frame>();
  const board = boards[index],
    role = board.role;
  const visible = frames.filter((n) =>
    (n.title + ' ' + n.role + ' ' + boards[n.board].title + ' ' + n.label)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const flows = boards.filter((b) => b.role === role);
  const change = (id: number, focus?: Frame) => {
    setTarget(focus ? { ...focus } : undefined);
    setIndex(id);
    all(false);
    search('');
  };
  const open = (n: Frame) => {
    select(n);
    history.replaceState(null, '', '#' + n.id);
  };
  function close() {
    select(undefined);
    history.replaceState(null, '', location.href.split('#')[0]);
  }
  useEffect(() => {
    const read = () => {
      const node = byId.get(location.hash.slice(1));
      if (node) {
        change(node.board, node);
        select(node);
      } else select(undefined);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return (
    <main>
      <header>
        <a className="brand" href={home} aria-label="NutriCare home">
          <img src={asset('/mark.svg')} alt="" />
          <div>
            NutriCare<small>Playground</small>
          </div>
        </a>
        <div className="seg roles">
          {roles.map((r) => (
            <button
              key={r}
              aria-pressed={!grid && r === role}
              onClick={() => change(boards.findIndex((b) => b.role === r))}
            >
              {names[r]}
            </button>
          ))}
        </div>
        <div className="seg modes">
          <button
            title="Canvas"
            aria-pressed={!grid}
            onClick={() => all(false)}
          >
            <Workflow />
            <span>Canvas</span>
          </button>
          <button
            title="All screens"
            aria-pressed={grid}
            onClick={() => {
              all(true);
              search('');
            }}
          >
            <LayoutGrid />
            <span>All screens ({frames.length})</span>
          </button>
          {home && (
            <a
              className="dbLink"
              href="/database"
              aria-label="Database diagram"
              title="Database diagram"
            >
              <Database />
              <span>Database</span>
            </a>
          )}
        </div>
      </header>
      <div className="bar">
        {!grid ? (
          <>
            <div className="select">
              <Layers />
              <select
                aria-label="Choose flow"
                value={index}
                onChange={(e) => change(Number(e.target.value))}
              >
                {flows.map((b, i) => (
                  <option value={b.index} key={b.index}>
                    {number(i)} {b.title}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
            <span className="count">{board.nodes.length} screens</span>
            <button
              className="wire"
              aria-pressed={wires}
              onClick={() => wire(!wires)}
            >
              <GitFork /> Wiring <b>{wires ? 'on' : 'off'}</b>
            </button>
          </>
        ) : (
          <>
            <label>
              <Search />
              <input
                aria-label="Find a screen"
                value={query}
                placeholder="Search screens and flows"
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <span className="count">{visible.length} screens</span>
          </>
        )}
      </div>
      {grid ? (
        <div className="gallery">
          {boards.map((b) => {
            const items = visible.filter((n) => n.board === b.index);
            if (!items.length) return null;
            return (
              <section key={b.title}>
                <h2>
                  {names[b.role]} / {b.title}
                  <button onClick={() => change(b.index)}>
                    View flow <ArrowUpRight />
                  </button>
                </h2>
                <div>
                  {items.map((n) => (
                    <button key={n.id} onClick={() => open(n)}>
                      <img loading="lazy" src={shot(n)} alt="" />
                      <span>
                        {number(n.index)} · {n.title}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          {!visible.length && <p>No matching screens.</p>}
        </div>
      ) : (
        <Canvas
          key={index + '-' + (target?.id || '')}
          target={target}
          board={board}
          open={open}
          wires={wires}
          change={change}
        />
      )}
      {selected && (
        <Inspect
          key={selected.id}
          node={selected}
          close={close}
          open={open}
          focus={() => {
            change(selected.board, selected);
            close();
          }}
        />
      )}
    </main>
  );
}
