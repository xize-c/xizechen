"use client";

// Travel 页的地球仪、地区档案和足迹列表。地图引擎在 lib/life/travel/atlas.ts，
// 旅行记录在 data/travel.ts，这里只负责把它们接起来。

import { useEffect, useMemo, useRef, useState } from "react";
import type { Atlas, FocusKey } from "@/lib/life/travel/atlas";
import type { DetailJSON, WorldJSON } from "@/lib/life/travel/geo";
import { entryOf, glyphsOf, indexLog, isVisited, placeOf, sameRef, type TravelIndex } from "@/lib/life/travel/places";
import type { PlaceRef, TravelEntry, TravelLog } from "@/lib/life/travel/types";

const CONTEXT: Record<string, string> = { us: "美国 · United States", china: "中国 · China" };
const FOCUS_OF: Record<string, FocusKey> = { USA: "us", CHN: "china" };

async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
}

function formatCoord(lon: number, lat: number) {
  const ns = `${lat >= 0 ? "N" : "S"} ${Math.abs(lat).toFixed(2)}°`;
  const ew = `${lon >= 0 ? "E" : "W"} ${Math.abs(lon).toFixed(2)}°`;
  return `${ns}　${ew}`;
}

export default function TravelAtlas({ log }: { log: TravelLog }) {
  const index = useMemo(() => indexLog(log), [log]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const atlasRef = useRef<Atlas | null>(null);
  const indexRef = useRef<TravelIndex>(index);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [level, setLevel] = useState<FocusKey | null>(null);
  const [selected, setSelected] = useState<PlaceRef | null>(null);
  const [hover, setHover] = useState<PlaceRef | null>(null);

  // 创建地图引擎（只在浏览器里，按需加载）
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let atlas: Atlas | null = null;
    let cancelled = false;
    let lastCoord = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    Promise.all([getJSON<WorldJSON>("/geo/world.json"), import("@/lib/life/travel/atlas")])
      .then(([world, mod]) => {
        if (cancelled) return;
        atlas = mod.createAtlas(canvas, {
          world,
          reduced,
          loadDetail: (key) => getJSON<DetailJSON>(`/geo/${key}.json`),
          visited: (ref) => isVisited(indexRef.current, ref),
          markers: () => [...indexRef.current.country.keys()].map((id) => ({ kind: "country", id }) as PlaceRef),
          preload: [
            ...(indexRef.current.us.size > 0 ? (["us"] as const) : []),
            ...(indexRef.current.china.size > 0 ? (["china"] as const) : []),
          ],
          glyphs: glyphsOf,
          locate: (ref) => placeOf(ref)?.at,
          onHover(ref, x, y) {
            setHover((prev) => (sameRef(prev, ref) || (!prev && !ref) ? prev : ref));
            const tip = tipRef.current;
            if (tip && ref) tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
          },
          onSelect(ref) {
            if (ref?.kind === "country" && FOCUS_OF[ref.id]) {
              atlas?.focus(FOCUS_OF[ref.id]);
              setSelected(null);
              return;
            }
            setSelected(ref);
          },
          onFocus(key) {
            setLevel(key);
            setSelected(null);
          },
          onView(lon, lat) {
            const now = performance.now();
            if (now - lastCoord < 120 || !coordRef.current) return;
            lastCoord = now;
            coordRef.current.textContent = formatCoord(lon, lat);
          },
        });
        atlasRef.current = atlas;
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });

    return () => {
      cancelled = true;
      atlas?.destroy();
      atlasRef.current = null;
    };
  }, []);

  useEffect(() => {
    indexRef.current = index;
    atlasRef.current?.refresh();
  }, [index]);

  useEffect(() => {
    atlasRef.current?.setSelected(selected);
  }, [selected]);

  // Esc：先关档案，再回到世界
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selected) setSelected(null);
      else if (level) atlasRef.current?.back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, level]);

  function show(ref: PlaceRef) {
    atlasRef.current?.flyTo(ref);
    if (!(ref.kind === "country" && FOCUS_OF[ref.id])) setSelected(ref);
    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // 悬停的正是已经打开的地区时，不再重复显示提示
  const hoverPlace = hover && !sameRef(hover, selected) ? placeOf(hover) : undefined;
  const selPlace = selected ? placeOf(selected) : undefined;
  const selEntry = selected ? entryOf(index, selected) : undefined;
  const selVisited = selected ? isVisited(index, selected) : false;

  // 足迹：按数据文件里的顺序；美国、中国放在第一次出现州或省的位置
  const archive: { ref: PlaceRef; entry?: TravelEntry<string>; children: { ref: PlaceRef; entry: TravelEntry<string> }[] }[] = [];
  for (const e of log.countries) {
    if (placeOf({ kind: "country", id: e.id }) && !FOCUS_OF[e.id]) archive.push({ ref: { kind: "country", id: e.id }, entry: e, children: [] });
  }
  const groups: [string, "us" | "china", TravelEntry<string>[]][] = [
    ["USA", "us", log.usStates],
    ["CHN", "china", log.chinaRegions],
  ];
  for (const [cid, kind, list] of groups) {
    const own = log.countries.find((e) => e.id === cid);
    const children = list.filter((e) => placeOf({ kind, id: e.id })).map((e) => ({ ref: { kind, id: e.id }, entry: e }));
    if (own || children.length) archive.push({ ref: { kind: "country", id: cid }, entry: own, children });
  }

  return (
    <div className="life-atlas">
      <div ref={stageRef} className="life-atlas-stage" data-status={status}>
        <canvas
          ref={canvasRef}
          className="life-atlas-canvas"
          tabIndex={0}
          aria-label="可以拖动旋转的地球仪。点击国家查看；点击美国或中国，可以进入州、省一级。方向键旋转，加号减号缩放。"
        />

        <div ref={tipRef} className="life-atlas-tip" data-show={hoverPlace ? "" : undefined} aria-hidden="true">
          {hoverPlace && hover && (
            <>
              <span className="life-atlas-tip-zh">{hoverPlace.zh}</span>
              <span className="life-atlas-tip-en">{hoverPlace.en}</span>
              {isVisited(index, hover) && <span className="life-atlas-tip-mark">到过</span>}
            </>
          )}
        </div>

        <div className="life-atlas-top">
          {level ? (
            <button type="button" className="life-atlas-back" onClick={() => atlasRef.current?.back()}>
              ← 回到世界
            </button>
          ) : (
            <span className="life-atlas-crumb">World · 世界</span>
          )}
          {level && <span className="life-atlas-crumb">{CONTEXT[level]}</span>}
        </div>

        <div className="life-atlas-controls">
          <button type="button" aria-label="放大" onClick={() => atlasRef.current?.zoomBy(1.35)}>＋</button>
          <button type="button" aria-label="缩小" onClick={() => atlasRef.current?.zoomBy(1 / 1.35)}>－</button>
        </div>

        <p className="life-atlas-coord" aria-hidden="true">
          <span ref={coordRef}>{formatCoord(108, 24)}</span>
        </p>

        {status === "failed" && <p className="life-atlas-msg">地图没有加载出来，刷新一下试试。</p>}

        {selected && selPlace && (
          <aside className="life-atlas-panel" aria-live="polite">
            <button type="button" className="life-atlas-close" aria-label="关闭" onClick={() => setSelected(null)}>×</button>
            {CONTEXT[selected.kind] && <p className="life-atlas-context">{CONTEXT[selected.kind]}</p>}
            <h2 className="life-atlas-name">
              <span>{selPlace.zh}</span>
              <span className="life-atlas-name-en">{selPlace.en}</span>
            </h2>
            <p className={`life-atlas-state${selVisited ? " is-visited" : ""}`}>
              {selVisited ? `到过${selEntry?.date ? ` · ${selEntry.date}` : ""}` : "尚未到达"}
            </p>
            {selEntry?.note && <p className="life-atlas-note">{selEntry.note}</p>}
            {selEntry?.photos && selEntry.photos.length > 0 && (
              <div className="life-atlas-photos">
                {selEntry.photos.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt={selPlace.zh} loading="lazy" />
                ))}
              </div>
            )}
          </aside>
        )}
      </div>

      <p className="life-atlas-hint">
        <span>拖动旋转，点击查看。</span>
        <span>美国与中国可以进入州、省一级。</span>
      </p>

      <section className="life-archive" aria-labelledby="life-archive-title">
        <h2 id="life-archive-title" className="life-kicker">Footprints · 足迹</h2>
        {archive.length === 0 ? (
          <p className="life-archive-empty">
            地图上还没有标记任何地方。
            <br />
            世界依旧广阔，尚未抵达的地方，暂且留白。
          </p>
        ) : (
          <ol className="life-archive-list">
            {archive.map(({ ref, entry, children }) => {
              const p = placeOf(ref);
              if (!p) return null;
              return (
                <li key={ref.id}>
                  <button type="button" className="life-archive-row" onClick={() => show(ref)}>
                    <span className="life-archive-zh">{p.zh}</span>
                    <span className="life-archive-en">{p.en}</span>
                    {entry?.date && <span className="life-archive-date">{entry.date}</span>}
                  </button>
                  {entry?.note && <p className="life-archive-note">{entry.note}</p>}
                  {children.length > 0 && (
                    <ol className="life-archive-sub">
                      {children.map((c) => {
                        const cp = placeOf(c.ref);
                        return cp ? (
                          <li key={c.ref.id}>
                            <button type="button" className="life-archive-row" onClick={() => show(c.ref)}>
                              <span className="life-archive-zh">{cp.zh}</span>
                              <span className="life-archive-en">{cp.en}</span>
                              {c.entry.date && <span className="life-archive-date">{c.entry.date}</span>}
                            </button>
                            {c.entry.note && <p className="life-archive-note">{c.entry.note}</p>}
                          </li>
                        ) : null;
                      })}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
