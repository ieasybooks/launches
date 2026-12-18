import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";

/** Drives a live page on every frame: `q` finds tagged elements (data-film), `doc` is the page itself.
 *  It must set every animated property from `frame` alone: frames render in parallel tabs, in any order. */
export type Drive = (page: { doc: Document; q: (name: string) => HTMLElement | null; qa: (prefix: string) => HTMLElement[] }, frame: number) => void;

const nextFrame = (win: Window) => new Promise<void>((r) => win.requestAnimationFrame(() => r()));

/** A real faqieh.com page (snapshotted by capture/snapshot.mjs) rendered live at its own CSS size, so it stays
 *  sharp at any zoom and in 3D, and can be animated through `drive`.
 *
 *  Every render tab must reach exactly the same page: all the fonts the page declares are loaded (not only those
 *  already requested, or text could reflow after the scroll is restored), images are decoded, layout settles,
 *  and the current frame's state is applied before the frame is released. */
export const LivePage: React.FC<{ id: string; w?: number; h?: number; drive?: Drive; style?: React.CSSProperties }> = ({ id, w = 1440, h = 900, drive, style }) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const frame = useCurrentFrame();
  const latest = useRef({ drive, frame });
  latest.current = { drive, frame };
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender(`live page ${id}`, { timeoutInMilliseconds: 90_000 }));

  const api = useCallback(() => {
    const doc = ref.current!.contentDocument!;
    return {
      doc,
      q: (name: string) => doc.querySelector<HTMLElement>(`[data-film="${name}"]`),
      qa: (prefix: string) => [...doc.querySelectorAll<HTMLElement>(`[data-film^="${prefix}-"]`)],
    };
  }, []);

  // Opening a modal focuses its first field, and focusing scrolls the page to it: the page's own scroll is put back
  // after every change, so a dialog can never move what is around it.
  const restoreScroll = useCallback(() => {
    const doc = ref.current?.contentDocument;
    const win = ref.current?.contentWindow;
    if (!doc || !win) return;
    const y = Number(doc.documentElement.getAttribute("data-film-window-scroll") ?? 0);
    if (win.scrollY !== y || win.scrollX !== 0) win.scrollTo(0, y);
    // Focus inside the frame also scrolls the film's own clipping containers (overflow: hidden is still scrollable)
    // to bring the focused field into view, which slides the whole panel across the shot: none of them may scroll.
    for (let el: HTMLElement | null = ref.current?.parentElement ?? null; el; el = el.parentElement) {
      if (el.scrollTop !== 0) el.scrollTop = 0;
      if (el.scrollLeft !== 0) el.scrollLeft = 0;
    }
  }, []);

  const onLoad = useCallback(async () => {
    const doc = ref.current?.contentDocument;
    const win = ref.current?.contentWindow;
    if (!doc || !win) return;
    const style = doc.createElement("style");
    style.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}html{scrollbar-width:none}";
    doc.head.appendChild(style);
    await Promise.all([...doc.fonts].map((face) => face.load().catch(() => null)));
    await doc.fonts.ready;
    await Promise.all([...doc.images].map((img) => (img.complete ? img.decode().catch(() => null) : new Promise((r) => { img.onload = img.onerror = r; }))));
    await nextFrame(win);
    await nextFrame(win);
    doc.querySelectorAll<HTMLElement>("[data-film-scroll-top]").forEach((el) => { el.scrollTop = Number(el.getAttribute("data-film-scroll-top")); });
    doc.querySelectorAll<HTMLElement>("[data-film-scroll-left]").forEach((el) => { el.scrollLeft = Number(el.getAttribute("data-film-scroll-left")); });
    win.scrollTo(0, Number(doc.documentElement.getAttribute("data-film-window-scroll") ?? 0));
    // A dialog the page had opened as a modal is saved merely "open": inline, where its panel clips it. Reopened
    // as a modal it is back in the top layer, positioned and backdropped as the app shows it.
    doc.querySelectorAll("dialog[open]").forEach((d) => {
      (d as HTMLDialogElement).close();
      (d as HTMLDialogElement).showModal();
    });
    latest.current.drive?.(api(), latest.current.frame);
    restoreScroll();
    await nextFrame(win);
    setReady(true);
    continueRender(handle);
  }, [api, handle, restoreScroll]);

  useLayoutEffect(() => {
    if (ready && drive && ref.current?.contentDocument) {
      drive(api(), frame);
      restoreScroll();
    }
  });

  return <iframe ref={ref} src={staticFile(`dom/${id}/index.html`)} onLoad={onLoad} style={{ width: w, height: h, border: 0, display: "block", background: "#fff", ...style }} />;
};
