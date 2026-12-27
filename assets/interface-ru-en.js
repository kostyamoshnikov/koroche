/* RU / EN. Translate authored UI labels locally. No network, HTML rewriting, or form value translation. */
(()=>{
'use strict';
if(document.getElementById('ui-language-bar'))return;
const dict=Object.assign(Object.create(null),{
 "января": "January",
 "февраля": "February",
 "марта": "March",
 "апреля": "April",
 "мая": "May",
 "июня": "June",
 "июля": "July",
 "августа": "August",
 "сентября": "September",
 "октября": "October",
 "ноября": "November",
 "декабря": "December",
 "понедельник": "Monday",
 "вторник": "Tuesday",
 "среда": "Wednesday",
 "четверг": "Thursday",
 "пятница": "Friday",
 "суббота": "Saturday",
 "воскресенье": "Sunday",
 "пн": "Mon",
 "вт": "Tue",
 "ср": "Wed",
 "чт": "Thu",
 "пт": "Fri",
 "сб": "Sat",
 "вс": "Sun",
 "МСК": "MSK",
 "Админка": "Admin panel",
 "Редактор": "Editor",
 "Просмотр": "View",
 "Установить приложение": "Install app",
 "Обзор": "Overview",
 "Контакты": "Contacts",
 "Код": "Code",
 "Показ": "Show",
 "Период": "Period",
 "7 дней": "7 days",
 "Страница": "Page",
 "Выберите страницу": "Choose a page",
 "Страницы": "Pages",
 "Главная": "Home",
 "Афиша": "What’s on",
 "Отзывы": "Reviews",
 "Опубликован": "Published",
 "Имя": "Name",
 "Статус": "Status",
 "Действия": "Actions",
 "Адрес": "Address",
 "Дата": "Date",
 "Ссылка": "Link",
 "Фото": "Photos",
 "Текст": "Text",
 "Заголовок": "Heading",
 "Поиск": "Search",
 "Скопировано": "Copied",
 "Открыть": "Open",
 "Добавить": "Add",
 "Удалить": "Delete",
 "Черновик": "Draft",
 "Удалить черновик": "Delete draft",
 "Все": "All",
 "Русский": "Russian",
 "Показать": "Show",
 "Скрыть": "Hide",
 "Обновить": "Refresh",
 "Загружаем…": "Loading…",
 "На модерации": "Pending review",
 "Поле": "Field",
 "Было": "Before",
 "Поиск и соцсети": "Search and social media",
 "Снять": "Remove",
 "или": "or",
 "HTTPS-адрес": "HTTPS URL",
 "Сюжеты. О земном и небесном": "Stories. Of Earth and Heaven",
 "Послушайте!": "Listen!",
 "Юлия Бычкова": "Yulia Bychkova",
 "Контакт": "Contact",
 "Без имени": "No name",
 "Вход": "Sign in",
 "Очередь": "Queue",
 "Поделиться": "Share",
 "Войдите снова": "Sign in again",
 "Проверьте": "Check",
 "Отклонить": "Decline",
 "Проверьте логин и пароль.": "Check your username and password.",
 "Недостаточно прав для этого действия.": "You do not have permission for this action.",
 "Обновите Apps Script админки до v50. Порядок описан в _tools/admin/README.md.": "Update the admin Apps Script to v50. See _tools/admin/README.md.",
 "Сессия закончилась. Войдите снова.": "Session expired. Sign in again.",
 "Сервис недоступен. Проверьте подключение и повторите попытку.": "Service unavailable. Check your connection and try again.",
 "Админка ещё не подключена. Настройка описана в _tools/admin/README.md.": "Admin service is not connected yet. See _tools/admin/README.md for setup.",
 "Обновите развёртывание Apps Script по инструкции в паке.": "Update your Apps Script deployment as described in the package.",
 "Статус уже изменился. Проверьте его в списке.": "The status has changed. Check the list.",
 "Отзыв больше не найден.": "Review no longer available.",
 "Фрагмент не найден. Скопируйте его из исходного HTML страницы.": "Fragment not found. Copy it from the original HTML.",
 "Фрагмент встречается несколько раз. Добавьте соседний текст.": "More than one match. Include adjacent text.",
 "Поле не найдено или встречается несколько раз.": "This field is missing or occurs more than once.",
 "Страница не найдена в ветке GitHub. Проверьте настройки выкладки.": "Page missing on the GitHub branch. Check deployment settings.",
 "Эта страница закрыта для редактирования.": "Editing is disabled on this page.",
 "Страница изменилась. Нажмите «Перечитать», затем проверьте черновик.": "The page has changed. Reload it, then check your draft.",
 "Укажите текущий фрагмент.": "Enter the current fragment.",
 "Сценарии, стили и служебные теги правятся в исходниках. Метаданные доступны в разделе «Поиск и соцсети».": "Edit scripts, styles and internal tags in the source files. Metadata is under Search and social media.",
 "Текущий и новый фрагменты совпадают.": "The original and replacement match.",
 "Проверьте текст замены. Заголовок и описание должны быть заполнены.": "Check the replacement. Title and description are required.",
 "GitHub отклонил коммит. Проверьте доступ к ветке и её настройки.": "GitHub rejected the commit. Check branch access and settings.",
 "За один раз можно изменить до 40 полей и 32 000 знаков.": "You can change up to 40 fields and 32,000 characters at once.",
 "Задайте адрес веб-приложения аналитики в Apps Script.": "Provide the Apps Script analytics app URL.",
 "Сервис аналитики не вернул отчёт. Попробуйте позже.": "No analytics report received. Try again later.",
 "Проверьте адрес: используйте ссылку сайта или полный HTTPS-адрес.": "Use a link on this site or a full HTTPS URL.",
 "Репозиторий сайта ещё не настроен.": "The site repository is not configured.",
 "Нет подтверждения GitHub. Проверьте историю и перечитайте страницу перед повтором.": "No confirmation from GitHub. Check history and reload the page before trying again.",
 "Не удалось прочитать страницу из GitHub. Проверьте настройки репозитория.": "Could not read the page from GitHub. Check the repository settings.",
 "Операция не завершилась. Повторите попытку.": "Action incomplete. Try again.",
 "Удалить черновики этой вкладки и выйти?": "Delete drafts in this tab and sign out?",
 "Входим…": "Signing in…",
 "Откройте админку по HTTPS.": "Open the dashboard over HTTPS.",
 "При обычном входе откроется «Обзор».": "Overview will open on sign-in.",
 "Этот раздел будет открываться при обычном входе.": "This section will open on sign-in.",
 "Браузер запретил сохранить стартовый раздел.": "The browser blocked saving the starting section.",
 "Таблица отзывов": "Reviews spreadsheet",
 "Открыть Google Таблицу ↗": "Open Google Sheets ↗",
 "Недельный отчёт": "Weekly report",
 "Открыть аналитику ↗": "Open analytics ↗",
 "Ссылка пока не настроена.": "Link not configured yet.",
 "Период с данными:": "Data available for",
 "За последние 7 дней записей пока нет.": "No records for the last 7 days.",
 "Просмотры сайта": "Page views",
 "Сессии сайта": "Website sessions",
 "Действия бота": "Bot actions",
 "Сессии бота": "Bot sessions",
 "Действия на сайте": "Website actions",
 "Действия в боте": "Bot actions",
 "Обновить отчёт": "Refresh report",
 "Адрес таблицы задан": "Spreadsheet URL set",
 "Укажите CRM_SHEET_ID в настройках сервера": "Set CRM_SHEET_ID on the server",
 "Таблица доступна": "Spreadsheet accessible",
 "Проверьте REVIEWS_SHEET_ID и доступ к таблице": "Check REVIEWS_SHEET_ID and spreadsheet access",
 "Репозиторий задан": "Repository configured",
 "Репозиторий или токен GitHub не задан": "Missing repository or GitHub token",
 "Аналитика": "Analytics",
 "Ссылка настроена": "Link configured",
 "Ссылка не настроена": "Link not configured",
 "Таблица отзывов недоступна. Проверьте подключение и нажмите «Обновить».": "Review sheet unavailable. Check your connection and select Refresh.",
 "Спектакль": "Production",
 "Без спектакля": "No production",
 "Все спектакли": "All productions",
 "Отзыв": "Review",
 "Отзыв с таким номером не найден.": "No review with this ID.",
 "Показано": "Showing",
 "из": "of",
 "Снять фильтр «": "Remove filter “",
 "По этим фильтрам ничего не найдено.": "No results for these filters.",
 "Очередь модерации пуста.": "Moderation queue empty.",
 "Отзывов в этом разделе пока нет.": "No reviews here yet.",
 "Открыть отзыв ·": "Open review ·",
 "из 5": "out of 5",
 "Без статуса": "No status",
 "Одобрить": "Approve",
 "Отклонён": "Declined",
 "Сохраняем статус…": "Saving status…",
 "Статус сохранён.": "Status saved.",
 "Подтверждение не пришло. Проверьте статус отзыва перед повтором.": "No confirmation. Check the review status before trying again.",
 "Оценка": "Rating",
 "Строк в CSV ·": "CSV rows ·",
 "Скопировано отзывов ·": "Reviews copied ·",
 "Археология человеческого": "Archaeology of the Human",
 "СМИ о нас": "In the media",
 "Гендер. Первородные": "Gender. The Firstborn",
 "Иерархия. Код Альфа": "Hierarchy. Alpha Code",
 "Ритуал": "Ritual",
 "Инструкция для начинающих странников": "Instructions for Beginning Wanderers",
 "Гоголь — это снится": "Gogol Is Dreaming",
 "БалалайкМи": "BalalaykMe",
 "Причитания": "Lamentations",
 "Иван Сачков": "Ivan Sachkov",
 "Серебряные облака": "Silver Clouds",
 "Техника воздухоплавания": "The Art of Flight",
 "Анастасия Сенокосова": "Anastasia Senokosova",
 "Список страниц не загрузился. Откройте раздел заново.": "Could not load pages. Reopen this section.",
 "В этой вкладке есть черновик страницы.": "This tab contains a draft of this page.",
 "Страница не загрузилась. Перечитайте её или скачайте черновик.": "Could not load page. Reload or download the draft.",
 "Страница изменилась после сохранения. Скачайте черновик, чтобы сверить правки.": "The page has changed since you saved it. Download the draft to compare.",
 "Черновик страницы в памяти вкладки. Скачайте его перед закрытием.": "This draft is stored in this tab. Download it before closing.",
 "Читаем страницу из GitHub…": "Reading from GitHub…",
 "Укажите полный адрес фотографии, начиная с https://.": "Enter a full image URL starting with https://.",
 "Укажите адрес фотографии на сайте или полный HTTPS-адрес.": "Use an image path on this site or a full HTTPS URL.",
 "Укажите адрес страницы на сайте, HTTPS-ссылку, якорь, почту или телефон.": "Enter a site path, HTTPS URL, anchor, email or phone.",
 "Заполните это поле.": "Fill in this field.",
 "Проверьте значение поля.": "Check the field value.",
 "Выберите поле": "Choose field",
 "Совпадений нет": "No matches",
 "Сейчас:": "Current",
 "Пустая замена удалит фрагмент. Используйте этот режим для сложной разметки.": "A blank replacement removes the fragment. Use this mode for complex markup.",
 "Введите адрес. Фотографии загружаются по готовой ссылке.": "Enter a URL. Photos are loaded by link.",
 "Текст и специальные символы будут сохранены как обычный текст.": "Text and special characters will be saved as plain text.",
 "Изменено полей:": "Fields edited",
 "Публикуем страницу…": "Publishing page…",
 "Черновик в памяти вкладки. Скачайте его перед закрытием.": "The draft is in this tab. Download it before closing.",
 "Черновик сохранён в этой вкладке.": "Draft saved in this tab.",
 "Удалить черновик этой страницы?": "Delete this page draft?",
 "Загружаем историю…": "Loading history…",
 "Коммитов для этой страницы нет.": "No commits for this page.",
 "Собираем макет…": "Building preview…",
 "Станет": "After",
 "Пусто": "Empty",
 "Макет готов. Проверьте правку перед публикацией.": "Preview ready. Review your edits before publishing.",
 "· Изменений:": "· Changes",
 "Коммит сохранён. GitHub Pages опубликует его после сборки.": "Commit saved. GitHub Pages will publish it after the build.",
 "Коммит сохранён. Страница пока не перечиталась, попробуйте «Перечитать».": "Commit saved. Could not refresh the page yet. Choose Reload.",
 "В Safari откройте «Поделиться» → «На экран Домой».": "In Safari choose Share → Add to Home Screen.",
 "В меню браузера выберите «Установить приложение» или «Добавить на главный экран».": "In the browser menu select Install app or Add to Home Screen.",
 "Админка — {короче}": "Admin · {koroche}",
 "короче": "koroche",
 "Команда": "Team",
 "Установить": "Install",
 "Открыть сайт ↗": "Open website ↗",
 "Для входа включите JavaScript.": "Enable JavaScript to sign in.",
 "Только для команды": "Team only",
 "Вход в админку": "Admin sign-in",
 "Логин сотрудника": "Staff username",
 "Для владельца оставьте пустым": "Leave blank for the owner",
 "Пароль": "Password",
 "Войти": "Sign in",
 "Разделы": "Sections",
 "Разделы админки": "Admin sections",
 "Заявки": "Enquiries",
 "Организации": "Organisations",
 "Проекты": "Projects",
 "Сделки": "Deals",
 "Задачи": "Tasks",
 "Журнал": "Activity log",
 "Сайт": "Website",
 "Отчёты": "Reports",
 "Открывать первым": "Open first",
 "Выйти": "Sign out",
 "Сегодня": "Today",
 "Билеты · АЭЛИТА": "Tickets · AELITA",
 "Открыть афишу ↗": "Open schedule ↗",
 "Отзывы зрителей": "Audience reviews",
 "Всего отзывов": "Total reviews",
 "Опубликовано": "Published",
 "Отклонено": "Declined",
 "Подключения": "Connections",
 "Проверяем…": "Checking…",
 "Продолжить правку страницы →": "Continue editing the page →",
 "Проверить очередь модерации →": "Check moderation queue →",
 "Открыть редактор страниц →": "Open page editor →",
 "Таблица и недельная аналитика →": "Spreadsheet and weekly figures →",
 "Все отзывы": "All reviews",
 "Опубликованы": "Published",
 "Отклонены": "Declined",
 "Имя, спектакль или текст": "Name, production or text",
 "Действующие фильтры": "Active filters",
 "Копировать список": "Copy list",
 "Скачать CSV": "Download CSV",
 "К списку отзывов": "Back to reviews",
 "Редактор страниц": "Page editor",
 "Скачать черновик": "Download draft",
 "Найти страницу": "Find a page",
 "Главная, Гоголь, /en/…": "Home, Gogol, /en/…",
 "Загрузка страниц…": "Loading pages…",
 "Открыть страницу ↗": "Open page ↗",
 "История": "History",
 "Перечитать": "Reload",
 "Восстановить": "Restore",
 "Что изменить": "What to edit",
 "Ссылки": "Links",
 "Точный фрагмент HTML": "Exact HTML fragment",
 "Найти на странице": "Find on page",
 "Текст или адрес": "Text or address",
 "Текущий фрагмент HTML": "Current HTML fragment",
 "Фрагмент должен встречаться в исходном HTML один раз.": "This fragment must occur exactly once in the original HTML.",
 "Замена": "Replacement",
 "Изменённые поля": "Changed fields",
 "Предпросмотр": "Preview",
 "Открыть коммит ↗": "Open commit ↗",
 "Выберите страницу, внесите правку и нажмите «Предпросмотр».": "Select a page, make changes and choose Preview.",
 "Ширина макета": "Preview width",
 "Компьютер": "Desktop",
 "Телефон": "Phone",
 "Макет страницы после правки": "Page after editing",
 "Опубликовать": "Publish",
 "К полям": "Back to fields",
 "Последние 7 дней": "Last 7 days",
 "Загрузить отчёт": "Load report",
 "Карточка CRM": "CRM record",
 "Копирование отзывов": "Copy reviews",
 "Выделите и скопируйте список": "Select and copy the list",
 "Закрыть": "Close",
 "История страницы": "Page history",
 "Публикация": "Publishing",
 "Отмена": "Cancel",
 "Подтвердить публикацию": "Confirm publication",
 "Выбрать": "Select",
 "Загрузка…": "Loading…",
 "Сохранить": "Save",
 "Изменить": "Edit",
 "Настройки": "Settings",
 "Назад": "Back",
 "Вперёд": "Next",
 "Список": "List",
 "Новый": "New",
 "Готово": "Done",
 "Выход": "Sign out",
 "Копировать": "Copy",
 "Ещё": "More",
 "Создать": "Create",
 "Очистить": "Clear",
 "Далее": "Next",
 "Сбросить": "Reset",
 "Нет ответа от сервера входа. Соединение проверится автоматически.": "No response from the sign-in server. The connection will be checked automatically.",
 "Нет связи с редактором. Ввод остался в этой вкладке.": "Editor unavailable. Your input is still in this tab.",
 "Владелец · Администратор": "Owner · Administrator",
 "Новые заявки": "New enquiries",
 "Проекты в работе": "Active projects",
 "Открытые задачи": "Open tasks",
 "Ближайшие задачи": "Upcoming tasks",
 "Все →": "All →",
 "Открытых задач нет.": "No open tasks.",
 "＋ Задача": "＋ Task",
 "Последние действия": "Recent activity",
 "Журнал →": "Activity log →",
 "Здесь появятся первые записи.": "New entries will appear here.",
 "Без синхронизации": "Sync off",
 "Подключите адрес /exec для афиши. До подключения на сайте доступна ссылка на «Аэлиту».": "Connect the /exec address for the programme. Until then, visitors can use the AELITA link.",
 "CRM · Адрес таблицы задан": "CRM · Spreadsheet address set",
 "Отзывы · Таблица доступна": "Reviews · Spreadsheet available",
 "Редактор · Репозиторий задан": "Editor · Repository set",
 "Аналитика · Ссылка настроена": "Analytics · Link configured",
 "Активные": "Active",
 "Архив": "Archive",
 "Найдено · 0": "Found · 0",
 "Нет подходящих записей. Измените условия поиска или откройте другой список.": "No matches. Adjust your search or open another list.",
 "＋ Контакт": "＋ Contact",
 "＋ Организация": "＋ Organisation",
 "＋ Проект": "＋ Project",
 "＋ Сделка": "＋ Deal",
 "Просроченные": "Overdue",
 "Показано 0 из 0": "Showing 0 of 0",
 "Статус · На модерации ×": "Status · Pending review ×",
 "Договорённости по сделкам": "Deal agreements",
 "Запрос · 0": "Enquiry · 0",
 "Предложение · 0": "Proposal · 0",
 "Переговоры · 0": "Negotiation · 0",
 "Согласовано · 0": "Agreed · 0",
 "Отказ · 0": "Declined · 0",
 "Суммы указаны по плану. Оплаты здесь не учитываются.": "Amounts are estimates. Payments are tracked separately."
});
const current=new URL(location.href),key='kor.ui.language.v1';
let en=false;
try{en=localStorage.getItem(key)==='en'}catch{}
if(['en','ru'].includes(current.searchParams.get('lang')))en=current.searchParams.get('lang')==='en';
const originals=new WeakMap(),attrs=['aria-label','placeholder','title','alt','aria-description'];
const skip='script,style,noscript,svg,code,pre,template,[translate="no"],[contenteditable]:not([contenteditable=false]),#ui-language-bar,[data-user-text],[data-user-content],.note-body,.entry-text,.preview-body,.review-body,.review-text,.note-text,.private-text,.diary-note,.record-text';
const bar=document.createElement('div'),btn=document.createElement('button');
bar.id='ui-language-bar';bar.className='ui-language';btn.type='button';bar.append(btn);
document.body.prepend(bar);
const norm=s=>s.trim().replace(/\s+/g,' ');
function translate(s){
 const x=norm(s);
 let val=dict[x];
  if(!val){
    const count=x.match(/^(Показано|Найдено) (\d+) из (\d+)$/);
    if(count)val=(count[1]==='Показано'?'Showing ':'Found ')+count[2]+' of '+count[3];
    const line=x.match(/^(.+) · (\d[\d\s,.]*[₽%]?)$/);
    if(line&&dict[line[1]])val=dict[line[1]]+' · '+line[2];
    const owner=x.match(/^(.+) · (Владелец|Редактор|Сотрудник)$/);
    if(owner&&dict[owner[2]])val=owner[1]+' · '+dict[owner[2]];
    if(/^Все \d+ →$/.test(x))val=x.replace('Все','All');
    if(/^Нажатия · \d+ \/ Клавиатура · \d+ \/ Переходы · \d+$/.test(x))val=x.replace('Нажатия','Clicks').replace('Клавиатура','Keyboard').replace('Переходы','Navigation');
    if(/^В работе с учётом переговоров и новых сделок · /.test(x))val=x.replace('В работе с учётом переговоров и новых сделок','In progress, including negotiations and new deals');
    if(/^Только открытые сделки и их незавершённые задачи\. Всего открытых сделок: \d+\.$/.test(x))val=x.replace(/.*: /,'Only open deals and their unfinished tasks. Total open deals: ');
    if(/^Версия [\d.]+ · исходное содержание$/.test(x))val=x.replace('Версия','Version').replace('исходное содержание','original content');
    if(/^[а-яё]+, \d+ [а-яё]+ \/ МСК$/i.test(x)||/^[а-яё]+ \d{4} г\.$/i.test(x)){
      const month=['январ','феврал','март','апрел','ма','июн','июл','август','сентябр','октябр','ноябр','декабр'];
      val=x.replace(/[а-яё]+/ig,token=>{
        const i=month.findIndex(m=>token.toLowerCase().startsWith(m)),day=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'].indexOf(token.toLowerCase());
        return i>=0?['January','February','March','April','May','June','July','August','September','October','November','December'][i]:day>=0?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][day]:token==='МСК'?'MSK':token;
      }).replace(/ г\.$/,'');
    }
  }

 if(!val&&/^[А-ЯЁ0-9 ,.:·–—-]+$/iu.test(x)&&/\d/.test(x)) {
  const pattern=x.replace(/\d+/g,'#'),nums=x.match(/\d+/g)||[];
  if(dict[pattern])val=dict[pattern].replace(/#/g,()=>nums.shift()||'');
  else if(/^(?:(?:понедельник|вторник|среда|четверг|пятница|суббота|воскресенье),? )?\d\d? (?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)(?: \d{4})?(?: · \d\d?:\d\d МСК)?$/i.test(x)){
   val=x.replace(/[а-яё]+/ig,w=>dict[w]||dict[w.toLowerCase()]||w);
  }
 }
 return val?s.replace(s.trim(),()=>val):s;
}
function set(node,attr,actual){
 if(actual==null||!actual.trim())return;
 const rec=originals.get(node)||new Map(),last=rec.get(attr);
 const source=(last&&last.rendered===actual)?last.original:actual;
 if(!last&&!/[а-яё]/i.test(source))return;
 const text=en?translate(source):source;
 if(text===actual)return;
 rec.set(attr,{original:source,rendered:text});originals.set(node,rec);
 if(attr==='#')node.data=text;else node.setAttribute(attr,text);
}
function visit(n){
 if(!n.isConnected)return;
 if(n.nodeType===3){
  const parent=n.parentElement;
  if(!parent||parent.closest(skip+',textarea'))return;
  if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.value;
  set(n,'#',n.data);return;
 }
 if(n.nodeType!==1||n.closest(skip))return;
 for(const a of attrs)if(n.hasAttribute(a))set(n,a,n.getAttribute(a));
 for(const c of n.childNodes)visit(c);
}
function paint(){
 document.documentElement.lang=en?'en':'ru';
 btn.textContent=en?'RU':'EN';btn.lang=en?'ru':'en';btn.setAttribute('aria-label',en?'Русский':'English');
 visit(document.documentElement);
}
btn.addEventListener('click',()=>{
 en=!en;
 try{localStorage.setItem(key,en?'en':'ru')}catch{}
 if(new URL(location.href).searchParams.has('lang')){
  try{const u=new URL(location.href);u.searchParams.set('lang',en?'en':'ru');history.replaceState(history.state,'',u)}catch{}
 }
 paint();
});
paint();
new MutationObserver(records=>{
 let nodes=new Set();
 for(const r of records){
  if(r.type==='childList')for(const c of r.addedNodes)nodes.add(c);
  else if(r.type==='attributes')set(r.target,r.attributeName,r.target.getAttribute(r.attributeName));
  else nodes.add(r.target)
 }
 for(const n of nodes)visit(n)
}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
})();