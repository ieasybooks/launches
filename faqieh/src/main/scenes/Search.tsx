import React from "react";
import { AbsoluteFill } from "remotion";
import { KITAB, LATIN, UI } from "../../lib/fonts";
import { clamp, ease, lerp, rand, ramp, useStage } from "../../lib/motion";
import { Cursor } from "../../parts/Cursor";
import { Laptop, laptopGeometry } from "../../parts/devices";
import { cap, Page, pageCamera } from "../../parts/Page";
import voAr from "../../data/vo-main-ar.json";
import { C } from "../../theme";
import { useMain } from "../context";
import { KEY_GAP, QUERY, type Times } from "../times";

// The laptop rises with the real search page. The query is typed key by key, the real results arrive with their
// highlights, the camera finds the 47:48 hit, the cursor clicks, and the real media page opens on that line.
// Then the line lifts into a card and its words light up as the sheikh says them.

/** When each key of the query is pressed (a real, slightly uneven pace). */
export const keyTimes = (T: Times["T"]) => {
  const out: number[] = [];
  let at = T.typeStart;
  Array.from(QUERY).forEach((ch, i) => {
    out.push(at);
    at += KEY_GAP * (0.7 + 0.6 * rand(i * 3.1 + 0.4)) * (ch === " " ? 1.35 : 1);
  });
  return out;
};

const EMPTY = "search-empty-desktop";
const RESULTS = "search-desktop";
const MEDIA = "media-4748-desktop";
// the 47:48 result's row on the results page and the lesson's 47:48 line on its page (CSS px, from the captures)
const ROW = { x: 62, y: 404, w: 1199, h: 103 };

export const Search: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L, tl, lang } = useMain();
  if (t < win.search[0] || t > win.search[1]) return null;
  const { W, H, u, rtl } = L;

  // the laptop and the stage camera that dives into its screen
  const SW = L.P ? W * 0.9 : 1180 * u;
  const g = laptopGeometry(SW);
  const lx = (W - g.lidW) / 2;
  const rise = ramp(t, T.laptop, 0.85, ease.outQuint);
  const ly = lerp(H + 80 * u, L.P ? H * 0.3 : 112 * u, rise);
  const scx = lx + g.bezel + SW / 2;
  const scy = ly + g.bezel + g.screenH / 2;
  const sd = L.P ? W / SW : Math.max(W / SW, H / g.screenH);
  const d = ramp(t, T.typeStart - 0.4, 0.95, ease.inOut);
  const st = { s: lerp(1, sd, d), tx: lerp(0, W / 2 - scx * sd, d), ty: lerp(0, H / 2 - scy * sd, d) };

  // which page, and the page camera (zoom on a focus point, page CSS px)
  const empty = cap(EMPTY);
  const media = cap(MEDIA);
  const input = empty.boxes!.input;
  const active = media.boxes!.active;
  const toResults = ramp(t, T.results, 0.9, ease.inOut);
  const toRow = ramp(t, T.here - 0.05, 0.7, ease.inOut);
  const inMedia = t >= T.click + 0.1;
  const toLine = ramp(t, T.search3End - 0.75, 0.95, ease.inOut);
  let cam: { zoom: number; fx: number; fy: number };
  if (!inMedia) {
    const zIn = lerp(1, 1.55, ramp(t, T.typeStart - 0.4, 0.95, ease.inOut));
    const push = ramp(t, T.inside - 0.1, 1.2, ease.inOut) * 0.12;
    cam = {
      zoom: lerp(lerp(zIn, 1.12 + push, toResults), 1.72, toRow),
      // Arabic is typed from the field's right end; the hit's timestamp and thumbnail sit at the row's right end
      fx: lerp(lerp(rtl ? input.x + input.w - 330 : input.x + 330, 660, toResults), rtl ? ROW.x + ROW.w - 420 : ROW.x + 420, toRow),
      fy: lerp(lerp(input.y + input.h / 2, 470 - push * 600, toResults), ROW.y + ROW.h / 2, toRow),
    };
  } else {
    cam = {
      zoom: lerp(1.3, 2.59, toLine),
      fx: lerp(700, active.x + active.w / 2, toLine),
      fy: lerp(330, active.y + active.h / 2, toLine),
    };
  }

  // typing
  const keys = keyTimes(T);
  const typed = keys.filter((k) => k <= t).length;
  const caretOn = t < T.results && (t < T.typeStart || Math.floor((t - T.typeStart) * 2.2) % 2 === 0 || typed < keys.length);
  const resultsIn = ramp(t, T.results, 0.2);
  const pageCam = pageCamera(SW, g.screenH, 1440, 900, cam.zoom, cam.fx, cam.fy);
  const revealFrom = pageCam.map(0, 168).y / g.screenH;
  const reveal = ease.out(ramp(t, T.results + 0.05, 0.75, ease.linear));
  const bandTop = clamp(revealFrom + (1 - revealFrom) * reveal) * 100;
  const mask = `linear-gradient(to bottom, #000 ${bandTop}%, transparent ${bandTop + 9}%)`;

  // the cursor on the results page: in, across to the hit, click
  const cursorIn = ramp(t, T.here - 0.15, 0.25);
  const glide = ramp(t, T.here, T.click - 0.15 - T.here, ease.inOut);
  const press = clamp(1 - Math.abs(t - T.click) / 0.08);
  const cx = lerp(rtl ? 860 : 520, rtl ? 1062 : 300, glide);
  const cy = lerp(650, 432, glide);

  // the line lifts into a card; the page behind dims
  const lift = ramp(t, T.sheikh - 0.55, 0.5, ease.outQuint);
  const leave = ramp(t, T.sheikhEnd - 0.05, 0.4, ease.in);
  const words = tl.words("@sheikh");
  // the Arabic words as the transcript shows them (with hamzas), in both films
  const shown = (voAr as Record<string, { caption: string }>)["@sheikh"].caption.split(" ");
  const display = words.map((w, i) => ({ ...w, word: shown.length === words.length ? shown[i] : w.word }));

  return (
    <AbsoluteFill style={{ background: C.paper, opacity: ramp(t, win.search[0], 0.3) }}>
      <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${st.tx}px, ${st.ty}px) scale(${st.s})` }}>
        <div style={{ position: "absolute", left: lx, top: ly }}>
          <Laptop screenW={SW} shadow={1 - d}>
            {!inMedia && (
              <Page id={EMPTY} w={SW} h={g.screenH} zoom={cam.zoom} fx={cam.fx} fy={cam.fy} style={{ opacity: 1 - resultsIn }}>
                {t >= T.typeStart - 0.3 && (
                  <>
                    <div style={{ position: "absolute", left: input.x, top: input.y, width: input.w, height: input.h, background: empty.inputFill }} />
                    <div
                      dir="rtl"
                      style={{ position: "absolute", left: input.x, top: input.y, width: input.w, height: input.h, display: "flex", alignItems: "center", justifyContent: "flex-start", fontFamily: UI, fontSize: 16, color: C.ink, whiteSpace: "pre" }}
                    >
                      <span>{Array.from(QUERY).slice(0, typed).join("")}</span>
                      <span style={{ width: 1.5, height: 19, marginInlineStart: 1, background: C.ink, opacity: caretOn ? 1 : 0 }} />
                    </div>
                  </>
                )}
              </Page>
            )}
            {!inMedia && t >= T.results && (
              <Page id={RESULTS} w={SW} h={g.screenH} zoom={cam.zoom} fx={cam.fx} fy={cam.fy} style={{ opacity: resultsIn, WebkitMaskImage: mask, maskImage: mask }}>
                <div
                  style={{
                    position: "absolute", left: ROW.x, top: ROW.y, width: ROW.w, height: ROW.h, borderRadius: 14, opacity: ramp(t, T.here, 0.35),
                    border: `2.5px solid ${C.accent}`, boxShadow: `0 0 0 6px rgba(50,185,180,0.16), 0 0 34px rgba(50,185,180,0.35)`,
                  }}
                />
                <Cursor x={cx} y={cy} size={23} press={press} opacity={cursorIn} />
              </Page>
            )}
            {t >= T.click && (
              <Page id={MEDIA} w={SW} h={g.screenH} zoom={cam.zoom} fx={cam.fx} fy={cam.fy} style={{ opacity: ramp(t, T.click + 0.06, 0.25), filter: `blur(${lift * 7}px)` }}>
                <div
                  style={{
                    position: "absolute", left: active.x - 3, top: active.y - 3, width: active.w + 6, height: active.h + 6, borderRadius: 10,
                    opacity: ramp(t, T.search3End - 0.35, 0.4), border: `1.5px solid ${C.accent}`, boxShadow: `0 0 0 4px rgba(50,185,180,0.15), 0 0 22px rgba(50,185,180,0.3)`,
                  }}
                />
              </Page>
            )}
            <AbsoluteFill style={{ background: C.night, opacity: lift * 0.38 }} />
          </Laptop>
        </div>
      </AbsoluteFill>

      {/* the 47:48 line, lifted: its words light up as they are spoken */}
      {lift > 0 && (
        <div
          style={{
            position: "absolute", left: W * (L.P ? 0.06 : 0.1), width: W * (L.P ? 0.88 : 0.8), top: H / 2, opacity: lift * (1 - leave),
            transform: `translateY(-50%) scale(${lerp(0.94, 1, lift) * lerp(1, 0.7, leave)})`,
            background: C.white, borderRadius: 34 * u, padding: `${34 * u}px ${46 * u}px ${40 * u}px`,
            boxShadow: `0 40px 100px rgba(7,30,27,0.35), 0 0 0 ${2 * u}px rgba(50,185,180,0.45)`,
          }}
        >
          <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 16 * u, marginBottom: 18 * u }}>
            <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 34 * u, color: C.primary, padding: `${2 * u}px ${14 * u}px`, borderRadius: 12 * u, background: "rgba(50,185,180,0.14)" }}>47:48</span>
            <span style={{ fontFamily: UI, fontSize: 28 * u, color: C.ink, fontWeight: 600 }}>عبدالرزاق البدر</span>
            <span style={{ fontFamily: UI, fontSize: 26 * u, color: C.sub }}>· شرح الأدب المفرد</span>
          </div>
          <div dir="rtl" style={{ fontFamily: KITAB, fontSize: (L.P ? 58 : 56) * u, lineHeight: 1.65, display: "flex", flexWrap: "wrap", columnGap: "0.26em" }}>
            {display.map((w, i) => {
              const now = t >= w.at - 0.03 && t < w.end + 0.12;
              const said = t >= w.at - 0.03;
              return (
                <span key={i} style={{ color: now ? C.primary : said ? C.ink : "#a7b6b3", background: now ? "rgba(50,185,180,0.16)" : "transparent", borderRadius: 10 * u, padding: `0 ${4 * u}px`, margin: `0 ${-4 * u}px` }}>
                  {w.word}
                </span>
              );
            })}
          </div>
          {lang === "en" && (
            <div style={{ marginTop: 22 * u, fontFamily: LATIN, fontSize: 32 * u, lineHeight: 1.45, color: C.sub }}>
              “{tl.clips["@sheikh"].caption}”
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
