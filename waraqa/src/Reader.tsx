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
  jade,
  label,
  leaf,
  lin,
  mono,
  muted,
  Page,
  paper,
  prog,
  rise,
  Rule,
  Running,
  serif,
  smooth,
  Stock,
  txt,
  Word,
} from "./kit";

// One crop from the printed page travels through a schematic of the line reader.
// The feature maps are illustrative, not a visualization of model weights.
export function Reader(f: Frame) {
  const { p, a, w, t, c, L, dir } = f, u = t - c.network;
  const s = rise(u, -.14, .8), pass = prog(t, c.network + .22, c.bidi - c.network - .15);
  const stages = [["CNN", L("سمات الصورة", "Image features")], ["Transformer", L("6 طبقات", "6 layers")], [
    "CTC",
    L("الترتيب البصري", "Visual order"),
  ], ["BiDi", L("ترتيب القراءة", "Reading order")]];
  const tx = w / 2, ty = p ? 384 : 226, gap = p ? 197 : 404, cy = p ? 928 : 597;
  return (
    <Stock dark>
      <Running f={{ ...f, t: 0 }} name={L("قارئ السطور", "Line reader")} num="03" dark />
      <div style={{ ...center(tx, ty + (1 - s) * 40), opacity: s, ...flex, gap: 24, direction: dir }}>
        <span style={{ ...serif(p ? 139 : 130), direction: "ltr" }}>{a ? "11.78" : "11.78M"}</span>
        <span style={{ fontSize: a ? 56 : 47, color: gold }}>{L("مليون مُعامِل", "parameters")}</span>
      </div>
      <div style={{ ...center(tx, p ? 598 : 396), overflow: "hidden", background: paper, borderRadius: 6, opacity: s }}>
        <Img src={staticFile("line.png")} style={{ display: "block", width: p ? 720 : 654, margin: "0 28px" }} />
        {pass > 0 && pass < 1 && (
          <div
            style={{
              ...at(0, 0),
              height: "100%",
              width: (pass * 100) + "%",
              borderRight: "4px solid " + leaf,
              background: "#27876630",
            }}
          />
        )}
      </div>
      <div style={{ ...center(tx, cy), height: 1.5, width: 3 * gap, background: "#e1f2df5a" }}>
        <div style={{ ...at(0, 0, 3 * gap * pass, 3), background: gold }} />
        <div
          style={{
            ...center(3 * gap * pass, 0),
            width: 15,
            height: 15,
            borderRadius: "50%",
            background: gold,
            boxShadow: "0 0 22px " + gold,
          }}
        />
      </div>
      {stages.map(([name, desc], i) => {
        const x = tx + (i - 1.5) * gap, k = rise(u, i * .12, .56), r = rise(pass, i / 3 - .15, .17);
        const y = cy + (1 - k) * 42;
        return (
          <div key={name} style={{ opacity: k }}>
            <div
              style={{
                ...center(x, y),
                ...flex,
                width: p ? 145 : 170,
                height: p ? 145 : 170,
                background: ink,
                border: "2px solid " + (r > .5 ? gold : "#85e0bc80"),
                borderRadius: "50%",
              }}
            >
              <svg
                viewBox="0 0 100 100"
                width="72%"
                height="72%"
                fill="none"
                stroke={r > .5 ? gold : jade}
                strokeWidth={2.8}
                strokeLinecap="round"
              >
                {i === 0 &&
                  grid(3).map((j) => (
                    <g key={j} transform={"translate(" + (10 + j * 13) + " " + (30 - j * 8) + ")"}>
                      <rect width={51} height={51} rx={4} fill={ink} />
                      {grid(9).map((d) => (
                        <rect
                          key={d}
                          x={9 + d % 3 * 13}
                          y={9 + Math.floor(d / 3) * 13}
                          width={7}
                          height={7}
                          fill={jade}
                          opacity={.4 + .5 * Math.sin(t * 6 + d) ** 2}
                        />
                      ))}
                    </g>
                  ))}
                {i === 1 &&
                  grid(6).map((j) => (
                    <path
                      key={j}
                      d={"M13 " + (47 + j * 8) + " l36 -19 38 19 -38 19Z"}
                      transform={"translate(0 " + (-19 + 2 * Math.sin(t * 5 + j)) + ")"}
                      fill={j === Math.floor(6 * pass) ? gold : ink}
                    />
                  ))}
                {i === 2 && grid(12).map((j) => {
                  const z = 12 + 57 * Math.abs(Math.sin(j * 1.33 + t * 2) * Math.cos(j * .6));
                  return <path key={j} d={"M" + (12 + 7 * j) + " " + (50 - z / 2) + "v" + z} strokeWidth={4} />;
                })}
                {i === 3 && <path d="M15 35H85L72 21 M85 65H15L28 79" strokeWidth={6} />}
              </svg>
            </div>
            <div
              style={{
                ...center(x, y + (p ? 144 : 145)),
                fontSize: p ? (i === 1 ? 29 : 35) : 46,
                fontWeight: 700,
                color: r > .5 ? gold : paper,
              }}
            >
              {name}
            </div>
            <div dir={dir} style={{ ...center(x, y + (p ? 200 : 200)), fontSize: p ? 26 : 35, color: paper }}>
              {desc}
            </div>
          </div>
        );
      })}
      {(() => {
        const rev = rise(t, c.ctc - .56, c.bidi - c.ctc + .4);
        const edgePct = (1 - rev) * 112;
        const mask = rev < 1
          ? "linear-gradient(to right, transparent " + Math.max(0, edgePct - 12) + "%, black " + Math.min(100, edgePct) + "%)"
          : undefined;
        return (
          <div
            style={{
              ...center(tx, p ? 1430 : 929),
              opacity: rise(t, c.ctc - .55, .6),
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          >
            <Word size={p ? 98 : 90} k={rise(t, c.bidi - .4, .52)} dark>{txt}</Word>
          </div>
        );
      })()}
    </Stock>
  );
}

export function Text(f: Frame) {
  const { w, p, a, t, c, L, dir } = f, y = p ? 817 : 476;
  const find = smooth(t, c.find - .15, .71), v = rise(t, c.vowels - .55, .68), g = rise(t, c.glyph - .48, .6);
  const intoLocal = smooth(t, c.local - .47, .54);
  const rows = ["والمتغيِّر بما يتعذَّر", "الصَّونُ عنه؛", "كأوراقِ الخريف طَهورٌ؛ لتعذُّر صونهِ."];
  return (
    <Stock>
      <Running f={{ ...f, t: 0 }} name={L("النص المستخرج", "Recognized text")} num="04" />
      <div style={{ ...center(w / 2, p ? 374 : 221), ...serif(p ? 83 : 91), direction: dir }}>
        {L("نصّ يمكنك البحث فيه", "Text you can search")}
      </div>
      <div style={{ ...center(w / 2, y), textAlign: "center", direction: "rtl" }}>
        <div style={{ ...flex, gap: 25, direction: "rtl" }}>
          {rows.slice(0, 2).map((row, i) => (
            <div key={row} style={{ position: "relative" }}>
              {i === 1 && (
                <div
                  style={{
                    ...at(0, 0),
                    inset: "17% -4%",
                    background: "#f3ce83a0",
                    transform: "scaleX(" + find + ")",
                    transformOrigin: "right",
                    borderRadius: 8,
                  }}
                />
              )}
              <Word size={p ? 81 : 107} k={v}>{row}</Word>
            </div>
          ))}
        </div>
        <div>
          <Word size={p ? 72 : 107} k={v}>{rows[2]}</Word>
        </div>
        <div
          style={{
            ...center(0, 0),
            width: 25,
            height: 25,
            borderLeft: "3px solid " + brass,
            borderTop: "3px solid " + brass,
          }}
        />
        <div
          style={{
            ...center(0, 0),
            position: "absolute",
            left: "100%",
            top: "100%",
            width: 25,
            height: 25,
            borderRight: "3px solid " + brass,
            borderBottom: "3px solid " + brass,
          }}
        />
      </div>
      <div style={{ ...center(w / 2, p ? 1170 : 735), opacity: find }}>
        <Rule width={p ? 760 : 1070} k={find} />
      </div>
      <div
        style={{ ...center(w / 2, p ? 1372 : 885), opacity: 1 - cut(2 * intoLocal), ...flex, gap: 52, direction: dir }}
      >
        <div style={{ opacity: g, fontSize: a ? 42 : 38, color: muted }}>{L("الرموز القرآنية", "Quranic glyphs")}</div>
        <div
          style={{
            fontFamily: "Kitab",
            fontSize: 116,
            direction: "rtl",
            opacity: g,
            color: brass,
            transform: "translateY(" + (1 - g) * 28 + "px)",
          }}
        >
          ﴿ &nbsp; ﷺ &nbsp; ﴾
        </div>
      </div>
      <div
        style={{
          ...center(w / 2, p ? 1413 : 899),
          ...flex,
          direction: dir,
          gap: p ? 48 : 105,
          flexDirection: p ? "column" : "row",
        }}
      >
        {[L("لا رفض من السحابة", "No cloud refusals"), L("لا تكرار لنصّ مُختلَق", "No hallucination loops")].map((s, i) => {
          const k = i ? rise(t, c.loops - .54, .59) : cut(2 * intoLocal - 1);
          return (
            <div
              key={i}
              style={{
                ...flex,
                gap: 24,
                opacity: k,
                transform: "translateY(" + (1 - k) * 34 + "px)",
                fontWeight: 500,
                fontSize: p ? 54 : 55,
              }}
            >
              <svg width={70} height={70} viewBox="0 0 60 60">
                <circle cx={30} cy={30} r={29} fill={leaf} />
                <path
                  d="M15 30L26 41L46 18"
                  pathLength={1}
                  strokeDasharray={k + " 1"}
                  fill="none"
                  stroke={paper}
                  strokeWidth={5}
                />
              </svg>
              {s}
            </div>
          );
        })}
      </div>
    </Stock>
  );
}

const tests: [string, string, boolean][] = [
  ["Al-Ghayah", "0.48%", true],
  ["Hindawi 30–44", "0.94%", true],
  ["ArabicOCR", "0.04%", true],
  ["Misraj-DocOCR", "5.35%", true],
  ["Seemorg Blind", "1.94%", false],
  ["KITAB-PDF", "8.80%", false],
  ["ISI-PPT", "1.92%", false],
];

export function Bench(f: Frame) {
  const { w, p, a, t, c, L, dir } = f, u = t - c.test;
  const four = rise(t, c.four - .32, .66);
  const tx = either(f, false, 465), col = either(f, true, 390);
  return (
    <Stock dark>
      <Running f={{ ...f, t: 0 }} name={L("اختبارات الدقّة", "Printed Arabic benchmarks")} num="05" dark />
      <div style={{ ...center(tx, p ? 265 : 222), ...label(a, a ? 36 : 28), color: gold, direction: dir }}>
        {L("7 مجموعات اختبار  ·  140 عيّنة", "7 datasets  ·  140 samples")}
      </div>
      <div
        style={{
          ...center(tx, p ? 435 : 471, "scale(" + (.94 + .06 * four) + ")"),
          ...serif(p ? 210 : 290),
          lineHeight: 1,
          direction: "ltr",
        }}
      >
        <span style={{ color: gold, opacity: prog(four, .58, .42) }}>4</span>
        <span style={{ opacity: .55 * prog(four, .83, .17), fontSize: "70%", margin: "0 30px" }}>/</span>
        <span
          style={{ display: "inline-block", transform: "translateX(" + (-1 * (p ? 121 : 156) * (1 - four)) + "px)" }}
        >
          7
        </span>
      </div>
      <div
        style={{
          ...center(tx, p ? 605 : 707),
          opacity: four,
          textAlign: "center",
          direction: dir,
          lineHeight: 1.42,
          fontSize: p ? 41 : 46,
        }}
      >
        {L("ضاهى أفضلَ النماذج المنافسة", "Matched or beat the best")}
        <br />
        {L("أو تفوّق عليها", "cloud and GPU results")}
      </div>
      <div style={{ ...center(col, p ? 1170 : 534), width: p ? 808 : 824, direction: "ltr" }}>
        <div
          style={{
            ...flex,
            justifyContent: "space-between",
            paddingBottom: 18,
            borderBottom: "2px solid " + gold,
            color: gold,
            fontSize: 32,
            fontWeight: 600,
          }}
        >
          <span dir={dir}>{L("مجموعة الاختبار", "Dataset")}</span>
          <span dir={dir}>{L("ورقة  ·  معدّل الخطأ ↓", "Waraqa   ·   Base CER ↓")}</span>
        </div>
        {tests.map(([name, val, best], i) => {
          const k = rise(u, .14 + i * .143, .49), r = best ? rise(t, c.four - .22 + i * .105, .56) : 0;
          return (
            <div
              key={name}
              style={{
                ...flex,
                justifyContent: "space-between",
                borderBottom: "1.5px solid #fff6da45",
                height: 86,
                opacity: k,
                transform: "translateY(" + (1 - k) * 17 + "px)",
              }}
            >
              <div style={{ ...flex, gap: 20, fontSize: p ? 43 : 46 }}>
                <div
                  style={{
                    width: 16,
                    height: 16,
                    background: r > .01 ? gold : "#b0c9b4",
                    opacity: lin(.32, 1, r),
                    transform: "rotate(45deg) scale(" + lin(.73, 1, r) + ")",
                  }}
                />
                {name}
              </div>
              <div style={{ ...mono(p ? 44 : 47), fontWeight: 600, color: r > .3 ? gold : paper }}>{val}</div>
            </div>
          );
        })}
      </div>
      <div dir={dir} style={{ ...center(w / 2, p ? 725 : 955), fontSize: p ? 28 : 31, color: jade }}>
        {L("الأقلّ أفضل  ·  تدخل حالات الرفض في الحساب", "Lower is better   ·   Cloud refusals included")}
      </div>
    </Stock>
  );
}

export function Scores(f: Frame) {
  const { t, w, c, a, p, L, dir } = f;
  return (
    <Stock>
      <Running f={{ ...f, t: 0 }} name={L("معدّل الخطأ في الحروف الأساسية", "Base character error rate")} num="06" />
      <div style={{ ...center(w / 2, p ? 280 : 224), ...serif(a ? 92 : 88), direction: dir }}>
        {a ? <>أقلّ من <bdi dir="ltr">1%</bdi></> : "Under 1%"}
      </div>
      {[0, 1].map((i) => {
        const x = either(f, !!i, 419), y = p ? 625 + i * 560 : 597;
        const k = rise(t, (i ? c.one : c.half) - .55, .72), z = rise(t, c.score + .1 + i * .41, .76);
        const size = p ? 370 : 418;
        return (
          <div key={i} style={{ ...center(x, y), opacity: z }}>
            <Page
              w={size}
              id={i ? 2 : 0}
              style={{ ...center(0, 0, "rotate(" + ((i ? -1 : 1) * (3 + 2 * z)) + "deg)") }}
            />
            <div
              style={{
                ...center(0, 0, "scale(" + (.92 + .08 * k) + ")"),
                background: i ? ink : "#f8dfad",
                color: i ? paper : ink,
                width: p ? 756 : 730,
                height: p ? 290 : 326,
                boxShadow: "0 15px 44px #14240d28",
                ...flex,
                flexDirection: "column",
              }}
            >
              <div style={{ ...label(a, 32), marginBottom: 8, color: i ? gold : ink, direction: dir }}>
                {i ? (a ? <>هنداوي <bdi dir="ltr">30–44</bdi></> : "Hindawi 30–44") : L("الغاية", "Al-Ghayah")}
              </div>
              <div
                style={{
                  ...serif(p ? 130 : 152),
                  lineHeight: 1.15,
                  height: p ? 142 : 153,
                  paddingTop: p ? 12 : 19,
                  direction: "ltr",
                  fontVariantNumeric: "tabular-nums",
                  transform: "translateY(" + (1 - k) * 3 + "px)",
                  opacity: .87 + .13 * k,
                }}
              >
                {i ? "0.94%" : "0.48%"}
              </div>
              <div style={{ fontSize: a ? 38 : 34, direction: dir }}>
                {i ? L("كتب حديثة", "Modern books") : L("تراث كثيف التشكيل", "Heavily vocalized classics")}
              </div>
            </div>
          </div>
        );
      })}
      <div style={{ ...center(w / 2, p ? 1520 : 977), ...label(a, a ? 29 : 24), color: brass, direction: dir }}>
        {L("دون احتساب الحركات  ·  الأقلّ أفضل", "Base CER excludes vowel marks  ·  Lower is better")}
      </div>
    </Stock>
  );
}
