import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import sheet from "../data/f12-sheet.json";
import { DISPLAY, KITAB, LATIN, loadFonts, UI } from "../lib/fonts";
import { AndroidPhone, IPhone, Laptop, laptopGeometry } from "../parts/devices";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { Wall } from "../v2/scenes/Room";

// The feature films' YouTube Shorts thumbnails (ThumbFeature-<n>, 1080 × 1920): the main film's thumbnail look (the
// sunlit wall, the logo, a two-line headline in the display face) with the feature's name, the film's own screen in its
// device, and the one thing the film is about lifted off that screen, as the films lift it.
//
// Screens (public/thumbs/): frames of the films' own takes (tmp/thumbs/strip.py <take> <s>), with the lesson's video put
// in the player where the take had YouTube's cover (film 1 and 3: the switch put back over it).

const W = 1080;
const H = 1920;

type Rect = { x: number; y: number; w: number; h: number };
type Kind = "iphone" | "android" | "laptop";
/** a device holding a capture `src` (`size` px); `w` is its screen's width on the frame, `left` its outer left edge
 *  (centred when left out), `top` its outer top edge */
type Device = { kind: Kind; src: string; size: [number, number]; w: number; top: number; left?: number };
/** the transcript line, drawn as a card over the screen's own line (`cover`: its rows in the capture), so the
 *  transcript's raw wording never shows beside the film's */
type LineLift = {
  kind: "line"; cover: [number, number]; speaker: number; speakerName: string; lesson: string; at: string;
  line: string; hits: number[]; note?: string;
};
/** a part of a capture (`rect`), lifted `width` px wide: over its own place on the device unless `top`/`left` say */
type CropLift = { kind: "crop"; rect: Rect; width: number; src?: string; size?: [number, number]; top?: number; left?: number };
type SheetLift = { kind: "sheet"; top: number; width: number };
type Icon = "search" | "transcript" | "notebook" | "headphones" | "scissors" | "shorts" | "users" | "heart" | "devices" | "history" | "user" | "table";
type Spec = { name: string; icon: Icon; q1: string; q2: string; size?: number; devices: Device[]; lift: LineLift | CropLift | SheetLift };

const IOS: [number, number] = [1206, 2622];
const ANDROID: [number, number] = [1080, 2400];
const WEB: [number, number] = [2160, 1350];

export const SPECS: Record<number, Spec> = {
  1: {
    name: "البحث في فقيه", icon: "search", q1: "أيهما أفضل:", q2: "طلب العلم أم النوافل؟",
    // the take's lesson page on «فيديو», 22:57 lit (take 101.5 s), his video in the player (lesson-82586-1374.mp4 at 11 s)
    devices: [{ kind: "iphone", src: "thumbs/f1-screen.png", size: IOS, w: 760, top: 740 }],
    lift: {
      kind: "line", cover: [1209, 1749], speaker: 36, speakerName: "محمد محمود الشنقيطي", lesson: "شرح منظومة القواعد الفقهية 3", at: "22:57",
      line: "قال الإمام الشافعي رحمه الله تعالى: طلب العلم أفضل من النافلة، لأنّ نفع طلب العلم متعدٍّ", hits: [6, 7, 8, 10],
    },
  },
  2: {
    name: "البحث داخل التفريغ", icon: "transcript", q1: "درس طوله ساعتان،", q2: "وتبحث عن جملة واحدة؟", size: 100,
    // take 79 s: his video playing, the 1:03:29 line lit (the phone smaller so the line sits inside the frame)
    devices: [{ kind: "iphone", src: "thumbs/f2-screen.png", size: IOS, w: 680, top: 700 }],
    lift: {
      kind: "line", cover: [1468, 1927], speaker: 3, speakerName: "سعيد الكملي", lesson: "شرح منظومة الألبيري في الأدب", at: "1:03:29",
      line: "الكنز الوحيد الذي إذا أنفقت منه زاد، هو العلم", hits: [0],
    },
  },
  3: {
    name: "أدوات المدارسة", icon: "notebook", q1: "اكتب فائدتك", q2: "على سطرها",
    // take 60 s (the note saved), his video (lesson-272560-2880.mp4 at 21 s) in the player
    devices: [{ kind: "iphone", src: "thumbs/f3-screen.png", size: IOS, w: 760, top: 740 }],
    lift: {
      kind: "line", cover: [1211, 1657], speaker: 90, speakerName: "سامي بن محمد الصقير", lesson: "كتاب منهج السالكين (17)", at: "48:17",
      line: "ولهذا قيل: العلم صيد، والكتابة قيده", hits: [], note: "قيّد الفوائد أوّلًا بأوّل.",
    },
  },
  4: {
    name: "الاستماع في الخلفية", icon: "headphones", q1: "أغلق الشاشة،", q2: "والشيخ يكمل درسه",
    // the Android lock screen at 9:41 (take f4a 20 s): the lesson's card, playing
    devices: [{ kind: "android", src: "thumbs/f4-screen.png", size: ANDROID, w: 740, top: 740 }],
    lift: { kind: "crop", rect: { x: 24, y: 515, w: 1032, h: 510 }, width: 960 },
  },
  5: {
    name: "قص الصوت ومشاركة الموضع", icon: "scissors", q1: "سمعت كلمة", q2: "تودّ لو يسمعها غيرك؟",
    // take f5b 36.2 s: «قص الصوت» with 00:18:47 → 00:18:59 written (no field focused), his video from 35 s (no YouTube
    // controls over it)
    devices: [{ kind: "android", src: "thumbs/f5-screen.png", size: ANDROID, w: 740, top: 740 }],
    lift: { kind: "crop", rect: { x: 0, y: 830, w: 1080, h: 610 }, width: 980 },
  },
  6: {
    name: "المقاطع القصيرة", icon: "shorts", q1: "فوائد قصيرة،", q2: "تحترم وقتك",
    // a short playing (take f6a 24 s); lifted: the feed's end screen after 22 minutes (take f6e 18.4 s)
    devices: [{ kind: "android", src: "thumbs/f6-screen.png", size: ANDROID, w: 680, top: 700 }],
    // (the end screen under his chin, over the short's own title)
    lift: { kind: "crop", src: "thumbs/f6-end.png", size: ANDROID, rect: { x: 0, y: 375, w: 1080, h: 570 }, width: 760, top: 1482 },
  },
  7: {
    name: "المتحدثون والقنوات وقوائم التشغيل", icon: "users", q1: "أكثر من 200 متحدث", q2: "و20 ألف قائمة تشغيل",
    // «تصفّح» (take f7b 44 s): its three lists and their search
    devices: [{ kind: "iphone", src: "thumbs/f7-screen.png", size: IOS, w: 760, top: 740 }],
    lift: { kind: "crop", rect: { x: 24, y: 390, w: 1158, h: 385 }, width: 990 },
  },
  8: {
    name: "صفحات المشايخ", icon: "heart", q1: "مشايخك", q2: "في مكان واحد",
    // his page (take f8 72 s): his hours, lessons and playlists, his heart filled
    devices: [{ kind: "iphone", src: "thumbs/f8-screen.png", size: IOS, w: 760, top: 740 }],
    lift: { kind: "crop", rect: { x: 20, y: 360, w: 1166, h: 470 }, width: 990 },
  },
  9: {
    name: "من الحاسوب إلى الهاتف", icon: "devices", q1: "ابدأ على حاسوبك،", q2: "وأكمل على هاتفك",
    // the computer: the lesson studied, the note saved (web take 40 s); the phone: «مساحتي» (take f9 22.5 s)
    devices: [
      { kind: "laptop", src: "thumbs/f9-web.png", size: WEB, w: 880, top: 700, left: 24 },
      { kind: "iphone", src: "thumbs/f9-phone.png", size: IOS, w: 410, top: 1000, left: 626 },
    ],
    lift: { kind: "crop", src: "thumbs/f9-phone.png", size: IOS, rect: { x: 20, y: 515, w: 1166, h: 700 }, width: 700, top: 1470, left: 40 },
  },
  10: {
    name: "السجل", icon: "history", q1: "ما الدرس الذي", q2: "سمعته أمس؟",
    // «السجل» (take f10 21 s): today's lesson, then yesterday's
    devices: [{ kind: "iphone", src: "thumbs/f10-screen.png", size: IOS, w: 760, top: 740 }],
    lift: { kind: "crop", rect: { x: 20, y: 1280, w: 1166, h: 530 }, width: 990 },
  },
  11: {
    name: "حسابك في ثانية", icon: "user", q1: "سجّل بلمسة واحدة،", q2: "بجوجل أو آبل",
    // the sign-in sheet a visitor gets on saving (take f11 33 s)
    devices: [{ kind: "iphone", src: "thumbs/f11-screen.png", size: IOS, w: 760, top: 740 }],
    lift: { kind: "crop", rect: { x: 70, y: 540, w: 1066, h: 800 }, width: 960 },
  },
  12: {
    name: "نتائج بحثك في جدول", icon: "table", q1: "تكتب خطبة", q2: "أو درسًا؟",
    // the search's hits for «يوصيني بالجار» (web take 14.5 s); lifted: the file «تحميل النتائج» downloads
    devices: [{ kind: "laptop", src: "thumbs/f12-web.png", size: WEB, w: 960, top: 700 }],
    lift: { kind: "sheet", top: 1290, width: 1010 },
  },
};

const ICONS: Record<Icon, React.ReactNode> = {
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>),
  transcript: (<><path d="M3 6h18M3 11h9M3 16h6" /><circle cx="16.5" cy="15" r="3.5" /><path d="M19 17.5l2.5 2.5" /></>),
  notebook: (<><path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6" /><path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L12 14.9 8 16l1.1-4z" /></>),
  headphones: (<><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z" /><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /></>),
  scissors: (<><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12" /></>),
  shorts: (<><rect x="5" y="2.5" width="14" height="19" rx="2.5" /><path d="M10 9l5 3-5 3z" /></>),
  users: (<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>),
  heart: (<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />),
  devices: (<><rect x="2" y="4" width="15" height="11" rx="1.5" /><path d="M6 19h7" /><rect x="17" y="9" width="5" height="11" rx="1.2" /></>),
  history: (<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l4 2" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M5 21v-1a7 7 0 0 1 14 0v1" /></>),
  table: (<><rect x="3" y="4" width="18" height="16" rx="1.5" /><path d="M3 10h18M3 15h18M10 4v16" /></>),
};

const Glyph: React.FC<{ icon: Icon; size: number; color: string }> = ({ icon, size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    {ICONS[icon]}
  </svg>
);

/** the lift's look in every film: white, the app's teal ring and glow, a deep soft shadow */
const liftShadow = (m: number) =>
  `0 0 0 ${1.5 * m}px rgba(50,185,180,0.6), 0 0 ${30 * m}px rgba(50,185,180,0.3), 0 ${24 * m}px ${54 * m}px rgba(20,60,50,0.3)`;

/** where a device puts its screen on the frame: its outer box and the screen's offset and scale */
const place = (d: Device) => {
  const k = d.w / d.size[0];
  if (d.kind === "laptop") {
    const g = laptopGeometry(d.w);
    const left = d.left ?? (W - g.lidW) / 2;
    return { left, top: d.top, sx: left + g.bezel, sy: d.top + g.bezel, k };
  }
  const frame = d.w * (d.kind === "iphone" ? 0.035 : 0.03);
  const left = d.left ?? (W - d.w) / 2 - frame;
  return { left, top: d.top, sx: left + frame, sy: d.top + frame, k };
};

const DeviceView: React.FC<{ d: Device }> = ({ d }) => {
  const p = place(d);
  const img = <Img src={staticFile(d.src)} style={{ width: d.w, height: d.w * (d.size[1] / d.size[0]), display: "block" }} />;
  return (
    <div style={{ position: "absolute", left: p.left, top: p.top }}>
      {d.kind === "iphone" && <IPhone w={d.w} shadow={1.2}>{img}</IPhone>}
      {d.kind === "android" && <AndroidPhone w={d.w} h={d.w * (d.size[1] / d.size[0])} shadow={1.2}>{img}</AndroidPhone>}
      {d.kind === "laptop" && <Laptop screenW={d.w} shadow={1.2}>{img}</Laptop>}
    </div>
  );
};

/** the line as the film lifts it. `m`: 1 = 560 px wide. */
const LineCard: React.FC<{ s: LineLift; m: number; minH: number }> = ({ s, m, minH }) => {
  const hits = new Set(s.hits);
  return (
    <div style={{ width: 560 * m, minHeight: minH, boxSizing: "border-box", padding: `${16 * m}px ${20 * m}px`, borderRadius: 14 * m, background: "#fff", boxShadow: liftShadow(m), display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 9 * m, marginBottom: 8 * m, whiteSpace: "nowrap" }}>
        <div style={{ width: 38 * m, height: 38 * m, borderRadius: "50%", overflow: "hidden", flex: "none", boxShadow: `0 0 0 ${2 * m}px ${C.accent}` }}>
          <Img src={staticFile(`images/speakers/${s.speaker}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <span style={{ fontFamily: UI, fontWeight: 700, fontSize: 15 * m, color: C.ink }}>{s.speakerName}</span>
        <span style={{ width: 3.5 * m, height: 3.5 * m, borderRadius: "50%", background: C.sub, flex: "none", opacity: 0.7 }} />
        <span style={{ fontFamily: UI, fontSize: 13.5 * m, color: C.sub, overflow: "hidden", textOverflow: "ellipsis" }}>{s.lesson}</span>
        <span style={{ marginInlineStart: "auto", fontFamily: LATIN, fontWeight: 700, fontSize: 19 * m, color: C.primary, padding: `${2 * m}px ${8 * m}px`, borderRadius: 6 * m, background: "rgba(50,185,180,0.16)" }}>{s.at}</span>
      </div>
      <div dir="rtl" style={{ fontFamily: KITAB, fontSize: 26.5 * m, lineHeight: 1.6, display: "flex", flexWrap: "wrap", columnGap: "0.27em", color: C.ink }}>
        {s.line.split(" ").map((w, i) => (
          <span key={i} style={hits.has(i) ? { background: C.mark, borderRadius: 4 * m, padding: `0 ${3 * m}px`, margin: `0 ${-3 * m}px` } : undefined}>
            {w}
          </span>
        ))}
      </div>
      {s.note && (
        // the note written on this line, as the notes list shows one
        <div dir="rtl" style={{ marginTop: 10 * m, display: "flex", alignItems: "center", gap: 10 * m, padding: `${9 * m}px ${12 * m}px`, borderRadius: 10 * m, background: "rgba(50,185,180,0.12)", boxShadow: `inset 0 0 0 ${1 * m}px rgba(0,82,83,0.14)` }}>
          <Glyph icon="notebook" size={20 * m} color={C.primary} />
          <span style={{ fontFamily: UI, fontWeight: 700, fontSize: 14 * m, color: C.primary }}>ملاحظتك:</span>
          <span style={{ fontFamily: UI, fontSize: 17 * m, color: C.ink }}>{s.note}</span>
        </div>
      )}
    </div>
  );
};

/** a part of a capture, lifted */
const CropCard: React.FC<{ src: string; size: [number, number]; rect: Rect; width: number }> = ({ src, size, rect, width }) => {
  const s = width / rect.w;
  const m = width / 560;
  return (
    <div style={{ position: "relative", width, height: rect.h * s, borderRadius: 14 * m, overflow: "hidden", background: "#fff", boxShadow: liftShadow(m) }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -rect.x * s, top: -rect.y * s, width: size[0] * s, height: size[1] * s, maxWidth: "none" }} />
    </div>
  );
};

/** the file «تحميل النتائج» gives (src/data/f12-sheet.json), as a spreadsheet shows its first hits */
const SheetCard: React.FC<{ width: number }> = ({ width }) => {
  const m = width / 560;
  const cols = [0.42, 0.13, 0.45]; // النص، التوقيت، المادة (the other columns run off the side)
  const rowH = 38 * m;
  const rows = sheet.rows.slice(1, 6);
  const font = { fontFamily: `Arial, ${UI}`, fontSize: 16 * m, color: "#1f2328" };
  return (
    <div style={{ width, borderRadius: 14 * m, overflow: "hidden", background: "#fff", boxShadow: liftShadow(m) }}>
      <div style={{ height: 30 * m, background: "#f4f5f5", borderBottom: `${0.8 * m}px solid #dcdfe0`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 * m }}>
        <Glyph icon="table" size={15 * m} color="#1e7d5c" />
        <span dir="rtl" style={{ fontFamily: UI, fontSize: 12.5 * m, color: "#3a4044" }}>{sheet.file}</span>
      </div>
      <div dir="rtl">
        {rows.map((row, r) => (
          <div key={r} style={{ display: "flex", height: rowH, borderBottom: `${0.6 * m}px solid #e3e5e7`, background: r === 0 ? "#f6f7f7" : "#fff" }}>
            {cols.map((w, c) => (
              <div key={c} style={{ width: `${w * 100}%`, flex: "none", overflow: "hidden", whiteSpace: "nowrap", borderLeft: `${0.6 * m}px solid #e3e5e7`, padding: `0 ${7 * m}px`, boxSizing: "border-box", lineHeight: `${rowH}px`, ...font, fontWeight: r === 0 ? 700 : 400 }}>
                {String(row[c])}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

const Lift: React.FC<{ s: Spec }> = ({ s }) => {
  const lift = s.lift;
  if (lift.kind === "sheet") {
    return (
      <div style={{ position: "absolute", left: (W - lift.width) / 2, top: lift.top }}>
        <SheetCard width={lift.width} />
      </div>
    );
  }
  const p = place(s.devices[0]);
  if (lift.kind === "line") {
    const card = 990;
    const top = Math.round(p.sy + p.k * lift.cover[0] - 14);
    const h = Math.round(p.sy + p.k * lift.cover[1] + 12 - top);
    return (
      <div style={{ position: "absolute", left: (W - card) / 2, top }}>
        <LineCard s={lift} m={card / 560} minH={h} />
      </div>
    );
  }
  const src = lift.src ?? s.devices[0].src;
  const size = lift.size ?? s.devices[0].size;
  const h = lift.rect.h * (lift.width / lift.rect.w);
  // over its own place: the lifted part's centre on the screen's
  const cy = p.sy + p.k * (lift.rect.y + lift.rect.h / 2);
  const top = lift.top ?? Math.min(H - 50 - h, Math.max(700, cy - h / 2));
  const left = lift.left ?? (W - lift.width) / 2;
  return (
    <div style={{ position: "absolute", left, top }}>
      <CropCard src={src} size={size} rect={lift.rect} width={lift.width} />
    </div>
  );
};

export const ThumbFeature: React.FC<{ film: number }> = ({ film }) => {
  loadFonts();
  const s = SPECS[film];
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
      <Wall t={0} wall={1} patch={1} W={W} H={H} drift={0} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(20,45,38,0.16) 100%)" }} />
      {s.devices.map((d, i) => (
        <DeviceView key={i} d={d} />
      ))}
      <Lift s={s} />
      <div dir="rtl" style={{ position: "absolute", left: 50, right: 50, top: 92, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Logo width={330} />
        <div style={{ height: 34 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 30px 12px", borderRadius: 999, background: "rgba(255,255,255,0.88)", boxShadow: "0 0 0 1.5px rgba(0,82,83,0.14), 0 10px 26px rgba(20,60,50,0.12)" }}>
          <Glyph icon={s.icon} size={34} color={C.primary} />
          <span style={{ fontFamily: UI, fontWeight: 700, fontSize: 38, color: C.primary, whiteSpace: "nowrap" }}>{s.name}</span>
        </div>
        <div style={{ height: 30 }} />
        <div style={{ fontFamily: DISPLAY, fontSize: s.size ?? 112, lineHeight: 1.3, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ color: C.primary }}>{s.q1}</div>
          <div style={{ color: C.accent }}>{s.q2}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
