// Node.js 18+. Produces ONLY macOS chapter (11). Never modifies source files.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const clone=x=>JSON.parse(JSON.stringify(x));
const pack={
  "contentPackVersion": 1,
  "lessons": [
    {
      "id": "macos-architecture",
      "titleHe": "Apple Silicon, Intel ו-macOS",
      "descriptionHe": "היכרות עם החומרה, מבנה מערכת ההפעלה ותאימות תוכנה.",
      "contentMarkdown": "## מה שונה ממחשב Windows?\nmacOS היא מערכת הפעלה מבוססת Unix. הידע שלך ב-Linux עוזר בהבנת ה-Terminal, הרשאות ותהליכים, אבל מנגנוני האתחול, ניהול היישומים והאבטחה שונים. אין צורך ללמוד מחדש את יסודות מערכת ההפעלה.\n\n| רכיב | Intel Mac | Apple Silicon Mac |\n|---|---|---|\n| ארכיטקטורה | x86-64 | ARM64 |\n| סוג מעבד | Intel | מערכת על שבב של Apple (SoC) |\n| תאימות אפליקציות | בינארי Intel | Apple Silicon או Universal; חלק מיישומי Intel דרך Rosetta |\n| כניסה לאפשרויות אתחול | מקשי אתחול לפי המודל | לחיצה ממושכת על כפתור ההפעלה כשהמחשב כבוי |\n\nבמחשבי Apple Silicon זיכרון Unified Memory משותף לרכיבי המערכת. ברוב הדגמים המודרניים אי אפשר לשדרג RAM או אחסון כמו במחשב PC רגיל; בדוק את הדגם המדויק ולא רק את שם המשפחה. Rosetta מאפשרת להריץ יישומי Intel נתמכים על Apple Silicon, אך אינה פתרון גורף לדרייברים, רכיבי kernel או כל תוכנה. Apple מציינת מגבלות תמיכה בגרסאות עתידיות; בדוק את התיעוד העדכני לפני המלצה על תוכנה ישנה.\n\n## הכרת תחנה תוך שתי דקות\n- Apple menu > About This Mac: דגם, Chip או Processor וגרסת מערכת.\n- System Settings > General > About: פרטים נוספים; System Report פותח פירוט התקנים, USB, רשת ואחסון.\n- Finder: מנהל קבצים; Applications: יישומים; Utilities: כלי אבחון; System Settings: הגדרות.\n- תיקיות נפוצות: `/Applications`, `/Users`, `~/Library`, `/Library`. אל תמחק קבצי Library באופן גורף.\n\nפקודות קריאה בלבד ב-Terminal:\n```bash\nsw_vers\nsystem_profiler SPHardwareDataType\nuname -m\n```\n`uname -m` מתאר את ארכיטקטורת סביבת ההרצה ויכול להראות x86_64 בתהליך מתורגם; לצורך זיהוי החומרה עצמה העדף About This Mac או System Information. אל תשתף מספרים סידוריים או מזהים מחוץ לארגון.\n\n## תרחיש\nיישום ישן עבד על Mac Intel אך לא על מחשב Apple Silicon חדש. בדוק גרסת macOS, סוג היישום ב-Finder > Get Info, דרישות היצרן, זמינות גרסה Universal/ARM ותלות בהרחבות. רק אם היצרן תומך בכך, שקול Rosetta דרך המנגנון הרשמי. אל תבטל מנגנוני אבטחה כדי לגרום ליישום לעבוד.",
      "resources": [
        {
          "title": "Apple: Mac computers with Apple silicon",
          "url": "https://support.apple.com/en-us/116943",
          "type": "official-documentation",
          "descriptionHe": "זיהוי משפחות מחשבים המבוססות על Apple Silicon."
        },
        {
          "title": "Apple: Using Intel-based apps on Apple silicon",
          "url": "https://support.apple.com/en-us/102527",
          "type": "official-documentation",
          "descriptionHe": "Rosetta, זיהוי סוג האפליקציה ותמיכה לפי גרסה."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-architecture-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את Apple Silicon, Intel ו-macOS. השווה Windows ו-Linux מול macOS, ובנה תרחיש תאימות יישום על Apple Silicon. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-architecture-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "ב-Mac זמין פתח About This Mac ו-System Information והריץ את פקודות הקריאה. ללא Mac, השווה שני כרטיסי מלאי פיקטיביים: Intel x86-64 ו-Apple Silicon ARM64, עם אפליקציה ישנה מסוג Intel בלבד. כתוב מה תבדוק לפני התקנה.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "כרטיס מלאי הכולל דגם, ארכיטקטורה, גרסת מערכת והחלטת תאימות מנומקת."
        }
      ],
      "assessments": [
        {
          "id": "macos-architecture-q1",
          "type": "open-ended",
          "question": "האם Rosetta הופכת כל תוכנת Intel לתואמת?",
          "answer": "לא. היא מיועדת ליישומי Intel נתמכים, ולא מבטיחה תאימות לרכיבי מערכת, דרייברים או כל תוכנה."
        },
        {
          "id": "macos-architecture-q2",
          "type": "open-ended",
          "question": "איך תזהה את סוג המעבד בפועל?",
          "answer": "About This Mac או System Information; אין להסתמך רק על uname בתהליך מתורגם."
        }
      ],
      "images": []
    },
    {
      "id": "macos-users-apps",
      "titleHe": "משתמשים, הרשאות והתקנת תוכנות",
      "descriptionHe": "הבנת החשבון המקומי, פורמטי ההתקנה והבדלי הרשאות.",
      "contentMarkdown": "## חשבונות והרשאות\nב-System Settings > Users & Groups ניתן לנהל חשבונות מקומיים. Standard User מיועד לעבודה שוטפת; Administrator יכול לאשר שינויים והתקנות מסוימות. גם Administrator אינו רשאי אוטומטית לגשת לכל המידע או לשנות כל רכיב במערכת. חשבון ארגוני של Entra, חשבון מקומי ו-Apple Account אינם אותו דבר.\n\nב-Terminal, `id` מציג את זהות המשתמש וקבוצותיו, ו-`ls -le` מציג הרשאות ו-ACL עבור קבצים. ב-Finder אפשר להשתמש ב-Get Info > Sharing & Permissions. תן הרשאה מינימלית לתיקייה הדרושה; אל תשתמש ב-chmod גורף על תיקיית משתמש או מערכת.\n\n## התקנת אפליקציות\n| פורמט | שימוש מקובל |\n|---|---|\n| `.app` | חבילת יישום; לעיתים מעתיקים ל-Applications |\n| `.dmg` | תמונת דיסק שנפתחת ככונן זמני; יכולה להכיל APP או PKG |\n| `.pkg` | חבילת התקנה שמפעילה Installer ועשויה להתקין רכיבים נוספים |\n| App Store | הפצה וניהול דרך Apple |\n| MDM / Self Service | התקנת תוכנה ארגונית מאושרת לפי שיוך |\n\nפתיחת DMG אינה בהכרח התקנה. בהסרה, יש יישומים שניתן להעביר לאשפה ואחרים דורשים uninstaller של היצרן, במיוחד VPN, אבטחה ורכיבי רקע. אין למחוק ידנית שירותים או פרופילים מנוהלים ללא נוהל.\n\n## בדיקות תמיכה\n1. ודא שהיישום מאושר, גרסתו תואמת ומקורו מוכר.\n2. בדוק האם המשתמש Standard, האם האפליקציה מופיעה ב-Company Portal או Self Service, והאם ההתקנה דורשת אישור ארגוני.\n3. אם התקנה נכשלת, שמור הודעת שגיאה, זמן, גרסה ומידע על מקור החבילה. בדוק Console ודיווח MDM.\n4. אמת פתיחה ותפקוד בחשבון המשתמש עצמו.\n\nGatekeeper, TCC ו-SIP נלמדים בשיעור האבטחה. אין לפתור כל שגיאת הרשאה בהפיכת המשתמש ל-Administrator.",
      "resources": [
        {
          "title": "Apple: Add a user or group",
          "url": "https://support.apple.com/en-ie/guide/mac-help/mchl3e281fc9/27/mac/27",
          "type": "official-documentation",
          "descriptionHe": "סוגי חשבונות מקומיים וניהולם."
        },
        {
          "title": "Apple: Install and uninstall apps",
          "url": "https://support.apple.com/en-ie/guide/mac-help/mh35835/27/mac/27",
          "type": "official-documentation",
          "descriptionHe": "התקנה והסרה של תוכנה ממקור מאושר."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-users-apps-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את משתמשים, הרשאות והתקנת תוכנות. תן מקרים של התקנת יישומים והרשאות, ובקש ממני לבחור דרך מאובטחת. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-users-apps-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "במעבדה, בדוק סוג משתמש ופתח Get Info לאפליקציה מוכרת. תכנן התקנת APP או PKG מאושרים עבור Standard User באמצעות מנגנון ארגוני. ללא Mac, כתוב את רצף הבדיקות עבור משתמש שמבקש להתקין VPN.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "הבחנה בין פתיחת DMG להתקנה, בדיקת התאמה והרשאות, אימות ללא הרחבת הרשאות קבועה."
        }
      ],
      "assessments": [
        {
          "id": "macos-users-apps-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין DMG ל-PKG?",
          "answer": "DMG היא תמונת דיסק; PKG היא חבילת התקנה. DMG יכול להכיל PKG או APP."
        },
        {
          "id": "macos-users-apps-q2",
          "type": "open-ended",
          "question": "האם לתת Administrator קבוע כדי לפתור התקנה?",
          "answer": "לא כברירת מחדל; הפצה מאושרת או elevation בהתאם לנוהל."
        }
      ],
      "images": []
    },
    {
      "id": "macos-performance",
      "titleHe": "Activity Monitor, Console וביצועים",
      "descriptionHe": "תרגול מדדי עומס וחקירת לוגים בכלי macOS.",
      "contentMarkdown": "## כלי האבחון\nActivity Monitor (Applications > Utilities) מקביל בחלקו ל-Task Manager ו-Resource Monitor. אפשר למיין תהליכים לפי CPU, Memory, Energy, Disk ו-Network. Console משמש לקריאת לוגים ודוחות קריסה; הוא לא תחליף למדידת ביצועים בזמן אמת.\n\n| מדד | איך לפרש |\n|---|---|\n| CPU | תהליך יכול להציג מעל 100% כאשר הוא משתמש במספר ליבות; חפש עומס מתמשך ביחס לפעולה |\n| Memory Pressure | מדד מרכזי: משקלל משאבי זיכרון, דחיסה ו-swap; לא מסתמכים רק על RAM פנוי |\n| Swap Used | שימוש בדיסק לצורכי זיכרון; כשלעצמו אינו מוכיח בעיה, חשוב לבחון לאורך זמן |\n| Disk / Network | פעילות מצטברת וקצב לפי המדד; בדוק אם תהליך גיבוי או סנכרון מסביר את האיטיות |\n| Energy | שימוש יחסי באנרגיה; שימושי לתלונות סוללה |\n\n## שיטה מעשית\n- הגדר מתי האיטיות מתרחשת, האם כללית או רק באפליקציה מסוימת.\n- מיין תהליכים ובדוק Memory Pressure, שטח אחסון פנוי, פעילות דיסק ורשת בזמן התקלה.\n- השווה בזמן מנוחה ובזמן שחזור התקלה. שים לב ל-Login Items ולפעילות רקע ב-System Settings.\n- ב-Console סנן לפי שם תהליך, זמן או הודעת שגיאה; חפש קשר לתלונה. אל תניח שכל Error הוא סיבת התקלה.\n- במקרה של אפליקציה תקועה, נסה סגירה רגילה; Force Quit עשוי לאבד עבודה שלא נשמרה. אל תהרוג שירותי מערכת באקראי.\n\nפקודות לקריאה בלבד (לא חובה לשנן):\n```bash\ntop -l 1\ndf -h\nvm_stat\n```\n`vm_stat` מציג דפים וסטטיסטיקות זיכרון, לא בהכרח ערכים בבתים; להחלטה ראשונית נוח יותר להשתמש ב-Memory Pressure. יש להגן על מידע אישי בלוגים לפני שליחה לצוות אחר.\n\n## דוגמה\nMac מרגיש איטי למרות זיכרון פנוי נמוך. לחץ הזיכרון ירוק, CPU נמוך, אך הדיסק פעיל בזמן סנכרון. לא מחליפים מחשב על סמך RAM פנוי: בודקים תהליך סנכרון, מקום פנוי והאם האיטיות חולפת לאחר סיום הפעולה.",
      "resources": [
        {
          "title": "Apple: Activity Monitor CPU",
          "url": "https://support.apple.com/my-mm/guide/activity-monitor/actmntr43452/mac",
          "type": "official-documentation",
          "descriptionHe": "מדידת פעילות CPU."
        },
        {
          "title": "Apple: Activity Monitor memory",
          "url": "https://support.apple.com/en-au/guide/activity-monitor/-actmntr1004/mac",
          "type": "official-documentation",
          "descriptionHe": "פירוש Memory Pressure ושימוש בזיכרון."
        },
        {
          "title": "Apple: Console logs",
          "url": "https://support.apple.com/guide/console/find-log-messages-and-activities-cnslbf30b61a/mac",
          "type": "official-documentation",
          "descriptionHe": "סינון וחיפוש הודעות לוג."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-performance-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את Activity Monitor, Console וביצועים. תרגל איתי פירוש Memory Pressure ונתוני CPU מדומים, והבדל בין מדד לבין סיבת שורש. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-performance-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "פתח Activity Monitor, מדוד מנוחה ואז הפעל יישום מוכר וראה שינוי. אתר דוח רלוונטי ב-Console בלי לייצא מידע רגיש. ללא Mac, נתח מקרה: Memory Pressure ירוק, CPU 180% בתהליך Sync, כתיבה לדיסק גבוהה.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "מסקנה מבוססת מדדים וממצא שניתן לבדוק, בלי להרוג תהליכים לא מזוהים."
        }
      ],
      "assessments": [
        {
          "id": "macos-performance-q1",
          "type": "open-ended",
          "question": "האם RAM פנוי נמוך מוכיח מחסור בזיכרון?",
          "answer": "לא. בודקים Memory Pressure, דחיסה, swap, מגמה ותסמינים."
        },
        {
          "id": "macos-performance-q2",
          "type": "open-ended",
          "question": "מה תעשה עם הודעת Error בלוג?",
          "answer": "תצליב זמן, תהליך ותסמין, ותנסה לשחזר לפני ייחוס התקלה להודעה."
        }
      ],
      "images": []
    },
    {
      "id": "macos-networking",
      "titleHe": "רשתות, VPN, SMB וציוד היקפי",
      "descriptionHe": "יישום הידע הקיים ברשתות בעזרת כלי macOS ובדיקות ציוד.",
      "contentMarkdown": "## היכן בודקים במק?\nהעקרונות של IP, DNS, DHCP ו-VLAN לא השתנו. ההשלמה היא הכלים ומיקום ההגדרות. ב-System Settings > Network ניתן לבדוק Wi-Fi, Ethernet ו-VPN לפי הגרסה והלקוח. בדוק ממשק פעיל, כתובת IP, DNS, Gateway, פרופיל VPN והרשאות. אל תשנה DNS ארגוני לשרת ציבורי כדי לעקוף בעיית גישה למשאב פנימי.\n\nפקודות קריאה ואבחון בלבד:\n```bash\nnetworksetup -listallhardwareports\nscutil --dns\nroute -n get default\nping -c 3 server.example.test\nnc -vz server.example.test 445\n```\nהשם בדוגמה פיקטיבי; החלף בשרת מעבדה מורשה. פינג תקין אינו מוכיח ש-SMB עובד, ובדיקת TCP אינה מוכיחה הרשאות לשיתוף. `scutil --dns` שימושי להבנת resolvers ו-Split DNS ב-VPN. `route` מציג נתיב ברירת מחדל, לא בהכרח נתיב למשאב מסוים.\n\n## התחברות לשיתוף Windows\nב-Finder בחר Go > Connect to Server (Command-K) והזן `smb://server.example.test/share`. בדוק שם שרת, DNS, TCP 445, הרשאות משתמש והגדרות VPN. אם המחשב מגיע לשרת לפי IP אך לא לפי שם, חקור DNS; אם החיבור קיים אך נשללת גישה, בדוק זהות, הרשאות ודרישות אבטחה. אל תשמור סיסמאות בחיבור או בשורת הפקודה.\n\n## מסכים, Dock ומדפסות\n- System Information: בדוק האם ההתקן מזוהה ב-USB או Thunderbolt.\n- System Settings > Displays: בדוק זיהוי מסך, רזולוציה וחיבור. מספר מסכים נתמך משתנה בין דגמי Mac; לא כל Dock תומך בכל שילוב מסכים.\n- Printers & Scanners: בדוק תור, דרייבר או AirPrint, מדפסת ונתיב רשת.\n- חיבור USB-C אינו מבטיח תמונה או טעינה. השתמש בידע מפרק 1; אין צורך ללמוד אותו שוב.\n\n## דוגמה\nמשתמש Mac עובד באינטרנט אך לא מגיע לשיתוף החברה בזמן VPN. השווה DNS ונתיב לשרת, נסה חיבור SMB מאושר ובדוק אם אותו משתמש מצליח בתחנה אחרת. אל תבטל Firewall או בקרת גישה כפתרון קבוע.",
      "resources": [
        {
          "title": "Apple: Connect to shared computers and servers",
          "url": "https://support.apple.com/guide/mac-help/connect-mac-shared-computers-servers-mchlp1140/mac",
          "type": "official-documentation",
          "descriptionHe": "חיבור Finder לשרתים ושיתופים."
        },
        {
          "title": "Apple: Server address formats",
          "url": "https://support.apple.com/guide/mac-help/servers-shared-computers-connect-mac-mchlp3015/mac",
          "type": "official-documentation",
          "descriptionHe": "תחביר SMB ופרוטוקולים נתמכים."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-networking-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את רשתות, VPN, SMB וציוד היקפי. הצג תרחיש VPN/SMB אחד ותרחיש Dock אחד, בדגש על בדיקות macOS ולא חזרה על יסודות רשת. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-networking-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "במעבדה בדוק את הממשקים ו-DNS, והתחבר לשיתוף בדיקה מורשה. ללא Mac, נתח פלט פיקטיבי: כתובת VPN תקינה, שם שרת לא נפתר, TCP 445 לכתובת שרת המעבדה מצליח. הוסף בדיקת Dock שלא מזהה מסך שני.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "הפרדה בין DNS, קישוריות, הרשאה ותאימות חומרה, עם בדיקות ממוקדות."
        }
      ],
      "assessments": [
        {
          "id": "macos-networking-q1",
          "type": "open-ended",
          "question": "מה מלמדת הצלחה של TCP 445?",
          "answer": "שהקישור ליציאת TCP אפשרי; לא שהיא מוכיחה הרשאה או הצלחת SMB."
        },
        {
          "id": "macos-networking-q2",
          "type": "open-ended",
          "question": "מדוע לא כל Mac עם USB-C תומך באותו מספר מסכים?",
          "answer": "מגבלות דגם, שבב, ממשק ותחנת עגינה שונות; בודקים מפרט מדויק."
        }
      ],
      "images": []
    },
    {
      "id": "macos-recovery",
      "titleHe": "Recovery, Safe Mode, Disk Utility ו-Time Machine",
      "descriptionHe": "אבחון אתחול ושחזור מידע ללא פעולות הרסניות.",
      "contentMarkdown": "## לפני תיקון\nכמו ב-Windows, חשוב להבדיל בין תקלה באתחול, תקלה באפליקציה ותקלה באחסון. רשום את הדגם, סוג המעבד, סימפטום, שינוי אחרון, סטטוס גיבוי ו-FileVault. אל תתחיל ב-Erase. במחשב ארגוני ודא הרשאה, זמינות מפתח שחזור ונוהל.\n\n| מצב | Apple Silicon | Intel |\n|---|---|---|\n| Recovery | כיבוי, לחיצה ממושכת על כפתור ההפעלה עד אפשרויות אתחול, Options > Continue | הפעלה עם Command-R (לפי דגם ותנאים) |\n| Safe Mode | אפשרויות אתחול, בחירת דיסק, Shift תוך בחירת Continue in Safe Mode | הפעלה תוך לחיצה על Shift |\n\nSafe Mode מסייע לבודד חלק מרכיבי האתחול והמטמונים; הצלחה בו אינה אבחנה סופית. Recovery דומה ל-WinRE במטרה, אך הכלים שונים.\n\n## Disk Utility ו-APFS\nAPFS משתמש ב-containers וב-volumes. ב-Disk Utility בחר View > Show All Devices כדי להבין את המבנה. First Aid בודק ומנסה לתקן מבני מערכת קבצים; הוא אינו כלי לגיבוי או תיקון פיזי. כאשר יש חשד לכשל חומרה, העדף הגנת המידע והסלמה; תיקון על כונן פגום עלול להיות מסוכן. בהתאם להנחיות Apple, אם נדרש, בדוק volumes ואז containers ואז התקן האחסון.\n\n## שחזור וגיבוי\nTime Machine מגבה קבצים וגרסאות לאורך זמן, בכפוף להגדרות ולזמינות היעד. בדוק מועד גיבוי מוצלח, ונסה שחזור קובץ בודד ליעד בדיקה לפני מהלך גדול. Migration Assistant מסייע בהעברת נתונים למחשב חדש. סנכרון iCloud אינו תחליף לגיבוי עצמאי מלא.\n\nReinstall macOS מתוך Recovery בדרך כלל מיועד להתקנה מחדש בלי למחוק נתוני משתמש, אך עדיין ודא גיבוי והרשאות. Erase and reinstall מוחק נתונים. במחשב מנוהל ייתכן ש-Activation Lock או חובת ADE ישפיעו על הכנה מחדש; אין לעקוף אותם.\n\n## תרחיש\nMac אינו עולה לאחר עדכון. קבע ארכיטקטורה, נסה Safe Mode אם מתאים, אסוף סימנים, בדוק Recovery וגיבוי; אם החשד באחסון, בדוק Disk Utility לפי נוהל. בחר תיקון לא הרסני לפני התקנה מחדש, והסלם אם אין גיבוי או שהכונן נכשל.",
      "resources": [
        {
          "title": "Apple: macOS Recovery",
          "url": "https://support.apple.com/en-us/102518",
          "type": "official-documentation",
          "descriptionHe": "כניסה ל-Recovery לפי סוג המעבד."
        },
        {
          "title": "Apple: Safe Mode",
          "url": "https://support.apple.com/guide/mac-help/start-up-your-mac-in-safe-mode-mh21245/mac?linkId=100000265579671",
          "type": "official-documentation",
          "descriptionHe": "שלבי Safe Mode."
        },
        {
          "title": "Apple: Disk Utility repair",
          "url": "https://support.apple.com/en-euro/102611",
          "type": "official-documentation",
          "descriptionHe": "First Aid ומבנה אחסון."
        },
        {
          "title": "Apple: Time Machine",
          "url": "https://support.apple.com/en-il/104984",
          "type": "official-documentation",
          "descriptionHe": "גיבוי ושחזור קבצים."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-recovery-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את Recovery, Safe Mode, Disk Utility ו-Time Machine. תן תרחיש Mac שאינו עולה ובקש ממני לבחור בין Safe Mode, Recovery, First Aid ושחזור, בלי לבצע מחיקה. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-recovery-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "אם יש Mac מורשה, בדוק גרסה ומצב גיבוי, פתח Disk Utility ללא מחיקה או תיקון כונן ייצור, ואתר אפשרות שחזור קובץ בדיקה. ללא Mac, תכנן טיפול בשני מחשבים, Intel ו-Apple Silicon, שאינם עולים לאחר עדכון.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "רצף פעולות לפי ארכיטקטורה, אימות גיבוי ופעולות לא הרסניות."
        }
      ],
      "assessments": [
        {
          "id": "macos-recovery-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין Safe Mode ל-Recovery?",
          "answer": "Safe Mode מאתחל את macOS במצב מוגבל; Recovery מספק סביבת תיקון ושחזור נפרדת."
        },
        {
          "id": "macos-recovery-q2",
          "type": "open-ended",
          "question": "האם First Aid או Reinstall מהווים גיבוי?",
          "answer": "לא. First Aid מתקן מבני אחסון והתקנה מחדש מתקינה מערכת; יש לוודא גיבוי בנפרד."
        }
      ],
      "images": []
    },
    {
      "id": "macos-filevault",
      "titleHe": "FileVault ומפתחות שחזור",
      "descriptionHe": "הצפנת אחסון במק והליך שחזור ארגוני, בהשוואה ל-BitLocker.",
      "contentMarkdown": "## מה עושה FileVault?\nFileVault מגן על מידע המאוחסן בכונן באמצעות הצפנה ומנגנון פתיחה מורשה. בדגמי Apple Silicon ובדגמים עם T2 האחסון הפנימי כולל הצפנת חומרה; הפעלת FileVault מוסיפה הגנה הקושרת פתיחת נתונים לאימות המשתמש. זה אינו אותו מנגנון כמו BitLocker, אף שהמטרה דומה. ההגנה על מחשב שכבר פתוח שונה מהגנה על מידע במחשב כבוי.\n\nב-System Settings > Privacy & Security > FileVault אפשר לבדוק את המצב. פקודת קריאה:\n```bash\nfdesetup status\n```\nבמחשב מנוהל בדוק גם סטטוס מדיניות והאם Personal Recovery Key (PRK) נשמר במערכת הניהול המורשית. אל תעתיק מפתח לשיחה, לכרטיס תמיכה או לקובץ לא מוצפן. בדיקת סטטוס מקומית אינה מוכיחה שהמפתח נשמר בפורטל.\n\n## מה כדאי להכיר ברמת טכנאי?\n- משתמש מורשה לפתיחת FileVault אינו בהכרח כל משתמש במחשב. Secure Token, Bootstrap Token ו-volume ownership הם מושגי תמיכה והקצאת יכולות; הם אינם סיסמת משתמש או PRK.\n- בארגון ניתן להגדיר הצפנה, escrow של מפתח אישי ושינוי מפתח לפי מדיניות MDM. תמיכה תלויה בגרסה ובאופן הרישום.\n- מפתח FileVault שונה מסיסמת Apple Account ומ-Activation Lock. איפוס סיסמת ענן אינו בהכרח פותח את הדיסק.\n\n## תהליך טיפול\nכאשר משתמש לא מצליח לפתוח את המחשב: אמת בעלות והרשאה, זהה אם מדובר בכניסה למערכת או במסך פתיחת דיסק, בדוק סטטוס הצפנה ונתוני המכשיר בפורטל, ופעל לפי הליך השחזור הרשמי. השתמש במפתח רק דרך ערוץ מאושר ובמידת הצורך החלף אותו לפי מדיניות הארגון. אם אין מפתח או הרשאה מתאימים, הסלם; אין להבטיח שחזור מידע מוצפן.\n\nבמחשב שאבד, הפעל נוהל אובדן מפרק 8: שלילת גישה, אימות מצב הצפנה, החלטת Security לגבי פעולות מרחוק. העובדה שהמחשב מוצפן אינה מוכיחה שמצב החשבון בטוח.",
      "resources": [
        {
          "title": "Apple: Manage FileVault with device management",
          "url": "https://support.apple.com/guide/deployment/manage-filevault-with-device-management-dep0a2cb7686/1/web/1.0",
          "type": "official-documentation",
          "descriptionHe": "ניהול הצפנה ומפתחות שחזור."
        },
        {
          "title": "Microsoft: FileVault in Intune",
          "url": "https://learn.microsoft.com/intune/device-configuration/endpoint-security/encrypt-filevault-macos",
          "type": "official-documentation",
          "descriptionHe": "מדיניות, escrow וניטור הצפנה."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-filevault-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את FileVault ומפתחות שחזור. הצג תרחיש FileVault עם פער בין פורטל למחשב ותרגל איתי בחירה בפעולות בטוחות. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-filevault-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בדוק סטטוס FileVault בלבד במחשב ניסוי; אל תפעיל או תשנה אותו. בסימולציה, Mac מדווח מוצפן אך הפורטל אינו מציג מפתח שחזור זמין. תכנן כיצד תוודא התאמה בין המכשיר, המדיניות והרשאה למפתח.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "הבנת ההפרדה בין מצב הצפנה, הרשאת משתמש ויכולת שחזור ארגונית."
        }
      ],
      "assessments": [
        {
          "id": "macos-filevault-q1",
          "type": "open-ended",
          "question": "האם FileVault On מבטיח שמפתח השחזור שמור ב-MDM?",
          "answer": "לא. יש לאמת escrow ויכולת אחזור מורשית בנפרד."
        },
        {
          "id": "macos-filevault-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין מפתח שחזור לסיסמת Entra?",
          "answer": "המפתח משמש לשחזור גישה לאחסון המוצפן; סיסמת Entra משמשת לזהות בענן ואינה תחליף אוטומטי למפתח."
        }
      ],
      "images": []
    },
    {
      "id": "macos-system-security",
      "titleHe": "Gatekeeper, SIP והרשאות פרטיות",
      "descriptionHe": "הבנת שכבות האבטחה שמסבירות חסימות תוכנה ותקלות תמיכה.",
      "contentMarkdown": "## שלוש שכבות שונות\n| מנגנון | תפקיד |\n|---|---|\n| Gatekeeper | בדיקות אמון בתוכנה, בין השאר חתימה ו-notarization לפי מדיניות והקשר |\n| SIP | הגבלת שינוי משאבי מערכת מוגנים, גם עבור תהליכים בעלי הרשאות גבוהות |\n| TCC / Privacy | שליטה בגישה למידע וליכולות כמו מצלמה, מיקרופון, קבצים והקלטת מסך |\n\nXProtect מוסיף מנגנוני זיהוי נוזקות מובנים. מנגנוני Apple אינם תחליף בהכרח ל-EDR ארגוני. אישור Administrator אינו מבטל SIP או כל החלטת פרטיות. כאשר תוכנה נחסמת, לזהות תחילה איזו שכבה אחראית.\n\n## למה תוכנת תמיכה מציגה מסך שחור?\nלעיתים חסרה לתוכנת השליטה הרשאת Screen Recording (השם המדויק משתנה בגרסאות macOS). כדי לשלוט בקלט ייתכן שדרושה Accessibility. גישה לקבצים מסוימים עשויה לדרוש Full Disk Access בהתאם לצורך. אלה הרשאות שונות. ב-System Settings > Privacy & Security בדוק את קטגוריית ההרשאה ואת היישום המדויק. אין להעניק את כולן כברירת מחדל.\n\nבארגון, MDM יכול להגדיר חלק מהרשאות הפרטיות באמצעות PPPC (Privacy Preferences Policy Control). חלק מההרשאות עדיין מחייבות הסכמה או פעולה של המשתמש לפי סוג ההרשאה והגרסה. אין להבטיח שניתן לאשר הכל מרחוק.\n\n## סדר בדיקות\n1. קבל את הודעת השגיאה המדויקת, גרסת היישום וגרסת macOS.\n2. בדוק מקור מאושר, תאימות וחתימה באמצעות תיעוד היצרן. אם יש חסימת אמון, פנה להפצה תקינה או לצוות אבטחה.\n3. אם התוכנה נפתחת אבל רכיב אינו עובד, בדוק את הרשאות הפרטיות הרלוונטיות ופרופילי הניהול.\n4. לאחר אישור מורשה, בדוק שוב את הפעולה; ייתכן שצריך להפעיל מחדש את היישום.\n\nפקודת `csrutil status` מציגה סטטוס SIP לקריאה בלבד. אל תבטל SIP, Gatekeeper או מנגנוני פרטיות כפתרון כללי. כאשר תמיכה דורשת שינוי רגיש, הסלם לפי נוהל.",
      "resources": [
        {
          "title": "Apple: Gatekeeper and runtime protection",
          "url": "https://support.apple.com/en-lamr/guide/security-pdf/sec5599b66df/1/web/1",
          "type": "official-documentation",
          "descriptionHe": "מנגנון האמון בתוכנות."
        },
        {
          "title": "Apple: System Integrity Protection",
          "url": "https://support.apple.com/guide/security-pdf/system-integrity-protection-secb7ea06b49/1/web/1",
          "type": "official-documentation",
          "descriptionHe": "הגנה על רכיבי מערכת."
        },
        {
          "title": "Apple: Mac device management payloads",
          "url": "https://support.apple.com/guide/deployment/payload-list-for-mac-dep01d95140c/1",
          "type": "official-documentation",
          "descriptionHe": "פרופילי אבטחה ו-PPPC."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-system-security-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את Gatekeeper, SIP והרשאות פרטיות. תן תרחיש חסימת יישום, תרחיש גישה למצלמה ותרחיש מסך שחור; בקש לזהות את שכבת האבטחה. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-system-security-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "פתח Privacy & Security במחשב מעבדה ובדוק אילו קטגוריות קיימות בלי לשנותן. ללא Mac, נתח מקרה שבו תוכנת תמיכה מאושרת מתחברת אך אינה מציגה מסך. כתוב אילו הרשאות יש לבדוק ובאיזה שלב נדרש אישור המשתמש.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "זיהוי המנגנון המתאים ללא כיבוי הגנות או הרחבת הרשאות לא נחוצה."
        }
      ],
      "assessments": [
        {
          "id": "macos-system-security-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין Gatekeeper ל-SIP?",
          "answer": "Gatekeeper בודק אמון בתוכנה; SIP מגן על רכיבי מערכת מפני שינויים גם בהרשאות גבוהות."
        },
        {
          "id": "macos-system-security-q2",
          "type": "open-ended",
          "question": "מה תבדוק כשהתחברות מרחוק מצליחה אך אין תמונת מסך?",
          "answer": "הרשאת לכידת מסך עבור היישום המתאים, מדיניות PPPC, גרסת היישום והצורך באישור משתמש."
        }
      ],
      "images": []
    },
    {
      "id": "macos-mdm",
      "titleHe": "Apple Business Manager, ADE ו-MDM",
      "descriptionHe": "הבנת מסלול ההצטרפות וניהול Mac ארגוני.",
      "contentMarkdown": "## שלושה רכיבים, שלושה תפקידים\n| רכיב | תפקיד |\n|---|---|\n| Apple Business Manager (ABM) / Apple Business | רישום נכסי Apple, הקצאת מכשירים לשירות ניהול ופעולות ארגוניות נוספות |\n| Automated Device Enrollment (ADE) | תהליך שמכוון מכשיר ארגוני לשירות ניהול במהלך Setup Assistant |\n| MDM | שירות ניהול שמחיל תצורה, מפיץ תוכנות, אוסף מידע ושולח פעולות נתמכות |\n\nבתיעוד Apple העדכני מופיע השם Apple Business לצד השם הוותיק ABM. חשוב להכיר את שניהם, משום שארגונים וחומרי הדרכה עשויים להשתמש בשמות שונים. Apple Business כולל גם יכולות ניהול מובנות; כאשר הארגון משתמש ב-Intune או Jamf, הוא מקצה את המכשירים לשירות המתאים. אין לבלבל בין שיוך נכס לבין רישום שהושלם במחשב.\n\n## מה קורה מהרכישה עד לעובד?\n1. מכשיר כשיר נרשם בארגון דרך ערוץ רכישה מתאים או תהליך Apple Configurator נתמך.\n2. הארגון מקצה אותו לשירות MDM ומוודא שיחסי האמון, האישורים וה-token תקינים.\n3. שירות MDM מסנכרן את המכשיר ומשייך פרופיל ADE לפי מדיניות הארגון.\n4. בעת Setup Assistant, המכשיר מתחבר לרשת ועובר enrollment לפי ההגדרה.\n5. שירות הניהול מחיל פרופילים, אפליקציות, אבטחה ורושם סטטוס. בודקים את המכשיר ואת גישת העובד בפועל.\n\nADE דומה בתוצאה המבוקשת ל-Windows Autopilot, אך הוא אינו Autopilot ואינו משתמש באותם מנגנונים. APNs (Apple Push Notification service) מסייע בתקשורת ובהפעלת ערוץ ניהול; אם יש בעיית אישור או רשת, פקודות MDM עלולות לא להגיע. פרופיל תצורה מגדיר מדיניות, ואינו בהכרח אפליקציה או סקריפט.\n\n## תקלה טיפוסית\nMac חדש אינו מציג Remote Management בזמן ההכנה. בדוק רישום ומספר סידורי בערוץ מאושר, שיוך לשירות, סנכרון ופרופיל ADE, זמינות רשת והאם המכשיר כבר עבר Setup Assistant. במחשב ארגוני אין לבצע איפוס או ניסיון עקיפת enrollment ללא אישור. Activation Lock הוא מנגנון נפרד; טיפול בו נעשה לפי בעלות ונוהל מורשים.",
      "resources": [
        {
          "title": "Apple: Automated Device Enrollment",
          "url": "https://support.apple.com/guide/deployment/automated-device-enrollment-management-dep73069dd57/1/web/1.0",
          "type": "official-documentation",
          "descriptionHe": "עקרונות ADE ודרישות enrollment."
        },
        {
          "title": "Apple: Device management services in Apple Business",
          "url": "https://support.apple.com/en-euro/guide/business/axm659f6bd48/web",
          "type": "official-documentation",
          "descriptionHe": "שיוך מכשירים לשירותי ניהול."
        },
        {
          "title": "Microsoft: ADE setup for macOS",
          "url": "https://learn.microsoft.com/en-us/intune/device-enrollment/apple/setup-automated-macos",
          "type": "official-documentation",
          "descriptionHe": "הגדרת ADE ב-Intune."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-mdm-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את Apple Business Manager, ADE ו-MDM. הסבר לי את מסלול ADE בהשוואה ל-Autopilot, ואז תרגל איתי מכשיר שלא נרשם. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-mdm-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "צייר מסלול של Mac חדש: נכס ב-Apple Business, שיוך MDM, פרופיל, Setup Assistant, מדיניות ויישומים. בסימולציה, המכשיר מופיע ב-Apple Business אך אינו מופיע ב-MDM. סמן נקודות בדיקה לפני מסירה לעובד.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "תרשים ותהליך בדיקות שמבדילים בין רישום נכס, הקצאה, enrollment ויישום מדיניות."
        }
      ],
      "assessments": [
        {
          "id": "macos-mdm-q1",
          "type": "open-ended",
          "question": "האם Mac שמופיע ב-Apple Business כבר מנוהל?",
          "answer": "לא בהכרח. יש לוודא הקצאה, סנכרון, enrollment ומצב תקשורת עם שירות הניהול."
        },
        {
          "id": "macos-mdm-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין ADE ל-MDM?",
          "answer": "ADE הוא מנגנון הצטרפות אוטומטית; MDM הוא שירות הניהול השוטף."
        }
      ],
      "images": []
    },
    {
      "id": "macos-intune-jamf",
      "titleHe": "ניהול באמצעות Intune והיכרות עם Jamf",
      "descriptionHe": "תרגול ניהול מכשירי macOS והבנת הבדלי כלי הניהול.",
      "contentMarkdown": "## מה כבר מוכר ומה חדש?\nכבר למדת Intune, enrollment, profiles, applications ו-compliance בסביבת Windows. ב-macOS משתמשים באותם עקרונות ניהול, אך סוגי פרופילים, חבילות, הרשאות ויכולות פלטפורמה שונים. Jamf Pro הוא כלי המתמקד בניהול סביבת Apple, עם אפשרויות inventory, profiles, policies והפצת יישומים. אין צורך ללמוד שני מוצרים לעומק; התמקד ב-Intune והכר את המונחים של Jamf.\n\n| משימה | Intune | Jamf Pro |\n|---|---|---|\n| מלאי תחנות | Devices / device details | Inventory / computer records |\n| תצורה | Configuration profiles / Settings catalog | Configuration profiles |\n| תוכנות | macOS apps, שיוך וסטטוס התקנה | Apps, packages, policies ו-Self Service לפי ההגדרה |\n| שירות עצמי | Company Portal כאשר נתמך | Self Service לפי גרסה והגדרה |\n| מצב אבטחה | Compliance ו-endpoint security | מלאי, מדיניות ואינטגרציות בהתאם למוצר ורישוי |\n\nהמוצרים אינם זהים, ושמות המסכים והיכולות משתנים. אין להניח שמחשב יכול להיות מנוהל בו זמנית על ידי שני שרתי MDM עצמאיים; בודקים ארכיטקטורה נתמכת והגדרת הארגון.\n\n## תהליך טיפול באפליקציה חסרה\n1. מצא את המחשב ברשומות הניהול, בדוק enrollment, last check-in, משתמש ומערכת הפעלה.\n2. בדוק שיוך אפליקציה, scope/קבוצות, התאמה לארכיטקטורה, סוג חבילה ודרישות התקנה.\n3. אם יש דיווח שגיאה, חקור פרטים מקומיים ובפורטל; בדוק האם המשתמש צריך לאשר פעולה.\n4. בצע sync או ניסיון חוזר רק בהתאם להרשאה. אמת התקנה בפועל והפעלה תחת המשתמש. אל תסיק הצלחה רק מקיום חבילה בפורטל.\n\n## פרופילים, עדכונים ופעולות מרחוק\nSettings catalog / configuration profiles יכולים לקבוע הגדרות נתמכות. ניהול עדכונים מושפע מגרסת מערכת ומיכולות Apple, לרבות declarative device management במצבים נתמכים. תהליך פיילוט כבר מוכר לך. פעולות כמו Lock, Retire או Wipe שונות לפי פלטפורמה ובעלות; בדוק תיעוד ונוהל לפני שימוש. אין לבצע פעולות הרסניות במעבדה על מחשב עם מידע אמיתי.",
      "resources": [
        {
          "title": "Microsoft: macOS deployment guide",
          "url": "https://learn.microsoft.com/en-us/intune/fundamentals/platform-guide-macos",
          "type": "official-documentation",
          "descriptionHe": "מפת דרכים לניהול, אפליקציות ואבטחה."
        },
        {
          "title": "Microsoft: macOS enrollment",
          "url": "https://learn.microsoft.com/en-us/mem/intune-service/enrollment/macos-enroll",
          "type": "official-documentation",
          "descriptionHe": "שיטות רישום ותנאים."
        },
        {
          "title": "Jamf: macOS onboarding",
          "url": "https://learn.jamf.com/r/en-US/jamf-pro-documentation-11.26.0/Configuring_macOS_Onboarding?contentId=pDPoqdNswP72jzQgHOJObg",
          "type": "official-documentation",
          "descriptionHe": "דוגמה להפצת פרופילים ואפליקציות ב-Jamf."
        },
        {
          "title": "Jamf: Policy triggers",
          "url": "https://learn.jamf.com/r/en-US/jamf-pro-documentation-current/Triggers_for_Policies",
          "type": "official-documentation",
          "descriptionHe": "היכרות עם הפעלת policies."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-intune-jamf-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את ניהול באמצעות Intune והיכרות עם Jamf. הדמה תקלה ב-Intune וב-Jamf עם אותם סימפטומים ובקש ממני לתאר את הבדיקות המקבילות. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-intune-jamf-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "אם יש tenant מורשה, אתר Mac ניסוי ובדוק פרטי מכשיר, last check-in ושיוך אפליקציה ללא שינוי. ללא tenant, נתח רשומה פיקטיבית: Mac ARM64 enrolled, last check-in לפני יומיים, אפליקציה PKG מופיעה לקבוצת Windows בלבד. כתוב פעולות ונתונים שצריך לאמת.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "הבחנה בין רישום, דיווח, שיוך ותאימות, והבנת תפקיד Jamf מול Intune."
        }
      ],
      "assessments": [
        {
          "id": "macos-intune-jamf-q1",
          "type": "open-ended",
          "question": "האם שיוך אפליקציה לקבוצה מבטיח התקנה?",
          "answer": "לא. צריך לבדוק התאמה לפלטפורמה, רישום, תקשורת, חבילה, תנאים ותוצאת התקנה."
        },
        {
          "id": "macos-intune-jamf-q2",
          "type": "open-ended",
          "question": "למה אין צורך ללמוד מחדש את כל Intune?",
          "answer": "עקרונות הניהול כבר מוכרים; הפער הוא מימוש, יכולות והגדרות של macOS."
        }
      ],
      "images": []
    },
    {
      "id": "macos-identity",
      "titleHe": "Entra ID, Platform SSO ו-Compliance",
      "descriptionHe": "הבנת החיבור בין חשבון Mac, זהות ענן, ניהול וגישה מותנית.",
      "contentMarkdown": "## ארבע שכבות שלא כדאי לערבב\n- חשבון מקומי במק: מאפשר כניסה למערכת בהתאם להגדרות המקומיות.\n- Microsoft Entra ID: זהות ארגונית, אימות והרשאות לשירותים בענן.\n- Platform SSO: שילוב נתמך ב-macOS בין זהות ארגונית ומנגנוני כניסה/SSO בהתאם לפרופיל ולשיטת האימות שהארגון בחר.\n- Intune Compliance + Conditional Access: הערכת מצב המכשיר ויישום תנאי גישה למשאבים, בהתאם למדיניות ולרישוי.\n\nPlatform SSO אינו Domain Join מסורתי, ואינו רק תוסף לדפדפן. בהתאם לגרסת macOS, לסוג enrollment ולמדיניות, עשויים להופיע תהליכי רישום משתמש או מכשיר, שילוב בזמן Setup Assistant ושיטות אימות שונות, למשל password, Secure Enclave או smart card כאשר נתמך. אין להניח שסיסמת הענן פותחת תמיד FileVault או שכניסת SSO מוצלחת מוכיחה שהמכשיר compliant.\n\n## תרחיש תמיכה\nעובד מצליח להתחבר ל-Mac אבל Microsoft 365 מציג הודעה שהמכשיר אינו עומד בדרישות.\n1. ודא שמדובר במכשיר ובחשבון הנכונים. בדוק אם הכניסה המקומית מצליחה והאם הבעיה מוגבלת לשירות בענן.\n2. בדוק האם המכשיר enrolled, מדווח ונמצא ברשומת Entra המתאימה. בדוק Platform SSO registration לפי ההגדרה, לא רק קיום Company Portal.\n3. בדוק את תוצאת ה-Compliance ואת התנאי שנכשל, כגון גרסה מינימלית או מצב FileVault. Last check-in ישן יכול להסביר פער בין מצב מקומי לפורטל.\n4. ב-Entra Sign-in Logs, בדוק זמן, יישום, מזהה מכשיר ותוצאת Conditional Access בהתאם להרשאות. הבחין בין בעיית אימות, רישום, מצב מכשיר ומדיניות.\n5. בצע תיקון ממוקד בהתאם לנוהל, המתן לדיווח החדש לפי הצורך ואמת כניסה בפועל. אין לכבות מדיניות Conditional Access כדי לפתור קריאה בודדת.\n\n## מתי מסלימים?\nאם קיימת אי התאמה בין סיסמה מקומית, סיסמת ענן ופתיחת FileVault, אין לאפס חשבון או לשנות מדיניות באקראי. פעל לפי מסלול האימות שנבחר בארגון והליך שחזור מורשה. אם אין רישוי או tenant, אפשר ללמוד את זרימת ההחלטות בסימולציה, אך היא אינה תחליף להתנסות בפורטל אמיתי.",
      "resources": [
        {
          "title": "Microsoft: Configure Platform SSO for macOS",
          "url": "https://learn.microsoft.com/en-us/intune/device-configuration/settings-catalog/configure-platform-sso-macos",
          "type": "official-documentation",
          "descriptionHe": "הגדרה, תנאים ושיטות אימות."
        },
        {
          "title": "Microsoft: macOS compliance settings",
          "url": "https://learn.microsoft.com/en-us/intune/device-security/compliance/ref-macos-settings",
          "type": "official-documentation",
          "descriptionHe": "הגדרות תאימות נתמכות."
        },
        {
          "title": "Microsoft: macOS endpoints end-to-end",
          "url": "https://learn.microsoft.com/en-us/intune/solutions/end-to-end-guides/macos-endpoints-get-started",
          "type": "official-documentation",
          "descriptionHe": "הקשר בין רישום, אבטחה וניהול."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "macos-identity-ai",
          "titleHe": "לימוד וסימולציה עם AI",
          "content": "אני איש IT מנוסה הלומד תמיכה ב-macOS. למד אותי בעברית את Entra ID, Platform SSO ו-Compliance. הצג תקלות שונות של כניסה מקומית, Platform SSO, FileVault, Compliance ו-Conditional Access, ובקש ממני לזהות את השכבה. הצג מקרה אחד בכל פעם והמתן לתשובתי. בדוק חשיבה ואבחון, לא שינון. ציין תלות בגרסת macOS, במודל ובמדיניות. אם אין Mac או סביבת MDM, השתמש בסימולציה עם נתונים פיקטיביים בלבד. אל תבקש סיסמאות או מפתחות שחזור ואל תציע עקיפת אבטחה."
        }
      ],
      "exercises": [
        {
          "id": "macos-identity-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בסימולציה: Mac enrolled, המשתמש נכנס מקומית, Platform SSO רשום, Compliance נכשל על גרסת מערכת, ו-Conditional Access חוסם Microsoft 365. כתוב סדר בדיקות וטיפול, כולל בדיקת הפורטל לאחר עדכון מאושר. אם יש סביבת ניסוי, אתר את שלושת הסטטוסים לקריאה בלבד.",
          "requirements": "מחשב Mac בבעלותך או סביבת מעבדה מורשית; אם אין גישה, השתמש בתרחיש סימולציה. לפעולות MDM נדרשים סביבת ניסוי ורישוי מתאים. אין לשנות מדיניות, למחוק או להצפין מחשב ייצור.",
          "expectedResult": "יכולת לזהות את השכבה שנכשלה ולהציע תיקון בלי לעקוף מדיניות."
        }
      ],
      "assessments": [
        {
          "id": "macos-identity-q1",
          "type": "open-ended",
          "question": "האם Platform SSO מבטיח גישה לכל יישום ארגוני?",
          "answer": "לא. הרשאות, אימות, רישום, Compliance ו-Conditional Access עדיין משפיעים."
        },
        {
          "id": "macos-identity-q2",
          "type": "open-ended",
          "question": "מה תבדוק כשהמכשיר נראה תקין מקומית אך מסומן noncompliant?",
          "answer": "את תנאי התאימות שנכשל, last check-in, מזהה המכשיר, המדיניות ולוגי הכניסה; אחר כך תיקון ואימות."
        }
      ],
      "images": []
    }
  ]
};

const all=obj=>obj.chapters.flatMap(c=>c.subchapters.flatMap(s=>s.lessons));
const fields=['resources','videos','prompts','exercises','assessments'];
const names=['chapter11-macos-empty.json','latest-export.json','curriculum-v3-chapter1-complete.json','curriculum-v3-import-storage.json','chapters2-4-only-import.json','chapters5-7-only-import.json','chapters8-10-only-import.json'];
const candidates=names.map(n=>path.join(__dirname,n)).filter(p=>fs.existsSync(p));
const parsed=candidates.map(p=>({p,data:read(p)}));
const src=process.argv[2]?{p:process.argv[2],data:read(process.argv[2])}:parsed.find(x=>Array.isArray(x.data.chapters)&&x.data.chapters.some(c=>c.id==='macos-support'));
assert(src,'Missing chapter11-macos-empty.json. Put the empty chapter file created by Claude next to this script (or pass its path).');
assert(!('learningState' in src.data),'Use curriculum-only JSON, not a full restore file.');
const base=src.data;
const selected=base.chapters.filter(c=>c.id==='macos-support');
assert.equal(selected.length,1,'Expected one macos-support chapter');assert.equal(selected[0].order,11,'Expected chapter order 11');
const result=clone(base);result.chapters=result.chapters.filter(c=>c.id==='macos-support');
const old=all({chapters:selected}), updated=all(result);
assert.equal(selected[0].subchapters.length,4,'Expected 4 subchapters');assert.equal(updated.length,10,'Expected 10 lessons');
const targets=new Set(pack.lessons.map(l=>l.id));assert.equal(targets.size,10);assert.equal(new Set(updated.map(l=>l.id)).size,10);assert(updated.every(l=>targets.has(l.id)),'Unexpected lesson IDs');
const templateSource=[src,...parsed].find(x=>Array.isArray(x.data.chapters)&&all(x.data).some(l=>l.content?.trim()&&['resources','prompts','exercises','assessments'].every(f=>Array.isArray(l[f])&&l[f].length>0)));
assert(templateSource,'Missing previous populated curriculum file. Keep one of the previously successful import JSON files next to this script.');
const template=all(templateSource.data).find(l=>l.content?.trim()&&['resources','prompts','exercises','assessments'].every(f=>Array.isArray(l[f])&&l[f].length>0));
const output=process.argv[3]||path.join(__dirname,'chapter11-macos-only-import.json');
assert.notEqual(path.resolve(src.p),path.resolve(output),'Output must differ from input');assert(!fs.existsSync(output),'Output exists; rename it before rerunning.');
console.log('Chapter structure:',path.resolve(src.p));console.log('Content field template:',path.resolve(templateSource.p));
function adapt(kind, source, index, lessonId) {
  const sample=template[kind][0];
  const id=source.id || `${lessonId}-${kind==='resources'?'res':kind==='videos'?'vid':kind}-${index+1}`;
  const title=source.title ?? source.titleHe ?? '';
  const description=source.descriptionHe ?? source.description ?? (kind==='prompts'?'תרגול מודרך לפי נושא השיעור':'');
  const values={
    id, title, titleHe:title, name:title, description, descriptionHe:description,
    url:source.url, link:source.url, type:kind==='resources'?'documentation':kind==='assessments'?'open':source.type,
    content:source.content, prompt:source.content, promptText:source.content, text:source.content,
    instructions:source.instructions, expectedResult:source.expectedResult, expectedResults:source.expectedResult, expectedOutcome:source.expectedResult, expectedOutcomes:source.expectedResult,
    question:source.question, answer:source.answer, correctAnswer:source.answer, explanation:source.answer,
    lessonId, order:index+1, options:[], choices:[], requirements:source.requirements,
    videoId:source.url?.includes('youtube.com/watch?v=')?new URL(source.url).searchParams.get('v'):undefined,
    platform:'youtube', language:'en', duration:typeof sample.duration==='number'?undefined:'', durationMinutes:undefined,
  };
  const obj={};
  for(const [key, prior] of Object.entries(sample)) {
    let val=values[key];
    // Match the existing application's exercise fields, including plural aliases.
    if(kind==='exercises' && ['requirements','expectedResult','expectedResults','expectedOutcome','expectedOutcomes'].includes(key)) {
      if(typeof prior==='string') {
        val=Array.isArray(val)?val.join('\n'):(val ?? '');
      } else if(Array.isArray(prior)) {
        val=typeof val==='string'?(val.trim()?[val]:[]):(val ?? []);
      } else if(prior===null && val===undefined) val=null;
    }
    // Preserve the representation of optional empty fields, not prior lesson content.
    if(val===undefined) {
      if(prior===null || prior==='' || (Array.isArray(prior)&&prior.length===0)) val=clone(prior);
      else throw Error(`Unrecognized populated ${kind}.${key}; no file written. Inspect the schema.`);
    }
    if(prior!==null && typeof prior!==typeof val) throw Error(`Unexpected type for ${kind}.${key}; no file written.`);
    if(Array.isArray(prior)!==Array.isArray(val)) throw Error(`Unexpected array type for ${kind}.${key}`);
    obj[key]=val;
  }
  // A record with source content must have a usable destination field.
  if(kind==='resources'||kind==='videos') assert(Object.values(obj).includes(source.url),`Missing URL in ${kind}`);
  if(kind==='prompts') assert(Object.values(obj).includes(source.content),'Missing prompt content');
  if(kind==='exercises') {
    assert(Object.values(obj).includes(source.instructions),'Missing exercise instructions');
    assert(['expectedResult','expectedResults','expectedOutcome','expectedOutcomes'].some(k => obj[k]===source.expectedResult || (Array.isArray(obj[k]) && obj[k].join('\n')===source.expectedResult)), 'Missing exercise expected result');
  }
  if(kind==='assessments') assert(Object.values(obj).includes(source.question)&&Object.values(obj).includes(source.answer),'Missing assessment question/answer');
  return obj;
}

let changed=0;const skipped=[];
for(const source of pack.lessons){
 const dst=updated.find(l=>l.id===source.id);assert(dst);assert.equal(typeof dst.content,'string');assert.equal(typeof dst.description,'string');for(const f of fields)assert(Array.isArray(dst[f]),`Missing ${dst.id}.${f}`);
 if(dst.content.trim()||fields.some(f=>dst[f].length)||(Array.isArray(dst.images)&&dst.images.length)){skipped.push(dst.id);continue;}
 if(!dst.description.trim())dst.description=source.descriptionHe;dst.content=source.contentMarkdown;
 for(const f of fields)dst[f]=source[f].map((x,i)=>adapt(f,x,i,source.id));changed++;
}
assert.equal(changed+skipped.length,10);assert.equal(result.chapters.length,1);assert.equal(updated.length,10);
for(const l of old){const n=updated.find(x=>x.id===l.id);assert(n);if(skipped.includes(l.id))assert.deepEqual(n,l);else{assert(n.content.trim());assert.equal(n.assessments.length,2);assert.equal(n.prompts.length,1);assert.equal(n.exercises.length,1);}}
const schemaPath=path.join(__dirname,'curriculum-schema.json');
if(fs.existsSync(schemaPath)){
 let Ajv;try{Ajv=require('ajv')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
 if(Ajv){const a=new Ajv({allErrors:true,strict:false,validateFormats:false});const v=a.compile(read(schemaPath));if(!v(result))throw Error('Schema validation failed: '+JSON.stringify(v.errors));console.log('JSON schema validation passed.');}
 else console.log('Ajv unavailable; schema validation not run. Application import validation still required.');
}else console.log('Schema file not found; application import validation still required.');
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{encoding:'utf8',flag:'wx'});
console.log(`Created: ${path.resolve(output)}`);console.log(`Updated: ${changed}; skipped existing: ${skipped.length}; populated: ${updated.filter(l=>l.content.trim()).length}/10`);console.log('Only chapter 11 included. Use Merge Chapters in the app.');
if(skipped.length)console.log('Skipped:',skipped.join(', '));
