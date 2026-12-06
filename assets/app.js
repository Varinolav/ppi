/* ITMO Connect — кликабельный прототип. Хеш-роутинг, состояние в localStorage. */
(function () {
  'use strict';
  var KEY = 'itmo-connect-proto-v4';
  var view = document.getElementById('view');
  var S; // состояние

  /* ---------- Состояние ---------- */
  function fresh() { return { role: 'student', worlds: { student: seedWorld('student'), teacher: seedWorld('teacher') }, test: { student: {}, teacher: {} } }; }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { /* приватный режим */ }
    return fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  S = load();
  var role = function () { return S.role; };
  var W = function () { return S.worlds[S.role]; };
  var isT = function () { return S.role === 'teacher'; };
  function chatById(id) { return W().chats[id]; }
  function nid(p) { W().seq += 1; return p + W().seq; }
  function now() { var d = new Date(); return '8 ноября, ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function nowFull() { return now().replace('8 ноября,', '8 ноября 2026,'); }

  /* ---------- Утилиты ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nl(s) { return esc(s).replace(/\n/g, '<br>'); }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return n + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function avatar(name, r, cls) {
    var me = name === W().me.name;
    return '<span class="avatar ' + (r === 'teacher' ? 'avatar-teacher ' : me ? 'avatar-me ' : '') + (cls || '') + '" aria-hidden="true">' + esc(initials(name)) + '</span>';
  }
  function fileIcon(m) {
    if (m.type === 'pdf') return '<span class="filetype filetype-pdf" aria-hidden="true">PDF</span>';
    if (m.type === 'video') return '<span class="filetype filetype-video" aria-hidden="true">' + ico('play') + '</span>';
    return '<span class="filetype filetype-link" aria-hidden="true">' + ico('link') + '</span>';
  }
  function typeLabel(m) { return m.type === 'pdf' ? 'PDF' : m.type === 'video' ? 'Видео' : 'Ссылка'; }
  function empty(icon, title, text, action) {
    return '<div class="empty"><div class="empty-art">' + ico(icon) + '</div><b class="t-lg" style="color:var(--c-text)">' + title + '</b><span style="max-width:44ch">' + text + '</span>' + (action || '') + '</div>';
  }
  function chatTitle(c) { return c.subject + ' · ' + c.stream; }
  function chatBase(c) { return (c.readonly ? '#/archive/' : '#/c/') + c.id; }

  /* ---------- Тосты и модалки ---------- */
  var toastRegion = document.getElementById('toasts');
  function toast(text, href, label) {
    var el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status');
    el.innerHTML = ico('checkCircle') + '<span style="flex:1">' + esc(text) + '</span>' + (href ? '<a class="link-action" href="' + href + '">' + esc(label || 'Открыть') + '</a>' : '') +
      '<button class="btn btn-ghost btn-sm btn-icon" style="color:#fff;min-height:28px;width:28px" aria-label="Закрыть уведомление">' + ico('close', 'ico-sm') + '</button>';
    toastRegion.appendChild(el);
    var kill = function () { el.remove(); };
    el.querySelector('button').onclick = kill;
    el.querySelector('a') && el.querySelector('a').addEventListener('click', kill);
    setTimeout(kill, 6000);
  }
  var lastFocus;
  function modal(html, onConfirm) {
    lastFocus = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mdl-t">' + html + '</div>';
    document.body.appendChild(bd);
    var close = function () { bd.remove(); document.removeEventListener('keydown', onKey); lastFocus && lastFocus.focus(); };
    var onKey = function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        var f = bd.querySelectorAll('button, [href], input, textarea');
        var a = f[0], b = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); }
        else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    bd.addEventListener('click', function (e) { if (e.target === bd) close(); });
    bd.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = close; });
    var ok = bd.querySelector('[data-ok]');
    if (ok) { ok.onclick = function () { close(); onConfirm(); }; ok.focus(); }
    return close;
  }

  /* ---------- Задания юзабилити-теста ---------- */
  var TASKS = {
    student: [
      { id: 'ask', text: 'Задайте преподавателю вопрос по лабораторной №2 в чате практики «Проектирование пользовательских интерфейсов».' },
      { id: 'source', text: 'Найдите через поиск файл задания ЛР №2 и откройте сообщение, в котором его опубликовали.' },
      { id: 'deadline', text: 'Выясните, почему изменился срок сдачи лабораторной №2 и кто его изменил.' },
      { id: 'archive', text: 'Откройте конспект «SQL: соединения таблиц» из прошлого семестра.' },
      { id: 'lecturechat', text: 'Напишите сообщение в чат лекционного потока по «Проектированию пользовательских интерфейсов».' }
    ],
    teacher: [
      { id: 'announce', text: 'Опубликуйте для потока 1.1 объявление о переносе практики в четверг на 12:00.' },
      { id: 'material', text: 'Добавьте в материалы потока 1.1 файл «ЛР №4 — первый прототип.pdf».' },
      { id: 'reply', text: 'Ответьте Никите Лежневу на вопрос по лабораторной №2.' },
      { id: 'topic', text: 'Создайте в лекционном чате тему «Вопросы к следующей лекции».' },
      { id: 'deadline', text: 'Проверьте, из какого сообщения взялся срок сдачи лабораторной №2.' }
    ]
  };
  function track(id) {
    var t = S.test[role()];
    if (!t.started || t[id]) return;
    t[id] = Math.round((Date.now() - t.started) / 1000);
    save(); renderTest();
    var task = TASKS[role()].find(function (x) { return x.id === id; });
    if (task) setTimeout(function () { toast('Задание выполнено'); }, 400);
  }
  var testOpen = false;
  function fmtSec(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function renderTest() {
    var box = document.getElementById('testpanel');
    if (!box) return; // панель заданий убрана из интерфейса
    var t = S.test[role()], list = TASKS[role()];
    var done = list.filter(function (x) { return t[x.id] != null; }).length;
    document.getElementById('test-count').textContent = t.started ? done + '/' + list.length : '';
    if (!testOpen) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="t-lg" style="flex:1">Задания · ' + (isT() ? 'преподаватель' : 'студент') + '</b><button class="btn btn-ghost btn-sm btn-icon" data-act="test-close" aria-label="Свернуть задания">' + ico('close', 'ico-sm') + '</button></div>' +
      (t.started ? '' : '<p class="t-2" style="margin-bottom:12px">Режим для удалённого юзабилити-тестирования. Нажмите «Начать», выполняйте задания по порядку — время каждого засчитается автоматически.</p>') +
      '<ol class="tasklist">' + list.map(function (x) {
        var ok = t[x.id] != null;
        return '<li class="' + (ok ? 'is-done' : '') + '"><span class="tick">' + (ok ? ico('check', 'ico-sm') : '') + '</span><span>' + esc(x.text) + (ok ? '<span class="t-sm t-3" style="display:block">Выполнено за ' + fmtSec(t[x.id]) + '</span>' : '') + '</span></li>';
      }).join('') + '</ol>' +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
      (t.started ? '<button class="btn btn-outline btn-sm" data-act="test-copy">Скопировать результаты</button><button class="btn btn-ghost btn-sm" data-act="test-reset">Начать заново</button>'
        : '<button class="btn btn-primary btn-sm" data-act="test-start">Начать тест</button>') + '</div>';
  }

  /* ---------- Каркас: сайдбар и шапка ---------- */
  function renderShell(r) {
    var w = W();
    document.getElementById('me-name').textContent = w.me.name;
    document.getElementById('me-role').textContent = w.me.role;
    document.getElementById('me-ava').textContent = w.me.ini;
    document.getElementById('role-switch-label').textContent = isT() ? 'Войти как студент' : 'Войти как преподаватель';
    var sec = r[0] || 'chats';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var on = a.dataset.nav === (sec === 'c' ? 'chats' : sec);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    var dl = w.deadlines.filter(function (d) { return d.day - 8 <= 3 && d.day >= 8; }).length;
    document.getElementById('dl-count').innerHTML = dl ? '<span class="counter" style="background:var(--c-pink)" title="Сроки в ближайшие 3 дня">' + dl + '</span>' : '';
    var active = sec === 'c' || sec === 'archive' ? r[1] : null;
    var item = function (c) {
      var on = c.id === active;
      return '<a class="tree-link" href="#/c/' + c.id + '"' + (on ? ' aria-current="page"' : '') + '><span class="dot" style="background:' + c.color + '"></span><span class="tree-name">' + esc(c.subject) + '<small>' + esc(c.streamLabel) + '</small></span>' + (c.unread ? '<span class="counter" aria-label="' + c.unread + ' новых">' + c.unread + '</span>' : '') + '</a>';
    };
    document.getElementById('tree').innerHTML =
      '<div class="tree-h">Практики</div>' + w.order.map(function (id) { return item(w.chats[id]); }).join('') +
      '<div class="tree-h">Лекции</div>' + w.lectures.map(function (id) { return item(w.chats[id]); }).join('');
    var a = document.querySelector('#tree [aria-current]');
    if (a && a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(false);
  }

  /* ---------- Роутер ---------- */
  function parse() {
    var h = location.hash.replace(/^#\/?/, '');
    var q = {};
    var parts = h.split('?');
    if (parts[1]) parts[1].split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    return { seg: parts[0].split('/').filter(Boolean), q: q };
  }
  function setTitle(t) { document.title = t + ' · ITMO Connect'; }

  function render() {
    var p = parse(), r = p.seg;
    closeDrawer();
    renderShell(r);
    var html;
    try {
      if (!r.length || r[0] === 'chats') html = pageCatalog(p.q);
      else if (r[0] === 'c' && chatById(r[1])) html = pageChat(chatById(r[1]), r.slice(2), p.q);
      else if (r[0] === 'search') html = pageSearch(p.q);
      else if (r[0] === 'calendar') html = r[1] ? pageDeadline(r[1]) : pageCalendar(p.q);
      else if (r[0] === 'archive') html = r[1] && chatById(r[1]) ? pageChat(chatById(r[1]), r.slice(2), p.q) : pageArchive();
      else html = pageNotFound();
    } catch (e) { console.error(e); html = pageNotFound(); }
    if (S.preview && !isT()) html = '<div class="preview-bar">' + ico('eye', 'ico-sm') + '<span>Вы смотрите прототип глазами студента — Никиты Лежнева.</span><button class="btn btn-sm btn-primary" data-act="back-teacher">Вернуться к преподавателю</button></div>' + html;
    view.innerHTML = html;
    window.scrollTo(0, 0);
    var h1 = view.querySelector('h1');
    var auto = view.querySelector('[data-autofocus]');
    if (auto) auto.focus({ preventScroll: true });
    else if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    var stream = view.querySelector('.stream-end');
    if (stream) stream.scrollIntoView({ block: 'end' });
    save();
  }

  function pageNotFound() {
    setTitle('Страница не найдена');
    return '<div class="page">' + empty('search', 'Такой страницы нет', 'Возможно, чат перенесли в архив. Вернитесь к списку учебных чатов.', '<a class="btn btn-primary" href="#/chats">К учебным чатам</a>') + '</div>';
  }

  /* ---------- Каталог чатов ---------- */
  function nextDeadline(c) { return W().deadlines.find(function (d) { return d.chat === c.id && d.day >= 8; }); }
  function chatCard(c) {
    var d = nextDeadline(c), last = c.announcements[0];
    return '<a class="card card-link subj" href="#/c/' + c.id + '">' +
      '<span class="subj-ava" style="background:' + c.color + '">' + esc(c.abbr) + '</span>' +
      '<span class="subj-body"><span class="subj-name">' + esc(c.subject) + '</span>' +
      '<span class="t-sm t-3">' + esc(c.streamLabel) + ' · ' + esc(c.teacher.short) + ' · ' + plural(c.members, 'участник', 'участника', 'участников') + '</span>' +
      (last ? '<span class="subj-last"><b>' + esc(last.title) + '</b> — ' + esc(last.body.split('\n')[0]) + '</span>' : '') +
      (d ? '<span class="badge ' + (d.day - 8 <= 3 ? 'badge-pink' : 'badge-gray') + '" style="margin-top:8px;align-self:flex-start">' + ico('clock', 'ico-sm') + 'Срок ' + d.day + ' ноября · ' + esc(d.title) + '</span>' : '') +
      '</span>' + (c.unread ? '<span class="counter" aria-label="' + c.unread + ' новых">' + c.unread + '</span>' : '') + '</a>';
  }
  function teacherInbox() {
    var w = W(), items = [];
    w.order.concat(w.lectures).forEach(function (id) { var c = w.chats[id]; unanswered(c).forEach(function (t) { items.push({ c: c, t: t }); }); });
    if (!items.length) return '';
    return '<div class="alert alert-warning inbox">' + ico('discuss') + '<div><b>' + plural(items.length, 'вопрос студента ждёт', 'вопроса студентов ждут', 'вопросов студентов ждут') + ' ответа</b>' +
      items.map(function (x) { return '<a class="link-action" style="display:flex;margin-top:4px" href="' + chatBase(x.c) + '/discussions/' + x.t.id + '">«' + esc(x.t.title) + '» · ' + esc(x.c.subject) + ' · ' + esc(x.c.streamLabel) + ' · ' + esc(x.t.messages[0].author) + '</a>'; }).join('') + '</div></div>';
  }
  function pageCatalog(q) {
    setTitle('Учебные чаты');
    var w = W(), f = (q.f || '').toLowerCase();
    var match = function (id) { var c = w.chats[id]; return !f || (c.subject + ' ' + c.teacher.name + ' ' + c.stream).toLowerCase().indexOf(f) >= 0; };
    var prac = w.order.filter(match), lec = w.lectures.filter(match);
    var unreadTotal = w.order.concat(w.lectures).reduce(function (s, id) { return s + w.chats[id].unread; }, 0);
    return '<div class="page">' +
      '<div class="page-head"><div><h1 class="h1">Учебные чаты</h1><p class="t-2" style="margin-top:4px">Осень 2026 · ' + plural(w.order.length, 'предмет', 'предмета', 'предметов') + (unreadTotal ? ' · <span style="color:var(--c-pink);font-weight:600">' + plural(unreadTotal, 'новое сообщение', 'новых сообщения', 'новых сообщений') + '</span>' : '') + '</p></div>' +
      '<form class="searchbar" data-form="catalog-filter" role="search" style="width:min(100%,360px)"><div class="input-wrap">' + ico('search') + '<input class="input" name="f" value="' + esc(q.f || '') + '" placeholder="Предмет, преподаватель или слово из сообщений" aria-label="Найти предмет или сообщение"></div><button class="btn btn-primary">Найти</button></form></div>' +
      (isT() && !f ? teacherInbox() : '') +
      (f ? '<a class="card card-pad card-link res global-hint" href="#/search?q=' + encodeURIComponent(q.f) + '"><span class="filetype filetype-msg">' + ico('search') + '</span><span class="mat-body"><b>Искать «' + esc(q.f) + '» в сообщениях и файлах всех предметов</b><span class="t-sm t-3">Объявления, обсуждения, чаты и материалы</span></span>' + ico('right') + '</a>' : '') +
      (f && !prac.length && !lec.length ? empty('search', 'Предметов не нашлось', 'По запросу «' + esc(q.f) + '» нет предметов. Поищите в сообщениях и файлах или сбросьте фильтр.', '<a class="btn btn-outline" href="#/chats">Показать все чаты</a>') : '') +
      (prac.length ? '<h2 class="h4 block-h">Практики <span class="t-3" style="font-weight:400">' + prac.length + '</span></h2><div class="subj-grid">' + prac.map(function (id) { return chatCard(w.chats[id]); }).join('') + '</div>' : '') +
      (lec.length ? '<h2 class="h4 block-h">Лекционные чаты <span class="t-3" style="font-weight:400">' + lec.length + '</span></h2><div class="subj-grid">' + lec.map(function (id) { return chatCard(w.chats[id]); }).join('') + '</div>' : '') +
      '</div>';
  }

  /* ---------- Чат: шапка и вкладки ---------- */
  var TABS = [['announcements', 'Объявления', 'megaphone'], ['discussions', 'Обсуждения', 'discuss'], ['materials', 'Материалы', 'file'], ['members', 'Участники', 'users'], ['chat', 'Чат', 'chat']];
  function chatHeader(c, tab) {
    var base = chatBase(c);
    var tabs = c.readonly ? TABS.filter(function (t) { return t[0] !== 'members'; }) : TABS;
    var openTopics = c.topics.filter(function (t) { return t.isNew; }).length;
    return '<div class="chat-head">' +
      '<nav class="crumbs t-sm" aria-label="Навигационная цепочка"><a href="' + (c.readonly ? '#/archive' : '#/chats') + '">' + (c.readonly ? 'Архив' : 'Учебные чаты') + '</a>' + ico('right', 'ico-sm') + '<span>' + esc(c.subject) + '</span></nav>' +
      '<div class="chat-head-row"><div style="min-width:0"><h1 class="h2">' + esc(chatTitle(c)) + '</h1>' +
      '<p class="t-2" style="margin-top:2px">' + (c.kind === 'lecture' ? '<span class="badge badge-purple">Лекции</span> ' : '<span class="badge badge-blue">Практика</span> ') + (c.readonly ? 'Весна 2026' : 'Осень 2026') + ' · ' + esc(c.teacher.name) + ' · ' + plural(c.members, 'участник', 'участника', 'участников') + '</p></div>' +
      (isT() && !c.readonly && S.worlds.student.chats[c.id] ? '<button class="btn btn-outline btn-sm" data-act="as-student" data-href="' + chatBase(c) + '">' + ico('eye', 'ico-sm') + 'Как видит студент</button>' : '') +
      (c.readonly ? '' : '<form class="searchbar chat-search" data-form="chat-search" data-chat="' + c.id + '" role="search"><div class="input-wrap">' + ico('search') + '<input class="input" name="q" placeholder="Поиск по сообщениям и материалам" aria-label="Поиск по чату"></div><button class="btn btn-primary">Найти</button></form>') +
      '</div>' +
      (c.readonly ? '<div class="alert alert-info" style="margin-top:16px">' + ico('lock') + '<div>Чат прошлого семестра доступен только для чтения: объявления, обсуждения, сообщения чата и материалы можно читать и скачивать.</div></div>' : nextClassLine(c)) +
      '<div class="tabs" role="tablist" aria-label="Разделы чата" style="margin-top:16px">' + tabs.map(function (t) {
        var cnt = t[0] === 'announcements' ? c.announcements.filter(function (a) { return a.isNew; }).length : t[0] === 'discussions' ? openTopics : 0;
        return '<a class="tab" role="tab" aria-selected="' + (t[0] === tab) + '" href="' + base + '/' + t[0] + '">' + ico(t[2], 'ico-sm') + t[1] + (cnt ? '<span class="counter">' + cnt + '</span>' : '') + '</a>';
      }).join('') + '</div></div>';
  }

  function nextClassLine(c) {
    var n = nextClass(c);
    if (!n) return '';
    var x = n.item, label = x.kind === 'consult' ? x.title : x.kind === 'moved' ? 'Практика перенесена' : (c.kind === 'lecture' ? 'Лекция' : 'Практика');
    return '<a class="next-class" href="#/calendar?from=' + isoDay(n.date) + '">' + ico('calendar', 'ico-sm') + '<span>Ближайшее занятие: <b>' + fmtDate(n.date) + ', ' + x.time + (x.end ? '–' + x.end : '') + '</b> · ауд. <b>' + esc(x.room) + '</b> · ' + esc(label) + '</span>' + (x.kind === 'moved' ? '<span class="badge badge-orange">Перенос: вместо ' + esc(x.from) + '</span>' : '') + '</a>';
  }
  function pageChat(c, r, q) {
    var tab = r[0] || 'announcements';
    var body;
    if (tab === 'announcements') body = r[1] === 'new' && isT() ? annForm(c, q) : r[1] ? annDetail(c, r[1]) : annList(c, q);
    else if (tab === 'discussions') body = r[1] === 'new' && !c.readonly ? topicForm(c, q) : r[1] ? topicView(c, r[1]) : topicList(c, q);
    else if (tab === 'materials') body = r[1] === 'new' && isT() ? matForm(c) : r[1] ? matView(c, r[1]) : matList(c, q);
    else if (tab === 'members') body = members(c, q);
    else if (tab === 'chat') body = liveChat(c);
    else if (tab === 'search') body = search(c, q);
    else return pageNotFound();
    var tabName = (TABS.find(function (t) { return t[0] === tab; }) || [0, 'Поиск'])[1];
    setTitle(tabName + ' · ' + c.subject);
    return '<div class="page">' + chatHeader(c, tab) + '<div class="chat-body">' + body + '</div></div>';
  }

  /* ---------- Объявления ---------- */
  function annCard(c, a) {
    var mats = (a.attach || []).map(function (id) { return c.materials.find(function (m) { return m.id === id; }); }).filter(Boolean);
    var dl = a.deadline && W().deadlines.find(function (d) { return d.id === a.deadline; });
    var ev = !c.readonly && eventForAnn(c, a);
    var newer = a.replacedBy && c.announcements.find(function (x) { return x.id === a.replacedBy; });
    if (newer) ev = null;
    return '<article class="card card-pad ann' + (newer ? ' is-old' : '') + (a.isNew ? ' is-new' : '') + (a.fresh ? ' is-fresh' : '') + '" id="' + a.id + '">' +
      '<div class="msg-meta">' + avatar(a.author.name, 'teacher', 'avatar-sm') + '<span><b>' + esc(a.author.name === W().me.name ? 'Вы' : a.author.name) + '</b> · ' + esc(a.date) + (a.audience ? ' · ' + esc(a.audience) : '') + '</span>' + (a.isNew ? '<span class="badge badge-pink">Новое</span>' : '') + (newer ? '<span class="badge badge-gray">Устарело</span>' : '') + '</div>' +
      (newer ? '<a class="link-action" style="margin-top:6px" href="' + chatBase(c) + '/announcements/' + newer.id + '">' + ico('refresh', 'ico-sm') + 'Есть исправление от ' + esc(newer.date) + '</a>' : '') +
      '<h3 class="h4" style="margin:8px 0 4px">' + esc(a.title) + '</h3><p class="t-2">' + nl(a.body) + '</p>' +
      (mats.length ? '<div class="attach-row">' + mats.map(function (m) { return '<a class="attach" href="' + chatBase(c) + '/materials/' + m.id + '">' + fileIcon(m) + '<span><b>' + esc(m.name) + '</b><span class="t-sm t-3">' + typeLabel(m) + ' · ' + esc(m.size) + '</span></span></a>'; }).join('') + '</div>' : '') +
      '<div class="ann-actions">' +
      (dl ? '<a class="link-action" href="#/calendar/' + dl.id + '" data-track="deadline">' + ico('calendar', 'ico-sm') + 'Срок: ' + dl.day + ' ноября, ' + dl.time + '</a>' : '') +
      (ev ? '<a class="link-action" href="#/calendar?from=2026-' + String(ev.m + 1).padStart(2, '0') + '-' + String(ev.day).padStart(2, '0') + '">' + ico('calendar', 'ico-sm') + 'В календаре: ' + ev.day + ' ' + GEN[ev.m] + ', ' + ev.time + (ev.room ? ' · ауд. ' + esc(ev.room) : '') + '</a>' : '') +
      (!c.readonly && !isT() && !newer ? '<a class="link-action" href="' + chatBase(c) + '/discussions/new?about=' + encodeURIComponent(a.title) + '">' + ico('discuss', 'ico-sm') + 'Задать вопрос</a>' : '') +
      (!c.readonly && isT() && !newer ? '<a class="link-action" href="' + chatBase(c) + '/announcements/new?edit=' + a.id + '">' + ico('edit', 'ico-sm') + 'Исправить</a>' : '') +
      '</div></article>';
  }
  function annList(c, q) {
    var list = c.announcements;
    var out = (isT() && !c.readonly ? '<div class="section-bar"><h2 class="h4">Объявления</h2><a class="btn btn-secondary" href="#/c/' + c.id + '/announcements/new">' + ico('plus') + 'Новое объявление</a></div>' : '<h2 class="sr-only">Объявления</h2>');
    out += list.length ? '<div class="stack">' + list.map(function (a) { return annCard(c, a); }).join('') + '</div>'
      : empty('megaphone', 'Объявлений пока нет', isT() ? 'Опубликуйте первое — его получат все участники потока.' : 'Здесь появятся сообщения преподавателя о сроках, переносах и материалах.', isT() ? '<a class="btn btn-primary" href="#/c/' + c.id + '/announcements/new">Новое объявление</a>' : '');
    setTimeout(function () { var ch = chatById(c.id); if (!ch) return; var had = ch.announcements.some(function (a) { return a.isNew; }); ch.announcements.forEach(function (a) { a.isNew = false; a.fresh = false; }); if (had) { ch.unread = ch.topics.filter(function (t) { return t.isNew; }).length; save(); renderShell(parse().seg); } }, 2500);
    return out;
  }
  function annDetail(c, id) {
    var a = c.announcements.find(function (x) { return x.id === id; });
    if (!a) return empty('megaphone', 'Объявление не найдено', 'Возможно, его удалили.', '<a class="btn btn-outline" href="' + chatBase(c) + '/announcements">Ко всем объявлениям</a>');
    if (S.role === 'student' && a.id === 'a1') track('source');
    var related = c.topics.filter(function (t) { return /№\s?2/.test(a.title) && /№\s?2/.test(t.title); });
    return '<a class="back" href="javascript:history.back()">' + ico('back', 'ico-sm') + 'Назад</a>' +
      '<div class="two-col"><div><p class="t-sm t-3" style="margin-bottom:8px">Исходное сообщение</p>' + annCard(c, a) + '</div>' +
      '<aside class="side-card card card-pad"><h2 class="h4">Связанные обсуждения</h2>' +
      (related.length ? related.map(function (t) { return '<a class="side-link" href="' + chatBase(c) + '/discussions/' + t.id + '">' + esc(t.title) + '<span class="t-sm t-3">' + plural(t.messages.length, 'сообщение', 'сообщения', 'сообщений') + '</span></a>'; }).join('') : '<p class="t-2" style="margin:8px 0 12px">По этому сообщению пока нет вопросов.</p>') +
      (!c.readonly && !isT() ? '<a class="btn btn-outline" style="width:100%;margin-top:8px" href="' + chatBase(c) + '/discussions/new?about=' + encodeURIComponent(a.title) + '">Задать вопрос по работе</a>' : '') +
      '</aside></div>';
  }
  function annForm(c, q) {
    var src = q && q.edit && c.announcements.find(function (x) { return x.id === q.edit; });
    var d = src ? { title: src.title, body: src.body, replaces: src.id } : S.draft && S.draft.chat === c.id ? S.draft : {};
    return '<a class="back" href="#/c/' + c.id + '/announcements">' + ico('back', 'ico-sm') + 'Объявления</a>' +
      '<form class="form card card-pad" data-form="ann" data-chat="' + c.id + '" novalidate><h2 class="h3">' + (d.replaces ? 'Исправить объявление' : 'Новое объявление') + '</h2>' +
      (d.replaces ? '<input type="hidden" name="replaces" value="' + esc(d.replaces) + '"><div class="alert alert-info">' + ico('info') + '<div>Старое объявление останется в ленте с пометкой «Устарело» и ссылкой на исправленное, чтобы студенты не перепутали.</div></div>' : '') +
      '<div class="field"><span class="field-label">Кому</span><div class="audience">' + ico('users') + '<span><b>' + esc(c.subject) + '</b><span class="t-sm t-3" style="display:block">' + esc(c.streamFull[0].toUpperCase() + c.streamFull.slice(1)) + ' · все ' + plural(c.members, 'участник', 'участника', 'участников') + '</span></span></div></div>' +
      '<div class="field"><label class="field-label" for="an-t">Заголовок</label><input class="input" id="an-t" name="title" maxlength="80" value="' + esc(d.title || '') + '" placeholder="Например, «Перенос практики в четверг»" data-autofocus></div>' +
      '<div class="field"><label class="field-label" for="an-b">Текст объявления</label><textarea class="textarea" id="an-b" name="body" placeholder="Что изменилось и что нужно сделать студентам">' + esc(d.body || '') + '</textarea><span class="field-hint">Объявление придёт уведомлением всем участникам потока.</span></div>' +
      '<fieldset class="field ev-box"><legend class="field-label">Событие в календаре студентов</legend>' +
      '<div class="chips" role="radiogroup">' + [['none', 'Не добавлять'], ['moved', 'Перенос занятия'], ['consult', 'Консультация'], ['cancel', 'Отмена занятия']].map(function (o) { return '<label class="chip chip-radio"><input type="radio" name="evkind" value="' + o[0] + '"' + ((d.evkind || 'none') === o[0] ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div>' +
      '<div class="ev-fields"' + ((d.evkind || 'none') === 'none' ? ' hidden' : '') + '><div class="ev-grid">' +
      '<div class="field"><label class="field-label" for="ev-d">Дата</label><input class="input" type="date" id="ev-d" name="evdate" min="2026-11-08" max="2026-12-27" value="' + esc(d.evdate || '') + '"></div>' +
      '<div class="field ev-time"><label class="field-label" for="ev-t">Время</label><input class="input" type="time" id="ev-t" name="evtime" value="' + esc(d.evtime || '') + '"></div>' +
      '<div class="field ev-room"><label class="field-label" for="ev-r">Аудитория</label><input class="input" id="ev-r" name="evroom" placeholder="' + esc(c.room || '') + '" value="' + esc(d.evroom || '') + '"></div>' +
      '</div><span class="field-hint">Событие появится в календаре и в шапке предмета у всех участников. Для переноса регулярное занятие в этот день заменится новым временем.</span></div></fieldset>' +
      '<div class="form-actions"><button class="btn btn-primary">Проверить и опубликовать</button><a class="btn btn-ghost" href="#/c/' + c.id + '/announcements">Отмена</a></div></form>';
  }

  /* ---------- Обсуждения ---------- */
  function topicRow(c, t) {
    var last = t.messages[t.messages.length - 1], n = t.messages.length - 1;
    var teacherAnswered = t.messages.some(function (m) { return m.role === 'teacher'; });
    var st = t.status === 'awaiting' && !teacherAnswered ? '<span class="badge badge-yellow">Ожидает ответа</span>' : teacherAnswered ? '<span class="badge badge-green">' + ico('check', 'ico-sm') + 'Ответ преподавателя</span>' : '';
    return '<a class="card card-pad card-link topic' + (t.isNew ? ' is-new' : '') + '" href="' + chatBase(c) + '/discussions/' + t.id + '">' +
      avatar(t.messages[0].author, t.messages[0].role) +
      '<span class="topic-body"><span class="topic-title">' + esc(t.title) + '</span><span class="t-sm t-3">' + esc(t.messages[0].author) + ' · ' + esc(t.messages[0].date) + '</span>' +
      '<span class="topic-meta">' + st + '<span class="t-sm t-3">' + (n ? plural(n, 'ответ', 'ответа', 'ответов') + ' · последний ' + esc(last.date) : 'Ответов пока нет') + '</span></span></span>' +
      ico('right') + '</a>';
  }
  function unanswered(c) { return c.topics.filter(function (t) { return t.status === 'awaiting' && t.messages[0].role === 'student' && !t.messages.some(function (m) { return m.role === 'teacher'; }); }); }
  function topicList(c, q) {
    var only = q && q.f === 'open', open = unanswered(c);
    var btn = c.readonly ? '' : '<a class="btn btn-' + (isT() ? 'secondary' : 'primary') + '" href="' + chatBase(c) + '/discussions/new">' + ico('plus') + (isT() ? 'Новая тема' : 'Задать вопрос') + '</a>';
    var sorted = (only ? open : c.topics).slice().sort(function (a, b) { return (open.indexOf(b) >= 0) - (open.indexOf(a) >= 0); });
    var chips = isT() && !c.readonly ? '<div class="chips" style="margin-bottom:12px"><a class="chip" aria-pressed="' + !only + '" href="' + chatBase(c) + '/discussions">Все <span class="t-3">' + c.topics.length + '</span></a><a class="chip" aria-pressed="' + only + '" href="' + chatBase(c) + '/discussions?f=open">Без ответа <span class="t-3">' + open.length + '</span></a></div>' : '';
    if (only && !open.length) return '<div class="section-bar"><h2 class="h4">Обсуждения</h2>' + btn + '</div>' + chips + empty('checkCircle', 'Все вопросы отвечены', 'Новые вопросы студентов появятся здесь с пометкой «Ожидает ответа».');
    return '<div class="section-bar"><h2 class="h4">Обсуждения <span class="t-3" style="font-weight:400">' + c.topics.length + '</span></h2>' + btn + '</div>' + chips +
      (sorted.length ? '<div class="stack">' + sorted.map(function (t) { return topicRow(c, t); }).join('') + '</div>'
        : empty('discuss', 'Обсуждений пока нет', c.readonly ? 'В этом чате не было обсуждений.' : 'Задайте первый вопрос — преподаватель ответит в этой же теме.', btn));
  }
  function topicForm(c, q) {
    var about = q.about || '';
    var title = about ? about.replace(/^Материалы к /, '').replace(/^Срок сдачи /, '') : '';
    if (title) title = title[0].toUpperCase() + title.slice(1);
    return '<a class="back" href="' + chatBase(c) + '/discussions">' + ico('back', 'ico-sm') + 'Обсуждения</a>' +
      '<form class="form card card-pad" data-form="topic" data-chat="' + c.id + '" novalidate><h2 class="h3">' + (isT() ? 'Новая тема' : 'Задать вопрос') + '</h2>' +
      '<p class="t-2">' + esc(c.subject) + ' · ' + esc(c.streamFull) + '</p>' +
      '<div class="field"><label class="field-label" for="tp-t">Тема</label><input class="input" id="tp-t" name="title" maxlength="80" value="' + esc(title) + '" placeholder="' + (isT() ? 'Например, «Вопросы к следующей лекции»' : 'Например, «Лабораторная №2: сценарии»') + '"' + (title ? '' : ' data-autofocus') + '><span class="field-hint">Короткая тема помогает однокурсникам найти ответ поиском.</span></div>' +
      '<div class="field"><label class="field-label" for="tp-b">' + (isT() ? 'Сообщение' : 'Вопрос') + '</label><textarea class="textarea" id="tp-b" name="body" placeholder="' + (isT() ? 'О чём хотите поговорить' : 'Опишите, что именно непонятно') + '"' + (title ? ' data-autofocus' : '') + '></textarea></div>' +
      '<div class="alert alert-info">' + ico('info') + '<div>' + (isT() ? 'Тему увидят все ' + plural(c.members, 'участник', 'участника', 'участников') + ' чата.' : 'Вопрос увидят студенты и преподаватель этого чата. Ответ придёт уведомлением.') + '</div></div>' +
      '<div class="form-actions"><button class="btn btn-primary">' + (isT() ? 'Опубликовать тему' : 'Опубликовать вопрос') + '</button><a class="btn btn-ghost" href="' + chatBase(c) + '/discussions">Отмена</a></div></form>';
  }
  function message(m, extra) {
    var mine = m.author === W().me.name;
    return '<div class="msg' + (m.role === 'teacher' ? ' is-teacher' : '') + (m.fresh ? ' is-fresh' : '') + '" id="' + m.id + '">' + avatar(m.author, m.role) +
      '<div class="msg-main"><div class="msg-meta"><b>' + esc(mine ? m.author + ' (вы)' : m.author) + '</b><span>' + (m.role === 'teacher' ? 'Преподаватель' : 'Студент') + ' · ' + esc(m.date) + '</span></div>' +
      '<div class="msg-body">' + nl(m.text) + '</div>' + (extra || '') + '</div></div>';
  }
  function topicView(c, id) {
    var t = c.topics.find(function (x) { return x.id === id; });
    if (!t) return empty('discuss', 'Тема не найдена', 'Возможно, её удалили.', '<a class="btn btn-outline" href="' + chatBase(c) + '/discussions">Ко всем обсуждениям</a>');
    if (t.isNew) { t.isNew = false; c.unread = Math.max(0, c.unread - 1); setTimeout(function () { renderShell(parse().seg); }, 0); }
    var answered = t.messages.some(function (m) { return m.role === 'teacher'; });
    var awaitingForTeacher = isT() && !answered;
    var mineQ = !isT() && t.messages[0].author === W().me.name && !answered;
    var out = '<a class="back" href="' + chatBase(c) + '/discussions">' + ico('back', 'ico-sm') + 'Все обсуждения</a>' +
      '<div class="card thread"><div class="thread-head"><h2 class="h3">' + esc(t.title) + '</h2><p class="t-sm t-3">' + plural(t.messages.length, 'сообщение', 'сообщения', 'сообщений') + ' · ' + esc(c.subject) + '</p></div>' +
      (t.justCreated ? '<div class="alert alert-success" style="margin:0 24px 8px">' + ico('checkCircle') + '<div><b>Вопрос опубликован.</b> Когда преподаватель ответит, мы пришлём уведомление, а ответ появится в этой теме.</div></div>' : '') +
      '<div class="thread-msgs">' + t.messages.map(function (m, i) { return message(m); }).join('') +
      (mineQ ? '<div class="waiting">' + ico('clock', 'ico-sm') + 'Ждём ответа преподавателя</div>' : '') +
      '</div>' +
      (c.readonly ? '' : '<form class="composer" data-form="reply" data-chat="' + c.id + '" data-topic="' + t.id + '"><label class="sr-only" for="rp">' + (awaitingForTeacher ? 'Ответ студенту' : 'Ответить в теме') + '</label>' +
      (awaitingForTeacher ? '<span class="badge badge-yellow" style="align-self:flex-start">Студент ждёт ответа</span>' : '') +
      '<div class="composer-row"><textarea class="textarea" id="rp" name="text" rows="1" placeholder="' + (awaitingForTeacher ? 'Ответ студенту: ' + esc(t.messages[0].author) : 'Ответить в теме') + '"></textarea><button class="btn btn-primary" aria-label="Отправить">' + ico('send') + '<span class="hide-sm">' + (awaitingForTeacher ? 'Опубликовать ответ' : 'Отправить') + '</span></button></div></form>') + '</div>';
    t.justCreated = false;
    t.messages.forEach(function (m) { m.fresh = false; });
    return out;
  }

  /* ---------- Материалы ---------- */
  function matRow(c, m) {
    var dlm = m.deadline && W().deadlines.find(function (d) { return d.id === m.deadline; });
    return '<a class="card card-pad card-link mat' + (m.fresh ? ' is-fresh' : '') + '" href="' + chatBase(c) + '/materials/' + m.id + '">' + fileIcon(m) +
      '<span class="mat-body"><span class="mat-name">' + esc(m.name) + '</span><span class="t-sm t-3">' + esc(m.author.name === W().me.name ? 'Вы' : m.author.name) + ' · ' + esc(m.date.replace(/ 2026,.*/, '')) + ' · ' + typeLabel(m) + ' · ' + esc(m.size) + '</span>' +
      (m.desc ? '<span class="t-2 mat-desc">' + esc(m.desc) + '</span>' : '') + (dlm ? '<span class="badge ' + (dlm.day - 8 <= 3 ? 'badge-pink' : 'badge-gray') + '" style="margin-top:6px;align-self:flex-start">' + ico('clock', 'ico-sm') + 'Сдать до ' + dlm.day + ' ноября, ' + dlm.time + '</span>' : '') + '</span>' + ico('right') + '</a>';
  }
  function matList(c, q) {
    var type = q.type || 'all', f = (q.f || '').toLowerCase();
    var list = c.materials.filter(function (m) { return (type === 'all' || m.type === type) && (!f || (m.name + ' ' + m.desc).toLowerCase().indexOf(f) >= 0); });
    var chip = function (k, l) { var n = k === 'all' ? c.materials.length : c.materials.filter(function (m) { return m.type === k; }).length; if (!n && k !== 'all') return ''; return '<a class="chip" aria-pressed="' + (type === k) + '" href="' + chatBase(c) + '/materials?type=' + k + (f ? '&f=' + encodeURIComponent(q.f) : '') + '">' + l + ' <span class="t-3">' + n + '</span></a>'; };
    var out = '<div class="section-bar"><h2 class="h4">Материалы</h2>' + (isT() && !c.readonly ? '<a class="btn btn-secondary" href="#/c/' + c.id + '/materials/new">' + ico('plus') + 'Добавить материал</a>' : '') + '</div>' +
      '<div class="filters"><div class="chips">' + chip('all', 'Все') + chip('pdf', 'PDF') + chip('video', 'Видео') + chip('link', 'Ссылки') + '</div>' +
      '<form class="input-wrap mat-filter" data-form="mat-filter" data-base="' + chatBase(c) + '" data-type="' + type + '" role="search">' + ico('search') + '<input class="input" name="f" value="' + esc(q.f || '') + '" placeholder="Найти материал" aria-label="Найти материал"></form></div>';
    out += list.length ? '<div class="stack">' + list.map(function (m) { return matRow(c, m); }).join('') + '</div>'
      : c.materials.length ? empty('search', 'Ничего не нашлось', 'Попробуйте другое название или выберите «Все».', '<a class="btn btn-outline" href="' + chatBase(c) + '/materials">Сбросить фильтры</a>')
        : empty('file', 'Материалов пока нет', isT() ? 'Добавьте файл или ссылку — студенты получат уведомление.' : 'Здесь появятся задания, конспекты и записи занятий.', isT() ? '<a class="btn btn-primary" href="#/c/' + c.id + '/materials/new">Добавить материал</a>' : '');
    c.materials.forEach(function (m) { m.fresh = false; });
    return out;
  }
  function matView(c, id) {
    var m = c.materials.find(function (x) { return x.id === id; });
    if (!m) return empty('file', 'Материал не найден', 'Возможно, его удалили или перенесли.', '<a class="btn btn-outline" href="' + chatBase(c) + '/materials">Ко всем материалам</a>');
    if (c.readonly && /SQL/.test(m.name)) track('archive');
    var prev;
    if (m.type === 'video') prev = '<div class="video" role="img" aria-label="Видеоплеер"><button class="video-play" data-act="play" aria-label="Воспроизвести">' + ico('play') + '</button><div class="video-bar"><span>00:00</span><div class="video-track"><i></i></div><span>' + esc(m.duration || '') + '</span></div></div>';
    else if (m.type === 'link') prev = '<div class="linkprev">' + ico('external') + '<b class="t-lg">' + esc(m.name) + '</b><span class="t-3">' + esc(m.size) + '</span><a class="btn btn-primary" href="' + esc(m.url) + '" target="_blank" rel="noopener">Открыть на сайте</a></div>';
    else prev = '<div class="pdf"><div class="pdf-page"><p class="t-sm" style="color:var(--c-pink);font-weight:700">' + esc(m.preview ? m.preview.kicker : '') + '</p><h3 class="h2" style="margin:6px 0 20px">' + esc(m.preview ? m.preview.h : m.name) + '</h3><ol>' + (m.preview ? m.preview.lines : ['Предпросмотр недоступен']).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol><div class="pdf-lines"><i></i><i></i><i style="width:72%"></i><i></i><i style="width:56%"></i></div></div><p class="t-sm t-3" style="text-align:center;margin-top:8px">Страница 1 из 4</p></div>';
    var ann = m.ann && c.announcements.find(function (a) { return a.id === m.ann; });
    var dl = m.deadline && W().deadlines.find(function (d) { return d.id === m.deadline; });
    var dlBox = dl ? '<div class="alert ' + (dl.day - 8 <= 3 ? 'alert-warning' : 'alert-info') + ' mat-deadline">' + ico('clock') + '<div><b>Сдать до ' + dl.day + ' ноября 2026, ' + dl.time + '</b> · осталось ' + plural(dl.day - 8, 'день', 'дня', 'дней') +
      (dl.changed ? '<span class="t-sm" style="display:block">Срок изменён: ранее ' + esc(dl.changed.from) + ', перенёс ' + esc(dl.changed.by) + ' ' + esc(dl.changed.on) + '.</span>' : '') +
      '<a class="link-action" href="#/calendar/' + dl.id + '" style="margin-top:4px">' + ico('calendar', 'ico-sm') + 'Подробнее о сроке</a></div></div>' : '';
    return '<a class="back" href="' + chatBase(c) + '/materials">' + ico('back', 'ico-sm') + 'Все материалы</a>' +
      '<div class="two-col mat-view"><div><h2 class="h3" style="margin-bottom:12px;word-break:break-word">' + esc(m.name) + '</h2>' + dlBox + prev + '</div>' +
      '<aside class="side-card card card-pad"><h2 class="h4">О материале</h2><dl class="facts"><dt>Автор</dt><dd>' + esc(m.author.name) + '</dd><dt>Опубликован</dt><dd>' + esc(m.date) + '</dd><dt>Тип и размер</dt><dd>' + typeLabel(m) + ' · ' + esc(m.size) + '</dd>' + (dl ? '<dt>Срок сдачи</dt><dd><a href="#/calendar/' + dl.id + '">' + dl.day + ' ноября 2026, ' + dl.time + '</a>' + (dl.changed ? ' <span class="badge badge-orange">изменён</span>' : '') + '</dd>' : '') + (m.desc ? '<dt>Описание</dt><dd>' + esc(m.desc) + '</dd>' : '') + '</dl>' +
      '<div class="side-actions">' + (m.type !== 'link' ? '<button class="btn btn-primary" data-act="download" data-name="' + esc(m.name) + '">' + ico('download') + 'Скачать</button>' : '') +
      (ann ? '<a class="btn btn-outline" href="' + chatBase(c) + '/announcements/' + ann.id + '">' + ico('megaphone') + 'Исходное сообщение</a>' : '') +
      (!c.readonly && !isT() ? '<a class="btn btn-ghost" href="' + chatBase(c) + '/discussions/new?about=' + encodeURIComponent(m.name.replace(/\.\w+$/, '')) + '">' + ico('discuss') + 'Задать вопрос по материалу</a>' : '') + '</div></aside></div>';
  }
  function matForm(c) {
    return '<a class="back" href="#/c/' + c.id + '/materials">' + ico('back', 'ico-sm') + 'Материалы</a>' +
      '<form class="form card card-pad" data-form="mat" data-chat="' + c.id + '" novalidate><h2 class="h3">Добавить материал</h2><p class="t-2">' + esc(c.subject) + ' · ' + esc(c.streamFull) + '</p>' +
      '<div class="field"><span class="field-label">Файл</span><label class="dropzone" for="mf">' + ico('clip') + '<span id="mf-label"><b style="color:var(--c-blue)">Выберите файл</b> или перетащите сюда<span class="t-sm t-3" style="display:block">PDF, DOCX, MP4 · до 200 МБ</span></span></label><input type="file" id="mf" name="file" class="sr-only">' +
      '<span class="field-hint">Нет файла под рукой? <button type="button" class="link-action t-sm" data-act="pick-demo">Использовать файл из примера: «ЛР №4 — первый прототип.pdf»</button></span></div>' +
      '<div class="field"><label class="field-label" for="mt">Название</label><input class="input" id="mt" name="title" placeholder="Например, «ЛР №4 — первый прототип»"><span class="field-hint">Подставится из имени файла — можно изменить.</span></div>' +
      '<div class="field"><span class="field-label">Срок сдачи <span class="t-3" style="font-weight:400">— если это задание</span></span><div class="ev-grid"><div class="field"><label class="sr-only" for="dl-d">Дата сдачи</label><input class="input" type="date" id="dl-d" name="dldate" min="2026-11-08" max="2026-11-30"></div><div class="field ev-time"><label class="sr-only" for="dl-t">Время сдачи</label><input class="input" type="time" id="dl-t" name="dltime" value="23:59"></div></div><span class="field-hint">Срок появится на странице задания, в календаре и на карточке предмета у студентов.</span></div>' +
      '<div class="field"><label class="field-label" for="md">Сообщение к материалу</label><textarea class="textarea" id="md" name="desc" placeholder="Что сделать с материалом и к какому сроку"></textarea><span class="field-hint">Сообщение с вложением появится в объявлениях — по нему студенты найдут источник файла.</span></div>' +
      '<div class="form-actions"><button class="btn btn-primary">Опубликовать материал</button><a class="btn btn-ghost" href="#/c/' + c.id + '/materials">Отмена</a></div></form>';
  }

  /* ---------- Участники ---------- */
  function members(c, q) {
    var f = (q.f || '').toLowerCase();
    var list = (c.memberList || []).filter(function (n) { return !f || n.toLowerCase().indexOf(f) >= 0; });
    return '<div class="section-bar"><h2 class="h4">Участники <span class="t-3" style="font-weight:400">' + c.members + '</span></h2>' +
      '<form class="input-wrap mat-filter" data-form="mem-filter" data-base="' + chatBase(c) + '" role="search">' + ico('search') + '<input class="input" name="f" value="' + esc(q.f || '') + '" placeholder="Найти участника" aria-label="Найти участника"></form></div>' +
      '<h3 class="t-sm t-3 t-strong" style="margin:8px 0">Преподаватель</h3><div class="card card-pad person">' + avatar(c.teacher.name, 'teacher', 'avatar-lg') + '<span><b>' + esc(c.teacher.name) + '</b><span class="t-sm t-3" style="display:block">' + esc(c.subject) + '</span></span></div>' +
      '<h3 class="t-sm t-3 t-strong" style="margin:24px 0 8px">Студенты · ' + list.length + '</h3>' +
      (list.length ? '<div class="people">' + list.map(function (n) { return '<div class="person">' + avatar(n, 'student') + '<span>' + esc(n) + (n === W().me.name ? ' <span class="t-3">(вы)</span>' : '') + '</span></div>'; }).join('') + '</div>' : '<p class="t-2">Никого не нашли по запросу «' + esc(q.f) + '».</p>');
  }

  /* ---------- Чат ---------- */
  function liveChat(c) {
    return '<div class="card thread live"><div class="thread-msgs">' +
      '<div class="day-sep"><span>' + esc(c.chatDay || '8 ноября') + '</span></div>' +
      (c.chat.length ? c.chat.map(function (m) { return message(m); }).join('') : '<p class="t-2" style="text-align:center;padding:24px">Сообщений пока нет. Напишите первым.</p>') +
      '<span class="stream-end"></span></div>' +
      (c.readonly ? '' : '<form class="composer" data-form="chat" data-chat="' + c.id + '"><label class="sr-only" for="cm">Сообщение</label><div class="composer-row"><textarea class="textarea" id="cm" name="text" rows="1" placeholder="Сообщение для ' + plural(c.members, 'участника', 'участников', 'участников') + ' · Enter — отправить" data-autofocus></textarea><button class="btn btn-primary" aria-label="Отправить">' + ico('send') + '<span class="hide-sm">Отправить</span></button></div></form>') + '</div>';
  }

  /* ---------- Поиск ---------- */
  function tokens(q) { return q.toLowerCase().replace(/№/g, ' ').split(/\s+/).filter(Boolean).map(function (t) { return t.length > 5 ? t.slice(0, t.length - 2) : t; }); }
  function hits(text, tk) { var s = text.toLowerCase().replace(/№/g, ' '); return tk.every(function (t) { return s.indexOf(t) >= 0; }); }
  function hl(text, tk) {
    var out = esc(text);
    tk.forEach(function (t) { var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[а-яёa-z]*)', 'gi'); out = out.replace(re, '<mark>$1</mark>'); });
    return out;
  }
  function subjectChats(c) { var w = W(); return w.order.concat(w.lectures).map(function (id) { return w.chats[id]; }).filter(function (x) { return x.subject === c.subject; }); }
  function allChats() { var w = W(); return w.order.concat(w.lectures).map(function (id) { return w.chats[id]; }); }
  function collect(list, tk) {
    var files = [], msgs = [];
    list.forEach(function (c) {
      var src = list.length > 1 ? (c.subject === list[0].subject && list.every(function (x) { return x.subject === c.subject; }) ? c.streamLabel : c.subject + ' · ' + c.streamLabel) : '';
      c.materials.forEach(function (m) { if (hits(m.name + ' ' + m.desc, tk)) files.push({ c: c, m: m, src: src }); });
      c.announcements.forEach(function (a) { if (hits(a.title + ' ' + a.body, tk)) msgs.push({ href: chatBase(c) + '/announcements/' + a.id, where: 'Объявление', title: a.title, text: a.body, author: a.author.name, date: a.date, src: src }); });
      c.topics.forEach(function (t) { t.messages.forEach(function (m) { if (hits(t.title + ' ' + m.text, tk)) msgs.push({ href: chatBase(c) + '/discussions/' + t.id, where: 'Обсуждение', title: t.title, text: m.text, author: m.author, date: m.date, src: src }); }); });
      c.chat.forEach(function (m) { if (hits(m.text, tk)) msgs.push({ href: chatBase(c) + '/chat', where: 'Чат', title: '', text: m.text, author: m.author, date: m.date, src: src }); });
    });
    return { files: files, msgs: msgs };
  }
  function resultsHtml(query, kind, base, res, tk, emptyAction) {
    var files = res.files, msgs = res.msgs;
    var chip = function (k, l, n) { return '<a class="chip" aria-pressed="' + (kind === k) + '" href="' + base + '&k=' + k + '">' + l + ' <span class="t-3">' + n + '</span></a>'; };
    var out = '<div class="chips" style="margin:16px 0">' + chip('all', 'Всё', files.length + msgs.length) + chip('files', 'Файлы', files.length) + chip('msgs', 'Сообщения', msgs.length) + '</div>';
    if (!files.length && !msgs.length) return out + empty('search', 'Ничего не нашлось', 'По запросу «' + esc(query) + '» нет сообщений и файлов. Попробуйте другое слово или номер работы.', emptyAction || '');
    if (kind !== 'msgs' && files.length) out += '<h3 class="t-sm t-3 t-strong" style="margin:8px 0">Файлы</h3><div class="stack">' + files.map(function (f) {
      var c = f.c, m = f.m;
      return '<div class="card card-pad res">' + fileIcon(m) + '<span class="mat-body"><a class="mat-name" href="' + chatBase(c) + '/materials/' + m.id + '">' + hl(m.name, tk) + '</a><span class="t-sm t-3">' + (f.src ? esc(f.src) + ' · ' : '') + esc(m.author.name) + ' · ' + esc(m.date) + ' · ' + esc(m.size) + '</span>' +
        '<span class="res-actions"><a class="link-action" href="' + chatBase(c) + '/materials/' + m.id + '">Открыть файл</a>' + (m.ann ? '<a class="link-action" href="' + chatBase(c) + '/announcements/' + m.ann + '">Перейти к сообщению</a>' : '') + '</span></span></div>';
    }).join('') + '</div>';
    if (kind !== 'files' && msgs.length) out += '<h3 class="t-sm t-3 t-strong" style="margin:20px 0 8px">Сообщения</h3><div class="stack">' + msgs.map(function (r) {
      return '<a class="card card-pad card-link res" href="' + r.href + '"><span class="filetype filetype-msg">' + ico(r.where === 'Объявление' ? 'megaphone' : r.where === 'Чат' ? 'chat' : 'discuss') + '</span><span class="mat-body"><span class="t-sm t-3">' + (r.src ? '<b>' + esc(r.src) + '</b> · ' : '') + r.where + (r.title ? ' · ' + esc(r.title) : '') + '</span><span>' + hl(r.text.replace(/\n/g, ' '), tk) + '</span><span class="t-sm t-3">' + esc(r.author) + ' · ' + esc(r.date) + '</span></span>' + ico('right') + '</a>';
    }).join('') + '</div>';
    return out;
  }
  function scopeChips(c, query, scope) {
    var qq = encodeURIComponent(query);
    return '<div class="chips" role="group" aria-label="Где искать" style="margin-top:12px"><span class="t-sm t-3" style="align-self:center">Где искать:</span>' +
      '<a class="chip" aria-pressed="' + (scope === 'subject') + '" href="' + chatBase(c) + '/search?q=' + qq + '">' + esc(c.subject) + (subjectChats(c).length > 1 ? ' · практика и лекции' : '') + '</a>' +
      '<a class="chip" aria-pressed="false" href="#/search?q=' + qq + '">Все предметы</a></div>';
  }
  function search(c, q) {
    var query = q.q || '', kind = q.k || 'all', tk = tokens(query);
    var out = '<div class="section-bar"><h2 class="h4">Результаты поиска</h2></div>' +
      '<form class="searchbar" data-form="chat-search" data-chat="' + c.id + '" role="search" style="max-width:640px"><div class="input-wrap">' + ico('search') + '<input class="input" name="q" value="' + esc(query) + '" aria-label="Запрос" data-autofocus></div><button class="btn btn-primary">Найти</button></form>' +
      scopeChips(c, query, 'subject');
    if (!tk.length) return out + empty('search', 'Введите запрос', 'Ищем по объявлениям, обсуждениям, чату и файлам предмета — в практике и в лекционном потоке.');
    return out + resultsHtml(query, kind, chatBase(c) + '/search?q=' + encodeURIComponent(query), collect(subjectChats(c), tk), tk,
      '<a class="btn btn-primary" href="#/search?q=' + encodeURIComponent(query) + '">Искать во всех предметах</a>');
  }
  function pageSearch(q) {
    setTitle('Поиск');
    var query = q.q || '', kind = q.k || 'all', tk = tokens(query);
    var out = '<div class="page"><nav class="crumbs t-sm" aria-label="Навигационная цепочка"><a href="#/chats">Учебные чаты</a>' + ico('right', 'ico-sm') + '<span>Поиск</span></nav>' +
      '<h1 class="h1" style="margin:8px 0 16px">Поиск по всем предметам</h1>' +
      '<form class="searchbar" data-form="global-search" role="search" style="max-width:640px"><div class="input-wrap">' + ico('search') + '<input class="input" name="q" value="' + esc(query) + '" aria-label="Запрос" placeholder="Слово из сообщения, название файла или номер работы" data-autofocus></div><button class="btn btn-primary">Найти</button></form>';
    if (!tk.length) return out + empty('search', 'Введите запрос', 'Ищем по объявлениям, обсуждениям, чатам и файлам всех предметов семестра.') + '</div>';
    return out + resultsHtml(query, kind, '#/search?q=' + encodeURIComponent(query), collect(allChats(), tk), tk) + '</div>';
  }

  /* ---------- Календарь ---------- */
  function deadlineRow(d) {
    var c = chatById(d.chat), left = d.day - 8;
    return '<a class="card card-pad card-link dl" href="#/calendar/' + d.id + '"><div class="datebox' + (left <= 3 ? ' is-urgent' : '') + '"><b>' + d.day + '</b><span>НОЯ</span></div>' +
      '<span class="mat-body"><span class="mat-name">' + esc(d.title) + '</span><span class="t-sm t-3">' + esc(c.subject) + ' · ' + esc(c.streamLabel) + ' · до ' + d.time + '</span>' +
      '<span class="topic-meta">' + (left <= 3 ? '<span class="badge badge-pink">' + (left === 0 ? 'Сегодня' : 'Через ' + plural(left, 'день', 'дня', 'дней')) + '</span>' : '<span class="badge badge-gray">Через ' + plural(left, 'день', 'дня', 'дней') + '</span>') + (d.changed ? '<span class="badge badge-orange">' + ico('refresh', 'ico-sm') + 'Срок изменён</span>' : '') + '</span></span>' + ico('right') + '</a>';
  }
  /* Расписание: регулярные занятия из чатов + разовые события + сроки сдачи */
  var GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var DOW = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  var TODAY = new Date(2026, 10, 8), SEM_START = new Date(2026, 8, 1), SEM_END = new Date(2026, 11, 27);
  var KIND = { 'class': ['Занятие', 'badge-gray'], consult: ['Консультация', 'badge-green'], moved: ['Перенос', 'badge-orange'], cancel: ['Отменено', 'badge-gray'], deadline: ['Срок сдачи', 'badge-pink'] };
  function fmtDate(d) { return DOW[d.getDay()] + ', ' + d.getDate() + ' ' + GEN[d.getMonth()]; }
  function isoDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fromIso(s) { var p = (s || '').split('-'); var d = p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; return d && !isNaN(d) ? d : new Date(TODAY); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function dayItems(date, chatId) {
    var w = W(), m = date.getMonth(), day = date.getDate(), out = [];
    var evs = (w.events || []).filter(function (e) { return e.m === m && e.day === day && chatById(e.chat); });
    if (date >= SEM_START && date <= SEM_END) w.order.concat(w.lectures).forEach(function (id) {
      var c = w.chats[id], s = c.schedule;
      if (!s || s.dow !== date.getDay()) return;
      if (evs.some(function (e) { return e.chat === id && (e.kind === 'moved' || e.kind === 'cancel'); })) return;
      out.push({ kind: 'class', time: s.time, end: s.end, title: s.title, chat: id, room: c.room, href: '#/c/' + id });
    });
    evs.forEach(function (e) { out.push({ kind: e.kind, time: e.time, end: e.end, title: e.title, chat: e.chat, room: e.room, from: e.from, href: '#/c/' + e.chat + '/announcements/' + e.ann }); });
    if (m === 10) w.deadlines.filter(function (d) { return d.day === day; }).forEach(function (d) { out.push({ kind: 'deadline', time: d.time, title: d.title, chat: d.chat, changed: d.changed, href: '#/calendar/' + d.id }); });
    if (chatId) out = out.filter(function (x) { return x.chat === chatId; });
    return out.sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; });
  }
  /* Ближайшее занятие чата — для шапки предмета */
  function nextClass(c) {
    for (var i = 0; i < 21; i++) {
      var d = addDays(TODAY, i), it = dayItems(d, c.id).filter(function (x) { return x.kind === 'class' || x.kind === 'moved' || x.kind === 'consult'; })[0];
      if (it) return { date: d, item: it };
    }
    return null;
  }
  /* Событие календаря, связанное с объявлением */
  function eventForAnn(c, a) { return (W().events || []).find(function (e) { return e.chat === c.id && e.ann === a.id && e.kind !== 'cancel'; }); }
  var FILTERS = [['all', 'Всё'], ['class', 'Занятия'], ['event', 'Консультации и переносы'], ['deadline', 'Сроки сдачи']];
  function passFilter(x, t) { return t === 'all' || (t === 'class' ? x.kind === 'class' : t === 'deadline' ? x.kind === 'deadline' : x.kind !== 'class' && x.kind !== 'deadline'); }
  function calUrl(q, patch) {
    var o = Object.assign({}, q, patch), parts = [];
    Object.keys(o).forEach(function (k) { if (o[k] != null && o[k] !== '' && !(k === 't' && o[k] === 'all')) parts.push(k + '=' + encodeURIComponent(o[k])); });
    return '#/calendar' + (parts.length ? '?' + parts.join('&') : '');
  }
  function agendaRow(x) {
    var c = chatById(x.chat), k = KIND[x.kind], urgent = x.kind === 'deadline' && x.href && W().deadlines.some(function (d) { return '#/calendar/' + d.id === x.href && d.day - 8 <= 3; });
    var label = x.kind === 'class' ? (c.kind === 'lecture' ? 'Лекция' : 'Практика') : k[0];
    return '<a class="card card-pad card-link ag ag-' + x.kind + '" href="' + x.href + '"><div class="ag-time"><b>' + (x.kind === 'deadline' ? 'до ' + x.time : x.time) + '</b>' + (x.end ? '<span>' + x.end + '</span>' : '') + '</div>' +
      '<span class="ag-bar" style="background:' + c.color + '"></span>' +
      '<span class="mat-body"><span class="mat-name">' + esc(x.kind === 'class' ? c.subject : x.title) + '</span>' +
      '<span class="t-sm t-3">' + esc(x.kind === 'class' ? c.streamLabel : c.subject + ' · ' + c.streamLabel) + (x.room ? ' · ауд. ' + esc(x.room) : '') + '</span>' +
      '<span class="topic-meta"><span class="badge ' + (urgent ? 'badge-pink' : x.kind === 'deadline' ? 'badge-blue' : k[1]) + '">' + label + '</span>' +
      (x.from ? '<span class="t-sm t-3">вместо ' + esc(x.from) + '</span>' : '') +
      (x.changed ? '<span class="badge badge-orange">' + ico('refresh', 'ico-sm') + 'Срок изменён</span>' : '') + '</span></span>' + ico('right') + '</a>';
  }
  function pageCalendar(q) {
    setTitle('Календарь');
    var mode = q.v === 'month' ? 'month' : 'list', t = q.t || 'all';
    var seg = '<div class="segmented" role="group" aria-label="Вид"><a href="' + calUrl({ t: q.t }, {}) + '" role="button" aria-pressed="' + (mode === 'list') + '">Неделя</a><a href="' + calUrl({ t: q.t }, { v: 'month' }) + '" role="button" aria-pressed="' + (mode === 'month') + '">Месяц</a></div>';
    var out = '<div class="page"><div class="page-head"><div><h1 class="h1">Календарь</h1><p class="t-2" style="margin-top:4px">Занятия, консультации, переносы и сроки сдачи по всем вашим дисциплинам</p></div>' + seg + '</div>' +
      '<div class="chips" style="margin-top:16px">' + FILTERS.map(function (f) { return '<a class="chip" aria-pressed="' + (t === f[0]) + '" href="' + calUrl(q, { t: f[0] }) + '">' + f[1] + '</a>'; }).join('') + '</div>';
    if (mode === 'list') {
      var start = fromIso(q.from), prev = addDays(start, -7), next = addDays(start, 7), end = addDays(start, 6);
      out += '<div class="month-nav"><a class="btn btn-outline btn-sm btn-icon" href="' + calUrl(q, { from: isoDay(prev) }) + '" aria-label="Предыдущая неделя">' + ico('left', 'ico-sm') + '</a>' +
        '<b class="t-lg">' + (isoDay(start) === isoDay(TODAY) ? 'Ближайшие 7 дней · ' : '') + start.getDate() + ' ' + GEN[start.getMonth()] + ' — ' + end.getDate() + ' ' + GEN[end.getMonth()] + '</b>' +
        '<a class="btn btn-outline btn-sm btn-icon" href="' + calUrl(q, { from: isoDay(next) }) + '" aria-label="Следующая неделя">' + ico('right', 'ico-sm') + '</a>' +
        (isoDay(start) !== isoDay(TODAY) ? '<a class="btn btn-ghost btn-sm" href="' + calUrl(q, { from: null }) + '">Сегодня</a>' : '') + '</div>';
      for (var i = 0; i < 7; i++) {
        var d = addDays(start, i), items = dayItems(d).filter(function (x) { return passFilter(x, t); });
        var today = isoDay(d) === isoDay(TODAY);
        out += '<h2 class="h4 block-h day-h">' + (today ? '<span class="badge badge-blue">Сегодня</span> ' : '') + fmtDate(d).replace(/^./, function (x) { return x.toUpperCase(); }) + '</h2>' +
          (items.length ? '<div class="stack">' + items.map(agendaRow).join('') + '</div>' : '<p class="t-3 t-sm">' + (t === 'all' ? 'Занятий и сроков нет' : 'Ничего нет') + '</p>');
      }
    } else {
      var mm = q.m != null && q.m !== '' ? Math.min(11, Math.max(8, +q.m)) : 10;
      out += '<div class="month-nav">' + (mm > 8 ? '<a class="btn btn-outline btn-sm btn-icon" href="' + calUrl(q, { m: mm - 1 }) + '" aria-label="Предыдущий месяц">' + ico('left', 'ico-sm') + '</a>' : '<span class="btn btn-outline btn-sm btn-icon" aria-disabled="true" style="opacity:.4">' + ico('left', 'ico-sm') + '</span>') +
        '<b class="t-lg">' + NOM[mm] + ' 2026</b>' +
        (mm < 11 ? '<a class="btn btn-outline btn-sm btn-icon" href="' + calUrl(q, { m: mm + 1 }) + '" aria-label="Следующий месяц">' + ico('right', 'ico-sm') + '</a>' : '<span class="btn btn-outline btn-sm btn-icon" aria-disabled="true" style="opacity:.4">' + ico('right', 'ico-sm') + '</span>') +
        (mm !== 10 ? '<a class="btn btn-ghost btn-sm" href="' + calUrl(q, { m: null }) + '">Сегодня</a>' : '') + '</div>';
      var first = (new Date(2026, mm, 1).getDay() + 6) % 7, days = new Date(2026, mm + 1, 0).getDate();
      var cells = '';
      ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].forEach(function (d) { cells += '<div class="cal-dow">' + d + '</div>'; });
      for (var j = 0; j < first; j++) cells += '<div class="cal-cell is-out"></div>';
      for (var day = 1; day <= days; day++) {
        var date = new Date(2026, mm, day), all = dayItems(date).filter(function (x) { return passFilter(x, t); });
        var cls = t === 'class' ? [] : all.filter(function (x) { return x.kind === 'class'; });
        var shown = t === 'class' ? all : all.filter(function (x) { return x.kind !== 'class'; });
        cells += '<div class="cal-cell' + (isoDay(date) === isoDay(TODAY) ? ' is-today' : '') + '"><a class="cal-num" href="' + calUrl({ t: q.t }, { from: isoDay(date) }) + '" aria-label="' + fmtDate(date) + '">' + day + '</a>' +
          shown.map(function (x) {
            var c = chatById(x.chat), urgent = x.kind === 'deadline' && mm === 10 && day - 8 <= 3 && day >= 8;
            var tip = x.time + ' · ' + (x.kind === 'class' ? c.subject + ' (' + x.title.toLowerCase() + ')' : x.title + ' · ' + c.subject) + (x.room ? ' · ауд. ' + x.room : '');
            return '<a class="cal-ev is-' + x.kind + (urgent ? ' is-urgent' : '') + '" href="' + x.href + '" title="' + esc(tip) + '">' + (x.kind === 'deadline' ? '' : x.time + ' ') + esc(x.kind === 'class' ? c.subject : x.title) + '</a>';
          }).join('') +
          (cls.length ? '<a class="cal-more" href="' + calUrl({ t: q.t }, { from: isoDay(date) }) + '" title="' + esc(cls.map(function (x) { return x.time + ' ' + chatById(x.chat).subject + ', ауд. ' + x.room; }).join('\n')) + '">' + plural(cls.length, 'занятие', 'занятия', 'занятий') + '</a>' : '') + '</div>';
      }
      for (var k = (first + days) % 7; k && k < 7; k++) cells += '<div class="cal-cell is-out"></div>';
      out += '<div class="cal card">' + cells + '</div>' +
        '<p class="cal-legend t-sm t-3"><span><i class="lg lg-consult"></i>Консультация</span><span><i class="lg lg-moved"></i>Перенос</span><span><i class="lg lg-deadline"></i>Срок сдачи</span><span><i class="lg lg-class"></i>Занятия — нажмите на день, чтобы увидеть расписание</span></p>';
    }
    return out + '</div>';
  }
  function pageDeadline(id) {
    var d = W().deadlines.find(function (x) { return x.id === id; });
    if (!d) return pageNotFound();
    var c = chatById(d.chat);
    setTitle(d.title);
    var ann = d.ann && c.announcements.find(function (a) { return a.id === d.ann; });
    if (d.changed) track('deadline');
    return '<div class="page"><nav class="crumbs t-sm" aria-label="Навигационная цепочка"><a href="#/calendar">Календарь</a>' + ico('right', 'ico-sm') + '<span>' + esc(d.title) + '</span></nav>' +
      '<h1 class="h2" style="margin-top:8px">' + esc(d.title) + '</h1><p class="t-2">' + esc(c.subject) + ' · ' + esc(c.streamLabel) + '</p>' +
      '<div class="two-col" style="margin-top:24px"><div class="stack">' +
      '<div class="card card-pad dl-now"><span class="t-sm t-3">Актуальный срок сдачи</span><b class="h2">' + d.day + ' ноября 2026, ' + d.time + '</b>' +
      (d.changed ? '<div class="alert alert-warning" style="margin-top:12px">' + ico('refresh') + '<div><b>Срок изменён.</b> Ранее: ' + esc(d.changed.from) + '. Перенёс ' + esc(d.changed.by) + ' ' + esc(d.changed.on) + '.</div></div>' : '') + '</div>' +
      (ann ? '<div><h2 class="h4" style="margin:8px 0 12px">Сообщение-источник</h2>' + annCard(c, ann).replace(/<a class="link-action" href="#\/calendar[^>]*>.*?<\/a>/, '') + '</div>' : '<div class="alert alert-info">' + ico('info') + '<div>Срок указан в учебном плане дисциплины. Вопросы задавайте в обсуждениях чата.</div></div>') +
      '</div><aside class="side-card card card-pad"><h2 class="h4">Действия</h2><div class="side-actions">' +
      '<a class="btn btn-primary" href="#/calendar?from=2026-11-' + String(d.day).padStart(2, '0') + '">Показать в календаре</a>' +
      '<a class="btn btn-outline" href="#/c/' + c.id + '/announcements">Открыть объявления</a>' +
      '<a class="btn btn-outline" href="#/c/' + c.id + '/materials">Материалы предмета</a>' +
      (isT() ? '' : '<a class="btn btn-ghost" href="#/c/' + c.id + '/discussions/new?about=' + encodeURIComponent(d.title) + '">Задать вопрос по сроку</a>') +
      '<a class="btn btn-ghost" href="#/calendar">Назад в календарь</a></div></aside></div></div>';
  }

  /* ---------- Архив ---------- */
  function msgCount(c) { return c.announcements.length + c.chat.length + c.topics.reduce(function (s, t) { return s + t.messages.length; }, 0); }
  function pageArchive() {
    setTitle('Архив');
    var w = W();
    return '<div class="page"><div class="page-head"><div><h1 class="h1">Архив</h1><p class="t-2" style="margin-top:4px">Чаты, сообщения и материалы прошлых семестров — только для чтения</p></div></div>' +
      '<h2 class="h4 block-h">Весна 2026 <span class="badge badge-gray" style="vertical-align:middle">Завершён</span></h2><div class="subj-grid">' +
      w.archive.map(function (id) {
        var c = w.chats[id];
        var n = msgCount(c);
        return '<a class="card card-link subj" href="#/archive/' + c.id + '"><span class="subj-ava" style="background:var(--c-surface-2);color:var(--c-text-2)">' + esc(c.abbr) + '</span><span class="subj-body"><span class="subj-name">' + esc(c.subject) + ' · ' + esc(c.stream) + '</span><span class="t-sm t-3">' + esc(c.teacher.name) + ' · ' + plural(n, 'сообщение', 'сообщения', 'сообщений') + ' · ' + plural(c.materials.length, 'материал', 'материала', 'материалов') + '</span></span>' + ico('right') + '</a>';
      }).join('') + '</div>' +
      '<h2 class="h4 block-h">Осень 2025</h2><div class="card card-muted card-pad t-2">Чаты осеннего семестра 2025 перенесены в архив университета. Запросить их можно через «Заявки и очереди» в my.itmo.</div></div>';
  }

  /* ---------- Формы ---------- */
  function fieldError(form, name, text) {
    var inp = form.elements[name], fld = inp.closest('.field');
    fld.classList.add('is-invalid');
    var e = fld.querySelector('.field-error');
    if (!e) { e = document.createElement('span'); e.className = 'field-error'; e.id = name + '-err'; fld.appendChild(e); }
    e.innerHTML = ico('alert', 'ico-sm') + esc(text);
    inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', e.id);
    return inp;
  }
  function clearErrors(form) { form.querySelectorAll('.is-invalid').forEach(function (f) { f.classList.remove('is-invalid'); var e = f.querySelector('.field-error'); e && e.remove(); }); form.querySelectorAll('[aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); }); }

  document.addEventListener('submit', function (e) {
    var f = e.target, kind = f.dataset.form;
    if (!kind) return;
    e.preventDefault();
    var v = function (n) { return (f.elements[n] && f.elements[n].value || '').trim(); };
    var c = f.dataset.chat && chatById(f.dataset.chat);
    clearErrors(f);

    if (kind === 'catalog-filter') return go('#/chats' + (v('f') ? '?f=' + encodeURIComponent(v('f')) : ''));
    if (kind === 'global-search') return go('#/search?q=' + encodeURIComponent(v('q')));
    if (kind === 'mat-filter') return go(f.dataset.base + '/materials?type=' + f.dataset.type + (v('f') ? '&f=' + encodeURIComponent(v('f')) : ''));
    if (kind === 'mem-filter') return go(f.dataset.base + '/members' + (v('f') ? '?f=' + encodeURIComponent(v('f')) : ''));
    if (kind === 'chat-search') {
      if (!v('q')) { f.elements.q.focus(); f.elements.q.placeholder = 'Введите слово, например «лабораторная 2»'; return; }
      return go(chatBase(c) + '/search?q=' + encodeURIComponent(v('q')));
    }
    if (kind === 'topic') {
      var bad = null;
      if (!v('body')) bad = fieldError(f, 'body', isT() ? 'Напишите сообщение для темы' : 'Опишите вопрос, чтобы преподаватель смог ответить');
      if (!v('title')) bad = fieldError(f, 'title', 'Добавьте тему — по ней вопрос найдут в списке');
      if (bad) return bad.focus();
      var t = { id: nid('t'), title: v('title'), status: isT() ? 'open' : 'awaiting', justCreated: !isT(), messages: [{ id: nid('m'), author: W().me.name, role: role(), date: now(), text: v('body') }] };
      c.topics.unshift(t);
      if (isT()) { track(c.kind === 'lecture' ? 'topic' : 'x'); toast('Тема опубликована', null); }
      else {
        if (c.id === 'pui-11') track('ask');
        scheduleTeacherReply(c.id, t.id);
      }
      save(); return go(chatBase(c) + '/discussions/' + t.id);
    }
    if (kind === 'reply' || kind === 'chat') {
      var text = v('text');
      if (!text) { f.elements.text.focus(); return; }
      var msg = { id: nid('m'), author: W().me.name, role: role(), date: now(), text: text, fresh: true };
      if (kind === 'reply') {
        var tp = c.topics.find(function (x) { return x.id === f.dataset.topic; });
        var wasAwaiting = isT() && !tp.messages.some(function (m) { return m.role === 'teacher'; });
        tp.messages.push(msg);
        if (wasAwaiting) { tp.status = 'answered'; toast('Ответ опубликован — студент получит уведомление'); track('reply'); }
      } else {
        c.chat.push(msg);
        if (c.id === 'pui-l1') track('lecturechat');
      }
      save(); render();
      var ta = view.querySelector('textarea'); ta && ta.focus();
      return;
    }
    if (kind === 'ann') {
      var bad2 = null;
      if (!v('body')) bad2 = fieldError(f, 'body', 'Напишите текст — что изменилось и что сделать студентам');
      if (!v('title')) bad2 = fieldError(f, 'title', 'Добавьте заголовок, чтобы объявление нашли в списке');
      if (bad2) return bad2.focus();
      var evkind = (f.querySelector('[name=evkind]:checked') || {}).value || 'none';
      var evd = null;
      if (evkind !== 'none') {
        var dd = v('evdate') ? fromIso(v('evdate')) : null;
        if (!dd || v('evdate').split('-').length !== 3) bad2 = fieldError(f, 'evdate', 'Укажите дату события');
        else if (dd < TODAY || dd > SEM_END) bad2 = fieldError(f, 'evdate', 'Дата должна быть в текущем семестре, не раньше сегодняшнего дня');
        if (evkind !== 'cancel' && !v('evtime')) bad2 = fieldError(f, 'evtime', 'Укажите время');
        if (bad2) return bad2.focus();
        evd = { kind: evkind, date: v('evdate'), time: evkind === 'cancel' ? (c.schedule ? c.schedule.time : '') : v('evtime'), room: evkind === 'cancel' ? '' : (v('evroom') || c.room || '') };
      }
      S.draft = { chat: c.id, replaces: v('replaces'), title: v('title'), body: v('body'), evkind: evkind, evdate: v('evdate'), evtime: v('evtime'), evroom: v('evroom') };
      modal('<h2 class="h3" id="mdl-t">Опубликовать объявление?</h2><p class="t-2" style="margin-top:4px">Его получат ' + plural(c.members, 'участник', 'участника', 'участников') + ' потока ' + esc(c.stream) + '.</p>' +
        '<div class="card card-pad" style="margin-top:16px;background:var(--c-surface);border-color:transparent"><div class="t-sm t-3">' + esc(c.subject) + ' · ' + esc(c.streamFull) + '</div><b class="h4" style="display:block;margin:4px 0">' + esc(v('title')) + '</b><p class="t-2">' + nl(v('body')) + '</p></div>' +
        '<h3 class="t-sm t-strong" style="margin:16px 0 6px">Где студенты это увидят</h3><ul class="where">' +
        '<li>' + ico('megaphone', 'ico-sm') + 'Лента «Объявления» чата, с пометкой «Новое»</li><li>' + ico('bell', 'ico-sm') + 'Уведомление ' + plural(c.members, 'участнику', 'участникам', 'участникам') + '</li>' +
        (evd ? '<li>' + ico('calendar', 'ico-sm') + 'Календарь и шапка предмета: ' + esc(KIND[evd.kind][0].toLowerCase()) + ', ' + fmtDate(fromIso(evd.date)) + (evd.kind !== 'cancel' ? ', ' + esc(evd.time) + (evd.room ? ', ауд. ' + esc(evd.room) : '') : '') + '</li>' : '<li class="t-3">' + ico('calendar', 'ico-sm') + 'В календарь не попадёт — событие не выбрано</li>') + '</ul>' +
        '<div class="modal-actions"><button class="btn btn-ghost" data-close>Редактировать</button><button class="btn btn-primary" data-ok>Опубликовать для ' + plural(c.members, 'человека', 'человек', 'человек') + '</button></div>', function () {
        var a = { id: nid('a'), author: { name: W().me.name, ini: W().me.ini }, date: nowFull(), audience: c.streamFull, title: S.draft.title, body: S.draft.body, fresh: true };
        c.announcements.unshift(a);
        var repl = S.draft.replaces && c.announcements.find(function (x) { return x.id === S.draft.replaces; });
        if (repl) { repl.replacedBy = a.id; if (repl.attach) a.attach = repl.attach.slice(); if (repl.deadline) a.deadline = repl.deadline; }
        var ev = null;
        if (evd) {
          var dt = fromIso(evd.date), sch = c.schedule;
          ev = { id: nid('e'), kind: evd.kind, m: dt.getMonth(), day: dt.getDate(), time: evd.time, end: evd.kind === 'cancel' ? '' : addMinutes(evd.time, 90), room: evd.room, chat: c.id, ann: a.id,
            title: evd.kind === 'moved' ? (sch ? sch.title : 'Занятие') + ' (перенос на ' + evd.time + ')' : evd.kind === 'cancel' ? (sch ? sch.title : 'Занятие') + ' отменена' : a.title,
            from: evd.kind === 'moved' && sch ? sch.time : '' };
          W().events.push(ev);
        }
        mirrorToStudents(c.id, function (sc, sw) { var old = sc.announcements.filter(function (x) { return x.title === a.title || (repl && x.id === repl.id); }).map(function (x) { return x.id; }); sc.announcements.forEach(function (x) { if (old.indexOf(x.id) >= 0) x.replacedBy = a.id; }); if (ev) sw.events = sw.events.filter(function (x) { return !(x.chat === ev.chat && x.m === ev.m && x.day === ev.day && x.kind === ev.kind) && old.indexOf(x.ann) < 0; }); sc.announcements.unshift(Object.assign({}, a, { isNew: true, fresh: false, author: { name: a.author.name, ini: a.author.ini } })); sc.unread += 1; if (ev) sw.events.push(Object.assign({}, ev)); });
        S.draft = null;
        if (c.id === 'pui-11') track('announce');
        save(); go('#/c/' + c.id + '/announcements');
        toast('Объявление опубликовано для ' + plural(c.members, 'участника', 'участников', 'участников'));
      });
      return;
    }
    if (kind === 'mat') {
      var file = f.elements.file.files[0] || f._picked;
      var bad3 = null;
      if (!v('title')) bad3 = fieldError(f, 'title', 'Добавьте название материала');
      if (!file) { var dz = f.querySelector('.dropzone'); dz.style.borderColor = 'var(--c-red)'; bad3 = fieldError(f, 'file', 'Выберите файл для публикации'); }
      if (v('dldate')) { var dlx = fromIso(v('dldate')); if (dlx.getMonth() !== 10 || dlx.getDate() < 8) bad3 = fieldError(f, 'dldate', 'В прототипе срок можно поставить с 8 по 30 ноября'); }
      if (bad3) return bad3.focus();
      var name = v('title'), ext = (file.name.split('.').pop() || 'pdf').toLowerCase();
      if (!/\.\w{2,4}$/.test(name)) name += '.' + ext;
      var m = { id: nid('m'), type: ext === 'mp4' ? 'video' : ext === 'pdf' ? 'pdf' : 'pdf', name: name, size: fmtSize(file.size), author: { name: W().me.name }, date: nowFull(), desc: v('desc'), fresh: true,
        preview: { kicker: c.subject, h: name.replace(/\.\w+$/, ''), lines: (v('desc') || 'Описание не добавлено').split(/\n|\. /).filter(Boolean).slice(0, 4) } };
      var a2 = { id: nid('a'), author: { name: W().me.name }, date: nowFull(), title: 'Новый материал: ' + name.replace(/\.\w+$/, ''), body: v('desc') || 'Добавлен новый материал.', attach: [m.id] };
      m.ann = a2.id;
      var newDl = null;
      if (v('dldate')) {
        newDl = { id: nid('d'), day: fromIso(v('dldate')).getDate(), time: v('dltime') || '23:59', title: name.replace(/\.\w+$/, '').replace(/\s+—\s+/, ': '), chat: c.id, ann: a2.id };
        m.deadline = newDl.id; a2.deadline = newDl.id;
        W().deadlines.push(newDl); W().deadlines.sort(function (x, y) { return x.day - y.day; });
      }
      c.materials.unshift(m); c.announcements.unshift(a2);
      mirrorToStudents(c.id, function (sc, sw) { sc.materials.unshift(Object.assign({}, m, { fresh: false })); sc.announcements.unshift(Object.assign({}, a2, { isNew: true })); sc.unread += 1; if (newDl) { sw.deadlines.push(Object.assign({}, newDl)); sw.deadlines.sort(function (x, y) { return x.day - y.day; }); } });
      if (c.id === 'pui-11' && /лр\s*№?\s*4/i.test(name)) track('material');
      else if (c.id === 'pui-11') track('material');
      save(); go('#/c/' + c.id + '/materials');
      toast('Материал опубликован и доступен ' + plural(c.members, 'участнику', 'участникам', 'участникам'), '#/c/' + c.id + '/materials/' + m.id, 'Открыть');
    }
  });
  function addMinutes(t, m) { var p = (t || '0:0').split(':'), x = +p[0] * 60 + +p[1] + m; return String(Math.floor(x / 60) % 24).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); }
  /* То, что публикует преподаватель, попадает и к студентам (в прототипе это два отдельных «мира») */
  function mirrorToStudents(chatId, fn) { if (!isT()) return; var sw = S.worlds.student, sc = sw.chats[chatId]; if (sc) { sw.events = sw.events || []; fn(sc, sw); } }
  function fmtSize(b) { if (!b) return '312 КБ'; return b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(b / 1024)) + ' КБ'; }

  /* Выбор файла: имя подставляется в название */
  function pickFile(form, file) {
    document.getElementById('mf-label').innerHTML = '<b>' + esc(file.name) + '</b><span class="t-sm t-3" style="display:block">Выбран файл · ' + fmtSize(file.size) + ' · <u>заменить</u></span>';
    if (!form.elements.title.value) form.elements.title.value = file.name.replace(/\.\w+$/, '');
    clearErrors(form); form.querySelector('.dropzone').style.borderColor = '';
  }
  document.addEventListener('change', function (e) {
    if (e.target.name === 'evkind') { var box = e.target.form.querySelector('.ev-fields'); box.hidden = e.target.value === 'none'; box.querySelector('.ev-time').hidden = box.querySelector('.ev-room').hidden = e.target.value === 'cancel'; return; }
    if (e.target.id !== 'mf' || !e.target.files[0]) return;
    e.target.form._picked = null;
    pickFile(e.target.form, e.target.files[0]);
  });

  /* Имитация ответа преподавателя на вопрос студента */
  function scheduleTeacherReply(chatId, topicId) {
    setTimeout(function () {
      if (S.role !== 'student') return;
      var c = S.worlds.student.chats[chatId], t = c && c.topics.find(function (x) { return x.id === topicId; });
      if (!t || t.messages.some(function (m) { return m.role === 'teacher'; })) return;
      var reply = /кноп|интерфейс|обмен/i.test(t.messages[0].text) ? 'Описывайте обмен информацией без элементов интерфейса. Названия кнопок и расположение элементов покажете в прототипе.' : 'Хороший вопрос! Разберём подробнее на практике в четверг, а коротко — ориентируйтесь на пример в материалах к работе.';
      t.messages.push({ id: nid('m'), author: c.teacher.name, role: 'teacher', date: now(), text: reply, fresh: true });
      t.status = 'answered';
      var p = parse().seg;
      var here = p[0] === 'c' && p[1] === chatId && p[3] === topicId;
      if (!here) { t.isNew = true; c.unread += 1; }
      save();
      if (here) render(); else renderShell(p);
      toast(c.teacher.name + ' ответил на ваш вопрос', here ? null : '#/c/' + chatId + '/discussions/' + topicId, 'Открыть');
    }, 7000);
  }

  /* ---------- Клики ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]');
    var tr = e.target.closest('[data-track]');
    if (tr && isT() && tr.dataset.track === 'deadline') { /* учтётся на странице дедлайна */ }
    if (!a) return;
    var act = a.dataset.act;
    if (act === 'as-student') { S.role = 'student'; S.preview = true; save(); go(a.dataset.href); return; }
    if (act === 'back-teacher') { S.role = 'teacher'; S.preview = false; save(); render(); return; }
    if (act === 'role') {
      S.preview = false;
      S.role = isT() ? 'student' : 'teacher'; save();
      closeMenu(); go('#/chats'); render();
      toast('Вы вошли как ' + (isT() ? 'преподаватель — Андрей Балканский' : 'студент — Никита Лежнев'));
    }
    if (act === 'reset') {
      closeMenu();
      modal('<h2 class="h3" id="mdl-t">Сбросить прототип?</h2><p class="t-2" style="margin-top:8px">Созданные вопросы, объявления и материалы удалятся, данные вернутся к исходным. Это нужно перед каждым новым респондентом.</p><div class="modal-actions"><button class="btn btn-ghost" data-close>Отмена</button><button class="btn btn-danger" data-ok>Сбросить данные</button></div>', function () {
        var r = S.role; S = fresh(); S.role = r; save(); go('#/chats'); render(); toast('Данные прототипа сброшены');
      });
    }
    if (act === 'menu') { var m = document.getElementById('usermenu'); var open = m.hidden; m.hidden = !open; a.setAttribute('aria-expanded', open); if (open) m.querySelector('button').focus(); }
    if (act === 'drawer') document.body.classList.toggle('drawer-open');
    if (act === 'pick-demo') { var fm = a.closest('form'); fm._picked = { name: 'ЛР №4 — первый прототип.pdf', size: 319488 }; pickFile(fm, fm._picked); a.parentElement.remove(); }
    if (act === 'download')toast('Файл «' + a.dataset.name + '» скачан');
    if (act === 'play') { a.parentElement.classList.add('is-playing'); a.remove(); }
    if (act === 'test-toggle') { testOpen = !testOpen; renderTest(); }
    if (act === 'test-close') { testOpen = false; renderTest(); }
    if (act === 'test-start') { S.test[role()] = { started: Date.now() }; save(); renderTest(); }
    if (act === 'test-reset') { S.test[role()] = {}; save(); renderTest(); }
    if (act === 'test-copy') {
      var t = S.test[role()];
      var txt = 'ITMO Connect · ' + (isT() ? 'преподаватель' : 'студент') + '\n' + TASKS[role()].map(function (x, i) { return (i + 1) + '. ' + x.text + ' — ' + (t[x.id] != null ? 'выполнено за ' + fmtSec(t[x.id]) : 'не выполнено'); }).join('\n');
      try { navigator.clipboard.writeText(txt).then(function () { toast('Результаты скопированы'); }); } catch (err) { prompt('Скопируйте результаты', txt); }
    }
  });
  function closeMenu() { var m = document.getElementById('usermenu'); m.hidden = true; document.querySelector('[data-act=menu]').setAttribute('aria-expanded', 'false'); }
  function closeDrawer() { document.body.classList.remove('drawer-open'); }
  document.addEventListener('click', function (e) { if (!e.target.closest('.user')) closeMenu(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeMenu(); closeDrawer(); }
    var ta = e.target;
    if (e.key === 'Enter' && !e.shiftKey && ta.tagName === 'TEXTAREA' && ta.closest('.composer')) { e.preventDefault(); ta.form.requestSubmit(); }
  });
  /* Авто-рост поля ввода сообщения */
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('.composer')) { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight + 2, 160) + 'px'; } });

  window.addEventListener('hashchange', render);
  render(); renderTest();
})();
