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
  jade,
  label,
  leaf,
  lin,
  Medallion,
  mono,
  muted,
  Page,
  paper,
  prog,
  rise,
  Rosette,
  Rule,
  Running,
  serif,
  smooth,
  Stock,
} from "./kit";

// Copper traces, contacts, lid and label share a pivot as the reader comes together.
function Processor({ f, lift }: { f: Frame; lift: number }) {
  const { t, c, p } = f, d = p ? 610 : 731;
  const close = rise(t, c.size - .24, 1.16);
  return (
    <div style={{ width: d, height: d, position: "relative", transform: "scale(" + (1 - lift * .08) + ")" }}>
      <svg viewBox="-360 -360 720 720" width={d} height={d} fill="none">
        {grid(4).map((n) => (
          <g key={n} transform={"rotate(" + n * 90 + ")"}>
            {grid(15).map((i) => {
              const x = (i - 7) * 21, j = 3 + Math.abs(i - 7) % 4, y = -288 - (i * 13 % 53);
              const k = rise(t, c.size + .02 + Math.abs(i - 7) * .05, .78);
              return (
                <g key={i}>
                  <path
                    d={"M" + x + " -184V" + (-189 - 10 * j) + "l" + (i - 7) * 9 + " -52V" + y}
                    stroke={jade}
                    opacity={.5}
                    strokeWidth={2}
                    pathLength={1}
                    strokeDasharray={k + " 1"}
                  />
                  <circle cx={x + (i - 7) * 9} cy={y} r={5} fill={gold} opacity={k} />
                  <rect x={x - 6} y={-202} width={12} height={48} rx={5} fill={gold} />
                </g>
              );
            })}
          </g>
        ))}
        <rect x={-170} y={-170} width={340} height={340} rx={23} fill="#021f1d" stroke="#518475" strokeWidth={5} />
      </svg>
      <div
        style={{
          ...center(d / 2, d / 2 - (1 - close) * 120, "rotate(" + (-14 * (1 - close)) + "deg)"),
          width: d * .425,
          height: d * .425,
          border: "3px solid " + gold,
          borderRadius: 28,
          background: "linear-gradient(150deg,#246658,#0c433b 40%,#062e28 80%)",
          boxShadow: "0 15px 0 #051f1b, 0 32px 35px #061e1980",
          ...flex,
          flexDirection: "column",
        }}
      >
        <div style={{ ...at(23, d * .425 - 35, 12, 12), borderRadius: 9, background: gold }} />
        <div style={{ ...serif(p ? 116 : 136), lineHeight: 1.24, fontWeight: 600 }} dir="rtl">ورقة</div>
        <div style={{ ...mono(28), letterSpacing: 5, color: gold }}>CPU</div>
      </div>
    </div>
  );
}

export function Hardware(f: Frame) {
  const { t, p, c, a, L, dir } = f, x = either(f, false, 388), chip = either(f, true, 465);
  const toLine = smooth(t, c.line - .43, .75), toPage = smooth(t, c.page - .45, .78);
  const measures = [["24.3", "MB", "ONNX   /   FP16", L("قارئ السطور", "Line reader")], [
    "≈ 80",
    "ms",
    L("مسار تنفيذ واحد", "Single thread"),
    L("لكلّ سطر", "Per line"),
  ], ["≈ 2–3", "s", "--workers 4", L("لكلّ صفحة PDF", "Per PDF page")]];
  const input = rise(t, c.size - .14, .75);
  const focus = rise(t, c.small - .54, .65);
  return (
    <Stock dark>
      <Running f={{ ...f, t: 0 }} name={L("على معالج عادي", "On a standard CPU")} num="07" dark />
      <div style={{ ...center(chip, p ? 1100 : 525), opacity: 1 - cut(toPage * 2.2) }}>
        <Processor f={f} lift={toLine} />
        <div
          style={{
            ...center((p ? 610 : 731) / 2, (p ? 610 : 731) / 2),
            width: p ? 556 : 685,
            height: p ? 556 : 685,
            opacity: toLine,
          }}
        >
          <svg width="100%" height="100%" viewBox="-320 -320 640 640" fill="none">
            <circle
              r={305}
              stroke={gold}
              strokeWidth={7}
              pathLength={1}
              strokeDasharray={prog(t, c.line + .17, c.ms - c.line) + " 1"}
              transform="rotate(-90)"
            />
          </svg>
        </div>
      </div>
      {toPage > 0 && (
        <div style={{ opacity: cut(toPage * 2 - .8) }}>
          {[1, 2, 0].map((id, i) => (
            <Page
              id={id}
              key={i}
              w={p ? 395 : 500}
              style={{
                ...center(
                  chip + (1 - i) * 70 * toPage,
                  (p ? 1100 : 530) + (1 - toPage) * 95,
                  "rotate(" + ((1 - i) * 9 * toPage) + "deg)",
                ),
              }}
            >
              {i === 2 && (
                <div
                  style={{
                    ...at(0, 0),
                    height: (prog(t, c.page - .2, c.export - c.page) * 100) + "%",
                    width: "100%",
                    background: "#47c59845",
                    borderBottom: "5px solid " + leaf,
                  }}
                />
              )}
            </Page>
          ))}
        </div>
      )}
      {measures.map(([num, unit, qual, title], i) => {
        const k = [input * (1 - toLine), toLine * (1 - toPage), toPage][i];
        const jump = [focus, rise(t, c.ms - .46, .71), rise(t, c.sec - .47, .62)][i];
        return (
          <div key={title} style={{ opacity: cut((k - .5) * 2) }}>
            <div style={{ ...center(x, p ? 270 : 244), ...label(a, a ? 45 : 35), direction: dir, color: gold }}>
              {title}
            </div>
            <div
              style={{
                ...center(x, (p ? 455 : 460) + (1 - k) * 45, "scale(" + (.93 + .07 * jump) + ")"),
                ...flex,
                gap: 24,
                direction: "ltr",
                ...serif(p ? 197 : 213),
                lineHeight: 1,
              }}
            >
              {num}
              <span style={{ fontSize: 90, color: jade }}>{unit}</span>
            </div>
            <div
              dir={i === 1 ? dir : "ltr"}
              style={{ ...center(x, p ? 590 : 611), ...(i === 1 ? { fontSize: 48 } : mono(43)), color: gold }}
            >
              {qual}
            </div>
            {i === 0 && (
              <div style={{ ...center(x, p ? 680 : 746), ...mono(36), opacity: rise(t, c.size + .56, .66) }}>
                14.4 MB &nbsp; / &nbsp; INT8 · Edge
              </div>
            )}
            {i === 1 && (
              <div
                style={{
                  ...center(x, p ? 678 : 755),
                  width: p ? 566 : 654,
                  height: 13,
                  background: "#9ffac833",
                  borderRadius: 9,
                }}
              >
                <div
                  style={{
                    height: "100%",
                    borderRadius: 9,
                    width: 100 * prog(t, c.line + .22, c.ms - c.line) + "%",
                    background: jade,
                  }}
                />
              </div>
            )}
            {i === 2 && (
              <div dir={dir} style={{ ...center(x, p ? 688 : 752), fontSize: a ? 40 : 38 }}>
                {L("من المسح إلى الكتاب الرقمي", "End-to-end book conversion")}
              </div>
            )}
          </div>
        );
      })}
      <div dir={dir} style={{ ...center(f.w / 2, p ? 1510 : 948), ...flex, gap: p ? 23 : 47, opacity: input }}>
        {[L("بلا معالج رسوميات", "No GPU"), L("بلا PyTorch", "No PyTorch"), L("بلا مفاتيح API", "No API keys")].map((
          s,
          i,
        ) => (
          <React.Fragment key={i}>
            {i > 0 && <div style={{ width: 12, height: 12, background: gold, transform: "rotate(45deg)" }} />}
            <div style={{ fontSize: p ? 34 : 40 }}>{s}</div>
          </React.Fragment>
        ))}
      </div>
    </Stock>
  );
}

// A book cover for each of the three spoken formats. The spine and gilt tooling
// are drawn at final size, so their narrow rules survive the portrait crop.
export function Formats(f: Frame) {
  const { w, t, c, p, a, L, dir } = f, u = t - c.export;
  return (
    <Stock>
      <Running f={{ ...f, t: 0 }} name={L("تحويل الكتب", "Book conversion")} num="08" />
      <div dir={dir} style={{ ...center(w / 2, p ? 379 : 218), ...serif(p ? 88 : 98) }}>
        {L("من الورق إلى المكتبة", "From scan to bookshelf")}
      </div>
      {["PDF", "DOCX", "EPUB"].map((name, i) => {
        const k = rise(u, -.1 + i * .11, .76), z = rise(t, [c.pdf, c.docx, c.epub][i] - .6, .57);
        const col = ["#7d382c", "#23455b", "#164c40"][i], x = w / 2 + (a ? 1 : -1) * (1 - i) * (p ? 305 : 477);
        const bw = p ? 264 : 322, bh = bw * 1.38, cy = p ? 913 : 590;
        return (
          <div key={i} style={{ opacity: k }}>
            <div
              style={{
                ...center(
                  x,
                  cy + (1 - k) * 105 - 27 * z,
                  "perspective(1340px) rotateY(" + (-29 * (1 - k) - 7 + 7 * z) + "deg) scale(" + (.92 + z * .08) + ")",
                ),
                background: col,
                color: gold,
                width: bw,
                height: bh,
                borderRadius: "5px 16px 16px 5px",
                boxShadow: "0px 4px 0px #d6c6a3,0 9px 0 #efe8d7,0px 14px 0 " + col + ",-10px 35px 42px -14px #3f241659",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(90deg,#0005 0%,transparent 3%,#fff1 5%,#0004 7%,transparent 10%,transparent 94%,#0003)",
                }}
              />
              <div style={{ position: "absolute", inset: "5% 6% 5% 11%", border: "4px double " + gold }}>
                <div style={{ ...center((bw * .83 - 8) / 2, bh * .29), opacity: .85 }}>
                  <Medallion size={bw * .67} angle={-10 + z * 27} k={k} />
                  <div dir="rtl" style={{ ...center(bw * .335, bw * .335), ...serif(bw * .267), color: paper }}>
                    ورقة
                  </div>
                </div>
                <div style={{ ...center((bw * .83 - 8) / 2, bh * .685), ...serif(bw * .178), color: gold }}>
                  {name}
                  <span style={{ position: "absolute", inset: 0, color: paper, opacity: z }}>{name}</span>
                </div>
                <div style={{ ...center((bw * .83 - 8) / 2, bh * .786) }}>
                  <Rosette size={30} />
                </div>
              </div>
            </div>
            <div
              dir={dir}
              style={{ ...center(x, p ? 1217 : 859), fontSize: p ? (a ? 34 : 31) : 41, fontWeight: 600, opacity: z }}
            >
              {[L("قابل للبحث", "Searchable"), L("وورد", "Word"), L("كتاب إلكتروني", "E-book")][i]}
            </div>
          </div>
        );
      })}
      <div style={{ ...center(w / 2, p ? 1464 : 963), ...mono(p ? 37 : 36), color: brass, opacity: rise(u, .55, .6) }}>
        Markdown · HTML · JSONL · TXT
      </div>
    </Stock>
  );
}

function SourceRow({ y, tag, line, f, k }: { y: number; tag: string; line: string; f: Frame; k: number }) {
  const { p, w } = f;
  return (
    <div
      style={{
        ...center(w / 2, y + (1 - k) * 29),
        width: p ? 886 : 1124,
        opacity: k,
        ...flex,
        gap: p ? 10 : 48,
        flexDirection: p ? "column" : "row",
      }}
    >
      <div
        style={{
          ...label(false, p ? 27 : 27),
          color: gold,
          width: p ? "100%" : 286,
          textAlign: p ? "center" : "right",
        }}
      >
        {tag}
      </div>
      <div style={{ ...mono(p ? 34 : 42), width: p ? "100%" : 790, textAlign: p ? "center" : "left" }}>{line}</div>
    </div>
  );
}
export function Packages(f: Frame) {
  const { w, p, a, c, t, L, dir } = f, u = t - c.code;
  const pip = "pip install waraqa", show = prog(u, .18, 1.05);
  return (
    <Stock dark>
      <Running f={{ ...f, t: 0 }} name={L("مفتوح المصدر", "Open source")} num="09" dark />
      {["Python", "Rust"].map((name, i) => {
        const x = either(f, !!i, 410), y = p ? (i ? 685 : 300) : 215;
        const k = i ? rise(t, c.rust - .38, .55) : rise(u, -.13, .6);
        return (
          <div key={i} style={{ opacity: k }}>
            <div style={{ ...center(x, y + (1 - k) * 25), ...serif(99), color: gold }}>{name}</div>
            <div style={{ ...center(x, y + 115), ...mono(p ? 44 : 42), ...flex, gap: 20 }}>
              <span style={{ color: jade }}>$</span>
              {i === 0
                ? <span>{pip.slice(0, Math.ceil(show * pip.length))}{show < 1 ? "▍" : ""}</span>
                : <span>cargo install waraqa-cli</span>}
            </div>
            <div style={{ ...center(x, y + 200), fontSize: p ? 31 : 29, color: jade }}>
              {i ? "crates.io  ·  needs ONNX Runtime 1.31+" : "PyPI   ·   CLI   +   Python API"}
            </div>
            <div dir={dir} style={{ ...center(x, y + 252), fontSize: p ? 28 : 26, opacity: .85 }}>
              {i
                ? (a ? <>حزم جاهزة مع المحرّك على <bdi dir="ltr">GitHub Releases</bdi></> : "Prebuilt binaries on GitHub Releases")
                : (a ? <>تحويل الكتب الكاملة · <bdi dir="ltr">PDF · DOCX · EPUB</bdi></> : "Full-book PDF, DOCX & EPUB pipeline")}
            </div>
          </div>
        );
      })}
      <div style={{ ...center(w / 2, p ? 1045 : 585), opacity: rise(t, c.models - .32, .55) }}>
        <Rule width={p ? 792 : 1510} dark k={rise(t, c.models - .32, .55)} />
      </div>
      <SourceRow f={f} y={p ? 1165 : 715} tag="Python" line="github.com/ieasybooks/waraqa" k={rise(t, c.git - .38, .52)} />
      <SourceRow
        f={f}
        y={p ? 1315 : 813}
        tag="Rust"
        line="github.com/ieasybooks/waraqa-rs"
        k={rise(t, c.git - .20, .52)}
      />
      <SourceRow
        f={f}
        y={p ? 1465 : 911}
        tag="Hugging Face"
        line="ieasybooks-org/waraqa"
        k={rise(t, c.hf - .38, .52)}
      />
    </Stock>
  );
}

// A close-up of the site's native radio group, with a pointer on the real choice.
export function Web(f: Frame) {
  const { t, w, h, p, a, L, dir, c } = f, u = t - c.web;
  const start = rise(u, -.22, .89), visit = rise(t, c.url - .92, .80), click = rise(t, c.click - .06, .26);
  const cursor = smooth(t, c.choose - 1.39, 1.69), end = smooth(t, c.free - .42, .71);
  const frameWidth = p ? 882 : 1040, barY = p ? 1157 : 749, target = a ? (p ? -192 : -228) : (p ? 157 : 175);
  const sealY = p ? 557 : 296;
  return (
    <Stock>
      {[-1, 1].map((s) => (
        <div key={s} style={{ ...center(w / 2 + s * (p ? 726 : 1165), h / 2), color: brass, opacity: .28 * start }}>
          <Medallion size={p ? 622 : 1150} angle={s * lin(-6, 6, smooth(u, -.48, c.free - c.web + 1))} />
        </div>
      ))}
      <div style={{ ...center(w / 2, sealY - (p ? 294 : 218)), opacity: start }}>
        <Rule width={450} k={start} />
      </div>
      <div
        dir="rtl"
        style={{
          ...center(w / 2, sealY + (1 - start) * 76 - (p ? 60 : 30)),
          ...serif(p ? 293 : 230),
          fontWeight: 600,
          opacity: start,
        }}
      >
        ورقة
      </div>
      <div
        style={{
          ...center(w / 2, sealY + (p ? 142 : 124)),
          ...serif(p ? 112 : 90),
          color: brass,
          opacity: start,
          letterSpacing: -3,
        }}
      >
        Waraqa
      </div>
      <div style={{ ...center(w / 2, p ? 921 : 588), ...flex, gap: 29, opacity: rise(u, .11, .73) }}>
        <Img src={staticFile("logo.svg")} style={{ width: p ? 89 : 102 }} />
        <div style={{ fontSize: p ? 95 : 115, fontWeight: 700, letterSpacing: -3 }}>
          arabi.tools<span style={{ color: leaf }}>/ocr</span>
        </div>
      </div>
      <div
        style={{
          ...center(w / 2, barY + (1 - visit) * 45),
          opacity: visit,
          width: frameWidth,
          height: 136,
          borderRadius: 22,
          background: "#fffcf5",
          border: "2px solid #c4bbab",
          boxShadow: "0 16px 42px -18px #3e2c1644",
          color: "#2b2119",
          ...flex,
          gap: p ? 38 : 62,
          direction: dir,
        }}
      >
        <div style={{ fontSize: a ? 38 : 39, color: muted }}>{L("النموذج", "Model")}</div>
        {["Google Drive", L("ورقة", "Waraqa")].map((s, i) => {
          const active = i ? click : 1 - click;
          return (
            <div key={s} style={{ ...flex, gap: 16, position: "relative" }}>
              <div
                style={{
                  height: 39,
                  width: 39,
                  borderRadius: 30,
                  border: "3px solid " + (active > .5 ? leaf : "#aca698"),
                  ...flex,
                }}
              >
                <div
                  style={{
                    width: 23,
                    height: 23,
                    borderRadius: 20,
                    background: leaf,
                    transform: "scale(" + active + ")",
                  }}
                />
              </div>
              <span
                dir={i ? dir : "ltr"}
                style={{ fontSize: i && a ? 55 : p ? 43 : 47, color: active > .45 ? leaf : "#423e35", fontWeight: 600 }}
              >
                {s}
              </span>
            </div>
          );
        })}
      </div>
      {cursor > 0 && end < 1 && (
        <div
          style={{
            ...at(w / 2 + target + (1 - cursor) * (a ? -1 : 1) * 148, barY - 4 + 145 * (1 - cursor)),
            opacity: cut(cursor * 4) * (1 - end),
            transform: "scale(" + (1 - .22 * Math.sin(Math.PI * click)) + ")",
          }}
        >
          <div
            style={{
              ...center(0, 0, "scale(" + (.1 + click) + ")"),
              width: 148,
              height: 148,
              border: "5px solid " + leaf,
              borderRadius: "50%",
              opacity: click > 0 ? 1 - click : 0,
            }}
          />
          <svg
            width={66}
            height={83}
            viewBox="0 0 66 83"
            fill={ink}
            stroke={paper}
            strokeWidth={4}
            strokeLinejoin="round"
          >
            <path d="M4 4L8 69L25 54L39 80L54 72L39 47L62 44Z" />
          </svg>
        </div>
      )}
      <div style={{ ...center(w / 2, p ? 1337 : 869), ...mono(p ? 33 : 30), color: muted, opacity: visit }}>
        TXT · DOCX · JSON
      </div>
      <div
        style={{
          ...center(
            w / 2,
            p ? 1500 : 956,
            "translateX(" + ((1 - end) * (a ? (p ? -162 : -158) : (p ? 270 : 260))) + "px)",
          ),
          ...flex,
          gap: 32,
          direction: dir,
          fontSize: p ? 50 : 48,
          fontWeight: 500,
        }}
      >
        <span style={{ opacity: rise(u, .5) }}>
          {L("جرّبه مجانًا", "Try it free")}
        </span>
        <div style={{ width: 14, height: 14, transform: "rotate(45deg)", background: brass, opacity: end }} />
        <span style={{ opacity: end, transform: "translateY(" + (1 - end) * 25 + "px)" }}>
          {L("دون حساب", "No account needed")}
        </span>
      </div>
    </Stock>
  );
}
