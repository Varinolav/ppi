/* Демо-данные прототипа ITMO Connect. «Сегодня» в прототипе — 8 ноября 2026. */
(function () {
  var T = {
    balk: { name: 'Андрей Балканский', short: 'А. А. Балканский', ini: 'АБ' },
    orlova: { name: 'Мария Орлова', short: 'М. С. Орлова', ini: 'МО' },
    morozov: { name: 'Дмитрий Морозов', short: 'Д. И. Морозов', ini: 'ДМ' },
    volkova: { name: 'Елена Волкова', short: 'Е. А. Волкова', ini: 'ЕВ' },
    sokolov: { name: 'Игорь Соколов', short: 'И. Н. Соколов', ini: 'ИС' },
    smirnov: { name: 'Юрий Смирнов', short: 'Ю. В. Смирнов', ini: 'ЮС' },
    kuzn: { name: 'Ольга Кузнецова', short: 'О. П. Кузнецова', ini: 'ОК' },
    lebed: { name: 'Анна Лебедева', short: 'А. В. Лебедева', ini: 'АЛ' },
    belov: { name: 'Сергей Белов', short: 'С. О. Белов', ini: 'СБ' },
    nikit: { name: 'Вера Никитина', short: 'В. М. Никитина', ini: 'ВН' },
    egorov: { name: 'Пётр Егоров', short: 'П. Д. Егоров', ini: 'ПЕ' }
  };
  var STUDENTS = ['Никита Лежнев', 'Николай Полищенко', 'Иван Павленко', 'Анна Громова', 'Мария Белова', 'Даниил Котов', 'Елена Соколова', 'Артём Игнатьев', 'Ксения Орлова', 'Илья Тихонов', 'Софья Зорина', 'Максим Крылов', 'Алина Быкова', 'Павел Климов', 'Дарья Грачева', 'Михаил Фомин', 'Ева Мельникова', 'Егор Осипов', 'Полина Седова', 'Олег Анисимов', 'Вера Титова', 'Роман Егоров', 'Алиса Власова', 'Фёдор Нестеров', 'Лидия Жукова', 'Марк Шилов', 'Юлия Рябова'];
  function ini(n) { return n.split(' ').map(function (p) { return p[0]; }).join('').slice(0, 2); }

  var COLORS = ['#1846c7', '#0091ff', '#a50aff', '#22b217', '#fa6400', '#ee215b', '#0e8a83', '#7a5af8', '#c2410c', '#2563eb', '#be185d', '#15803d'];

  function chat(o) {
    return Object.assign({ announcements: [], topics: [], materials: [], chat: [], unread: 0, members: 28, readonly: false, kind: 'practice' }, o);
  }

  var PUI = 'Проектирование пользовательских интерфейсов';

  function puiPractice(role) {
    var me = role === 'student';
    var c = chat({
      id: 'pui-11', subject: PUI, abbr: 'ПИ', color: COLORS[0], stream: '1.1', streamLabel: 'Практика · 1.1', streamFull: 'практический поток 1.1',
      teacher: T.balk, unread: me ? 2 : 0, memberList: STUDENTS, room: '1404', schedule: { dow: 4, time: '10:00', end: '11:30', title: 'Практика' }
    });
    c.announcements = [
      { id: 'a3', author: T.balk, date: '8 ноября 2026, 09:10', title: 'Перенос практики в четверг', body: 'Практика в четверг, 12 ноября, начнётся в 12:00 вместо 10:00.\nАудитория прежняя — 1404 (Кронверкский пр., 49).', isNew: me, hiddenFor: me ? null : 'teacher' },
      { id: 'a1', author: T.balk, date: '5 ноября 2026, 14:20', title: 'Материалы к лабораторной №2', body: 'Прикрепляю задание к лабораторной №2 и пример сценариев. В описании сценариев показывайте обмен информацией.\nВопросы по работе задавайте в обсуждениях.', attach: ['m1'], deadline: 'd1', isNew: me },
      { id: 'a2', author: T.balk, date: '4 ноября 2026, 11:10', title: 'Срок сдачи лабораторной №2', body: 'Переношу срок сдачи лабораторной №2 на 15 ноября, 23:59.\nУспейте проверить сценарии и приложить отчёт.', deadline: 'd1' }
    ];
    if (!me) c.announcements = c.announcements.filter(function (a) { return a.id !== 'a3'; });
    c.materials = [
      { id: 'm1', type: 'pdf', name: 'ЛР №2 — пользовательские сценарии.pdf', size: '284 КБ', author: T.balk, date: '5 ноября 2026, 14:20', desc: 'Задание и пример сценариев для лабораторной работы №2.', ann: 'a1', deadline: 'd1',
        preview: { kicker: 'Лабораторная работа №2', h: 'Пользовательские сценарии', lines: ['Определите целевую аудиторию и её главные задачи.', 'Сформулируйте User Story для каждой задачи.', 'Опишите диалог пользователя и системы без элементов интерфейса.', 'Проверьте, что сценарии покрывают MVP.'] } },
      { id: 'm2', type: 'pdf', name: 'Принципы проектирования интерфейсов.pdf', size: '1,8 МБ', author: T.balk, date: '3 ноября 2026, 16:00', desc: 'Конспект лекции: эвристики Нильсена, гештальт, иерархия.',
        preview: { kicker: 'Лекция 3', h: 'Принципы проектирования интерфейсов', lines: ['Видимость состояния системы.', 'Соответствие системы реальному миру.', 'Контроль и свобода пользователя.', 'Единообразие и стандарты.'] } },
      { id: 'm3', type: 'link', name: 'Гештальт-принципы в интерфейсах', size: 'habr.com', url: 'https://habr.com', author: T.balk, date: '2 ноября 2026, 10:30', desc: 'Статья с примерами близости, сходства и замкнутости в UI.' }
    ];
    c.topics = [
      { id: 't2', title: 'Требования к первому прототипу', status: 'answered', messages: [
        { id: 'tm21', author: 'Николай Полищенко', role: 'student', date: '7 ноября, 15:12', text: 'Прототип делаем кликабельным или достаточно статичных экранов?' },
        { id: 'tm22', author: T.balk.name, role: 'teacher', date: '7 ноября, 16:40', text: 'Кликабельным: основные сценарии должны проходиться от начала до конца.' },
        { id: 'tm23', author: 'Анна Громова', role: 'student', date: '8 ноября, 09:20', text: 'А мобильную версию тоже нужно?' }
      ] },
      { id: 't3', title: 'Поиск команды на проект', status: 'open', messages: [
        { id: 'tm31', author: 'Иван Павленко', role: 'student', date: '6 ноября, 17:05', text: 'Ищу двух человек в команду: исследование и прототип. Пишите сюда.' },
        { id: 'tm32', author: 'Ксения Орлова', role: 'student', date: '6 ноября, 18:30', text: 'Я бы взяла исследование.' },
        { id: 'tm33', author: 'Илья Тихонов', role: 'student', date: '7 ноября, 10:02', text: 'Могу собрать прототип в Figma.' },
        { id: 'tm34', author: 'Иван Павленко', role: 'student', date: '7 ноября, 12:44', text: 'Отлично, добавил вас в команду.' },
        { id: 'tm35', author: 'Софья Зорина', role: 'student', date: '7 ноября, 18:04', text: 'Если нужен ещё человек на тестирование — я свободна.' }
      ] }
    ];
    if (!me) {
      c.topics.unshift({ id: 't1', title: 'Лабораторная №2: сценарии', status: 'awaiting', isNew: true, messages: [
        { id: 'tm11', author: 'Никита Лежнев', role: 'student', date: '8 ноября, 10:40', text: 'В сценарии нужно описывать кнопки или только обмен информацией?' }
      ] });
      c.unread = 1;
    }
    c.chat = [
      { id: 'c1', author: 'Никита Лежнев', role: 'student', date: '8 ноября, 10:40', text: 'Здравствуйте! Практика в четверг будет в той же аудитории?' },
      { id: 'c2', author: T.balk.name, role: 'teacher', date: '8 ноября, 11:05', text: 'Да, аудитория прежняя — 1404.' }
    ];
    return c;
  }

  function puiLecture(role) {
    var c = chat({
      id: 'pui-l1', subject: PUI, abbr: 'ПИ', color: COLORS[0], stream: 'Лекции 1', streamLabel: 'Лекции · 1', streamFull: 'лекционный поток 1', kind: 'lecture',
      teacher: T.balk, members: 56, room: '2337', schedule: { dow: 1, time: '13:30', end: '15:00', title: 'Лекция' }, unread: role === 'student' ? 1 : 0, memberList: STUDENTS.concat(['Сергей Лаптев', 'Ольга Миронова', 'Кирилл Демин'])
    });
    c.announcements = [
      { id: 'la1', author: T.balk, date: '8 ноября 2026, 10:15', title: 'Консультация по проектам', body: 'Общая консультация по проектам состоится в пятницу, 13 ноября, в 16:00, аудитория 2337.\nЗапись появится во вкладке «Материалы».', isNew: role === 'student' }
    ];
    c.materials = [
      { id: 'lm1', type: 'pdf', name: 'Принципы проектирования интерфейсов.pdf', size: '1,8 МБ', author: T.balk, date: '3 ноября 2026, 16:00', desc: 'Слайды лекции 3.',
        preview: { kicker: 'Лекция 3', h: 'Принципы проектирования интерфейсов', lines: ['Видимость состояния системы.', 'Соответствие системы реальному миру.', 'Контроль и свобода пользователя.', 'Единообразие и стандарты.'] } }
    ];
    if (role === 'teacher') {
      c.materials.unshift({ id: 'lm2', type: 'video', name: 'Запись консультации по проектам.mp4', size: '42 МБ', duration: '24:18', author: T.balk, date: '13 октября 2026, 18:00', desc: 'Запись прошлой консультации. Разбор сценариев начинается с 08:20.' });
    }
    c.topics = [
      { id: 'lt1', title: 'Вопросы по лекции 3', status: 'answered', messages: [
        { id: 'ltm1', author: 'Мария Белова', role: 'student', date: '4 ноября, 19:20', text: 'Эвристики Нильсена будут на экзамене?' },
        { id: 'ltm2', author: T.balk.name, role: 'teacher', date: '5 ноября, 09:00', text: 'Да, все десять. Конспект лежит в материалах.' }
      ] }
    ];
    c.chat = [
      { id: 'lc1', author: 'Никита Лежнев', role: 'student', date: '8 ноября, 10:40', text: 'Будет ли запись консультации по проектам?' },
      { id: 'lc2', author: T.balk.name, role: 'teacher', date: '8 ноября, 11:05', text: 'Да, запись появится во вкладке «Материалы» после консультации.' }
    ];
    return c;
  }

  /* [id, предмет, сокр., поток, преподаватель, заголовок, текст, новых, день недели практики, время, аудитория] */
  var OTHER = [
    ['web-21', 'Веб-программирование', 'ВП', '2.1', T.orlova, 'Практика в понедельник', 'Практика начнётся в 10:00. Принесите ноутбуки\nи подготовьте проект к проверке.', 1, 1, '10:00', '1220'],
    ['asd-11', 'Алгоритмы и структуры данных', 'АС', '1.1', T.morozov, 'Разбор контрольной', 'Разбор контрольной по деревьям — на практике во вторник.', 0, 2, '11:40', '1312'],
    ['db-21', 'Базы данных', 'БД', '2.1', T.orlova, 'Схема для ЛР №3', 'ER-диаграмму для лабораторной №3 загрузите до среды.', 0, 3, '08:20', '2410'],
    ['net-12', 'Компьютерные сети', 'КС', '1.2', T.volkova, 'Тест по модели OSI', 'Тест пройдёт 10 ноября в начале практики, 15 минут.', 0, 2, '10:00', '1501'],
    ['se-21', 'Программная инженерия', 'ПР', '2.1', T.sokolov, 'Команды для проекта', 'Сформируйте команды по 4 человека и отправьте состав старосте.', 0, 3, '13:30', '1404'],
    ['os-11', 'Операционные системы', 'ОС', '1.1', T.smirnov, 'Лабораторная №2', 'Сдача лабораторной №2 переносится на следующую неделю.', 0, 5, '10:00', '2207'],
    ['dm-12', 'Дискретная математика', 'ДМ', '1.2', T.kuzn, 'Домашнее задание', 'Задачи 4.1–4.8 из сборника к следующему занятию.', 0, 4, '15:20', '1216'],
    ['test-21', 'Тестирование программ', 'ТП', '2.1', T.lebed, 'Чек-лист для ЛР №1', 'Шаблон чек-листа лежит в материалах.', 0, 1, '15:20', '1405'],
    ['arch-11', 'Архитектура компьютеров', 'АК', '1.1', T.belov, 'Практика отменяется', 'Практика 9 ноября отменяется, материал разберём на лекции.', 0, 1, '08:20', '2304'],
    ['da-21', 'Анализ данных', 'АД', '2.1', T.nikit, 'Датасеты для проекта', 'Выберите датасет из списка в материалах до пятницы.', 0, 5, '13:30', '1520'],
    ['sec-12', 'Информационная безопасность', 'ИБ', '1.2', T.egorov, 'Консультация', 'Консультация перед контрольной — в четверг в 17:00.', 0, 4, '17:00', '2215']
  ];

  function addMin(t, m) { var p = t.split(':'), x = +p[0] * 60 + +p[1] + m; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); }
  function otherChat(r, i) {
    var c = chat({ id: r[0], subject: r[1], abbr: r[2], color: COLORS[(i + 1) % COLORS.length], stream: r[3], streamLabel: 'Практика · ' + r[3], streamFull: 'практический поток ' + r[3], teacher: r[4], unread: r[7], memberList: STUDENTS.slice(0, 24), room: r[10], schedule: { dow: r[8], time: r[9], end: addMin(r[9], 90), title: 'Практика' } });
    c.members = 25;
    c.announcements = [{ id: r[0] + '-a1', author: r[4], date: (7 - (i % 5)) + ' ноября 2026, 09:30', title: r[5], body: r[6], isNew: !!r[7] }];
    return c;
  }

  function teacherExtra() {
    return [
      chat({ id: 'ur-21', subject: 'Исследование пользователей', abbr: 'ИП', color: COLORS[2], stream: '2.1', streamLabel: 'Практика · 2.1', streamFull: 'практический поток 2.1', teacher: T.balk, members: 24, room: '1406', schedule: { dow: 2, time: '10:00', end: '11:30', title: 'Практика' }, memberList: STUDENTS.slice(3, 26),
        announcements: [{ id: 'ur-a1', author: T.balk, date: '6 ноября 2026, 13:00', title: 'Подготовка к интервью', body: 'Подготовьте пять вопросов для интервью и принесите их на практику.' }] }),
      chat({ id: 'ds-l2', subject: 'Дизайн-системы', abbr: 'ДС', color: COLORS[3], stream: 'Лекции 2', streamLabel: 'Лекции · 2', streamFull: 'лекционный поток 2', kind: 'lecture', teacher: T.balk, members: 48, room: '2337', schedule: { dow: 3, time: '15:20', end: '16:50', title: 'Лекция' }, memberList: STUDENTS,
        announcements: [{ id: 'ds-a1', author: T.balk, date: '5 ноября 2026, 18:00', title: 'Домашнее задание', body: 'Соберите библиотеку из пяти компонентов с вариантами состояний.' }] }),
      chat({ id: 'ti-12', subject: 'Тестирование интерфейсов', abbr: 'ТИ', color: COLORS[4], stream: '1.2', streamLabel: 'Практика · 1.2', streamFull: 'практический поток 1.2', teacher: T.balk, members: 26, room: '1404', schedule: { dow: 5, time: '11:40', end: '13:10', title: 'Практика' }, memberList: STUDENTS.slice(1, 26),
        announcements: [{ id: 'ti-a1', author: T.balk, date: '7 ноября 2026, 11:00', title: 'Сценарии для юзабилити-теста', body: 'Принесите три сценария для удалённого юзабилити-тестирования.' }] })
    ];
  }

  function archive() {
    return {
      season: 'Весна 2026',
      chats: [
        chat({ id: 'arch-db', subject: 'Базы данных', abbr: 'БД', color: '#858585', stream: '1.1', streamLabel: 'Практика · 1.1', streamFull: 'практический поток 1.1', teacher: T.orlova, readonly: true, members: 27, memberList: STUDENTS, chatDay: '14 мая',
          topics: [
            { id: 'ar-t1', title: 'Вопросы к экзамену', status: 'answered', messages: [
              { id: 'ar-tm1', author: 'Никита Лежнев', role: 'student', date: '15 мая, 10:12', text: 'Нормальные формы будут в билетах?' },
              { id: 'ar-tm2', author: T.orlova.name, role: 'teacher', date: '15 мая, 12:30', text: 'Да, до НФБК включительно. Примеры декомпозиции — в конспекте.' },
              { id: 'ar-tm3', author: 'Анна Громова', role: 'student', date: '15 мая, 13:05', text: 'Спасибо! А задачи на JOIN будут письменно?' },
              { id: 'ar-tm4', author: T.orlova.name, role: 'teacher', date: '15 мая, 14:10', text: 'Одна задача на запрос, решаете на листе.' }
            ] }
          ],
          chat: [
            { id: 'ar-c1', author: 'Иван Павленко', role: 'student', date: '14 мая, 12:20', text: 'Конспект по JOIN — лучший, спасибо!' },
            { id: 'ar-c2', author: 'Мария Белова', role: 'student', date: '14 мая, 12:41', text: 'Кто-нибудь решал задачи из тренажёра? Какие самые похожие на экзамен?' },
            { id: 'ar-c3', author: 'Николай Полищенко', role: 'student', date: '14 мая, 13:02', text: 'Раздел про соединения, задачи 20–35.' },
            { id: 'ar-c4', author: T.orlova.name, role: 'teacher', date: '14 мая, 15:00', text: 'Консультация перед экзаменом — 20 мая в 14:00, ауд. 2410.' }
          ],
          announcements: [{ id: 'ar-a1', author: T.orlova, date: '14 мая 2026, 12:00', title: 'Материалы к экзамену', body: 'Выложила конспект по соединениям таблиц и нормальным формам.', attach: ['ar-m1', 'ar-m2'] }],
          materials: [
            { id: 'ar-m1', type: 'pdf', name: 'SQL: соединения таблиц.pdf', size: '1,2 МБ', author: T.orlova, date: '14 мая 2026, 12:00', desc: 'INNER, LEFT, RIGHT и FULL JOIN с примерами запросов.', ann: 'ar-a1',
              preview: { kicker: 'Базы данных · конспект', h: 'SQL: соединения таблиц', lines: ['INNER JOIN — только совпадающие строки.', 'LEFT JOIN — все строки левой таблицы.', 'FULL JOIN — все строки обеих таблиц.', 'Соединение по нескольким условиям.'] } },
            { id: 'ar-m2', type: 'pdf', name: 'Нормальные формы.pdf', size: '860 КБ', author: T.orlova, date: '14 мая 2026, 12:00', desc: '1НФ–3НФ и НФБК с примерами декомпозиции.', ann: 'ar-a1',
              preview: { kicker: 'Базы данных · конспект', h: 'Нормальные формы', lines: ['Первая нормальная форма.', 'Вторая нормальная форма.', 'Третья нормальная форма.', 'Нормальная форма Бойса — Кодда.'] } },
            { id: 'ar-m3', type: 'link', name: 'Тренажёр SQL-запросов', size: 'sql-ex.ru', url: 'https://sql-ex.ru', author: T.orlova, date: '2 апреля 2026, 10:00', desc: 'Задачи для самостоятельной практики.' }
          ] }),
        chat({ id: 'arch-prog', subject: 'Основы программирования', abbr: 'ОП', color: '#858585', stream: '1.1', streamLabel: 'Практика · 1.1', streamFull: 'практический поток 1.1', teacher: T.morozov, readonly: true, members: 27, memberList: STUDENTS, chatDay: '28 мая',
          chat: [
            { id: 'ar-pc1', author: 'Даниил Котов', role: 'student', date: '28 мая, 15:20', text: 'Оценки уже видно в журнале.' },
            { id: 'ar-pc2', author: T.morozov.name, role: 'teacher', date: '28 мая, 16:00', text: 'Если есть вопросы по оценкам — пишите до 1 июня.' }
          ],
          announcements: [{ id: 'ar-b1', author: T.morozov, date: '28 мая 2026, 15:00', title: 'Итоги семестра', body: 'Оценки выставлены в электронный журнал. Спасибо за семестр!' }],
          materials: [{ id: 'ar-p1', type: 'pdf', name: 'Рекурсия и стек вызовов.pdf', size: '540 КБ', author: T.morozov, date: '12 марта 2026, 09:00', desc: 'Разбор задач на рекурсию.', preview: { kicker: 'Лекция 5', h: 'Рекурсия и стек вызовов', lines: ['Базовый случай.', 'Рекурсивный шаг.', 'Глубина стека.', 'Хвостовая рекурсия.'] } }] })
      ]
    };
  }

  function deadlines(role) {
    var d = [
      { id: 'd1', day: 15, title: 'Лабораторная №2: пользовательские сценарии', chat: 'pui-11', time: '23:59', changed: { from: '12 ноября, 23:59', by: T.balk.name, on: '4 ноября' }, ann: 'a2' },
      { id: 'd2', day: 18, title: 'Лабораторная №3: информационная архитектура', chat: 'pui-11', time: '23:59' },
      { id: 'd5', day: 27, title: 'Первый прототип (ЛР №4)', chat: 'pui-11', time: '23:59' }
    ];
    if (role === 'student') {
      d.push({ id: 'd3', day: 20, title: 'Практическая работа №4', chat: 'web-21', time: '18:00' });
      d.push({ id: 'd4', day: 10, title: 'Тест по модели OSI', chat: 'net-12', time: '10:00' });
      d.push({ id: 'd6', day: 24, title: 'ER-диаграмма для ЛР №3', chat: 'db-21', time: '23:59' });
    } else {
      d.push({ id: 'd7', day: 19, title: 'Вопросы для интервью', chat: 'ur-21', time: '12:00' });
    }
    return d.sort(function (a, b) { return a.day - b.day; });
  }

  /* Разовые события: консультации, переносы и отмены занятий. m — месяц (0 = январь). */
  function events(role) {
    var e = [
      { id: 'e1', kind: 'consult', m: 10, day: 13, time: '16:00', end: '17:30', title: 'Консультация по проектам', chat: 'pui-l1', room: '2337', ann: 'la1' },
      { id: 'e2', kind: 'moved', m: 10, day: 12, time: '12:00', end: '13:30', from: '10:00', title: 'Практика (перенос на 12:00)', chat: 'pui-11', room: '1404', ann: 'a3' }
    ];
    if (role === 'student') {
      e.push({ id: 'e3', kind: 'consult', m: 10, day: 12, time: '17:00', end: '18:00', title: 'Консультация перед контрольной', chat: 'sec-12', room: '2215', ann: 'sec-12-a1' });
      e.push({ id: 'e4', kind: 'cancel', m: 10, day: 9, time: '08:20', title: 'Практика отменена', chat: 'arch-11', ann: 'arch-11-a1' });
    }
    return e;
  }

  window.seedWorld = function (role) {
    var chats = [], lectures = [];
    if (role === 'student') {
      chats.push(puiPractice(role));
      OTHER.forEach(function (r, i) { chats.push(otherChat(r, i)); });
      lectures.push(puiLecture(role));
    } else {
      chats.push(puiPractice(role));
      teacherExtra().forEach(function (c) { (c.kind === 'lecture' ? lectures : chats).push(c); });
      lectures.unshift(puiLecture(role));
    }
    var map = {};
    chats.concat(lectures).concat(archive().chats).forEach(function (c) { map[c.id] = c; });
    return {
      me: role === 'student' ? { name: 'Никита Лежнев', ini: 'НЛ', role: 'Студент', group: 'K3221' } : { name: T.balk.name, ini: 'АБ', role: 'Преподаватель', group: 'Факультет ПИиКТ' },
      order: chats.map(function (c) { return c.id; }),
      lectures: lectures.map(function (c) { return c.id; }),
      archive: archive().chats.map(function (c) { return c.id; }),
      chats: map,
      deadlines: deadlines(role),
      events: events(role),
      seq: 100
    };
  };
  window.initials = ini;
})();
