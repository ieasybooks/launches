import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import { DISPLAY, LATIN, loadFonts } from "../lib/fonts";
import { IPhone } from "../parts/devices";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { Wall } from "../v2/scenes/Room";

// Style frames for the feature films (film 1, البحث في فقيه): the look proposed before production. Phone first: the
// real iPhone app (simulator captures, capture/ios/run.sh ios-f1) in the sunlit study, the camera close enough that
// the app reads at full size in a 9:16 or 4:5 feed, the narration's words above it.

export type StyleShot = "open" | "type" | "typo" | "answer";
const SCREEN_W = 1206; // the captures' size (iPhone 17 Pro, @3x)
const SCREEN_H = 2622;

/** Where the phone sits: its screen `w` px wide, its screen's top at `top`; `x`: the screen's centre. */
type Framing = { w: number; top: number; x?: number };

const Phone: React.FC<{ src: string; f: Framing; children?: React.ReactNode }> = ({ src, f, children }) => {
  const { width: W } = useVideoConfig();
  const frame = f.w * 0.035;
  const k = f.w / SCREEN_W;
  return (
    <div style={{ position: "absolute", left: (f.x ?? W / 2) - f.w / 2 - frame, top: f.top - frame }}>
      <IPhone w={f.w} shadow={1.2}>
        <Img src={staticFile(`features/f1/${src}.png`)} style={{ width: f.w, height: f.w * (SCREEN_H / SCREEN_W), display: "block" }} />
        {/* overlays drawn in capture pixels */}
        <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
      </IPhone>
    </div>
  );
};

/** The narration's line, set where the eye starts: over a soft band of the wall so it reads over anything. */
const Line: React.FC<{ text: string; top: number; size: number; accent?: string }> = ({ text, top, size, accent }) => (
  <div
    dir="rtl"
    style={{
      position: "absolute", left: 60, right: 60, top, textAlign: "center", textWrap: "balance", fontFamily: DISPLAY,
      fontSize: size, lineHeight: 1.35, color: accent ?? C.primary,
    }}
  >
    {text}
  </div>
);

export const FeatureStyle: React.FC<{ shot: StyleShot }> = ({ shot }) => {
  loadFonts();
  const { width: W, height: H } = useVideoConfig();
  const tall = H / W > 1.5; // 9:16; otherwise 4:5
  const u = W / 1080;
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={2.4} wall={1} patch={1} W={W} H={H} drift={-18} />
      {shot === "open" && (
        <>
          <div style={{ position: "absolute", left: W / 2 - 150 * u, top: (tall ? 150 : 70) * u }}>
            <Logo width={300 * u} />
          </div>
          <Line text="البحث في فقيه" top={(tall ? 300 : 200) * u} size={92 * u} />
          <Phone src="ios-f1-typing" f={{ w: (tall ? 760 : 560) * u, top: (tall ? 520 : 380) * u }} />
        </>
      )}
      {shot === "type" && (
        <>
          <Line text="فتظهر الإجابات وأنت تكتب، من كلام العلماء أنفسهم." top={(tall ? 110 : 60) * u} size={(tall ? 64 : 54) * u} />
          <Phone src="ios-f1-typing" f={{ w: (tall ? 1000 : 860) * u, top: (tall ? 420 : 250) * u }} />
        </>
      )}
      {shot === "typo" && (
        <>
          <Line text="ولو أخطأتَ في كتابة اسمه…" top={(tall ? 110 : 60) * u} size={(tall ? 68 : 58) * u} />
          <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: (tall ? 230 : 160) * u, textAlign: "center", fontFamily: DISPLAY, fontSize: 58 * u, color: C.ink }}>
            <span>الشن</span>
            <span style={{ color: "#c2410c", textDecoration: "underline", textDecorationThickness: 4 * u, textUnderlineOffset: 10 * u }}>ك</span>
            <span>يطي</span>
            <span style={{ fontFamily: LATIN, color: C.sub, margin: `0 ${28 * u}px` }}>←</span>
            <span>الشن</span>
            <span style={{ color: C.primary, textDecoration: "underline", textDecorationThickness: 4 * u, textUnderlineOffset: 10 * u }}>ق</span>
            <span>يطي</span>
          </div>
          <Phone src="ios-f1-typo" f={{ w: (tall ? 1000 : 860) * u, top: (tall ? 380 : 270) * u }} />
        </>
      )}
      {shot === "answer" && (
        <>
          <Line text="«طلبُ العلم أفضلُ من النافلة، لأنّ نفعَ طلب العلم متعدٍّ»" top={(tall ? 100 : 40) * u} size={(tall ? 66 : 50) * u} accent={C.ink} />
          <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: (tall ? 330 : 205) * u, textAlign: "center", fontFamily: DISPLAY, fontSize: 36 * u, color: C.sub }}>
            محمد محمود ولد أحمد الشيخ الشنقيطي · 22:57
          </div>
          <Phone src="ios-f1-media" f={{ w: (tall ? 960 : 800) * u, top: (tall ? 430 : 300) * u }}>
            <VideoFrame />
          </Phone>
        </>
      )}
    </AbsoluteFill>
  );
};

/** His filmed lesson at the found minute, over the player's poster (the capture shows the paused YouTube cover). */
const VideoFrame: React.FC = () => {
  const box = PLAYER;
  const sw = SWITCH;
  return (
    <>
      <Img src={staticFile("features/f1/sheikh-1380.jpg")} style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, objectFit: "cover" }} />
      {/* the app's «صوتيات | يوتيوب» switch stays over the video, as the app draws it */}
      <div
        style={{
          position: "absolute", left: sw.x, top: sw.y, width: sw.w, height: sw.h, borderRadius: sw.h / 2, overflow: "hidden",
          backgroundImage: `url(${staticFile("features/f1/ios-f1-media.png")})`, backgroundSize: `${SCREEN_W}px ${SCREEN_H}px`, backgroundPosition: `-${sw.x}px -${sw.y}px`,
        }}
      />
    </>
  );
};
/** The player's box and its audio/video switch in the media capture (capture px), measured from ios-f1-media.png. */
export const PLAYER = { x: 0, y: 348, w: 1206, h: 666 };
const SWITCH = { x: 812, y: 384, w: 358, h: 94 };
