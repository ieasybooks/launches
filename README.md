# ieasybooks launches

Launch films for ieasybooks products, built with [Remotion](https://www.remotion.dev) or Python and Skia.

- [Aljam3 Desktop](aljam3-desktop/README.md): the Arabic launch film for the Aljam3 desktop app.
- [Aljam3 MCP](aljam3-mcp/README.md): the Arabic launch film for the Aljam3 public MCP server.
- [Aljam3 MCP setup](aljam3-mcp-setup/README.md): the Arabic how-to film for connecting the MCP server to ChatGPT
  and Claude, recorded in the real products.
- [arabi.tools](arabi-tools/README.md): the Arabic motion-graphics launch film for arabi.tools (أدوات العربية),
  free tools for the Arabic language.
- [arabi.tools OCR](arabi-tools-ocr/README.md): the sequel for استخراج النص من الصور, with real classical-book OCR
  output, Arabic narration, and both aspect ratios.
- [arabi.tools diacritization](arabi-tools-tashkeel/README.md): the film for تشكيل النص العربي, with the site's real
  شكِّلها and CATT results, diacritics drawn in gold, and both aspect ratios.
- [Faqieh](faqieh/README.md): the launch films for فقيه, scholars' lessons searchable to the minute where a sheikh
  answers: the main film in Arabic and English in 16:9, 9:16 and 4:5; twelve Arabic feature films in 9:16 and 4:5;
  a general and 13 personal مشايخ films for scholars in 9:16; the MCP setup film and an 11-minute website tutorial
  in Arabic and English in 16:9, recorded in the real website, apps and assistants, at 60 fps.
- [2026 Wrapped](hasad-2026/README.md): حصاد ٢٠٢٦, the EasyBooks year in review, told from the viewer's side: what
  they got, what they did with it and what they wrote, in Arabic and English at 60 fps in 9:16, 4:5 and 16:9, with
  the last card as six images to share; sound effects only, no voice and no music.
- [Islam in 200 Q&A](islam200qa/README.md): the redesign film for الإسلام في ٢٠٠ سؤال وجواب, the first Islamic
  open-source app under ieasybooks (2022): the 2022 app changes, on the same question, into the 2026 app, in Arabic
  at 60 fps in 9:16 and 4:5, with the sheikh's own voice and no music.
- [Mofied](mofied/README.md) introduces مفيد, a collection of short Islamic clips with reminders and finite
  sessions. Two [follow-up films](mofied/README.md#follow-up-films) explore contentment and sharing a clip
  with a parent. All three have Arabic and English editions at 60 fps with no music.
- [Musicless](musicless/README.md): the launch film for Musicless (بلا موسيقى), the browser extension that removes
  most of the music from YouTube videos and keeps the voices, in English and Arabic at 60 fps in 16:9, 9:16 and
  4:5, with no music.
- [Musicless audio files](musicless-audio/README.md): the announcement for the Musicless website's audio files
  tool, which removes the music from an MP3 or M4A file in the browser, in English and Arabic at 60 fps in 9:16 and
  4:5: the real website on a drawn Android phone, its own output for the demo, and no music.
- [Musicless on Android](musicless-firefox-android/README.md): the how-to film for setting up Musicless in Firefox
  on an Android phone, with uBlock Origin and Video Background Play Fix, in English and Arabic at 60 fps in 9:16:
  real recordings of the phone, and no music.
- [Musicless on Safari](musicless-safari/README.md): the announcement for Musicless on Safari for iPhone, iPad and Mac,
  in English and Arabic at 60 fps in 4:5 and 9:16: three drawn devices, the extension's own note in the player, and no
  music.
- [Shawared](shawared/README.md): the launch film for شوارد, Arabic poetry as it is recited, in Arabic and English
  at 60 fps in 9:16, 4:5 and 16:9: a real recitation, the live app recorded state by state and redrawn on an
  iPhone, and no music.
- [Waraqa](waraqa/README.md): the launch film for ورقة, printed Arabic OCR: a single ḍamma in an Al-Ghayah scan,
  followed through layout detection, line recognition, the benchmarks, local conversion and the developer packages,
  in Arabic and English at 30 fps in 16:9 and 9:16, with no music.
- [Yoom.ly](yoomly/README.md) shows how to type `mar7aba` on an English keyboard, press Space for «مرحبا» and copy
  the Arabic text. The 12-second film uses real editor captures and nine taps, with no music or narration.

The launch films render in 16:9 and 9:16. 2026 Wrapped, Musicless, Shawared, Yoom.ly and the Mofied
follow-ups also include 4:5.
The Musicless audio files, Musicless on Safari and Islam in 200 Q&A films come in 9:16 and 4:5, the Aljam3 MCP
setup film in 16:9 and the Musicless Android setup film in 9:16. The Faqieh project lists its own formats.
Each directory is a self-contained project with its own
dependencies, scripts, narration, demo data and assets. The launch films' original Git histories are preserved.

## Quick start

For Yoom.ly, follow the [Python render instructions](yoomly/README.md#render). The other films use
Remotion and require Node 20+, ffmpeg and Python 3 with [uv](https://docs.astral.sh/uv/).

Choose a Remotion project from the repository root.

```sh
cd aljam3-desktop # or aljam3-mcp, aljam3-mcp-setup, arabi-tools, arabi-tools-ocr, arabi-tools-tashkeel, faqieh, hasad-2026, islam200qa, mofied, musicless, musicless-audio, musicless-firefox-android, musicless-safari, shawared, waraqa
npm ci
npm run studio
```

Run all film commands from that film's directory. Use `npm run typecheck` to check its TypeScript,
and follow its README for rendering, captions, audio processing and voice-over generation.
The committed voice-over and sound effects let you render without an API key. Generated videos
and other output stay in each project's ignored `out/` directory.

## License

Code is MIT (see [LICENSE](LICENSE)). Each film's README lists its asset credits and licensing.
The Aljam3 name and logo belong to Aljam3. Remotion has
[its own license](https://www.remotion.dev/license).
