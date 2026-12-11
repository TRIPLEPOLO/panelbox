'use strict';
// Panel Box translations for Settings › Windows notifications (the companion reads new Windows notifications out). See
// docs/DEVELOPMENT.md for the locale checks. Loads after locale-zz-night.js and uses its deep merge (check-release.py parses the literal below).
window.PhoneBoxLocaleData = Object.assign(pbNightMerge(window.PhoneBoxLocaleData || {}, {
  "en": {
    "strings": {
      "s.winNotify.title": "Windows notifications",
      "s.winNotify.enable": "Show new Windows notifications on the panel (the companion reads them out)",
      "s.winNotify.hint": "Only the app name, the title and the text of new notifications reach the paired panel, from the last few minutes: no images, buttons or links. They are read from Windows' own notification list on this computer and are not kept. Ignored apps never leave the computer.",
      "s.winNotify.ignore": "Apps to ignore, one per line"
    }
  },
  "tr": {
    "strings": {
      "s.winNotify.title": "Windows bildirimleri",
      "s.winNotify.enable": "Yeni Windows bildirimlerini panelde göster (yardımcı karakter okur)",
      "s.winNotify.hint": "Eşlenmiş panele yalnızca son birkaç dakikadaki yeni bildirimlerin uygulama adı, başlığı ve metni gider: resim, düğme veya bağlantı yok. Bu bilgisayarda Windows'un kendi bildirim listesinden okunur ve saklanmaz. Yok sayılan uygulamalar bilgisayardan hiç çıkmaz.",
      "s.winNotify.ignore": "Yok sayılacak uygulamalar, her satıra bir tane"
    }
  },
  "de": {
    "strings": {
      "s.winNotify.title": "Windows-Benachrichtigungen",
      "s.winNotify.enable": "Neue Windows-Benachrichtigungen auf dem Panel zeigen (der Begleiter liest sie vor)",
      "s.winNotify.hint": "Nur der App-Name, der Titel und der Text neuer Benachrichtigungen der letzten Minuten erreichen das gekoppelte Panel: keine Bilder, Schaltflächen oder Links. Sie werden aus der Benachrichtigungsliste von Windows auf diesem Computer gelesen und nicht gespeichert. Ignorierte Apps verlassen den Computer nie.",
      "s.winNotify.ignore": "Zu ignorierende Apps, eine pro Zeile"
    }
  },
  "fr": {
    "strings": {
      "s.winNotify.title": "Notifications Windows",
      "s.winNotify.enable": "Afficher les nouvelles notifications Windows sur le panneau (le compagnon les lit)",
      "s.winNotify.hint": "Seuls le nom de l'application, le titre et le texte des nouvelles notifications des dernières minutes parviennent au panneau associé : ni images, ni boutons, ni liens. Elles sont lues dans la liste de notifications de Windows sur cet ordinateur et ne sont pas conservées. Les applications ignorées ne quittent jamais l'ordinateur.",
      "s.winNotify.ignore": "Applications à ignorer, une par ligne"
    }
  },
  "es": {
    "strings": {
      "s.winNotify.title": "Notificaciones de Windows",
      "s.winNotify.enable": "Mostrar las notificaciones nuevas de Windows en el panel (la mascota las lee)",
      "s.winNotify.hint": "Al panel emparejado solo llegan el nombre de la aplicación, el título y el texto de las notificaciones nuevas de los últimos minutos: ni imágenes, ni botones, ni enlaces. Se leen de la lista de notificaciones del propio Windows en este ordenador y no se guardan. Las aplicaciones ignoradas nunca salen del ordenador.",
      "s.winNotify.ignore": "Aplicaciones que ignorar, una por línea"
    }
  },
  "it": {
    "strings": {
      "s.winNotify.title": "Notifiche di Windows",
      "s.winNotify.enable": "Mostra le nuove notifiche di Windows sul pannello (il compagno le legge)",
      "s.winNotify.hint": "Al pannello associato arrivano solo il nome dell'app, il titolo e il testo delle nuove notifiche degli ultimi minuti: niente immagini, pulsanti o link. Vengono lette dall'elenco delle notifiche di Windows su questo computer e non vengono conservate. Le app ignorate non lasciano mai il computer.",
      "s.winNotify.ignore": "App da ignorare, una per riga"
    }
  },
  "pt": {
    "strings": {
      "s.winNotify.title": "Notificações do Windows",
      "s.winNotify.enable": "Mostrar as novas notificações do Windows no painel (o companheiro lê-as)",
      "s.winNotify.hint": "Ao painel emparelhado chegam apenas o nome da aplicação, o título e o texto das novas notificações dos últimos minutos: sem imagens, botões ou ligações. São lidas da lista de notificações do próprio Windows neste computador e não são guardadas. As aplicações ignoradas nunca saem do computador.",
      "s.winNotify.ignore": "Aplicações a ignorar, uma por linha"
    }
  },
  "pt-BR": {
    "strings": {
      "s.winNotify.title": "Notificações do Windows",
      "s.winNotify.enable": "Mostrar as novas notificações do Windows no painel (o companheiro as lê)",
      "s.winNotify.hint": "Ao painel pareado chegam apenas o nome do app, o título e o texto das novas notificações dos últimos minutos: sem imagens, botões ou links. Elas são lidas da lista de notificações do próprio Windows neste computador e não são guardadas. Apps ignorados nunca saem do computador.",
      "s.winNotify.ignore": "Apps a ignorar, um por linha"
    }
  },
  "ro": {
    "strings": {
      "s.winNotify.title": "Notificări Windows",
      "s.winNotify.enable": "Afișează notificările Windows noi pe panou (însoțitorul le citește)",
      "s.winNotify.hint": "Pe panoul asociat ajung doar numele aplicației, titlul și textul notificărilor noi din ultimele minute: fără imagini, butoane sau linkuri. Sunt citite din lista de notificări a Windows de pe acest computer și nu sunt păstrate. Aplicațiile ignorate nu părăsesc niciodată computerul.",
      "s.winNotify.ignore": "Aplicații de ignorat, câte una pe linie"
    }
  },
  "nl": {
    "strings": {
      "s.winNotify.title": "Windows-meldingen",
      "s.winNotify.enable": "Nieuwe Windows-meldingen op het paneel tonen (de metgezel leest ze voor)",
      "s.winNotify.hint": "Alleen de appnaam, de titel en de tekst van nieuwe meldingen van de laatste minuten bereiken het gekoppelde paneel: geen afbeeldingen, knoppen of links. Ze worden gelezen uit de eigen meldingenlijst van Windows op deze computer en niet bewaard. Genegeerde apps verlaten de computer nooit.",
      "s.winNotify.ignore": "Te negeren apps, één per regel"
    }
  },
  "pl": {
    "strings": {
      "s.winNotify.title": "Powiadomienia systemu Windows",
      "s.winNotify.enable": "Pokazuj nowe powiadomienia systemu Windows na panelu (towarzysz je odczytuje)",
      "s.winNotify.hint": "Do sparowanego panelu trafiają tylko nazwa aplikacji, tytuł i tekst nowych powiadomień z ostatnich kilku minut: bez obrazów, przycisków i linków. Są odczytywane z listy powiadomień systemu Windows na tym komputerze i nie są przechowywane. Ignorowane aplikacje nigdy nie opuszczają komputera.",
      "s.winNotify.ignore": "Aplikacje do zignorowania, po jednej w wierszu"
    }
  },
  "ru": {
    "strings": {
      "s.winNotify.title": "Уведомления Windows",
      "s.winNotify.enable": "Показывать новые уведомления Windows на панели (их зачитывает помощник)",
      "s.winNotify.hint": "На сопряжённую панель передаются только название приложения, заголовок и текст новых уведомлений за последние минуты: без изображений, кнопок и ссылок. Они читаются из собственного списка уведомлений Windows на этом компьютере и не сохраняются. Игнорируемые приложения никогда не покидают компьютер.",
      "s.winNotify.ignore": "Игнорируемые приложения, по одному в строке"
    }
  },
  "el": {
    "strings": {
      "s.winNotify.title": "Ειδοποιήσεις Windows",
      "s.winNotify.enable": "Εμφάνιση νέων ειδοποιήσεων Windows στον πίνακα (τις διαβάζει ο σύντροφος)",
      "s.winNotify.hint": "Στον συζευγμένο πίνακα φτάνουν μόνο το όνομα της εφαρμογής, ο τίτλος και το κείμενο των νέων ειδοποιήσεων των τελευταίων λεπτών: χωρίς εικόνες, κουμπιά ή συνδέσμους. Διαβάζονται από τη λίστα ειδοποιήσεων των Windows σε αυτόν τον υπολογιστή και δεν αποθηκεύονται. Οι εφαρμογές που αγνοούνται δεν φεύγουν ποτέ από τον υπολογιστή.",
      "s.winNotify.ignore": "Εφαρμογές προς παράβλεψη, μία ανά γραμμή"
    }
  },
  "vi": {
    "strings": {
      "s.winNotify.title": "Thông báo Windows",
      "s.winNotify.enable": "Hiển thị thông báo Windows mới trên bảng (bạn đồng hành sẽ đọc chúng)",
      "s.winNotify.hint": "Chỉ tên ứng dụng, tiêu đề và nội dung của các thông báo mới trong vài phút gần đây được gửi tới bảng đã ghép nối: không có hình ảnh, nút hay liên kết. Chúng được đọc từ danh sách thông báo của chính Windows trên máy tính này và không được lưu lại. Ứng dụng bị bỏ qua không bao giờ rời khỏi máy tính.",
      "s.winNotify.ignore": "Ứng dụng cần bỏ qua, mỗi dòng một ứng dụng"
    }
  },
  "zh": {
    "strings": {
      "s.winNotify.title": "Windows 通知",
      "s.winNotify.enable": "在面板上显示新的 Windows 通知（由小伙伴读出）",
      "s.winNotify.hint": "只有最近几分钟内新通知的应用名称、标题和文本会发送到已配对的面板：不含图片、按钮或链接。它们读取自这台电脑上 Windows 自己的通知列表，并且不会被保存。被忽略的应用永远不会离开这台电脑。",
      "s.winNotify.ignore": "要忽略的应用，每行一个"
    }
  },
  "ja": {
    "strings": {
      "s.winNotify.title": "Windows の通知",
      "s.winNotify.enable": "新しい Windows の通知をパネルに表示する（相棒が読み上げます）",
      "s.winNotify.hint": "ペアリングしたパネルに届くのは、直近数分間の新しい通知のアプリ名、タイトル、本文だけです。画像、ボタン、リンクは含みません。このコンピューター上の Windows 自身の通知一覧から読み取り、保存はしません。無視するアプリの通知がコンピューターの外に出ることはありません。",
      "s.winNotify.ignore": "無視するアプリ（1 行に 1 つ）"
    }
  },
  "ko": {
    "strings": {
      "s.winNotify.title": "Windows 알림",
      "s.winNotify.enable": "새 Windows 알림을 패널에 표시 (동반자가 읽어 줍니다)",
      "s.winNotify.hint": "페어링된 패널에는 최근 몇 분 동안의 새 알림의 앱 이름, 제목, 텍스트만 전달됩니다. 이미지, 버튼, 링크는 없습니다. 이 컴퓨터에 있는 Windows 자체 알림 목록에서 읽으며 저장하지 않습니다. 무시한 앱은 컴퓨터 밖으로 나가지 않습니다.",
      "s.winNotify.ignore": "무시할 앱, 한 줄에 하나씩"
    }
  },
  "id": {
    "strings": {
      "s.winNotify.title": "Notifikasi Windows",
      "s.winNotify.enable": "Tampilkan notifikasi Windows baru di panel (pendamping membacakannya)",
      "s.winNotify.hint": "Hanya nama aplikasi, judul, dan teks notifikasi baru dari beberapa menit terakhir yang sampai ke panel yang dipasangkan: tanpa gambar, tombol, atau tautan. Notifikasi dibaca dari daftar notifikasi Windows sendiri di komputer ini dan tidak disimpan. Aplikasi yang diabaikan tidak pernah keluar dari komputer.",
      "s.winNotify.ignore": "Aplikasi yang diabaikan, satu per baris"
    }
  },
  "th": {
    "strings": {
      "s.winNotify.title": "การแจ้งเตือนของ Windows",
      "s.winNotify.enable": "แสดงการแจ้งเตือนใหม่ของ Windows บนแผง (ผู้ช่วยตัวน้อยจะอ่านให้)",
      "s.winNotify.hint": "แผงที่จับคู่ไว้จะได้รับเพียงชื่อแอป ชื่อเรื่อง และข้อความของการแจ้งเตือนใหม่ในช่วงไม่กี่นาทีล่าสุดเท่านั้น ไม่มีรูปภาพ ปุ่ม หรือลิงก์ ข้อมูลอ่านจากรายการแจ้งเตือนของ Windows เองบนคอมพิวเตอร์เครื่องนี้และไม่ถูกเก็บไว้ แอปที่ละเว้นจะไม่ออกจากคอมพิวเตอร์เลย",
      "s.winNotify.ignore": "แอปที่จะละเว้น บรรทัดละหนึ่งแอป"
    }
  },
  "uk": {
    "strings": {
      "s.winNotify.title": "Сповіщення Windows",
      "s.winNotify.enable": "Показувати нові сповіщення Windows на панелі (їх зачитує помічник)",
      "s.winNotify.hint": "На спарену панель надходять лише назва застосунку, заголовок і текст нових сповіщень за останні хвилини: без зображень, кнопок і посилань. Вони читаються з власного списку сповіщень Windows на цьому комп’ютері й не зберігаються. Ігноровані застосунки ніколи не покидають комп’ютер.",
      "s.winNotify.ignore": "Застосунки, які слід ігнорувати, по одному в рядку"
    }
  },
  "hi": {
    "strings": {
      "s.winNotify.title": "Windows सूचनाएँ",
      "s.winNotify.enable": "नई Windows सूचनाएँ पैनल पर दिखाएँ (साथी उन्हें पढ़कर सुनाता है)",
      "s.winNotify.hint": "जोड़े गए पैनल तक पिछले कुछ मिनटों की नई सूचनाओं का केवल ऐप नाम, शीर्षक और पाठ पहुँचता है: कोई चित्र, बटन या लिंक नहीं। इन्हें इसी कंप्यूटर पर Windows की अपनी सूचना सूची से पढ़ा जाता है और सहेजा नहीं जाता। अनदेखे ऐप कभी कंप्यूटर से बाहर नहीं जाते।",
      "s.winNotify.ignore": "अनदेखा करने वाले ऐप, प्रति पंक्ति एक"
    }
  },
  "cs": {
    "strings": {
      "s.winNotify.title": "Oznámení Windows",
      "s.winNotify.enable": "Zobrazovat nová oznámení Windows na panelu (společník je přečte)",
      "s.winNotify.hint": "Na spárovaný panel se dostane jen název aplikace, nadpis a text nových oznámení z posledních několika minut: žádné obrázky, tlačítka ani odkazy. Čtou se z vlastního seznamu oznámení Windows na tomto počítači a neukládají se. Ignorované aplikace počítač nikdy neopustí.",
      "s.winNotify.ignore": "Aplikace k ignorování, jedna na řádek"
    }
  },
  "ar": {
    "strings": {
      "s.winNotify.title": "إشعارات Windows",
      "s.winNotify.enable": "عرض إشعارات Windows الجديدة على اللوحة (يقرؤها الرفيق)",
      "s.winNotify.hint": "لا يصل إلى اللوحة المقترنة سوى اسم التطبيق والعنوان ونص الإشعارات الجديدة خلال الدقائق القليلة الأخيرة: بلا صور أو أزرار أو روابط. تُقرأ من قائمة إشعارات Windows نفسها على هذا الكمبيوتر ولا تُحفظ. التطبيقات المتجاهلة لا تغادر الكمبيوتر أبدًا.",
      "s.winNotify.ignore": "التطبيقات المراد تجاهلها، واحد في كل سطر"
    }
  },
  "zh-Hant": {
    "strings": {
      "s.winNotify.title": "Windows 通知",
      "s.winNotify.enable": "在面板上顯示新的 Windows 通知（由小夥伴讀出）",
      "s.winNotify.hint": "只有最近幾分鐘內新通知的應用程式名稱、標題和文字會傳送到已配對的面板：不含圖片、按鈕或連結。它們讀取自這台電腦上 Windows 自己的通知清單，並且不會被保存。被忽略的應用程式永遠不會離開這台電腦。",
      "s.winNotify.ignore": "要忽略的應用程式，每行一個"
    }
  }
}));
