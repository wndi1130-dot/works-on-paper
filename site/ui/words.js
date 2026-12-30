// Words of the screens that are not on any sheet: trouble, model settings, the receipt, the empty reader.
// The words that belong to a sheet come from site/sheet/words.js. These are ours, machine-drafted and not yet reviewed by a professional.
// Order in every row: en, ko, es, zh (Traditional), vi, ru.

const ORDER = ["en", "ko", "es", "zh", "vi", "ru"];

/** @type {Record<string, string[]>} */
const WORDS = {
  // The empty reader
  point: ["Point your phone at the square on the paper", "종이에 있는 QR 코드를 휴대폰으로 비추세요", "Apunte el teléfono al cuadro del papel", "把手機對準紙上的方塊", "Hướng điện thoại vào ô vuông trên giấy", "Наведите телефон на квадрат на бумаге"],
  openCamera: ["Open the camera", "카메라 열기", "Abrir la cámara", "打開相機", "Mở máy ảnh", "Открыть камеру"],
  stays: ["Nothing you scan leaves this device.", "스캔한 내용은 이 기기 밖으로 전송되지 않습니다.", "Nada de lo que escanea sale de este dispositivo.", "您掃描的內容不會離開這部裝置。", "Những gì quý vị quét không rời khỏi thiết bị này.", "То, что вы сканируете, остаётся на этом устройстве."],
  staysAsk: ["If you ask an online model, your question and the lines of the sheet are sent to it.", "온라인 AI 모델에 질문하면 질문과 안내문 내용이 모델로 전송됩니다.", "Si pregunta a un modelo en línea, este ve su pregunta y las líneas de la hoja.", "若您詢問線上模型，它會看到您的問題和紙上的內容。", "Nếu quý vị hỏi một mô hình trực tuyến, nó sẽ thấy câu hỏi và các dòng trên tờ giấy.", "Если вы спросите онлайн-модель, она увидит ваш вопрос и строки листа."],
  tryTitle: ["No paper handy?", "종이가 없으신가요?", "¿No tiene un papel a mano?", "手邊沒有紙嗎？", "Không có tờ giấy nào?", "Нет бумаги под рукой?"],
  tryHow: ["Save a picture of a sheet, turn off your network, then open the picture here.", "견본 사진을 저장하고 인터넷을 끈 다음, 여기에서 그 사진을 열어 보세요.", "Guarde una foto. Apague la red. Después abra la foto aquí.", "先儲存一張圖片，關掉網路，再從這裡打開它。", "Lưu một ảnh. Tắt mạng. Rồi mở ảnh đó ở đây.", "Сохраните снимок. Отключите сеть. Затем откройте снимок здесь."],
  saveIt: ["Save {name}", "{name} 저장", "Guardar {name}", "儲存 {name}", "Lưu {name}", "Сохранить: {name}"],
  drop: ["You can also drop or paste a picture.", "사진을 끌어다 놓거나 붙여 넣어도 됩니다.", "También puede arrastrar o pegar una foto.", "也可以拖放或貼上圖片。", "Quý vị cũng có thể kéo thả hoặc dán ảnh.", "Снимок можно перетащить или вставить."],
  dropHere: ["Drop it here", "여기에 놓으세요", "Suéltela aquí", "放在這裡", "Thả vào đây", "Отпустите здесь"],
  heldQuestion: ["You will get an answer as soon as the sheet is in view.", "안내문이 인식되면 바로 답해 드리겠습니다.", "Responderé en cuanto vea su papel.", "一看到您的紙，我就會回答。", "Tôi sẽ trả lời ngay khi thấy tờ giấy của quý vị.", "Отвечу, как только увижу вашу бумагу."],
  keptHere: ["Kept on this device", "이 기기에 저장된 안내문", "Guardado en este dispositivo", "保存在這部裝置上", "Đã giữ trên thiết bị này", "Сохранено на этом устройстве"],
  reading: ["Reading the square", "QR 코드를 읽는 중", "Leyendo el cuadro", "正在讀取方塊", "Đang đọc ô vuông", "Читаю квадрат"],
  looking: ["Looking for the square", "QR 코드를 찾는 중", "Buscando el cuadro", "正在尋找方塊", "Đang tìm ô vuông", "Ищу квадрат"],
  found: ["Found it", "찾았습니다", "Encontrado", "找到了", "Đã tìm thấy", "Найдено"],
  light: ["Light", "조명", "Luz", "照明", "Đèn", "Свет"],
  close: ["Close", "닫기", "Cerrar", "關閉", "Đóng", "Закрыть"],

  // A sheet
  notReached: ["{site} could not be asked, and nothing was sent. This answer comes from the paper alone.", "{site}에 물어보지 못했고, 보낸 내용도 없습니다. 이 답은 종이 안내문만 보고 드린 것입니다.", "No se pudo preguntar a {site} y no se envió nada. Esta respuesta viene solo de la hoja.", "無法詢問 {site}，也沒有傳送任何資料。這個回答只根據紙上的內容。", "Không hỏi được {site} và không gửi gì cả. Câu trả lời này chỉ dựa vào tờ giấy.", "Не удалось спросить {site}, ничего не отправлено. Этот ответ взят только с листа."],
  next: ["Next", "다음", "Después", "接下來", "Tiếp theo", "Далее"],
  compared: ["Compared: {given}", "비교한 값: {given}", "Se comparó: {given}", "比較的是：{given}", "Đã so sánh: {given}", "Сравнили: {given}"],
  onlyNumber: ["Only the number was checked, not the rest of your message.", "숫자만 확인했습니다. 함께 입력하신 다른 내용은 확인하지 못했습니다.", "Solo se revisó el número, no lo demás que escribió.", "只核對了數字，您寫的其他內容沒有核對。", "Chỉ kiểm tra con số, chưa kiểm tra những điều khác quý vị viết.", "Проверено только число, а не всё, что вы написали."],
  pills: ["{n} pill|{n} pills", "{n}알", "{n} pastilla|{n} pastillas", "{n} 粒", "{n} viên", "{n} таблетка|{n} таблетки|{n} таблеток"],
  slide: ["Slide between the printed page and your language", "밀어서 인쇄본과 번역 비교하기", "Deslice entre la página impresa y su idioma", "在印刷頁和您的語言之間滑動", "Trượt giữa trang in và ngôn ngữ của quý vị", "Сдвиг между печатной страницей и вашим языком"],
  slideClean: ["Slide between your photo and the clean page", "밀어서 사진과 원본 비교하기", "Deslice entre su foto y la página limpia", "在您的照片和清晰頁面之間滑動", "Trượt giữa ảnh của quý vị và trang rõ", "Сдвиг между вашим снимком и чистой страницей"],
  tapLine: ["Tap a line to hear it", "항목을 누르면 읽어 드립니다", "Toque una línea para oírla", "點一行，聽它朗讀", "Chạm vào một dòng để nghe", "Нажмите строку, чтобы услышать её"],
  tapLineSilent: ["Tap a line to see it large", "항목을 누르면 크게 볼 수 있습니다", "Toque una línea para verla en grande", "點一行，放大查看", "Chạm vào một dòng để xem chữ lớn", "Нажмите строку, чтобы увидеть её крупно"],
  everyLine: ["Every line", "전체 항목", "Todas las líneas", "全部內容", "Tất cả các dòng", "Все строки"],
  line: ["Line {n}", "{n}번 항목", "Línea {n}", "第 {n} 行", "Dòng {n}", "Строка {n}"],
  danger: ["Danger", "위험할 때", "Peligro", "危險時", "Nguy hiểm", "Опасность"],
  forPerson: ["For {person}", "{person} 님", "Para {person}", "{person}", "Cho {person}", "Для: {person}"],
  whoSigned: ["Who signed this", "발행처 확인", "Quién responde por esta hoja", "誰為它負責", "Ai đứng sau tờ này", "Кто за это отвечает"],
  keyIs: ["Key {key}", "서명 키 {key}", "Clave {key}", "金鑰 {key}", "Khóa {key}", "Ключ {key}"],
  cannot: ["What paper cannot do", "종이 안내문의 한계", "Lo que el papel no puede prometer", "紙張無法保證的事", "Điều tờ giấy không thể hứa", "Чего бумага не может обещать"],
  cannot1: ["It cannot be recalled. If the advice changes, this sheet will not update.", "한번 나눠 준 종이는 회수할 수 없습니다. 안내가 바뀌어도 이 종이에는 반영되지 않습니다.", "No se puede retirar. Si cambian las indicaciones, esta hoja no lo sabe.", "它無法收回。如果指示有變，這張紙不會知道。", "Không thể thu hồi. Nếu chỉ dẫn thay đổi, tờ giấy này không biết.", "Его нельзя отозвать. Если указания изменятся, лист об этом не узнает."],
  cannot2: ["It can be copied, and whoever holds it can read it.", "복사가 가능하며, 종이를 가진 사람은 누구나 읽을 수 있습니다.", "Se puede copiar, y quien la tenga puede leerla.", "它可以被複印，拿到的人都能讀。", "Có thể sao chép, và ai cầm nó cũng đọc được.", "Его можно скопировать, и прочтёт любой, у кого он есть."],
  cannot3: ["A signature shows who printed it, not whether the advice is right.", "서명은 누가 인쇄했는지만 알려 줍니다. 내용이 정확하다는 보증은 아닙니다.", "La firma dice quién la imprimió, no que los consejos sean correctos.", "簽名說明是誰印的，不代表內容一定正確。", "Chữ ký cho biết ai in, không có nghĩa là lời khuyên đúng.", "Подпись говорит, кто его напечатал, а не что советы верны."],
  cannot4: ["Our translations were drafted by machine and have not been reviewed by a professional. This is a demonstration and not for real patients.", "번역 초안은 AI가 작성했으며 전문가의 검수를 아직 받지 않았습니다. 시연용이므로 실제 환자에게 사용하지 마세요.", "Nuestras traducciones las redactó una máquina y ningún profesional las ha revisado. Es una demostración, no para pacientes reales.", "我們的翻譯由機器起草，尚未經專業人員審核。這是示範，請勿用於真實病人。", "Bản dịch do máy soạn, chưa được chuyên gia xem lại. Đây là bản trình diễn, không dùng cho bệnh nhân thật.", "Наши переводы подготовила машина, специалист их ещё не проверял. Это демонстрация, не для настоящих пациентов."],
  keep: ["Keep on this phone", "이 휴대폰에 저장", "Guardar en este teléfono", "保存在這部手機", "Giữ trên điện thoại này", "Сохранить на этом телефоне"],
  keptNow: ["Kept on this phone", "이 휴대폰에 저장했습니다", "Guardada en este teléfono", "已保存在這部手機", "Đã giữ trên điện thoại này", "Сохранено на этом телефоне"],
  keepFailed: ["This browser does not allow the page to save anything.", "이 브라우저에서는 저장할 수 없습니다.", "Este navegador no permite guardar nada.", "這個瀏覽器不允許保存。", "Trình duyệt này không cho phép lưu.", "Этот браузер не разрешает ничего сохранять."],
  remove: ["Remove it", "삭제", "Quitarla", "移除", "Xóa", "Удалить"],
  removeNamed: ["Remove {name}", "{name} 삭제", "Quitar {name}", "移除 {name}", "Xóa {name}", "Удалить: {name}"],
  another: ["Open another sheet", "다른 안내문 열기", "Abrir otra hoja", "打開另一張", "Mở tờ khác", "Открыть другой лист"],
  noVoice: ["This device has no voice for {language}, so it cannot read aloud.", "이 기기에 {language} 음성이 없어 읽어 드릴 수 없습니다.", "Este dispositivo no tiene voz para {language} y no puede leer en voz alta.", "這部裝置沒有{language}語音，無法朗讀。", "Thiết bị này không có giọng đọc {language} nên không thể đọc to.", "На устройстве нет голоса для языка «{language}», прочитать вслух нельзя."],
  whatHappened: ["What happened", "처리 과정 보기", "Qué pasó", "處理過程", "Điều gì đã xảy ra", "Что произошло"],
  youAsked: ["You asked", "질문", "Usted preguntó", "您的問題", "Quý vị đã hỏi", "Вы спросили"],
  notFinished: ["The helper could not finish. You can still read the printed lines.", "도우미가 답변을 완료하지 못했습니다. 안내문 항목은 그대로 볼 수 있습니다.", "El asistente no pudo terminar. Las líneas impresas siguen funcionando.", "小幫手未能完成。紙上的內容仍可使用。", "Trợ lý không thể hoàn tất. Các dòng in vẫn dùng được.", "Помощник не смог закончить. Печатные строки по-прежнему доступны."],

  // Trouble
  notOurs: ["This is not one of our codes", "이 서비스의 QR 코드가 아닙니다", "Este código no es nuestro", "這不是我們的方塊", "Đây không phải mã của chúng tôi", "Это не наш код"],
  notOursHow: ["It belongs to something else. Look for the square with the words “The whole helper is printed in this square” beside it.", "다른 용도의 QR 코드입니다. 옆에 “The whole helper is printed in this square”라고 적힌 QR 코드를 찾으세요.", "Pertenece a otra cosa. Busque el cuadro que tiene al lado las palabras «The whole helper is printed in this square».", "它屬於別的東西。請找旁邊寫著「The whole helper is printed in this square」的方塊。", "Mã này thuộc về thứ khác. Hãy tìm ô vuông có dòng chữ “The whole helper is printed in this square” bên cạnh.", "Он относится к чему-то другому. Найдите квадрат, рядом с которым написано «The whole helper is printed in this square»."],
  slipAlone: ["This is only the name", "이름만 들어 있는 QR 코드입니다", "Esto es solo el nombre", "這只是姓名", "Đây chỉ là phần tên", "Это только имя"],
  slipAloneHow: ["The small square on the corner holds a name. Point at the large square on the same page.", "모서리의 작은 QR 코드에는 이름만 들어 있습니다. 같은 종이에 있는 큰 QR 코드를 비추세요.", "El cuadro pequeño de la esquina guarda un nombre. Apunte al cuadro grande de la misma página.", "角落的小方塊只有姓名。請對準同一頁上的大方塊。", "Ô vuông nhỏ ở góc chỉ chứa tên. Hãy hướng vào ô vuông lớn trên cùng trang.", "В маленьком квадрате на углу только имя. Наведите на большой квадрат той же страницы."],
  noSquare: ["No square in this picture", "사진에서 QR 코드를 찾지 못했습니다", "No hay ningún cuadro en esta foto", "這張圖片裡沒有方塊", "Không có ô vuông trong ảnh này", "На этом снимке нет квадрата"],
  noSquareHow: ["Take the picture closer, with the paper flat and nothing over the square.", "종이를 평평하게 펴고 QR 코드가 가려지지 않게 더 가까이에서 찍어 주세요.", "Tome la foto más de cerca, con el papel plano y sin nada sobre el cuadro.", "請把紙攤平，不要遮住方塊，靠近一點再拍。", "Chụp gần hơn, để giấy phẳng và không che ô vuông.", "Снимите ближе, расправьте бумагу и ничем не закрывайте квадрат."],
  notPicture: ["This file is not a picture", "사진 파일이 아닙니다", "Este archivo no es una foto", "這個檔案不是圖片", "Tệp này không phải là ảnh", "Этот файл не снимок"],
  notPictureHow: ["Open a photo or a saved picture of the sheet.", "안내문을 찍은 사진이나 저장한 이미지를 여세요.", "Abra una foto o una imagen guardada de la hoja.", "請打開這張紙的照片或已儲存的圖片。", "Mở ảnh chụp hoặc ảnh đã lưu của tờ giấy.", "Откройте фотографию или сохранённое изображение листа."],
  damaged: ["This square is damaged", "QR 코드가 손상되었습니다", "Este cuadro está dañado", "這個方塊已損壞", "Ô vuông này bị hỏng", "Этот квадрат повреждён"],
  damagedHow: ["Part of it cannot be read, so nothing is shown. Flatten the paper, find better light and try again.", "일부를 읽을 수 없어 내용을 표시하지 않습니다. 종이를 펴고 밝은 곳에서 다시 시도해 주세요.", "Una parte no se puede leer, así que no se muestra nada. Alise el papel, busque mejor luz e inténtelo de nuevo.", "有一部分無法讀取，所以什麼都不顯示。請攤平紙張，到光線好的地方再試一次。", "Một phần không đọc được nên không hiển thị gì. Vuốt phẳng giấy, tìm chỗ sáng hơn rồi thử lại.", "Часть не читается, поэтому ничего не показано. Расправьте бумагу, найдите свет получше и попробуйте ещё раз."],
  newer: ["This sheet is newer than this reader", "새 버전에서 만든 안내문입니다", "Esta hoja es más nueva que este lector", "這張紙比閱讀器更新", "Tờ này mới hơn trình đọc này", "Этот лист новее, чем эта программа"],
  newerHow: ["Connect to the network once, open this page again and scan the sheet again.", "인터넷에 연결해 이 페이지를 다시 연 다음, 안내문을 다시 스캔하세요.", "Conéctese a la red una vez, abra de nuevo esta página y vuelva a escanear la hoja.", "請連上網路一次，重新打開這個頁面，再掃描一次。", "Hãy kết nối mạng một lần, mở lại trang này rồi quét lại tờ giấy.", "Подключитесь к сети один раз, откройте эту страницу снова и отсканируйте лист ещё раз."],
  changedHow: ["The words in the square do not match the words that were signed. Ask for a new sheet.", "QR 코드의 내용이 서명 당시와 다릅니다. 새 안내문을 요청하세요.", "Las palabras del cuadro no son las que se firmaron. Pida una hoja nueva.", "方塊裡的內容和簽署時不同。請索取一張新的。", "Nội dung trong ô vuông không phải nội dung đã ký. Hãy xin tờ mới.", "Слова в квадрате не те, что были подписаны. Попросите новый лист."],
  unclear: ["One line of this sheet cannot be read reliably", "정확히 읽을 수 없는 항목이 있습니다", "Una línea de esta hoja no se puede leer con seguridad", "這張紙有一行無法可靠讀取", "Một dòng của tờ này không thể đọc an toàn", "Одну строку этого листа нельзя прочитать надёжно"],
  unclearHow: ["To be safe, nothing is shown. Read the printed page, or ask whoever gave it to you.", "안전을 위해 내용을 표시하지 않습니다. 인쇄된 안내문을 직접 읽거나 발급한 곳에 문의하세요.", "Por eso no se muestra nada. Lea la página impresa o pregunte a quien se la dio.", "所以什麼都不顯示。請看印刷的紙，或詢問給您這張紙的人。", "Vì vậy không hiển thị gì. Hãy đọc trang in hoặc hỏi người đã đưa cho quý vị.", "Поэтому ничего не показано. Прочитайте напечатанную страницу или спросите того, кто вам её дал."],
  pastHow: ["Medicines and limits may have changed since then.", "그 후 약이나 기준이 바뀌었을 수 있습니다.", "Los medicamentos y los límites pueden haber cambiado desde entonces.", "之後藥物和限量可能已改變。", "Từ đó đến nay thuốc và giới hạn có thể đã thay đổi.", "С тех пор лекарства и пределы могли измениться."],
  unsignedHow: ["Anyone could have printed it. If you do not know where it came from, check before you follow it.", "누가 인쇄했는지 알 수 없습니다. 출처를 모른다면 안내를 따르기 전에 먼저 확인하세요.", "Cualquiera pudo imprimirla. Si no sabe de dónde viene, pregunte antes de seguirla.", "任何人都可能印出它。如果不知道它的來源，照做之前請先問清楚。", "Ai cũng có thể đã in nó. Nếu không rõ nguồn gốc, hãy hỏi trước khi làm theo.", "Его мог напечатать кто угодно. Если не знаете, откуда он, спросите, прежде чем ему следовать."],
  refused: ["The camera is off for this page", "카메라 사용이 차단되어 있습니다", "La cámara está desactivada para esta página", "這個頁面不能使用相機", "Máy ảnh đang tắt cho trang này", "Камера для этой страницы отключена"],
  refusedHow: ["Allow the camera in the browser's settings for this page, or open a picture instead.", "브라우저 설정에서 이 페이지의 카메라 사용을 허용하거나 사진을 여세요.", "Permita la cámara en los ajustes del navegador para esta página, o abra una foto.", "請在瀏覽器的頁面設定中允許相機，或改為打開圖片。", "Cho phép máy ảnh trong cài đặt trình duyệt của trang này, hoặc mở một ảnh.", "Разрешите камеру в настройках браузера для этой страницы или откройте снимок."],
  noCamera: ["No camera here", "사용할 수 있는 카메라가 없습니다", "Aquí no hay cámara", "這裡沒有相機", "Không có máy ảnh ở đây", "Здесь нет камеры"],
  noCameraHow: ["Take a picture of the sheet with any phone and open it here.", "휴대폰으로 안내문을 찍은 다음 여기에서 사진을 여세요.", "Tome una foto de la hoja con cualquier teléfono y ábrala aquí.", "用任何手機拍下這張紙，再從這裡打開。", "Chụp tờ giấy bằng bất kỳ điện thoại nào rồi mở ở đây.", "Сфотографируйте лист любым телефоном и откройте снимок здесь."],
  broken: ["The reader could not start", "스캔 화면을 시작할 수 없습니다", "El lector no pudo arrancar", "閱讀器無法啟動", "Trình đọc không khởi động được", "Программа чтения не запустилась"],
  brokenHow: ["A part of this page did not load. Connect to the network and open the page again.", "페이지 일부를 불러오지 못했습니다. 인터넷에 연결한 뒤 페이지를 다시 여세요.", "Una parte de esta página no se cargó. Conéctese a la red y ábrala de nuevo.", "頁面有一部分沒有載入。請連上網路，再重新打開。", "Một phần của trang chưa tải được. Hãy kết nối mạng và mở lại trang.", "Часть страницы не загрузилась. Подключитесь к сети и откройте её снова."],
  tryAgain: ["Try again", "다시 시도", "Intentar de nuevo", "再試一次", "Thử lại", "Попробовать снова"],
  showAnyway: ["Show it anyway", "그래도 보기", "Mostrarla de todos modos", "仍要查看", "Vẫn hiển thị", "Всё равно показать"],

  // Model settings
  settings: ["Model settings", "AI 모델 설정", "Ajustes del modelo", "模型設定", "Cài đặt mô hình", "Настройки модели"],
  whoAnswers: ["Who answers your questions", "질문에 답할 AI 모델", "Quién responde las preguntas libres", "由誰回答自由提問", "Ai trả lời câu hỏi tự do", "Кто отвечает на свободные вопросы"],
  site: ["This site's free model", "이 사이트의 무료 모델", "El modelo gratuito de este sitio", "本站的免費模型", "Mô hình miễn phí của trang này", "Бесплатная модель этого сайта"],
  siteHow: ["Nothing to set up. Your question and the lines of the sheet go to it over the network.", "별도 설정이 필요 없습니다. 질문과 안내문 내용이 인터넷으로 전송됩니다.", "No hay que configurar nada. Su pregunta y las líneas de la hoja se le envían por la red.", "不需設定。您的問題和紙上的內容會經網路傳給它。", "Không cần thiết lập. Câu hỏi và các dòng trên tờ giấy được gửi đến nó qua mạng.", "Настраивать нечего. Ваш вопрос и строки листа отправляются ей по сети."],
  own: ["Your own key", "내 API 키", "Su propia clave", "您自己的金鑰", "Khóa của quý vị", "Ваш собственный ключ"],
  ownHow: ["Your question and the lines of the sheet go to the company you choose. The key stays on this device.", "질문과 안내문 내용이 선택한 회사로 전송됩니다. API 키는 이 기기에만 저장됩니다.", "Su pregunta y las líneas van a la empresa que elija. La clave se queda en este dispositivo.", "您的問題和內容會傳給您選的公司。金鑰只留在這部裝置。", "Câu hỏi và các dòng được gửi đến công ty quý vị chọn. Khóa ở lại trên thiết bị này.", "Вопрос и строки идут в выбранную вами компанию. Ключ остаётся на этом устройстве."],
  device: ["The model in this browser", "브라우저 내장 모델", "El modelo de este navegador", "這個瀏覽器內建的模型", "Mô hình trong trình duyệt này", "Модель в этом браузере"],
  deviceHow: ["Works offline. Nothing leaves this device.", "인터넷 없이 사용할 수 있으며, 어떤 내용도 외부로 전송되지 않습니다.", "Funciona sin red. Nada sale de este dispositivo.", "不需網路。沒有任何內容離開這部裝置。", "Hoạt động không cần mạng. Không có gì rời khỏi thiết bị này.", "Работает без сети. Ничто не покидает это устройство."],
  none: ["No model", "AI 모델 사용 안 함", "Sin modelo", "不使用模型", "Không dùng mô hình", "Без модели"],
  noneHow: ["Answers come from the printed lines and simple rules. Works offline.", "안내문 항목과 간단한 규칙으로 답합니다. 인터넷이 필요 없습니다.", "Responden las líneas impresas y reglas sencillas. Funciona sin red.", "由紙上的內容和簡單規則回答。不需網路。", "Các dòng in và quy tắc đơn giản trả lời. Không cần mạng.", "Отвечают печатные строки и простые правила. Работает без сети."],
  notHere: ["Not in this browser", "이 브라우저에서는 지원하지 않습니다", "No está en este navegador", "這個瀏覽器沒有", "Không có trong trình duyệt này", "Нет в этом браузере"],
  notNow: ["Not reachable right now", "지금은 연결되지 않습니다", "No disponible en este momento", "目前無法連線", "Hiện không kết nối được", "Сейчас недоступна"],
  provider: ["Company", "회사", "Empresa", "公司", "Công ty", "Компания"],
  key: ["API key", "API 키", "Clave de API", "API 金鑰", "Khóa API", "Ключ API"],
  save: ["Save key", "API 키 저장", "Guardar clave", "儲存金鑰", "Lưu khóa", "Сохранить ключ"],
  forgetKey: ["Forget the key", "API 키 삭제", "Olvidar la clave", "移除金鑰", "Xóa khóa", "Удалить ключ"],
  keySaved: ["Key saved on this device", "API 키를 이 기기에 저장했습니다", "Clave guardada en este dispositivo", "金鑰已存在這部裝置", "Đã lưu khóa trên thiết bị này", "Ключ сохранён на этом устройстве"],
  keyEmpty: ["Type or paste a key first.", "먼저 API 키를 입력하거나 붙여 넣으세요.", "Primero escriba o pegue una clave.", "請先輸入或貼上金鑰。", "Hãy nhập hoặc dán khóa trước.", "Сначала введите или вставьте ключ."],
  signIn: ["Or sign in to get a key", "또는 로그인해서 API 키 받기", "O inicie sesión para obtener una clave", "或登入以取得金鑰", "Hoặc đăng nhập để lấy khóa", "Или войдите, чтобы получить ключ"],
  signInLeaves: ["Signing in leaves this page and closes the sheet. Keep it first, or scan it again after.", "로그인하면 다른 페이지로 이동하면서 안내문이 닫힙니다. 먼저 저장하거나 나중에 다시 스캔하세요.", "Al iniciar sesión saldrá de esta página y se cerrará la hoja. Guárdela antes o escanéela después.", "登入會離開這個頁面並關閉這張紙。請先保存，或之後再掃描一次。", "Đăng nhập sẽ rời trang này và đóng tờ giấy. Hãy giữ lại trước, hoặc quét lại sau.", "При входе вы покинете страницу, и лист закроется. Сохраните его заранее или отсканируйте снова."],
  done: ["Done", "완료", "Listo", "完成", "Xong", "Готово"],

  // The receipt
  receipt: ["Receipt", "처리 내역", "Recibo", "收據", "Biên nhận", "Чек"],
  didHeard: ["heard the question", "질문 접수", "oyó la pregunta", "聽到問題", "đã nghe câu hỏi", "услышал вопрос"],
  didSaid: ["answered", "답변", "respondió", "已回答", "đã trả lời", "ответил"],
  byAgents: ["Answered by the agents printed in the square", "QR 코드에 담긴 에이전트가 답했습니다", "Respondieron los agentes impresos en el cuadro", "由印在方塊裡的小幫手回答", "Do các trợ lý in trong ô vuông trả lời", "Ответили помощники, напечатанные в квадрате"],
  byCode: ["Answered from the printed lines, with no AI model", "AI 모델 없이 안내문 내용으로 답했습니다", "Respondido con las líneas impresas, sin modelo de IA", "未使用 AI 模型，由紙上的內容回答", "Trả lời từ các dòng in, không dùng mô hình AI", "Ответ по печатным строкам, без модели ИИ"],
  stopped: ["Stopped", "중지됨", "Detenido", "已停止", "Đã dừng", "Остановлено"],

  // Consent and calls
  itAsks: ["Question", "보내는 질문", "Se le pregunta", "會詢問它", "Nội dung hỏi", "Ему задают вопрос"],
  itSees: ["It will see", "전달되는 정보", "Verá", "它會看到", "Nó sẽ thấy", "Он увидит"],
  seesText: ["this question, nothing else", "이 질문만 전달됩니다", "solo esta pregunta", "只有這個問題", "chỉ câu hỏi này", "только этот вопрос"],
  seesName: ["this question, the sheet number and the name on the corner: {person}", "이 질문, 안내문 번호, 모서리에 적힌 이름: {person}", "esta pregunta, el número de la hoja y el nombre de la esquina: {person}", "這個問題、紙的編號，以及角落的姓名：{person}", "câu hỏi này, số tờ giấy và tên ở góc: {person}", "этот вопрос, номер листа и имя на уголке: {person}"],
  doThis: ["Do this?", "실행할까요?", "¿Hacer esto?", "要執行嗎？", "Thực hiện việc này?", "Выполнить это?"],
  yes: ["Yes, do it", "네, 실행합니다", "Sí, hacerlo", "是，執行", "Có, thực hiện", "Да, выполнить"],

  // A plain agent
  signedUnlisted: ["Signed, but we could not find a public list that says whose key this is.", "서명은 있지만 서명 키의 소유자를 확인할 공개 목록을 찾지 못했습니다.", "Firmado, pero no encontramos una lista pública que nombre esta clave.", "已簽署，但找不到列出這把金鑰的公開名單。", "Đã ký, nhưng không tìm thấy danh sách công khai nào ghi khóa này.", "Подписано, но мы не нашли открытого списка с этим ключом."],
  cameraBusy: ["The camera did not start", "카메라가 켜지지 않았습니다", "La cámara no arrancó", "相機沒有啟動", "Máy ảnh không khởi động", "Камера не включилась"],
  cameraBusyHow: ["Another app may be using it. Close that app and try again.", "다른 앱이 카메라를 사용 중일 수 있습니다. 그 앱을 닫고 다시 시도해 주세요.", "Puede que otra aplicación la esté usando. Ciérrela y vuelva a intentarlo.", "可能有其他應用程式正在使用。請關閉後再試一次。", "Có thể ứng dụng khác đang dùng. Hãy đóng ứng dụng đó và thử lại.", "Возможно, её использует другое приложение. Закройте его и попробуйте снова."],
  yourQuestion: ["Your question", "질문 입력", "Su pregunta", "您的問題", "Câu hỏi", "Ваш вопрос"],
  hello: ["This helper can only point to the lines on this sheet, so ask about something printed here.", "이 도우미는 안내문에 적힌 내용만 찾아 드립니다. 안내문에 대해 물어보세요.", "Este asistente solo puede señalar las líneas de esta hoja. Pregunte sobre alguna.", "這個小幫手只能指出這張紙上的內容。請詢問紙上的事。", "Trợ lý này chỉ có thể chỉ vào các dòng trên tờ giấy này. Hãy hỏi về một dòng.", "Этот помощник может только указать на строки этого листа. Спросите об одной из них."],
  onlySix: ["Without a model, this helper understands English, Korean, Spanish, Chinese, Vietnamese and Russian.", "AI 모델을 사용하지 않을 때는 영어, 한국어, 스페인어, 중국어, 베트남어, 러시아어만 지원합니다.", "Sin un modelo, este asistente entiende inglés, coreano, español, chino, vietnamita y ruso.", "沒有模型時，這個小幫手只懂英文、韓文、西班牙文、中文、越南文和俄文。", "Khi không có mô hình, trợ lý này hiểu tiếng Anh, Hàn, Tây Ban Nha, Trung, Việt và Nga.", "Без модели этот помощник понимает английский, корейский, испанский, китайский, вьетнамский и русский."],
  noHelper: ["The helper could not answer.", "도우미가 답하지 못했습니다.", "El asistente no pudo responder.", "小幫手無法回答。", "Trợ lý không thể trả lời.", "Помощник не смог ответить."],
  itKnows: ["This information was printed on {date} and may have changed since.", "{date}에 인쇄된 내용입니다. 그 뒤로 바뀌었을 수 있습니다.", "Lo que sabe se imprimió el {date}. Puede haber cambiado.", "它知道的內容印於 {date}，之後可能已改變。", "Những gì nó biết được in ngày {date}. Có thể đã thay đổi.", "Эти сведения напечатаны {date}; с тех пор они могли измениться."],
  itHasNoCopy: ["No facts were printed with this helper, so it only has its own instructions.", "함께 인쇄된 정보가 없어 도우미의 기본 지침만으로 답합니다.", "No se imprimieron datos con él. Solo conoce sus propias instrucciones.", "沒有隨附印刷的資料。它只知道自己的說明。", "Không có dữ liệu nào được in kèm. Nó chỉ biết hướng dẫn của mình.", "С ним не напечатаны данные. Он знает только свои инструкции."],
  goHome: ["You cannot order, book or change anything from paper. Please use the helper's own site.", "종이로는 주문, 예약, 변경을 할 수 없습니다. 해당 사이트에서 진행하세요.", "El papel no puede pedir, reservar ni cambiar nada. Para eso, vaya a su propio sitio.", "紙張不能下單、預訂或更改。這些請到它自己的網站。", "Tờ giấy không thể đặt hàng, đặt chỗ hay thay đổi gì. Việc đó hãy làm trên trang riêng của nó.", "Бумага не может заказать, забронировать или изменить что-либо. Для этого откройте его собственный сайт."],
  goHomeNoSite: ["You cannot order, book or change anything from paper. That has to be done on the helper's own site, and the square does not include its address.", "종이로는 주문, 예약, 변경을 할 수 없습니다. 해당 사이트에서 진행해야 하며, 사이트 주소는 QR 코드에 들어 있지 않습니다.", "El papel no puede pedir, reservar ni cambiar nada. Eso se hace en su propio sitio. El cuadro no dice cuál es.", "紙張不能下單、預訂或更改。這些要在它自己的網站上做。方塊裡沒有網址。", "Tờ giấy không thể đặt hàng, đặt chỗ hay thay đổi gì. Việc đó làm trên trang riêng của nó. Ô vuông không ghi địa chỉ.", "Бумага не может заказать, забронировать или изменить что-либо. Это делается на собственном сайте. Адрес в квадрате не указан."],
  visit: ["Open {site}", "{site} 열기", "Abrir {site}", "打開 {site}", "Mở {site}", "Открыть {site}"],
  youCanAsk: ["You can ask", "질문 예시", "Puede preguntar", "您可以問", "Quý vị có thể hỏi", "Можно спросить"],
  needsModel: ["This helper needs a model to answer. Choose one in Model settings.", "이 도우미와 대화하려면 AI 모델이 필요합니다. AI 모델 설정에서 선택하세요.", "Este asistente necesita un modelo para hablar. Elija uno en Ajustes del modelo.", "這個小幫手需要模型才能對話。請在模型設定中選擇。", "Trợ lý này cần một mô hình để trò chuyện. Hãy chọn trong Cài đặt mô hình.", "Этому помощнику нужна модель. Выберите её в настройках модели."],
  unsignedPlain: ["Not signed. Nobody vouches for this helper.", "서명이 없어 이 도우미의 출처를 보증할 수 없습니다.", "Sin firma. Nadie responde por este asistente.", "未簽名。沒有人為這個小幫手擔保。", "Không có chữ ký. Không ai bảo đảm cho trợ lý này.", "Не подписано. За этого помощника никто не ручается."],

  // Three questions for the paper notes
  askBedtime: ["What do I take at bedtime?", "자기 전에 무슨 약을 먹나요?", "¿Qué tomo a la hora de acostarme?", "睡前要吃什麼藥？", "Trước khi ngủ uống thuốc gì?", "Что принять на ночь?"],
  askTonight: ["What do I take this evening?", "저녁에 무슨 약을 먹나요?", "¿Qué tomo esta noche?", "晚上要吃什麼藥？", "Tối nay uống thuốc gì?", "Что принимать вечером?"],
  askMorning: ["What do I take in the morning?", "아침에 무슨 약을 먹나요?", "¿Qué tomo por la mañana?", "早上要吃什麼藥？", "Buổi sáng uống thuốc gì?", "Что принимать утром?"],
  askCanTake: ["Can I take {name}?", "{name} 먹어도 되나요?", "¿Puedo tomar {name}?", "可以吃 {name} 嗎？", "Uống {name} được không?", "Можно принимать {name}?"],
  askWeight: ["When do I call about weight?", "체중이 얼마나 늘면 전화하나요?", "¿Cuándo llamo por el peso?", "體重增加多少要打電話？", "Tăng cân bao nhiêu thì gọi?", "Вес: когда звонить?"],
  askVisit: ["When is the next visit?", "다음 진료는 언제인가요?", "¿Cuándo es la próxima cita?", "下次看診是什麼時候？", "Lần khám tới là khi nào?", "Когда следующий приём?"],
  askFood: ["Which food should I throw out?", "어떤 음식을 버려야 하나요?", "¿Qué comida tiro?", "哪些食物要丟掉？", "Phải bỏ thức ăn nào?", "Какую еду выбросить?"],
  askWater: ["Can I drink the tap water?", "수돗물을 마셔도 되나요?", "¿Puedo beber agua del grifo?", "可以喝自來水嗎？", "Uống nước máy được không?", "Можно пить воду из-под крана?"],
  askShelter: ["Where is the shelter?", "대피소가 어디인가요?", "¿Dónde está el refugio?", "避難所在哪裡？", "Nơi trú ẩn ở đâu?", "Где убежище?"],
  askCall: ["Who do I call?", "어디로 전화해야 하나요?", "¿A quién llamo?", "要打給誰？", "Gọi cho ai?", "Кому звонить?"],
};

/** Every key of this table, for the tests. */
export const KEYS = Object.keys(WORDS);
/** Every string of one language, so the font maker can see which characters the screens need. @param {string} lang */
export const allWords = (lang) => KEYS.map((key) => WORDS[key][ORDER.indexOf(lang)]);

/**
 * Say an interface word. `n` picks the plural form where a language has several.
 * @param {string} key @param {string} lang @param {Record<string, string | number>} [values]
 */
export function t(key, lang, values = {}) {
  const row = WORDS[key];
  if (!row) throw new Error(`No interface word "${key}"`);
  const forms = row[Math.max(0, ORDER.indexOf(lang))].split("|");
  const text = forms.length === 1 ? forms[0] : forms[pluralAt(lang, Number(values.n), forms.length)];
  return text.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
}

/** Which plural form a count takes: one, few, many as the language orders them. @param {string} lang @param {number} n @param {number} forms */
function pluralAt(lang, n, forms) {
  const rule = new Intl.PluralRules(lang).select(n);
  const at = rule === "one" ? 0 : rule === "few" ? 1 : forms - 1;
  return Math.min(at, forms - 1);
}

/** A printed date ("2027-04-08") in the reader's language. @param {string} iso @param {string} lang */
export function sayDate(iso, lang) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-Hant" : lang === "en" ? "en-US" : lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

/** Learning how a language writes the time takes a phone a moment, so once for each. @type {Map<string, Intl.DateTimeFormat>} */
const clocks = new Map();

/** The clock as people in that language write it. @param {Date} now @param {string} lang */
export function sayTime(now, lang) {
  const clock = clocks.get(lang) || new Intl.DateTimeFormat(lang === "zh" ? "zh-Hant" : lang === "en" ? "en-US" : lang, { hour: "numeric", minute: "2-digit" });
  clocks.set(lang, clock);
  return clock.format(now);
}
