import { STORE_KEY, addUniqueFirst, createVideo, emptyState, normalizeText, safeState, searchVideos, toggleListItem } from "./core.mjs";
import "./style.css";

const app = document.querySelector("#app");
let state = loadState();
let sessionUrls = new Map();

function loadState() {
  try { return safeState(JSON.parse(localStorage.getItem(STORE_KEY))); }
  catch { return emptyState(); }
}

function persist() { localStorage.setItem(STORE_KEY, JSON.stringify({ ...state, videos: state.videos.map(({ objectUrl, ...video }) => video) })); }
function setState(next) { state = safeState(next); persist(); render(); }
function route() { return location.hash.replace(/^#\/?/, "") || "home"; }
function go(path) { location.hash = `#/${path}`; }
function time(value) { return new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(new Date(value)); }
function videoUrl(video) { return sessionUrls.get(video.id) || video.objectUrl || null; }

const icons = {
  home: "⌂", search: "⌕", video: "▷", upload: "↥", library: "▤", history: "◷", list: "☷", bell: "◌", more: "⋮", play: "▶", back: "→", like: "♡", comment: "◌", share: "↗", subscribe: "+"
};

function shell(content) {
  return `<div class="shell">
    <header class="topbar">
      <button class="icon-button mobile-menu" data-action="menu" aria-label="القائمة">☰</button>
      <button class="brand" data-go="home"><span class="brand-mark">▶</span><span>مِيزَان فيديو</span></button>
      <form class="search" id="search-form"><input id="global-search" value="${escapeHtml(new URLSearchParams(location.hash.split("?")[1] || "").get("q") || "")}" placeholder="ابحث في الفيديوهات" aria-label="البحث" /><button aria-label="بحث">${icons.search}</button></form>
      <div class="top-actions"><button class="create" data-go="upload">${icons.upload}<span>إنشاء</span></button><button class="icon-button" data-go="library" aria-label="مكتبتي">${icons.library}</button></div>
    </header>
    <aside class="sidebar" id="sidebar">
      ${nav("home", "الرئيسية", icons.home)}${nav("subscriptions", "الاشتراكات", icons.video)}${nav("library", "مكتبتي", icons.library)}${nav("history", "السجل", icons.history)}${nav("playlists", "قوائم التشغيل", icons.list)}
      <div class="side-note">تجربة أصلية هادئة: لا تشغيل تلقائي ولا توصيات لا نهائية.</div>
    </aside>
    <main class="content">${content}</main>
  </div>`;
}
function nav(path, label, icon) { return `<button class="nav-item ${route().split("?")[0] === path ? "active" : ""}" data-go="${path}"><span>${icon}</span>${label}</button>`; }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#039;", '"':"&quot;" })[char]); }

function empty(title, body, action = "upload", label = "ارفع أول فيديو") { return `<section class="empty"><div class="empty-icon">▷</div><h1>${title}</h1><p>${body}</p>${action ? `<button class="primary" data-go="${action}">${label}</button>` : ""}</section>`; }
function videoCard(video) { const url = videoUrl(video); return `<article class="video-card"><button class="thumb" data-go="watch/${video.id}" aria-label="شغّل ${escapeHtml(video.title)}">${url ? `<video src="${url}" preload="metadata" muted></video><span class="play-overlay">${icons.play}</span>` : `<span class="missing-media">هذا الفيديو أُضيف في جلسة سابقة؛ الملف المحلي غير متاح الآن.</span>`}</button><div class="video-meta"><button class="channel-dot" data-go="channel"></button><div><h2><button data-go="watch/${video.id}">${escapeHtml(video.title)}</button></h2><p>${state.channel?.name ? escapeHtml(state.channel.name) : "قناة جديدة"} · ${time(video.createdAt)}</p></div><button class="icon-button" data-action="more" aria-label="خيارات">${icons.more}</button></div></article>`; }

function homePage() { const query = new URLSearchParams(location.hash.split("?")[1] || "").get("q") || ""; const videos = searchVideos(state.videos, query); return shell(`<section class="hero"><div><span class="eyebrow">منصّة فيديو عربية أصلية</span><h1>${query ? `نتائج البحث عن «${escapeHtml(query)}»` : "شاهد ما اخترتَه، ثم اخرج بطمأنينة."}</h1><p>لا توجد بيانات مضافة مسبقاً. تظهر هنا الفيديوهات التي تضيفها أنت فعلياً.</p></div><button class="primary" data-go="upload">${icons.upload} رفع فيديو</button></section><div class="chips"><button class="chip selected" data-go="home">الكل</button><button class="chip" data-go="subscriptions">القنوات المتابَعة</button><button class="chip" data-go="playlists">قوائمك</button></div>${videos.length ? `<section class="video-grid">${videos.map(videoCard).join("")}</section>` : empty(query ? "لا توجد نتائج" : "لا توجد فيديوهات بعد", query ? "جرّب كلمات بحث أخرى أو أضف فيديوك الأول." : "هذه ليست بيانات تجريبية. ارفع فيديو حقيقياً ليظهر هنا.")}`); }

function uploadPage() { return shell(`<section class="upload-page"><a class="back" href="#/home">${icons.back} العودة للرئيسية</a><span class="eyebrow">استوديو القناة</span><h1>رفع فيديو</h1><p>يُحفظ الملف في المتصفح لهذه الجلسة فقط. قبل النشر العام اربطه بتخزين آمن من خلال إعدادات الاستضافة.</p><form id="upload-form" class="upload-form"><label class="drop-zone" for="file"><span>▷</span><strong>اختر ملف فيديو</strong><small>لا ترفع محتوى لا تملكه أو محتوى يضر الآخرين.</small><input id="file" name="file" type="file" accept="video/*" required /></label><label>اسم القناة<input name="channel" value="${escapeHtml(state.channel?.name || "")}" required maxlength="80" placeholder="مثال: قناتي" /></label><label>عنوان الفيديو<input name="title" required maxlength="120" placeholder="عنوان واضح ومختصر" /></label><label>الوصف<textarea name="description" maxlength="2000" placeholder="اكتب وصفاً اختيارياً"></textarea></label><button class="primary" type="submit">نشر محلي آمن</button><p class="form-note" id="form-note"></p></form></section>`); }

function watchPage(id) { const video = state.videos.find((item) => item.id === id); if (!video) return shell(empty("الفيديو غير متاح", "قد يكون حُذف أو أن رابط الملف لم يعد موجوداً في هذه الجلسة.", "home", "العودة للفيديوهات")); const url = videoUrl(video); const comments = state.comments[id] || []; const reacted = state.reactions[id] === "like"; return shell(`<section class="watch-layout"><div class="watch-main"><div class="player">${url ? `<video src="${url}" controls preload="metadata" playsinline></video>` : `<div class="missing-player">ملف الفيديو غير متاح بعد إعادة التحميل. ارفع الملف من جديد أو اربطه بتخزين إنتاجي.</div>`}</div><h1>${escapeHtml(video.title)}</h1><div class="watch-row"><div><strong>${escapeHtml(state.channel?.name || "قناة جديدة")}</strong><small>${time(video.createdAt)}</small></div><button class="subscribe" data-action="subscribe">${state.subscriptions.includes("self") ? "تمّت المتابعة" : "+ متابعة القناة"}</button><div class="watch-actions"><button data-action="like" class="${reacted ? "selected" : ""}">${icons.like} إعجاب</button><button data-action="share">${icons.share} مشاركة</button><button data-action="save" data-video="${video.id}">＋ حفظ</button></div></div><article class="description">${escapeHtml(video.description || "لم يضف الناشر وصفاً بعد.")}</article><section class="comments"><h2>التعليقات <span>${comments.length}</span></h2><form id="comment-form"><input name="comment" maxlength="500" placeholder="اكتب تعليقاً محترماً" required /><button class="primary">إرسال</button></form>${comments.length ? comments.map((c) => `<article class="comment"><b>${escapeHtml(c.author)}</b><small>${time(c.createdAt)}</small><p>${escapeHtml(c.text)}</p></article>`).join("") : `<p class="quiet">لا توجد تعليقات حقيقية بعد.</p>`}</section></div><aside class="up-next"><h2>فيديوهات من مكتبتك</h2>${state.videos.filter((item) => item.id !== id).slice(0, 8).map(videoCard).join("") || `<p class="quiet">أضف فيديوهات لتظهر هنا.</p>`}</aside></section>`); }

function libraryPage(kind = "library") { const ids = kind === "history" ? state.history : state.playlists.flatMap((playlist) => playlist.videoIds || []); const videos = ids.map((id) => state.videos.find((v) => v.id === id)).filter(Boolean); const title = kind === "history" ? "سجل المشاهدة" : "مكتبتي"; return shell(`<section class="library-page"><span class="eyebrow">${kind === "history" ? "خاص بك" : "محتوى محفوظ"}</span><h1>${title}</h1>${videos.length ? `<div class="library-list">${videos.map(videoCard).join("")}</div>` : empty(kind === "history" ? "السجل فارغ" : "مكتبتك فارغة", kind === "history" ? "تظهر هنا الفيديوهات التي شاهدتها بنفسك." : "احفظ فيديو أو أنشئ قائمة تشغيل بعد إضافة محتوى حقيقي.", "home", "استكشف الفيديوهات")}</section>`); }

function playlistsPage() { return shell(`<section class="library-page"><span class="eyebrow">قوائم تشغيل خاصة</span><h1>قوائم التشغيل</h1><form id="playlist-form" class="inline-form"><input name="name" required maxlength="80" placeholder="اسم قائمة جديدة"/><button class="primary">إنشاء قائمة</button></form>${state.playlists.length ? `<div class="playlist-grid">${state.playlists.map((p) => `<article class="playlist"><span>☷</span><h2>${escapeHtml(p.name)}</h2><p>${p.videoIds?.length || 0} فيديوهات محفوظة</p></article>`).join("")}</div>` : empty("لا توجد قوائم تشغيل", "أنشئ قائمة خاصة بك. لا نعرض أي قوائم وهمية.", false)}`); }

function subscriptionsPage() { return shell(state.subscriptions.length ? `<section class="library-page"><h1>القنوات المتابَعة</h1><p class="quiet">تتابع قناتك المحلية الآن. أضف ربط الحسابات/الخادم في الإنتاج لمتابعة قنوات أعضاء آخرين.</p></section>` : empty("لا توجد اشتراكات", "تابع قناة عندما تجد منشئ محتوى حقيقياً.", "home", "العودة للرئيسية")); }

function channelPage() {
  if (!state.channel) return shell(empty("أنشئ قناتك أولاً", "يظهر اسم القناة عند رفع أول فيديو حقيقي.", "upload", "فتح الاستوديو"));
  const channelVideos = state.videos.length
    ? `<div class="video-grid">${state.videos.map(videoCard).join("")}</div>`
    : empty("هذه القناة بلا فيديوهات", "ارفع فيديوك الأول من الاستوديو.");
  return shell(`<section class="channel-page"><div class="channel-banner"></div><div class="channel-head"><div class="channel-avatar">${escapeHtml(state.channel.name.charAt(0))}</div><div><h1>${escapeHtml(state.channel.name)}</h1><p>قناة محلية · ${state.videos.length} فيديو</p></div><button class="subscribe" data-action="subscribe">${state.subscriptions.includes("self") ? "تمّت المتابعة" : "+ متابعة"}</button></div>${channelVideos}</section>`);
}

function render() {
  const current = route();
  const [page, id] = current.split("/");
  if (page === "upload") app.innerHTML = uploadPage();
  else if (page === "watch") app.innerHTML = watchPage(id);
  else if (page === "library") app.innerHTML = libraryPage();
  else if (page === "history") app.innerHTML = libraryPage("history");
  else if (page === "playlists") app.innerHTML = playlistsPage();
  else if (page === "subscriptions") app.innerHTML = subscriptionsPage();
  else if (page === "channel") app.innerHTML = channelPage();
  else app.innerHTML = homePage();
  bind();
}

function bind() {
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => go(button.dataset.go)));
  document.querySelector("[data-action='menu']")?.addEventListener("click", () => document.querySelector("#sidebar")?.classList.toggle("open"));
  document.querySelector("#search-form")?.addEventListener("submit", (event) => { event.preventDefault(); go(`home?q=${encodeURIComponent(document.querySelector("#global-search").value)}`); });
  document.querySelector("#upload-form")?.addEventListener("submit", (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const file = form.get("file"); const note = document.querySelector("#form-note"); if (!(file instanceof File) || !file.type.startsWith("video/")) { note.textContent = "اختر ملف فيديو صالحاً."; return; } try { const channelName = normalizeText(form.get("channel"), 80); const objectUrl = URL.createObjectURL(file); const video = createVideo({ title: form.get("title"), description: form.get("description"), fileName: file.name, mimeType: file.type, objectUrl }); sessionUrls.set(video.id, objectUrl); state = { ...state, channel: state.channel || { id: "local", name: channelName }, videos: [video, ...state.videos] }; persist(); go(`watch/${video.id}`); } catch (error) { note.textContent = error.message; } });
  document.querySelector("#comment-form")?.addEventListener("submit", (event) => { event.preventDefault(); const id = route().split("/")[1]; const text = normalizeText(new FormData(event.currentTarget).get("comment"), 500); if (!text) return; state = { ...state, comments: { ...state.comments, [id]: [...(state.comments[id] || []), { id: crypto.randomUUID(), author: state.channel?.name || "مشاهد", text, createdAt: Date.now() }] } }; persist(); render(); });
  document.querySelector("#playlist-form")?.addEventListener("submit", (event) => { event.preventDefault(); const name = normalizeText(new FormData(event.currentTarget).get("name"), 80); if (!name) return; setState({ ...state, playlists: [...state.playlists, { id: crypto.randomUUID(), name, videoIds: [] }] }); });
  document.querySelectorAll("[data-action='subscribe']").forEach((button) => button.addEventListener("click", () => setState({ ...state, subscriptions: toggleListItem(state.subscriptions, "self") })));
  document.querySelector("[data-action='like']")?.addEventListener("click", () => { const id = route().split("/")[1]; setState({ ...state, reactions: { ...state.reactions, [id]: state.reactions[id] === "like" ? null : "like" } }); });
  document.querySelector("[data-action='save']")?.addEventListener("click", (event) => { const id = event.currentTarget.dataset.video; const list = state.playlists.length ? state.playlists.map((p, index) => index ? p : { ...p, videoIds: addUniqueFirst(p.videoIds || [], id) }) : [{ id: crypto.randomUUID(), name: "مشاهدة لاحقاً", videoIds: [id] }]; setState({ ...state, playlists: list }); });
  document.querySelector("[data-action='share']")?.addEventListener("click", async () => { const url = location.href; try { await navigator.clipboard.writeText(url); alert("نُسخ الرابط."); } catch { alert(url); } });
}

window.addEventListener("hashchange", render);
render();
