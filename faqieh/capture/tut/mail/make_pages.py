"""The film's webmail pages (index-ar.html, index-en.html): a plain generic mail client on mail.example.net (the film
account's example address) with one message, Faqieh's confirmation email, laid out as the real one
(app/views/devise/mailer/confirmation_instructions.html.erb + layouts/mailer); its button opens the live confirmation
link (server.py fills {{CONFIRM_URL}}) in a new tab, as mail clients do. Its printed link is shown shortened.
usage: python3 make_pages.py"""
import pathlib
HERE = pathlib.Path(__file__).parent
TPL = (HERE / "page.tpl.html").read_text()
common = dict(ui="'IBM Plex Sans Arabic', 'Noto Sans Arabic', sans-serif", latin="Inter, 'IBM Plex Sans Arabic', sans-serif")
ar = dict(lang="ar", me="abdullah@example.net", dir="rtl", align="right", flip="-1", title="البريد — الوارد", app="البريد", search="ابحث في البريد", initial="ع", compose="رسالة جديدة",
          inbox="الوارد", starred="المميّزة", sent="المرسَلة", drafts="المسودات", sender="فقيه", subject="تأكيد بريدك الإلكتروني في فقيه",
          snippet="مرحباً عبد الله، يُمكنك تأكيد بريدك الإلكتروني من خلال الرابط أدناه:", now="الآن", nothing="لا رسائل أخرى",
          to="إليّ", greeting="مرحباً عبد الله", instruction="يُمكنك تأكيد بريدك الإلكتروني من خلال الرابط أدناه:", action="تأكيد بريدي الإلكتروني",
          foot="© 2026 فقيه. جميع الحقوق محفوظة.", **common)
# (12-18: the English film signs up a new account of its own: the v2 one, abdullah1@, still exists)
en = dict(lang="en", me="abdullah2@example.net", dir="ltr", align="left", flip="1", title="Mail — Inbox", app="Mail", search="Search mail", initial="A", compose="Compose",
          inbox="Inbox", starred="Starred", sent="Sent", drafts="Drafts", sender="Faqieh", subject="Confirm your Faqieh email",
          snippet="Welcome Abdullah! Confirm your email address using the link below:", now="now", nothing="No other messages",
          to="to me", greeting="Welcome Abdullah!", instruction="Confirm your email address using the link below:", action="Confirm my email address",
          foot="© 2026 Faqieh. All rights reserved.", ui="Inter, sans-serif", latin="Inter, sans-serif")
for d in (ar, en):
    (HERE / f"index-{d['lang']}.html").write_text(TPL.format(**d))
print("ok")
