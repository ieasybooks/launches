import React from "react";
import { Img, staticFile } from "remotion";
import {
  at,
  brass,
  center,
  cut,
  either,
  flex,
  Frame,
  gold,
  grid,
  ink,
  label,
  lin,
  Medallion,
  Page,
  prog,
  rise,
  Rule,
  Running,
  serif,
  smooth,
  Stock,
  Word,
} from "./kit";

export function Hook(f: Frame) {
  const { a, t, c, L, p, w, dir } = f;
  const open = smooth(t, c.hook + .12, c.thousand - c.hook + .60), keep = smooth(t, c.keep - .4, .58);
  const x = lin(w / 2, either(f, false, 426), open), y = lin(p ? 801 : 489, p ? 659 : 513, open);
  const size = lin((p ? 856 : 1000) * (1 + t * .019), p ? 490 : 602, open);
  const ring = rise(t, c.ring - .36, .58), dx = x - size * .327, dy = y - size * .198;
  const pgx = either(f, true, 446);
  return (
    <Stock>
      <Running f={f} name={L("الغاية  ·  الصفحة 230", "Al-Ghayah  ·  Page 230")} num="01" />
      <div
        style={{ ...center(w / 2, p ? 1320 : 910), ...serif(a ? 100 : 74), direction: dir, opacity: 1 - cut(open * 2) }}
      >
        {L("أترى هذه الضمّة؟", "See that tiny mark?")}
      </div>
      {open > 0 && (
        <div style={{ opacity: cut(open * 2 - 1) }}>
          {grid(5).map((i) => {
            const fan = rise(t, c.thousand - .55 + i * .053, .75);
            return (
              <Page
                key={i}
                w={p ? 430 : 487}
                id={[2, 1, 2, 1, 0][i]}
                style={{
                  ...center(
                    pgx + (i - 2) * fan * 56,
                    (p ? 1320 : 566) + (4 - i) * 4 + (1 - fan) * 110,
                    "rotate(" + ((i - 2) * 7 * fan + 2) + "deg) scale(" + (.8 + .2 * open) + ")",
                  ),
                }}
              />
            );
          })}
        </div>
      )}
      <div style={{ ...center(x, y), width: size, height: size * 832 / 1200 }}>
        <div style={{ position: "absolute", inset: 0, clipPath: "inset(0 " + (keep * 100) + "% 0 0)" }}>
          <Img src={staticFile("word.png")} style={{ width: "100%", height: "100%", display: "block" }} />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            ...flex,
            clipPath: "inset(0 0 0 " + (100 - 100 * keep) + "%)",
          }}
        >
          <div style={{ transform: "translate(" + (size * .017) + "px, " + (size * .015) + "px)" }}>
            <Word size={size * .437} k={keep}>الصَّونُ</Word>
          </div>
        </div>
      </div>
      <svg
        style={{ ...at(dx - size * .14, dy - size * .14, size * .28, size * .28), opacity: 1 - cut(keep * 1.25) }}
        viewBox="-100 -100 200 200"
        fill="none"
      >
        <path
          d="M42 -55C-4 -88 -85 -51 -74 13C-64 84 52 82 70 12C85 -47 21 -89 -43 -56"
          stroke={brass}
          strokeWidth="5.6"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray={ring + " 1"}
        />
      </svg>
      <div style={{ ...center(x, p ? 358 : 218), ...label(a, a ? 38 : 29), color: brass, opacity: open }}>
        {L("حتى في ألف صفحة", "Even in 1,000 pages")}
      </div>
      <div style={{ ...center(x, p ? 882 : 800), opacity: cut(3 * open - 2) }}>
        <Rule width={p ? 580 : 665} k={open} />
      </div>
    </Stock>
  );
}

export function Identity(f: Frame) {
  const { t, c, p, w, h, L, a } = f, u = t - c.brand;
  const k = rise(u, -.13, 1.05), name = rise(t, c.name - .44, .82), detail = rise(u, 1.34, .72);
  const s = p ? 1460 : 1630;
  return (
    <Stock dark>
      <div style={{ ...center(w / 2, h / 2, "scale(" + lin(.71, 1, k) + ")"), color: gold, opacity: .39 * k }}>
        <Medallion size={s} angle={-10 + u * 1.5} k={k} />
      </div>
      <div style={{ ...center(w / 2, h / 2, "scale(" + lin(.88, 1, k) + ")"), opacity: k }}>
        <div style={{ ...center(0, p ? -373 : -343) }}>
          <Rule width={388} dark k={name} />
        </div>
        <div dir="rtl" style={{ ...center(0, -80 + (1 - k) * 65), ...serif(p ? 334 : 305), fontWeight: 600 }}>ورقة</div>
        <div
          style={{ ...center(0, 134 + (1 - name) * 34), ...serif(119), letterSpacing: -4, opacity: name, color: gold }}
        >
          Waraqa
        </div>
        <div style={{ ...center(0, 275 + (1 - detail) * 24), ...label(a, a ? 42 : 32), opacity: detail }}>
          {L("قراءة الكتب العربية دون اتصال", "Offline Arabic OCR")}
        </div>
        <div style={{ ...center(0, 360), ...flex, gap: 27, fontSize: a ? 39 : 38, direction: f.dir }}>
          {[L("كتب حديثة", "Modern print"), L("كتب التراث", "Classical books")].map((s, i) => {
            const r = rise(t, [c.modern, c.classic][i] - 1, .6);
            return (
              <React.Fragment key={i}>
                {i === 1 && (
                  <div style={{ background: gold, width: 11, height: 11, transform: "rotate(45deg)", opacity: r }} />
                )}
                <span style={{ opacity: r, transform: "translateY(" + (1 - r) * 16 + "px)" }}>{s}</span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </Stock>
  );
}

const boxes = [
  [349, 142, 613, 196],
  [125, 275, 781, 340],
  [128, 333, 842, 389],
  [128, 389, 840, 446],
  [133, 445, 840, 498],
  [604, 498, 843, 545],
  [132, 559, 788, 613],
  [462, 615, 847, 661],
  [456, 671, 786, 719],
  [508, 731, 785, 779],
  [137, 790, 787, 851],
  [138, 848, 848, 900],
  [141, 904, 848, 952],
  [137, 955, 849, 1013],
  [140, 1050, 851, 1104],
  [168, 1098, 799, 1147],
];
export function Layout(f: Frame) {
  const { t, c, p, a, L, dir } = f, u = t - c.layout;
  const x = either(f, true, 453), y = p ? 955 : 566;
  const turn = smooth(t, c.turn - .65, .86), sweep = prog(t, c.layout + .38, 2.45);
  const pw = (p ? 580 : 608) * lin(.91, 1, turn) * (1 - .15 * Math.sin(turn * Math.PI)), z = pw / 985;
  const verse = rise(t, c.verse - .28, .69), scanY = 1254 * sweep * z;
  const labels = [
    L("العناوين", "Headings"),
    L("المتن", "Main text"),
    L("الشرح", "Commentary"),
    L("الحواشي", "Footnotes"),
  ];
  const times = [c.layout + 1, c.body - .38, c.gloss - .32, c.notes - .28];
  const colors = [brass, ink, "#247979", "#974332"];
  const tx = either(f, false, 393), swap = smooth(t, c.types - .5, .55);
  return (
    <Stock>
      <Running f={f} name={L("تحليل الصفحة", "Page layout")} num="02" />
      <div style={{ ...center(tx, p ? 285 : 289), ...serif(a ? 104 : 91), direction: dir }}>
        {L("بِنْية الصفحة", "Reading the page")}
      </div>
      <div style={{ ...center(tx, p ? 405 : 526), opacity: 1 - cut(swap * 2) }}>
        <div style={{ ...center(0, 0), ...flex, gap: 28, direction: dir, fontSize: a ? 52 : 47, color: ink }}>
          <svg
            width={90}
            height={90}
            viewBox="0 0 80 80"
            fill="none"
            stroke={brass}
            strokeWidth={4}
            style={{ transform: "rotate(" + 90 * turn + "deg)" }}
          >
            <path d="M9 39 A31 31 0 1 0 40 9 H24 M36 21 L23 9 L36 -3" transform="translate(2 4) scale(.94)" />
            <rect x="28" y="25" width="24" height="32" rx="2" />
          </svg>
          {L("تصحيح اتجاه الصفحات", "Auto-rotation")}
        </div>
        <div style={{ ...center(0, 119), ...label(a, 32), color: brass, opacity: rise(u, .4) }}>
          {L("تحديد السطور", "Line detection")}
        </div>
      </div>
      <div style={{ opacity: cut(2 * swap - 1) }}>
        {labels.map((s, i) => {
          const r = rise(t, times[i], .53), x = tx + (i % 2 - .5) * (p ? 401 : 412) * (a ? -1 : 1);
          return (
            <div
              key={s}
              style={{
                ...center(x, (p ? 415 : 475) + Math.floor(i / 2) * (p ? 80 : 92) + (1 - r) * 25),
                fontSize: a ? 56 : 48,
                opacity: r,
                ...flex,
                width: p ? 345 : 370,
                justifyContent: "flex-start",
                gap: 18,
                color: colors[i],
                direction: dir,
              }}
            >
              <span style={{ width: 19, height: 19, flexShrink: 0, background: colors[i], transform: "rotate(45deg)" }} />
              {s}
            </div>
          );
        })}
      </div>
      <Page
        id={1}
        w={pw}
        style={{ ...center(x, y, "rotate(" + lin(-90, 0, turn) + "deg)"), transformOrigin: "center" }}
      >
        {boxes.map(([x1, y1, x2, y2], i) => {
          const k = rise(sweep, y1 / 1254, .07), color = colors[i === 0 ? 0 : i >= 14 ? 3 : i === 8 || i === 9 ? 1 : 2];
          return (
            <div
              key={i}
              style={{
                ...at(x1 * z, y1 * z, (x2 - x1) * z, (y2 - y1) * z),
                border: "2px solid " + color + "be",
                background: color + "20",
                opacity: k,
                transformOrigin: "right",
                transform: "scaleX(" + k + ")",
              }}
            />
          );
        })}
        {sweep > 0 && sweep < 1 && (
          <div style={{ ...at(-13, scanY, pw + 26, 4), background: ink, boxShadow: "0 -8px 20px #34836299" }} />
        )}
      </Page>
      <div
        style={{
          ...center(tx, p ? 1465 : 788, "scale(" + (.88 + .12 * verse) + ")"),
          opacity: verse,
          textAlign: "center",
        }}
      >
        <div style={{ ...label(a, a ? 34 : 26), color: brass }}>{L("شَطْرا البيت", "Two halves, one verse")}</div>
        <div
          style={{ ...flex, gap: 30, direction: "rtl", fontFamily: "Kitab", fontSize: p ? 45 : 42, lineHeight: 1.85 }}
        >
          {["عَلَى قَدْرِ أَهْلِ العَزْمِ تَأْتِي العَزَائِمُ", "وَتَأْتِي عَلَى قَدْرِ الكِرَامِ المَكَارِمُ"].map((v, i) => (
            <div
              key={i}
              style={{
                transform: "translateX(" + ((1 - verse) * (i === 0 ? 80 : -80)) + "px)",
                borderBottom: "2px solid " + brass,
              }}
            >
              {v}
            </div>
          ))}
        </div>
      </div>
    </Stock>
  );
}
