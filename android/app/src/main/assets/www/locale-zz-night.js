// PhoneBox interface translations for the "night" rule action. See docs/DEVELOPMENT.md for the locale checks.
// Merged deeply into the other packs: a plain top-level assign would replace whole language entries, and this file
// loads last among the locale-*.js files (check-release.py parses the literal below).
function pbNightMerge(prev, extra) {
  const next = { ...prev };
  for (const [lang, pack] of Object.entries(extra)) {
    const old = next[lang] || {};
    next[lang] = {
      ...old,
      ...(pack.strings && { strings: { ...old.strings, ...pack.strings } }),
      ...(pack.catalog && { catalog: { ...old.catalog, ...pack.catalog } }),
      ...(pack.panel && { panel: { ...old.panel, ...pack.panel } }),
    };
  }
  return next;
}
window.PhoneBoxLocaleData = Object.assign(pbNightMerge(window.PhoneBoxLocaleData || {}, {
  "en": {
    "strings": {
      "s.r.onlyWhileNight": "Only while it lasts (then the night screen turns off)",
      "s.night.followLight": "Follow the room light (light sensor): readable in a lit room, dim in the dark"
    }
  },
  "tr": {
    "strings": {
      "s.r.onlyWhileNight": "Yalnızca sürdüğü sürece (sonra gece ekranı kapanır)",
      "s.night.followLight": "Oda ışığını izle (ışık sensörü): aydınlıkta okunur, karanlıkta loş"
    },
    "catalog": {
      "show the night screen": "gece ekranını göster",
      "🌑 Away → night screen": "🌑 Uzakta → gece ekranı"
    }
  },
  "de": {
    "strings": {
      "s.r.onlyWhileNight": "Nur solange es dauert (dann geht der Nachtbildschirm aus)",
      "s.night.followLight": "Dem Raumlicht folgen (Lichtsensor): im hellen Raum lesbar, im Dunkeln gedämpft"
    },
    "catalog": {
      "show the night screen": "Den Nachtbildschirm anzeigen",
      "🌑 Away → night screen": "🌑 Abwesend → Nachtbildschirm"
    }
  },
  "fr": {
    "strings": {
      "s.r.onlyWhileNight": "Seulement pendant qu'il dure (puis l'écran de nuit se coupe)",
      "s.night.followLight": "Suivre la lumière de la pièce (capteur de luminosité) : lisible dans une pièce éclairée, tamisé dans le noir"
    },
    "catalog": {
      "show the night screen": "Afficher l'écran de nuit",
      "🌑 Away → night screen": "🌑 Absent → écran de nuit"
    }
  },
  "es": {
    "strings": {
      "s.r.onlyWhileNight": "Solo mientras dure (después se apaga la pantalla nocturna)",
      "s.night.followLight": "Seguir la luz del cuarto (sensor de luz): legible con luz, suave a oscuras"
    },
    "catalog": {
      "show the night screen": "Mostrar la pantalla nocturna",
      "🌑 Away → night screen": "🌑 Ausente → pantalla nocturna"
    }
  },
  "it": {
    "strings": {
      "s.r.onlyWhileNight": "Solo finché dura (poi lo schermo notturno si spegne)",
      "s.night.followLight": "Segui la luce della stanza (sensore di luce): leggibile con luce, tenue al buio"
    },
    "catalog": {
      "show the night screen": "Mostra la schermata notturna",
      "🌑 Away → night screen": "🌑 Assente → schermata notturna"
    }
  },
  "pt": {
    "strings": {
      "s.r.onlyWhileNight": "Apenas enquanto dura (depois a tela noturna desliga)",
      "s.night.followLight": "Seguir a luz da divisão (sensor de luz): legível com luz, suave no escuro"
    },
    "catalog": {
      "show the night screen": "Mostrar a tela noturna",
      "🌑 Away → night screen": "🌑 Ausente → tela noturna"
    }
  },
  "pt-BR": {
    "strings": {
      "s.r.onlyWhileNight": "Apenas enquanto durar (depois a tela noturna desliga)",
      "s.night.followLight": "Seguir a luz do ambiente (sensor de luz): legível com luz, suave no escuro"
    },
    "catalog": {
      "show the night screen": "Mostrar a tela noturna",
      "🌑 Away → night screen": "🌑 Ausente → tela noturna"
    }
  },
  "nl": {
    "strings": {
      "s.r.onlyWhileNight": "Alleen zolang het duurt (dan gaat het nachtscherm uit)",
      "s.night.followLight": "De kamerverlichting volgen (lichtsensor): leesbaar in een lichte kamer, gedimd in het donker"
    },
    "catalog": {
      "show the night screen": "Het nachtscherm tonen",
      "🌑 Away → night screen": "🌑 Afwezig → nachtscherm"
    }
  },
  "pl": {
    "strings": {
      "s.r.onlyWhileNight": "Tylko dopóki trwa (wtedy wyłącza się ekran nocny)",
      "s.night.followLight": "Dopasuj do światła w pokoju (czujnik światła): czytelny przy świetle, przygaszony w ciemności"
    },
    "catalog": {
      "show the night screen": "Pokaż ekran nocny",
      "🌑 Away → night screen": "🌑 Nieobecny → ekran nocny"
    }
  },
  "ru": {
    "strings": {
      "s.r.onlyWhileNight": "Только пока оно длится (затем ночной экран отключается)",
      "s.night.followLight": "Следовать освещению комнаты (датчик света): читаемо при свете, приглушённо в темноте"
    },
    "catalog": {
      "show the night screen": "показать ночной экран",
      "🌑 Away → night screen": "🌑 Отошел → ночной экран"
    }
  },
  "el": {
    "strings": {
      "s.r.onlyWhileNight": "Μόνο όσο διαρκεί (μετά σβήνει η νυχτερινή οθόνη)",
      "s.night.followLight": "Ακολουθεί το φως του δωματίου (αισθητήρας φωτός): ευανάγνωστο στο φως, χαμηλό στο σκοτάδι"
    },
    "catalog": {
      "show the night screen": "εμφάνιση της νυχτερινής οθόνης",
      "🌑 Away → night screen": "🌑 Μακριά → νυχτερινή οθόνη"
    }
  },
  "vi": {
    "strings": {
      "s.r.onlyWhileNight": "Chỉ trong lúc điều kiện đúng (rồi tắt màn hình đêm)",
      "s.night.followLight": "Theo ánh sáng phòng (cảm biến ánh sáng): dễ đọc khi sáng, dịu khi tối"
    },
    "catalog": {
      "show the night screen": "hiện màn hình đêm",
      "🌑 Away → night screen": "🌑 Vắng mặt → màn hình đêm"
    }
  },
  "zh": {
    "strings": {
      "s.r.onlyWhileNight": "只在它持续的时间内(然后夜屏关闭)",
      "s.night.followLight": "跟随房间光线（光线传感器）：明亮时清晰可读，黑暗时柔和"
    },
    "catalog": {
      "show the night screen": "显示夜间屏幕",
      "🌑 Away → night screen": "🌑 离开 → 夜间屏幕"
    }
  },
  "ja": {
    "strings": {
      "s.r.onlyWhileNight": "持続する間のみ (その後夜間画面はオフに)",
      "s.night.followLight": "部屋の明るさに合わせる（光センサー）：明るい部屋では読みやすく、暗いときは控えめに"
    },
    "catalog": {
      "show the night screen": "夜間画面を表示",
      "🌑 Away → night screen": "🌑 不在 → 夜間画面"
    }
  },
  "ko": {
    "strings": {
      "s.r.onlyWhileNight": "지속되는 동안만 (그 다음 나이트 화면이 꺼짐)",
      "s.night.followLight": "방 밝기에 맞춤(조도 센서): 밝을 때는 잘 보이고 어두울 때는 은은하게"
    },
    "catalog": {
      "show the night screen": "나이트 화면 보기",
      "🌑 Away → night screen": "🌑 자리를 비움 → 나이트 화면"
    }
  },
  "id": {
    "strings": {
      "s.r.onlyWhileNight": "Hanya selama itu bertahan (lalu layar malam mati)",
      "s.night.followLight": "Ikuti cahaya ruangan (sensor cahaya): terbaca di ruang terang, redup dalam gelap"
    },
    "catalog": {
      "show the night screen": "Tampilkan layar malam",
      "🌑 Away → night screen": "🌑 Tidak ada → layar malam"
    }
  },
  "th": {
    "strings": {
      "s.r.onlyWhileNight": "ใช้ได้เฉพาะในระยะเวลาที่มันอยู่ (แล้วปิดหน้าจอนอน)",
      "s.night.followLight": "ปรับตามแสงในห้อง (เซ็นเซอร์แสง): อ่านง่ายเมื่อสว่าง หรี่ลงเมื่อมืด"
    },
    "catalog": {
      "show the night screen": "แสดงหน้าจอนอน",
      "🌑 Away → night screen": "🌑 ไม่อยู่ → หน้าจอนอน"
    }
  },
  "uk": {
    "strings": {
      "s.r.onlyWhileNight": "Тільки доки триває (потім вимикається нічний екран)",
      "s.night.followLight": "Підлаштовуватися під світло в кімнаті (датчик світла): читабельно при світлі, приглушено в темряві"
    },
    "catalog": {
      "show the night screen": "показати нічний екран",
      "🌑 Away → night screen": "🌑 Відійшов → нічний екран"
    }
  },
  "hi": {
    "strings": {
      "s.r.onlyWhileNight": "सिर्फ जब तक यह चलता है (तब रात्रि स्क्रीन बंद हो जाती है)",
      "s.night.followLight": "कमरे की रोशनी के अनुसार (लाइट सेंसर): रोशनी में पढ़ने योग्य, अंधेरे में मंद"
    },
    "catalog": {
      "show the night screen": "रात्रि स्क्रीन दिखाएँ",
      "🌑 Away → night screen": "🌑 दूर → रात्रि स्क्रीन"
    }
  },
  "cs": {
    "strings": {
      "s.r.onlyWhileNight": "Jen dokud trvá (pak se vypne noční obrazovka)",
      "s.night.followLight": "Řídit se světlem v místnosti (senzor světla): čitelné ve světle, tlumené ve tmě"
    },
    "catalog": {
      "show the night screen": "Zobrazit noční obrazovku",
      "🌑 Away → night screen": "🌑 Nejsu doma → noční obrazovka"
    }
  },
  "ro": {
    "strings": {
      "s.r.onlyWhileNight": "Doar cât durează (apoi ecranul de noapte se oprește)",
      "s.night.followLight": "Urmează lumina din cameră (senzor de lumină): lizibil la lumină, estompat în întuneric"
    },
    "catalog": {
      "show the night screen": "arată ecranul de noapte",
      "🌑 Away → night screen": "🌑 Plecat → ecran de noapte"
    }
  },
  "ar": {
    "strings": {
      "s.r.onlyWhileNight": "طوال تحقق الشرط فقط، ثم يُطفأ الشاشة الليلية",
      "s.night.followLight": "اتباع إضاءة الغرفة (مستشعر الضوء): مقروء في غرفة مضاءة، وخافت في الظلام"
    },
    "catalog": {
      "show the night screen": "أظهر الشاشة الليلية",
      "🌑 Away → night screen": "🌑 بعيداً → الشاشة الليلية"
    }
  },
  "zh-Hant": {
    "strings": {
      "s.r.onlyWhileNight": "只要它持續 (然後夜間螢幕關閉)",
      "s.night.followLight": "跟隨房間光線（光線感測器）：明亮時清楚可讀，黑暗時柔和"
    },
    "catalog": {
      "show the night screen": "顯示夜間螢幕",
      "🌑 Away → night screen": "🌑 離開 → 夜間螢幕"
    }
  }
}));
