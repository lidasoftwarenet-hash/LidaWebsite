// Node.js 18+. Defaults to an existing curriculum file; outputs ONLY chapters 2–4.
// Never modifies the input, learning progress, or the website. Populated lessons are skipped.
const fs=require('node:fs'); const path=require('node:path'); const assert=require('node:assert/strict');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const clone=x=>JSON.parse(JSON.stringify(x));
const pack={
  "contentPackVersion": 1,
  "lessons": [
    {
      "id": "win-winre",
      "titleHe": "WinRE, Startup Repair, System Restore והסרת עדכון בעייתי",
      "descriptionHe": "בחירה בכלי השחזור הנכון בלי התקנה מיותרת.",
      "contentMarkdown": "## מה צריך לדעת\nWinRE היא סביבת שחזור נפרדת המאפשרת לטפל ב-Windows שאינו עולה. אפשר להגיע אליה דרך Settings > System > Recovery > Advanced startup, דרך Shift+Restart או באמצעות מדיית התקנה ובחירת Repair your computer.\n\n| כלי | מתי להשתמש |\n|---|---|\n| Startup Repair | בעיית אתחול; לא פתרון לכל תקלה |\n| Uninstall Updates | כשל שהחל לאחר עדכון איכות או גרסה, בהתאם לאפשרויות הזמינות |\n| System Restore | חזרה לנקודת שחזור קיימת לפני שינוי תוכנה או הגדרות |\n| Command Prompt | בדיקות ממוקדות עם זיהוי אות הכונן הנכונה |\n\n## סדר החלטה\nבדוק תזמון, שגיאה, גיבוי ומפתח BitLocker לפני תיקון. התחל באפשרות הקשורה לגורם החשוד; אל תבצע Reset או התקנה נקייה לפני שמיצית חלופה פחות הרסנית. System Restore אינו גיבוי לקבצים, ויכול להסיר תוכנות או דרייברים שנוספו אחרי נקודת השחזור. אם יש חשד לכונן כושל, שמור נתונים לפני תיקון שמבצע כתיבה.\n\n**דוגמה:** אם אתמול הותקן עדכון והיום מופיע boot loop, נסה הסרת העדכון הרלוונטי מתוך WinRE; אם אין התאמה, המשך לפי הממצאים.",
      "resources": [
        {
          "title": "Microsoft: Windows RE",
          "url": "https://support.microsoft.com/en-us/windows/experience/backup-recovery/windows-recovery-environment",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Recovery options",
          "url": "https://support.microsoft.com/en-us/windows/experience/backup-recovery/recovery-options-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Uninstall updates",
          "url": "https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/how-to-uninstall-a-windows-update",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-winre-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את WinRE, Startup Repair, System Restore והסרת עדכון בעייתי. התמקד בבחירה בכלי השחזור הנכון בלי התקנה מיותרת. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-winre-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM עם snapshot, היכנס ל-WinRE, אתר שלוש אפשרויות שחזור וכתוב מתי היית משתמש בכל אחת. אל תפעיל Reset.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "יכולת לבחור כלי לפי התסמין ולהבדיל בין תיקון לשחזור הרסני."
        }
      ],
      "assessments": [
        {
          "id": "win-winre-q1",
          "type": "open-ended",
          "question": "Windows לא עולה אחרי עדכון. מה תנסה לפני התקנה מחדש?",
          "answer": "WinRE והסרת העדכון המתאים, לאחר בדיקת גיבוי ומפתח שחזור."
        },
        {
          "id": "win-winre-q2",
          "type": "open-ended",
          "question": "האם System Restore מחליף גיבוי?",
          "answer": "לא; הוא משחזר מצב מערכת ולא מיועד לגיבוי קבצים אישיים."
        }
      ],
      "images": []
    },
    {
      "id": "win-sfc-dism",
      "titleHe": "SFC ו-DISM",
      "descriptionHe": "זיהוי ותיקון פגיעה ברכיבי המערכת.",
      "contentMarkdown": "## מה צריך לדעת\nSFC בודק קובצי מערכת מוגנים ומחליף קובץ פגום בעותק תקין כאשר אפשר. DISM מתקן את מאגר הרכיבים שממנו Windows שואב רכיבי תיקון. לכן כאשר המערכת עולה ויש חשד לשחיתות, מקובל להתחיל ב-DISM ואז ב-SFC, בהרשאת מנהל.\n\n```powershell\nDISM /Online /Cleanup-Image /RestoreHealth\nsfc /scannow\n```\n\n`/Online` מתייחס ל-Windows הפעיל, לא בהכרח לחיבור לאינטרנט. DISM עשוי להזדקק למקור תיקון תואם אם Windows Update אינו נגיש. תיעוד: `%windir%\\Logs\\DISM\\dism.log` ו-`%windir%\\Logs\\CBS\\CBS.log`. אם הפקודות נכשלות, שמור את הודעת השגיאה ובדוק את מקור התקלה; אל תחזור שוב ושוב על אותה פעולה.\n\nכלים אלה אינם מתקנים דיסק פיזי כושל, תוכנה חיצונית או תקלה ברשת. תיקון Windows שאינו עולה מצריך בחירת תמונת מערכת offline נכונה ולא העתקה עיוורת של פקודת Online.",
      "resources": [
        {
          "title": "Microsoft: DISM and SFC",
          "url": "https://support.microsoft.com/en-us/windows/experience/backup-recovery/using-system-file-checker-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: תיקון קבצי מערכת בעברית",
          "url": "https://support.microsoft.com/he-il/windows/experience/backup-recovery/use-the-system-file-checker-tool-to-repair-missing-or-corrupted-system-files",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-sfc-dism-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את SFC ו-DISM. התמקד בזיהוי ותיקון פגיעה ברכיבי המערכת. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-sfc-dism-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "הרץ את שתי הפקודות על VM תקין, תעד תוצאות ופתח את שני קובצי הלוג. אין צורך לייצר שחיתות בכוונה.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "הבדל ברור בין מאגר הרכיבים לקבצים מוגנים ויכולת לקרוא תוצאת תיקון."
        }
      ],
      "assessments": [
        {
          "id": "win-sfc-dism-q1",
          "type": "open-ended",
          "question": "למה DISM לפני SFC?",
          "answer": "כדי לתקן את מאגר הרכיבים שממנו SFC יכול לשחזר קבצים."
        },
        {
          "id": "win-sfc-dism-q2",
          "type": "open-ended",
          "question": "האם SFC פותר דיסק כושל?",
          "answer": "לא. יש לבדוק חומרה ולשמור נתונים."
        }
      ],
      "images": []
    },
    {
      "id": "win-bitlocker-recovery",
      "titleHe": "הצפנת כוננים, Recovery Key ואיתור מפתחות שחזור ארגוניים",
      "descriptionHe": "איתור מפתח שחזור מתאים בהליך מורשה.",
      "contentMarkdown": "## מה צריך לדעת\nBitLocker מצפין את הכונן. כאשר מנגנון השחרור הרגיל אינו זמין, Windows יכול לבקש Recovery password בן 48 ספרות. מזהה המפתח המוצג במסך משמש לאיתור הרשומה הנכונה; הוא אינו המפתח עצמו.\n\n## היכן מחפשים?\n- מחשב פרטי: חשבון Microsoft של הבעלים אם המפתח גובה לשם, עותק מודפס או אמצעי אחסון שנשמר מראש.\n- מחשב ארגוני: רשומת המכשיר ב-Entra ID או ב-AD DS, או פתרון ניהול הארגון, בהתאם למדיניות גיבוי המפתחות.\n\nאמת את זהות הפונה והרשאת הגישה, השווה Key ID, ספק את המפתח בערוץ מאושר ותעד את הפעולה בלי לרשום את הסוד בטיקט. אם המדיניות דורשת החלפה לאחר שימוש, פעל לפיה.\n\n```powershell\nmanage-bde -status\n```\n\nהפקודה מאפשרת לראות מצב הצפנה והגנה במערכת נגישה. אין דרך להבטיח גישה לנתונים מוצפנים כאשר אין מנגנון שחרור תקין או מפתח מתאים. התקנה מחדש אינה שחזור מידע.",
      "resources": [
        {
          "title": "Microsoft: BitLocker recovery process",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/bitlocker-use-bitlocker-recovery-password-viewer",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: BitLocker recovery overview",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-bitlocker-recovery-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את הצפנת כוננים, Recovery Key ואיתור מפתחות שחזור ארגוניים. התמקד באיתור מפתח שחזור מתאים בהליך מורשה. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-bitlocker-recovery-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "במחשב בדיקה מורשה, בדוק סטטוס BitLocker ומיקום גיבוי המפתח לפי המדיניות. אין להדביק מפתח בפלט או בצאט.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "מסלול איתור מאובטח לפי Key ID, בלי לחשוף מפתח."
        }
      ],
      "assessments": [
        {
          "id": "win-bitlocker-recovery-q1",
          "type": "open-ended",
          "question": "האם Key ID הוא סיסמת השחזור?",
          "answer": "לא. הוא מזהה הרשומה המתאימה."
        },
        {
          "id": "win-bitlocker-recovery-q2",
          "type": "open-ended",
          "question": "האם איפוס סיסמת הדומיין פותח BitLocker?",
          "answer": "לא בהכרח; אלו מנגנונים נפרדים."
        }
      ],
      "images": []
    },
    {
      "id": "win-bitlocker-boot",
      "titleHe": "הקשר בין TPM, UEFI ו-BitLocker וטיפול במחשב מוצפן שאינו עולה",
      "descriptionHe": "טיפול בדרישת שחזור לאחר שינוי אתחול או קושחה.",
      "contentMarkdown": "## מה צריך לדעת\nTPM יכול לשחרר מפתח BitLocker כאשר מדידות מצב האתחול תואמות לציפיות. שינוי firmware, Secure Boot, הגדרות boot או רכיבי חומרה עשוי לגרום לבקשת Recovery password. לא כל שינוי גורם לכך.\n\n## תהליך עבודה\n1. ברר מה השתנה והאם השינוי אושר. ודא שהמכשיר והמפתח תואמים.\n2. השתמש במפתח המתאים בהתאם לנוהל, אם נדרש. לאחר גישה בדוק את מצב ההגנה ואת סיבת השינוי.\n3. לפני עדכון קושחה מתוכנן, ודא שמפתח השחזור נגיש ופעל לפי הוראות היצרן ומדיניות הארגון לגבי השעיה זמנית והחזרה של ההגנה.\n\nאין לנקות TPM, לשנות Secure Boot או לפענח כונן סתם כדי להעלים את המסך. השעיית הגנה אינה פענוח מלא, אך מפחיתה הגנה זמנית; יש להגביל אותה ולאמת חידוש הגנה. אם אין מפתח או שיש חשד לחבלה, הסלם לצוות המורשה לפני שינוי נוסף.\n\n**דוגמה:** לאחר שדרוג BIOS, מחשב מבקש מפתח. חפש את המפתח לפי Key ID, בדוק את תיעוד העדכון ואמת שהמערכת חוזרת למצב מוגן.",
      "resources": [
        {
          "title": "Microsoft: BitLocker recovery overview",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: BitLocker recovery process",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/bitlocker-use-bitlocker-recovery-password-viewer",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-bitlocker-boot-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את הקשר בין TPM, UEFI ו-BitLocker וטיפול במחשב מוצפן שאינו עולה. התמקד בטיפול בדרישת שחזור לאחר שינוי אתחול או קושחה. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-bitlocker-boot-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "כתוב תסריט טיפול במחשב מוצפן שמבקש מפתח אחרי עדכון BIOS. אין לשנות TPM בפועל.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "סדר פעולות שמגן על הנתונים ומחזיר את ההגנה."
        }
      ],
      "assessments": [
        {
          "id": "win-bitlocker-boot-q1",
          "type": "open-ended",
          "question": "האם ניקוי TPM הוא צעד ראשון?",
          "answer": "לא; הוא עלול להקשות על שחזור ולהסיר מפתחות."
        },
        {
          "id": "win-bitlocker-boot-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין Suspend ל-Decrypt?",
          "answer": "Suspend משעה הגנה באופן זמני; Decrypt מסיר את ההצפנה מהכונן."
        }
      ],
      "images": []
    },
    {
      "id": "win-temp-profile",
      "titleHe": "Temporary Profile: אבחון, שחזור והעברת נתונים מבוקרת",
      "descriptionHe": "אבחון טעינת פרופיל ושימור קבצי המשתמש.",
      "contentMarkdown": "## מה צריך לדעת\nכאשר Windows לא מצליח לטעון את פרופיל המשתמש הרגיל הוא עשוי לטעון Temporary Profile. חשבון המשתמש יכול להיות תקין לחלוטין. שינויים בפרופיל הזמני עלולים להיעלם ביציאה.\n\n## בדיקה\n- שמור קודם עבודה חדשה למיקום מאושר שאינו תלוי בפרופיל הזמני.\n- בדוק `%USERPROFILE%`, שטח פנוי, הודעות ב-User Profile Service ואירועים בסמוך לכניסה. בדוק האם הבעיה מוגבלת למשתמש אחד.\n- נסה יציאה וכניסה או הפעלה מחדש מבוקרת. בדוק גישה לתיקיית הפרופיל המקורית, הרשאות, זמינות דיסק וממצאי הלוג.\n- אם הפרופיל פגום, צור פרופיל תקין לפי נוהל, העבר נתונים מורשים ובדוק הגדרות ויישומים. אל תעתיק עיוור את כל תיקיית AppData או קובצי registry של הפרופיל; שחיתות יכולה לעבור יחד איתם.\n\nאין למחוק את הפרופיל הישן לפני גיבוי ואישור שהנתונים והשירותים תקינים. תיקוני registry מסוג ProfileList אינם צעד אוטומטי.",
      "resources": [
        {
          "title": "Microsoft: Temporary profile",
          "url": "https://support.microsoft.com/en-us/windows/security/identity-signin/we-can-t-sign-in-to-your-account-error-message",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Repair corrupted profile",
          "url": "https://support.microsoft.com/en-us/windows/security/identity-signin/fix-a-corrupted-user-profile",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-temp-profile-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Temporary Profile: אבחון, שחזור והעברת נתונים מבוקרת. התמקד באבחון טעינת פרופיל ושימור קבצי המשתמש. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-temp-profile-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM, בדוק נתיב USERPROFILE ואירועי User Profile Service; תכנן מיפוי נתונים להעברה בלי למחוק דבר.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "תוכנית התאוששות מפרופיל פגום עם אימות וגיבוי."
        }
      ],
      "assessments": [
        {
          "id": "win-temp-profile-q1",
          "type": "open-ended",
          "question": "משתמש נכנס אך שולחן העבודה ריק. האם החשבון בהכרח נעול?",
          "answer": "לא. ייתכן שנוצר פרופיל זמני."
        },
        {
          "id": "win-temp-profile-q2",
          "type": "open-ended",
          "question": "למה לא להעתיק את כל AppData?",
          "answer": "עלולים להעביר קבצים פגומים והגדרות לא תואמות."
        }
      ],
      "images": []
    },
    {
      "id": "win-file-recovery",
      "titleHe": "File History, Previous Versions וכלי שחזור קבצים: שימוש בטוח",
      "descriptionHe": "שחזור גרסאות וקבצים תוך צמצום סיכון לדריסה.",
      "contentMarkdown": "## מה צריך לדעת\nFile History שומר גרסאות אם הוגדר מראש. Previous Versions מציג עותקים זמינים לפי מנגנוני ההגנה שהוגדרו, למשל File History או snapshots מתאימים. אף אחד מהם לא מבטיח שיש גרסה לשחזור.\n\n## סדר טיפול\n1. בדוק אם הקובץ הועבר או נמצא בגיבוי. בפרק 6 נלמד שחזור ענן.\n2. פתח Properties > Previous Versions לתיקייה הרלוונטית, או File History, אם קיימים. העדף פתיחה או שחזור ליעד נפרד כדי לא לדרוס גרסה חדשה.\n3. אם אין עותק, הפחת מיד פעילות כתיבה בכונן המקור. Windows File Recovery יכול לנסות שחזור מקומי לכונן אחר. קרא את התיעוד לבחירת מצב לפי מערכת הקבצים ומצב המחיקה.\n4. אם הדיסק כושל או המידע קריטי, הסלם לשחזור מקצועי; אל תתקין כלי על הכונן המקורי. ב-SSD, TRIM עשוי להפוך שחזור לאחר מחיקה לבלתי אפשרי.\n\nשחזור אינו מובטח. העדף גיבוי קיים על סריקה גולמית.",
      "resources": [
        {
          "title": "Microsoft: File History",
          "url": "https://support.microsoft.com/en-us/windows/experience/backup-recovery/backup-and-restore-with-file-history",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Windows File Recovery",
          "url": "https://support.microsoft.com/en-us/windows/experience/backup-recovery/windows-file-recovery",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-file-recovery-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את File History, Previous Versions וכלי שחזור קבצים: שימוש בטוח. התמקד בשחזור גרסאות וקבצים תוך צמצום סיכון לדריסה. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-file-recovery-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "בכונן ניסוי בלבד, צור קובץ וגרסה שנייה, הגדר File History אם זמין ושחזר עותק ליעד אחר.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "גרסה משוחזרת בלי דריסת המקור, והבנה של מגבלות שחזור."
        }
      ],
      "assessments": [
        {
          "id": "win-file-recovery-q1",
          "type": "open-ended",
          "question": "למה לא להתקין כלי שחזור על הכונן שממנו נמחק קובץ?",
          "answer": "כתיבה עלולה לדרוס את המידע שעדיין ניתן לשחזור."
        },
        {
          "id": "win-file-recovery-q2",
          "type": "open-ended",
          "question": "מה אם Previous Versions ריק?",
          "answer": "בדוק גיבוי נוסף או שחזור מבוקר, בלי להבטיח הצלחה."
        }
      ],
      "images": []
    },
    {
      "id": "win-event-reliability",
      "titleHe": "Event Viewer מתקדם, Reliability Monitor ו-Kernel-Power Event 41",
      "descriptionHe": "בניית ציר זמן והבדלה בין סימפטום לגורם.",
      "contentMarkdown": "## מה צריך לדעת\nEvent Viewer מספק אירועי מערכת ואפליקציות. Reliability Monitor (`perfmon /rel`) מציג ציר זמן של כשלים ועדכונים ומקל למצוא מתי החלה תקלה. עדיף להתחיל בזמן מדויק ובתסמין, ולא בכל האירועים האדומים.\n\n## שיטת עבודה\nסנן לפי זמן, Source ו-Event ID; קרא General ו-Details והצלב עם שינוי תוכנה או חומרה. בדוק אירועים לפני התקלה ואחריה. אפשר לייצא אירועים ממוקדים להמשך טיפול.\n\nKernel-Power Event 41 מציין שמערכת עלתה לאחר כיבוי שלא הסתיים כראוי. הוא אינו מוכיח תקלה בספק כוח. BugcheckCode שאינו אפס עשוי להצביע על Stop error. ערך אפס אינו שולל קריסה, למשל אם dump לא נכתב. בדוק אירועים קשורים, טמפרטורה, שינויים ויכולת יצירת dump.\n\n```powershell\nGet-WinEvent -FilterHashtable @{LogName='System'; Id=41} -MaxEvents 5\n```\n\n**דוגמה:** אחרי תקיעות במשחק מתקבלים אירוע 41 ואירוע דרייבר תצוגה. בודקים את סדר הזמנים ואת ה-dump לפני שמחליפים רכיב.",
      "resources": [
        {
          "title": "Microsoft: Event ID 41",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/event-id-41-restart",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Unexpected reboots",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/windows-server/performance/troubleshoot-unexpected-reboots-system-event-logs",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-event-reliability-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Event Viewer מתקדם, Reliability Monitor ו-Kernel-Power Event 41. התמקד בבניית ציר זמן והבדלה בין סימפטום לגורם. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-event-reliability-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "פתח Reliability Monitor ו-Event Viewer, בחר כשל אחד אמיתי ותעד ציר זמן קצר. אין לייצר כשל בכוח.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "הבחנה בין ראיה, סימפטום והשערה סבירה."
        }
      ],
      "assessments": [
        {
          "id": "win-event-reliability-q1",
          "type": "open-ended",
          "question": "מה מוכיח Event 41?",
          "answer": "רק את העובדה שהמערכת לא כובתה בצורה תקינה."
        },
        {
          "id": "win-event-reliability-q2",
          "type": "open-ended",
          "question": "מה תעשה אם יש עשרות אירועי Error?",
          "answer": "סינון לפי התסמין והזמן והצלבה עם אירועים נוספים."
        }
      ],
      "images": []
    },
    {
      "id": "win-crash-analysis",
      "titleHe": "BSOD, Minidump ו-WinDbg ברמת טכנאי",
      "descriptionHe": "ניתוח BSOD ראשוני והחלטה אם להסלים.",
      "contentMarkdown": "## מה צריך לדעת\nבעת Stop error, Windows עשוי ליצור crash dump בהתאם להגדרות וליכולת הכתיבה. Minidump נשמר לרוב ב-`C:\\Windows\\Minidump`; dump גדול יותר עשוי להישמר ב-`C:\\Windows\\MEMORY.DMP`.\n\n## צעדים\n- רשום Stop code, זמן, גרסת Windows ושינויים אחרונים. ודא שקיים dump ושמור עותק בסביבה מורשית.\n- פתח אותו ב-WinDbg, אפשר טעינת symbols ובצע `!analyze -v`. בדוק BugCheck, מודולים והקשר המחסנית; אפשר להשתמש ב-`lmvm` עבור מודול מזוהה.\n- השווה בין dumps חוזרים. מודול שמופיע ב-stack אינו בהכרח הגורם; גם RAM, חומרה או דרייבר אחר יכולים להשחית זיכרון.\n- אם dump אינו קיים, בדוק הגדרות Startup and Recovery, מקום פנוי ו-page file בהתאם לתיעוד.\n\nDump עלול להכיל נתונים רגישים, במיוחד dump גדול. אין להעלות אותו ל-AI ציבורי או אתר לא מאושר. ברמת טכנאי מספיק לזהות כיוון, לבדוק גרסת דרייבר ולהסלים כשצריך.",
      "resources": [
        {
          "title": "Microsoft: Analyze bug check data",
          "url": "https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/blue-screen-data",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Event ID 41",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/event-id-41-restart",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-crash-analysis-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את BSOD, Minidump ו-WinDbg ברמת טכנאי. התמקד בניתוח BSOD ראשוני והחלטה אם להסלים. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-crash-analysis-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "השתמש ב-dump בדיקה מורשה אם יש, פתח ב-WinDbg והריץ !analyze -v. אם אין dump, אתר את הגדרות יצירתו ונתח פלט לדוגמה שמספק AI.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "דוח קצר: Stop code, מודול חשוד, ראיות ובדיקת המשך."
        }
      ],
      "assessments": [
        {
          "id": "win-crash-analysis-q1",
          "type": "open-ended",
          "question": "האם שם דרייבר ב-stack מוכיח שהוא אשם?",
          "answer": "לא. זו ראיה חלקית שדורשת הצלבה."
        },
        {
          "id": "win-crash-analysis-q2",
          "type": "open-ended",
          "question": "מה לבדוק אם אין dump?",
          "answer": "הגדרות dump, page file, מקום פנוי ואירועי volmgr."
        }
      ],
      "images": []
    },
    {
      "id": "win-driver-rollback",
      "titleHe": "Driver Rollback",
      "descriptionHe": "חזרה מבוקרת לדרייבר תקין לאחר עדכון בעייתי.",
      "contentMarkdown": "## מה צריך לדעת\nכאשר התקלה התחילה אחרי החלפת דרייבר, השווה את גרסתו ותאריך ההתקנה ב-Device Manager עם היסטוריית העדכונים. תחת Properties > Driver קיימת אפשרות Roll Back Driver אם נשמרה גרסה קודמת. נדרשות הרשאות מתאימות.\n\nאם האפשרות לא זמינה, אתר דרייבר מאושר ותואם לדגם, ל-OS ולארכיטקטורה. אל תתקין חבילת דרייברים ממקור אקראי. Uninstall device אינו זהה ל-Roll Back: המערכת עלולה להתקין שוב את אותו דרייבר.\n\n## תהליך\nתעד baseline, הכן דרך חזרה, החלף רק רכיב אחד ובדוק את אותה פעולה שבה הופיעה התקלה. אם הדרייבר מופץ אוטומטית דרך מדיניות ארגונית, תאם טיפול במקור ההפצה כדי שהגרסה הבעייתית לא תחזור. הימנע משינוי דרייבר רשת דרך חיבור מרוחק בלי דרך גישה חלופית.",
      "resources": [
        {
          "title": "Microsoft: Update or roll back drivers",
          "url": "https://support.microsoft.com/en-us/windows/hardware/drivers/update-drivers-through-device-manager-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Recommended drivers",
          "url": "https://support.microsoft.com/en-us/windows/hardware/drivers/automatically-get-recommended-and-updated-hardware-drivers",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-driver-rollback-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Driver Rollback. התמקד בחזרה מבוקרת לדרייבר תקין לאחר עדכון בעייתי. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-driver-rollback-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM או מחשב בדיקה, אתר גרסת דרייבר, תאריך ואפשרות Roll Back. אל תסיר דרייבר פעיל ללא צורך.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "יכולת להבחין בין rollback, update ו-uninstall ולהכין rollback plan."
        }
      ],
      "assessments": [
        {
          "id": "win-driver-rollback-q1",
          "type": "open-ended",
          "question": "Roll Back אפור. מה עכשיו?",
          "answer": "בדוק חבילת OEM מאושרת המתאימה למערכת ולדגם."
        },
        {
          "id": "win-driver-rollback-q2",
          "type": "open-ended",
          "question": "למה התקלה עשויה לחזור לאחר תיקון?",
          "answer": "הפצה אוטומטית עלולה להתקין שוב את הגרסה הבעייתית."
        }
      ],
      "images": []
    },
    {
      "id": "win-clean-boot",
      "titleHe": "Startup Apps, MSConfig, Clean Boot ו-Sysinternals Autoruns",
      "descriptionHe": "בידוד שירות או תוכנה שמאטים את המערכת בלי להסירם.",
      "contentMarkdown": "## מה צריך לדעת\nStartup Apps ב-Task Manager מציג יישומים שמוגדרים לעלות בכניסה. Autoruns מציג טווח רחב יותר: Services, Scheduled Tasks, Logon ועוד. Clean Boot בודק האם שירות או תוכנה חיצוניים גורמים להתנגשות.\n\n## תהליך מבוקר\nב-VM או באישור: ב-`msconfig` עבור ל-Services, סמן Hide all Microsoft services ורק אז נטרל שירותים חיצוניים שניתן לנטרל בבטחה; נטרל פריטי startup מתאימים ב-Task Manager, אתחל ובדוק. אל תנטרל EDR, VPN או רכיבים ארגוניים ללא אישור. אם הבעיה נעלמת, החזר פריטים בקבוצות כדי לבודד גורם אחד. תעד והחזר את המצב המקורי בסיום.\n\nAutoruns מאפשר לראות נתיב, Publisher וחתימה ולסנן פריטי Microsoft. פריט לא מוכר אינו בהכרח נוזקה. העדף Disable זמני על מחיקה. Safe Mode שונה מ-Clean Boot משום שהוא טוען סביבת מערכת מצומצמת יותר.",
      "resources": [
        {
          "title": "Microsoft: Clean boot",
          "url": "https://support.microsoft.com/en-us/windows/experience/startup-boot/how-to-perform-a-clean-boot-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft Sysinternals: Autoruns",
          "url": "https://learn.microsoft.com/en-us/sysinternals/downloads/autoruns/",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-clean-boot-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Startup Apps, MSConfig, Clean Boot ו-Sysinternals Autoruns. התמקד בבידוד שירות או תוכנה שמאטים את המערכת בלי להסירם. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-clean-boot-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM, פתח Startup Apps ו-Autoruns; בחר פריט בדיקה לא חיוני, נטרל והחזר אותו. תכנן בידוד בחלוקה לקבוצות.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "בידוד הפיך ומתועד של פריט startup, בלי פגיעה בהגנה."
        }
      ],
      "assessments": [
        {
          "id": "win-clean-boot-q1",
          "type": "open-ended",
          "question": "למה להסתיר שירותי Microsoft?",
          "answer": "כדי להימנע מנטרול אקראי של שירותי מערכת חיוניים."
        },
        {
          "id": "win-clean-boot-q2",
          "type": "open-ended",
          "question": "מה עושים אם Clean Boot פותר את התקלה?",
          "answer": "מחזירים פריטים בקבוצות עד לזיהוי המקור."
        }
      ],
      "images": []
    },
    {
      "id": "win-install-workflow",
      "titleHe": "Media Creation Tool, OOBE ויישום בדיקת תאימות",
      "descriptionHe": "הכנת מדיית התקנה וניווט OOBE לפי תהליך ארגוני.",
      "contentMarkdown": "## מה צריך לדעת\nאינך צריך ללמוד מחדש התקנת OS. הפער הוא תהליך Windows 11 המודרני. Media Creation Tool יוצר מדיית התקנה רשמית; אפשר גם להשתמש ב-ISO מאושר. יצירת USB מוחקת את תוכנו, לכן בחר יעד נכון.\n\n## לפני ההתקנה\nבדוק דגם, תאימות מפרק 1, מהדורה ורישוי, גיבוי ו-BitLocker. קבע אם נדרש תיקון, שדרוג במקום או התקנה נקייה. בהתקנה נקייה אל תמחק מחיצות לפני זיהוי הכונן ויעד ההתקנה.\n\nOOBE הוא שלב ההגדרות הראשוניות אחרי התקנה. אפשרויות חשבון, רשת והגדרות ארגוניות תלויות במהדורה, בגרסה ובמדיניות. במחשב מנוהל פועלים לפי נוהל הארגון; Autopilot נלמד בפרק 7, ולא מנסים לעקוף דרישות רישום או אבטחה.\n\nבסיום ההתקנה עוברים לבדיקות בפרק הבא, לפני מסירה לעובד.",
      "resources": [
        {
          "title": "Microsoft: Create installation media",
          "url": "https://support.microsoft.com/en-gb/windows/deployment/install-upgrade/create-installation-media-for-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Reinstall Windows",
          "url": "https://support.microsoft.com/en-us/windows/deployment/install-upgrade/reinstall-windows-with-the-installation-media",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Ways to install Windows 11",
          "url": "https://support.microsoft.com/en-us/windows/deployment/install-upgrade/ways-to-install-windows-11",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-install-workflow-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Media Creation Tool, OOBE ויישום בדיקת תאימות. התמקד בהכנת מדיית התקנה וניווט OOBE לפי תהליך ארגוני. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-install-workflow-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "צור מדיה רשמית רק על USB ריק המיועד לכך, או השתמש ב-ISO ב-VM; עבור על OOBE במערכת ניסוי.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "התקנה מבוקרת עם בחירת מהדורה נכונה ותיעוד הגדרות OOBE."
        }
      ],
      "assessments": [
        {
          "id": "win-install-workflow-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין שדרוג במקום להתקנה נקייה?",
          "answer": "שדרוג במקום עשוי לשמר יישומים ונתונים לפי מסלול נתמך; התקנה נקייה עלולה למחוק אותם."
        },
        {
          "id": "win-install-workflow-q2",
          "type": "open-ended",
          "question": "למה לא לעקוף מסך רישום ארגוני?",
          "answer": "הוא עשוי להיות חלק מתהליך ניהול ואבטחה נדרש."
        }
      ],
      "images": []
    },
    {
      "id": "win-post-install",
      "titleHe": "עדכונים, אקטיבציה ובדיקות לאחר התקנה",
      "descriptionHe": "בדיקות מסירה ממוקדות לאחר התקנת Windows.",
      "contentMarkdown": "## מה צריך לדעת\nהתקנה שהסתיימה אינה בהכרח תחנה מוכנה לעבודה. בצע בדיקות לאחר התקנה לפי מדיניות הארגון.\n\n| בדיקה | מה לאמת |\n|---|---|\n| Windows Update | עדכונים נדרשים, אתחולים ממתינים |\n| Device Manager | התקנים חסרים, דרייברי OEM לפי צורך |\n| Activation | מהדורה נכונה וסטטוס רישוי, Settings > System > Activation |\n| אבטחה | הגנת endpoint פעילה, מצב הצפנה וגיבוי מפתח לפי נוהל |\n| שימוש | רשת, שמע, מצלמה, מסך, Dock, יישום חיוני |\n\nאל תתקין כל Optional Update באופן אוטומטי. בדוק התאמה ותהליך הארגון. אם Activation נכשל, בדוק מהדורה, סוג רישוי, חיבור לשירות הארגוני והודעת שגיאה. רישוי OEM, Retail ו-Volume אינם אותו מנגנון.\n\nבדוק התחברות משתמש רגיל ולא רק Administrator. תעד תוצאות וחריגים. ניהול הענן והפצת היישומים יילמדו בהמשך.",
      "resources": [
        {
          "title": "Microsoft: Activate Windows",
          "url": "https://support.microsoft.com/en-us/windows/activation/activate-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Recommended drivers",
          "url": "https://support.microsoft.com/en-us/windows/hardware/drivers/automatically-get-recommended-and-updated-hardware-drivers",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Ways to install Windows 11",
          "url": "https://support.microsoft.com/en-us/windows/deployment/install-upgrade/ways-to-install-windows-11",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "win-post-install-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את עדכונים, אקטיבציה ובדיקות לאחר התקנה. התמקד בבדיקות מסירה ממוקדות לאחר התקנת Windows. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "win-post-install-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM בדיקה, צור checklist של חמש בדיקות מסירה ובצע את הבדיקות הרלוונטיות.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "דוח קצר עם הצלחה, כשל או לא רלוונטי לכל בדיקה."
        }
      ],
      "assessments": [
        {
          "id": "win-post-install-q1",
          "type": "open-ended",
          "question": "Windows עולה אך Activation נכשל. מה בודקים?",
          "answer": "מהדורה, רישיון, קישוריות והודעת השגיאה."
        },
        {
          "id": "win-post-install-q2",
          "type": "open-ended",
          "question": "למה לבדוק עם משתמש רגיל?",
          "answer": "כדי לחשוף בעיות הרשאות וגישה שמנהל אינו חווה."
        }
      ],
      "images": []
    },
    {
      "id": "net-vpn-routing",
      "titleHe": "גישה למשאבים ארגוניים, Routing, Split Tunneling ו-Split DNS",
      "descriptionHe": "בידוד תקלת route או DNS בחיבור VPN פעיל.",
      "contentMarkdown": "## מה צריך לדעת\nVPN מחובר אינו מבטיח שכל רשת ארגונית נגישה. Force tunnel מעביר בדרך כלל גם תעבורת ברירת מחדל דרך ה-VPN, בכפוף להגדרות; Split tunneling מעביר רק יעדים מוגדרים. Split DNS או NRPT יכולים לכוון שאילתות של דומיין פנימי לשרת DNS מתאים.\n\n## אבחון ממוקד\n```powershell\nGet-NetRoute -AddressFamily IPv4\nResolve-DnsName fileserver.corp.example\nGet-DnsClientServerAddress\nTest-NetConnection fileserver.corp.example -Port 445\n```\nהשתמש בשם ופורט אמיתיים של סביבת הבדיקה. השווה לפני/אחרי VPN ובין עובד תקין לעובד מושפע. אם IP נגיש אך שם לא נפתר, בדוק DNS פנימי ו-suffix. אם השם נפתר ל-IP הנכון אך החיבור נכשל, בדוק נתיב, חפיפת subnet, מדיניות ופורט. אין להוסיף route ידני או לשנות DNS ארגוני לשרת ציבורי כדי לעקוף מדיניות.\n\n**דוגמה:** בבית ובמשרד יש אותה רשת IP פרטית, ולקוח VPN בוחר נתיב מקומי לא רצוי. בדוק route table והעבר ממצאים לצוות הרשת.",
      "resources": [
        {
          "title": "Microsoft: VPN routing decisions",
          "url": "https://learn.microsoft.com/windows/security/operating-system-security/network-security/vpn/vpn-routing",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: VPN name resolution",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/vpn/vpn-name-resolution",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "net-vpn-routing-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את גישה למשאבים ארגוניים, Routing, Split Tunneling ו-Split DNS. התמקד בבידוד תקלת route או DNS בחיבור VPN פעיל. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "net-vpn-routing-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "השווה route table ו-DNS לפני ואחרי חיבור VPN מורשה או באמצעות פלטים מדומים.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "מסקנה מבוססת אם הבעיה היא DNS, ניתוב או שלב גבוה יותר."
        }
      ],
      "assessments": [
        {
          "id": "net-vpn-routing-q1",
          "type": "open-ended",
          "question": "VPN מחובר והשרת עובד לפי IP בלבד. מה החשד?",
          "answer": "DNS או suffix/NRPT; לבדוק פתרון שם לפני שינוי."
        },
        {
          "id": "net-vpn-routing-q2",
          "type": "open-ended",
          "question": "מה גורם לחפיפה ב-subnet?",
          "answer": "טווחים זהים ברשת הבית ובארגון יכולים לגרום לנתיב שגוי."
        }
      ],
      "images": []
    },
    {
      "id": "net-vpn-smb",
      "titleHe": "SMB, פורט 445 ואבחון חסימות Firewall",
      "descriptionHe": "הבחנה בין חסימת SMB לבין בעיית הרשאה.",
      "contentMarkdown": "## מה צריך לדעת\nגישה לשיתוף Windows מודרני באמצעות SMB משתמשת בדרך כלל ב-TCP 445. Ping מוצלח אינו מוכיח שהפורט נגיש. בדוק:\n\n```powershell\nResolve-DnsName fileserver.corp.example\nTest-NetConnection fileserver.corp.example -Port 445\n```\n\n- אם TCP נכשל, בדוק route, firewall מקומי, מדיניות VPN ו-ACL בשרת או ברשת; בדוק בהשוואה לתחנה תקינה.\n- אם TCP מצליח אך `\\\\server\\share` מחזיר Access denied, בדוק זהות, הרשאות ותהליך אימות; אין צורך ללמוד מחדש NTFS ו-Share Permissions.\n- אם מופיעה הודעת שגיאה על שם או נתיב, בדוק שם שרת ושיתוף מדויקים. שימוש ב-IP הוא בדיקת בידוד בלבד, לא פתרון קבוע; הוא עשוי לשנות את אופן האימות.\n\nאין לפתוח SMB לאינטרנט או לכבות Firewall כדי לפתור תקלה. אם נדרשת הרשאת רשת, בקש כלל ממוקד ומאושר.",
      "resources": [
        {
          "title": "Microsoft: Network service ports",
          "url": "https://learn.microsoft.com/en-us/support/windows-server/networking/service-overview-and-network-port-requirements",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: VPN routing decisions",
          "url": "https://learn.microsoft.com/windows/security/operating-system-security/network-security/vpn/vpn-routing",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: VPN name resolution",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/vpn/vpn-name-resolution",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "net-vpn-smb-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את SMB, פורט 445 ואבחון חסימות Firewall. התמקד בהבחנה בין חסימת SMB לבין בעיית הרשאה. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "net-vpn-smb-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "בדוק שרת קבצים מורשה ב-TCP 445 והשווה לתרחיש מדומה שבו הפורט חסום.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "יכולת להפריד בין כשל TCP, DNS ואימות."
        }
      ],
      "assessments": [
        {
          "id": "net-vpn-smb-q1",
          "type": "open-ended",
          "question": "Ping עובד ו-TCP 445 נכשל. האם זה מוכיח בעיית הרשאה לתיקייה?",
          "answer": "לא. יש לפתור קודם את שכבת הקישוריות והפורט."
        },
        {
          "id": "net-vpn-smb-q2",
          "type": "open-ended",
          "question": "TCP 445 פתוח אך Access denied. מה בודקים?",
          "answer": "זהות, אימות והרשאות לשיתוף ולקבצים."
        }
      ],
      "images": []
    },
    {
      "id": "net-vlan-ports",
      "titleHe": "Access Port ו-Trunk Port",
      "descriptionHe": "הבנת Access ו-Trunk לצורך בידוד תקלה בתחנה.",
      "contentMarkdown": "## מה צריך לדעת\nVLAN מחלק רשת שכבה 2 למתחמי broadcast נפרדים. Access port משייך בדרך כלל תעבורה לא מתויגת של תחנה ל-VLAN יחיד. Trunk נושא מספר VLANs באמצעות תיוג 802.1Q; native VLAN עשוי לעבור ללא תיוג לפי הגדרה.\n\n| חיבור | שימוש נפוץ |\n|---|---|\n| PC אל מתג | Access VLAN |\n| מתג אל מתג | Trunk עם VLANs מורשים |\n| AP או טלפון עם PC | לעיתים כמה VLANs לפי מימוש |\n\n## תקלה מעשית\nתחנה קיבלה IP מרשת אורחים במקום רשת עובדים. בדוק מיקום פיזי, VLAN של הפורט, מדיניות NAC אם קיימת ו-DHCP. במתג מנוהל, מנהל רשת יכול לבדוק `show vlan brief`, `show interfaces switchport` או פקודות תואמות יצרן. אל תשנה trunk או VLAN בארגון ללא אישור; הפגיעה עלולה להשפיע על הרבה תחנות.",
      "resources": [
        {
          "title": "Cisco: Access and trunk ports",
          "url": "https://www.cisco.com/c/en/us/support/docs/smb/switches/cisco-small-business-300-series-managed-switches/smb5653-configure-port-to-vlan-interface-settings-on-a-switch-throug.html",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Cisco: Inter-VLAN routing",
          "url": "https://www.cisco.com/c/en/us/support/docs/lan-switching/inter-vlan-routing/41260-189.html",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "net-vlan-ports-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Access Port ו-Trunk Port. התמקד בהבנת Access ו-Trunk לצורך בידוד תקלה בתחנה. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "net-vlan-ports-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "צייר שני מתגים ושני VLANs; סמן Access ports ו-Trunk. אפשר להשתמש בסימולטור ולא בציוד ארגוני.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "מיפוי נכון של פורטים ו-VLANs."
        }
      ],
      "assessments": [
        {
          "id": "net-vlan-ports-q1",
          "type": "open-ended",
          "question": "למה שני פורטים פיזיים באותו מתג לא בהכרח מתקשרים?",
          "answer": "הם יכולים להיות ב-VLANs שונים."
        },
        {
          "id": "net-vlan-ports-q2",
          "type": "open-ended",
          "question": "מה אם VLAN נדרש לא מורשה ב-Trunk?",
          "answer": "תעבורתו לא תעבור דרך הקישור הזה."
        }
      ],
      "images": []
    },
    {
      "id": "net-inter-vlan",
      "titleHe": "Inter-VLAN Routing, Router ו-Layer 3 Switch ואבחון תקשורת בין VLANs",
      "descriptionHe": "אבחון מעבר בין VLANs ברמת טכנאי.",
      "contentMarkdown": "## מה צריך לדעת\nמתג L2 מעביר תעבורה בתוך VLAN. כדי להעביר מנות IP בין VLANs צריך רכיב שכבה 3, למשל Router עם subinterfaces או Layer 3 Switch עם SVI. כתובת ה-SVI או ממשק הנתב משמשת בדרך כלל כ-default gateway של ה-VLAN.\n\n## בדיקות\nנניח תחנת VLAN 10 ברשת 10.10.10.0/24 ושרת VLAN 20 ברשת 10.10.20.0/24. בדוק IP ו-gateway של התחנה, גישה ל-gateway, ניתוב ב-L3, נתיב חזרה, ACL או firewall ופורט של השירות. אם תחנות באותו VLAN מתקשרות אך לא לרשת השנייה, בדוק את גבול ה-L3 ואת המדיניות. גם כאשר ping חסום, בדיקת TCP לשירות מאושר עשויה לספק מידע.\n\nלא כל הפרדה בין VLANs היא תקלה: ייתכן שזו מדיניות אבטחה מכוונת. תעד מקור, יעד, פורט וזמן להסלמה.",
      "resources": [
        {
          "title": "Cisco: Inter-VLAN routing",
          "url": "https://www.cisco.com/c/en/us/support/docs/lan-switching/inter-vlan-routing/41260-189.html",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Cisco: Access and trunk ports",
          "url": "https://www.cisco.com/c/en/us/support/docs/smb/switches/cisco-small-business-300-series-managed-switches/smb5653-configure-port-to-vlan-interface-settings-on-a-switch-throug.html",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [
        {
          "title": "Inter-VLAN Routing Using Layer 3 Switch | Cisco Packet Tracer",
          "url": "https://www.youtube.com/watch?v=70YYTlfvZBs",
          "descriptionHe": "הדגמה בסימולטור; אותר לפי תיאור ולא נבדק בצפייה מלאה."
        }
      ],
      "prompts": [
        {
          "id": "net-inter-vlan-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Inter-VLAN Routing, Router ו-Layer 3 Switch ואבחון תקשורת בין VLANs. התמקד באבחון מעבר בין VLANs ברמת טכנאי. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "net-inter-vlan-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "בתרשים או Packet Tracer, בנה שני VLANs והגדר שערים בסביבת ניסוי. תאר מה משתנה כשאין routing.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "יכולת להסביר איפה עוברת התעבורה בין VLANs."
        }
      ],
      "assessments": [
        {
          "id": "net-inter-vlan-q1",
          "type": "open-ended",
          "question": "האם Trunk לבדו מאפשר תקשורת בין VLANs?",
          "answer": "לא, נדרש ניתוב L3 מתאים."
        },
        {
          "id": "net-inter-vlan-q2",
          "type": "open-ended",
          "question": "מה לבדוק כאשר gateway נגיש אך השרת לא?",
          "answer": "ניתוב הלוך וחזור, ACL/firewall ופורט השירות."
        }
      ],
      "images": []
    },
    {
      "id": "net-print-troubleshooting",
      "titleHe": "Print Spooler, Print Server, TCP/IP Printer Ports ותור הדפסה תקוע",
      "descriptionHe": "אבחון תור הדפסה ושירות Spooler בלי להחליף מדפסת.",
      "contentMarkdown": "## מה צריך לדעת\nמסלול הדפסה עשוי להיות תחנה > Print Spooler > Print Server > מדפסת. במדפסת ישירה, התחנה פונה לכתובת המדפסת באמצעות פורט ופרוטוקול מוגדרים. TCP/IP port, WSD ו-IPP הם אפשרויות שונות; RAW 9100 נפוץ אך אינו אוניברסלי.\n\n## סדר אבחון\nבדוק אם התקלה אצל משתמש אחד או רבים. נסה Test Page, בדוק תור, מצב Pause/Offline, כתובת ופורט מוגדרים מול המדפסת בפועל. בשרת משותף בדוק האם עבודות מגיעות לתור השרת. Ping אינו בודק את פרוטוקול ההדפסה. במידת הצורך בדוק שירות Print Spooler ואת לוג PrintService. ביטול עבודות או Restart ל-Spooler בשרת עשויים להשפיע על כולם, לכן בצע באישור ובתיאום. אל תמחק את כל התורים או הדרייברים ללא זיהוי הסיבה.\n\n**דוגמה:** כתובת המדפסת השתנתה בעקבות DHCP, אך ה-port בתחנה עדיין מפנה לכתובת הישנה. עדכן לפי תהליך מאושר ובדוק דף ניסיון.",
      "resources": [
        {
          "title": "Microsoft: Printer troubleshooting",
          "url": "https://support.microsoft.com/en-us/windows/hardware/printer/fix-printer-connection-and-printing-problems-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Stuck print queue",
          "url": "https://support.microsoft.com/en-us/windows/hardware/printer/fix-print-job-stuck-in-queue-errors-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "net-print-troubleshooting-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Print Spooler, Print Server, TCP/IP Printer Ports ותור הדפסה תקוע. התמקד באבחון תור הדפסה ושירות Spooler בלי להחליף מדפסת. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "net-print-troubleshooting-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "אתר מדפסת בדיקה, תעד כתובת, סוג port ותור. בצע Test Page אם יש הרשאה; אל תעצור Spooler ארגוני.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "זיהוי היכן העבודה נתקעת במסלול."
        }
      ],
      "assessments": [
        {
          "id": "net-print-troubleshooting-q1",
          "type": "open-ended",
          "question": "Ping למדפסת עובד, אבל התור תקוע. מה בודקים?",
          "answer": "פורט הדפסה, תור, Spooler, שרת ודרייבר לפי המסלול."
        },
        {
          "id": "net-print-troubleshooting-q2",
          "type": "open-ended",
          "question": "למה לא לאתחל Spooler בשרת בלי תיאום?",
          "answer": "ייתכן שיש עבודות פעילות של משתמשים נוספים."
        }
      ],
      "images": []
    },
    {
      "id": "net-wifi-diagnostics",
      "titleHe": "Wireless Network Report, netsh wlan, קליטה, דרייברים ו-Power Management",
      "descriptionHe": "ניתוח ניתוקים לפי דוח אלחוטי, קליטה ודרייבר.",
      "contentMarkdown": "## מה צריך לדעת\nWindows יכול לייצר דוח HTML של חיבורי Wi-Fi ואירועים אחרונים. הוא שימושי כאשר התקלה לסירוגין ואינה מתרחשת בזמן הבדיקה.\n\n```cmd\nnetsh wlan show wlanreport\nnetsh wlan show interfaces\n```\nהרץ את יצירת הדוח בהרשאה מתאימה ופתח את הנתיב שהפקודה מציגה. בדוק זמני ניתוק, reason codes, מתאם, גרסת דרייבר ו-SSID. השווה למיקום אחר או לתחנה תקינה, ובדוק האם התקלה מתרחשת אחרי Sleep או בעומס.\n\nקליטה גבוהה אינה מבטיחה רשת יציבה: עומס ערוץ, roaming, הפרעות או AP יכולים להשפיע. אם התקלה בתחנה אחת, בדוק דרייבר וניהול צריכת חשמל בהתאם ליצרן ולמדיניות. אל תשנה הגדרות AP של הארגון ללא תיאום. הדוח יכול לכלול שמות רשתות ופרטי מכשיר; השחר פרטים לפני שיתוף.",
      "resources": [
        {
          "title": "Microsoft: Wireless network report",
          "url": "https://support.microsoft.com/en-us/windows/experience/connectivity-networking/analyze-the-wireless-network-report",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Update or roll back drivers",
          "url": "https://support.microsoft.com/en-us/windows/hardware/drivers/update-drivers-through-device-manager-in-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "net-wifi-diagnostics-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את Wireless Network Report, netsh wlan, קליטה, דרייברים ו-Power Management. התמקד בניתוח ניתוקים לפי דוח אלחוטי, קליטה ודרייבר. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "net-wifi-diagnostics-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "צור WLAN report במחשב עם Wi-Fi, מצא session אחד ונתק תקין או חריג. השווה ל-show interfaces.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "ציר זמן של חיבור וניתוק ותוכנית בדיקה."
        }
      ],
      "assessments": [
        {
          "id": "net-wifi-diagnostics-q1",
          "type": "open-ended",
          "question": "למה לבדוק את שעת הניתוק בדוח?",
          "answer": "כדי להצליב עם Sleep, roaming, דרייבר או אירוע רשת."
        },
        {
          "id": "net-wifi-diagnostics-q2",
          "type": "open-ended",
          "question": "האם קליטה חזקה שוללת עומס או הפרעה?",
          "answer": "לא."
        }
      ],
      "images": []
    },
    {
      "id": "ad-lockout-diagnostics",
      "titleHe": "נעילות חוזרות, Credential Manager, סיסמאות ישנות, שירותים ו-Scheduled Tasks",
      "descriptionHe": "איתור מקור סיסמה ישנה הגורמת לנעילות חוזרות.",
      "contentMarkdown": "## מה צריך לדעת\nנעילת AD חוזרת לאחר החלפת סיסמה מצביעה לעיתים על מערכת שממשיכה לנסות עם אישורים ישנים. פתיחת החשבון בלבד מטפלת בתוצאה, לא במקור.\n\n## מקורות נפוצים\nCredential Manager בתחנה, מיפויי כונן או אפליקציה עם אישורים שמורים, שירות Windows שרץ תחת חשבון המשתמש, Scheduled Task, מכשיר נוסף או session מרוחק. בדוק גם אם יש ניסיון לא מורשה; אין להניח שכל נעילה היא תקלה תמימה.\n\nברר זמן נעילה, שינוי סיסמה ומכשירים פעילים. חפש Event 4740 ב-DC, כפי שנלמד בשיעור הבא. בדוק רק את התחנות הרלוונטיות ובצע תיקון נקודתי של אישורים לפי הרשאה. אם מדובר בחשבון שירות, תאם עם בעל השירות; שינוי סיסמה לא מתואם עשוי להשבית תהליך. לאחר טיפול, פתח את החשבון בהתאם לנוהל ובדוק אם הנעילה חוזרת.",
      "resources": [
        {
          "title": "Microsoft: Event 4740",
          "url": "https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4740",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Account Lockout tools",
          "url": "https://www.microsoft.com/en-us/download/details.aspx?id=18465&lt=",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "ad-lockout-diagnostics-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את נעילות חוזרות, Credential Manager, סיסמאות ישנות, שירותים ו-Scheduled Tasks. התמקד באיתור מקור סיסמה ישנה הגורמת לנעילות חוזרות. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "ad-lockout-diagnostics-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "בתרחיש מדומה: עובד החליף סיסמה, והחשבון ננעל כל 15 דקות. כתוב שלוש בדיקות לפי סדר ופעולת תיקון. אין ליזום נעילות בסביבת ייצור.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "יכולת לקשור מחזור נעילה לשירות או משימה ולזהות מתי להסלים."
        }
      ],
      "assessments": [
        {
          "id": "ad-lockout-diagnostics-q1",
          "type": "open-ended",
          "question": "למה Unlock בלבד אינו פתרון?",
          "answer": "הגורם שמנסה עם הסיסמה הישנה יכול לנעול שוב."
        },
        {
          "id": "ad-lockout-diagnostics-q2",
          "type": "open-ended",
          "question": "האם לשנות מיד סיסמת חשבון שירות?",
          "answer": "לא, צריך לזהות תלות ולתאם שינוי."
        }
      ],
      "images": []
    },
    {
      "id": "ad-lockout-event",
      "titleHe": "חקירת Event ID 4740",
      "descriptionHe": "קריאת Event 4740 וזיהוי התחנה המדווחת.",
      "contentMarkdown": "## מה צריך לדעת\nEvent 4740 ביומן Security מתעד נעילת חשבון, כאשר ביקורת מתאימה מופעלת. שדות שימושיים הם Account That Was Locked Out ו-Caller Computer Name. עבור נעילת חשבון דומיין בדוק DC רלוונטי, כולל PDC Emulator לפי הצורך, ומקורות נוספים אם המידע חסר.\n\n```powershell\nGet-WinEvent -FilterHashtable @{LogName='Security'; Id=4740} -MaxEvents 20\n```\nהפקודה מדגימה בדיקה במערכת שבה נמצאים אירועים, בהרשאה מתאימה; אין להניח שבתחנת העובד יש את האירוע. אם Caller Computer Name ריק או מצביע על שרת מתווך, הצלֵב אירועי אימות מתאימים, כגון 4771 או 4776 לפי מנגנון האימות, עם זמני התקלה. כלי LockoutStatus עשוי לסייע במיפוי נעילות ב-DCs. אל תייחס פעילות זדונית רק על סמך אירוע יחיד. תעד את המקור המשוער והראיות.",
      "resources": [
        {
          "title": "Microsoft: Event 4740",
          "url": "https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4740",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Account Lockout tools",
          "url": "https://www.microsoft.com/en-us/download/details.aspx?id=18465&lt=",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "ad-lockout-event-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את חקירת Event ID 4740. התמקד בקריאת Event 4740 וזיהוי התחנה המדווחת. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "ad-lockout-event-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "במעבדת AD מורשית או פלט אירוע מדומה, אתר שם חשבון, זמן ו-Caller Computer Name. תאר בדיקת המשך אם השדה ריק.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "פענוח אירוע ויכולת להמשיך מעבר לשם התחנה."
        }
      ],
      "assessments": [
        {
          "id": "ad-lockout-event-q1",
          "type": "open-ended",
          "question": "מה המשמעות של 4740?",
          "answer": "חשבון ננעל; האירוע אינו מוכיח את סיבת הנעילה."
        },
        {
          "id": "ad-lockout-event-q2",
          "type": "open-ended",
          "question": "מה אם Caller Computer Name חסר?",
          "answer": "בודקים DCs ואירועי אימות קשורים ומצליבים עם זמנים."
        }
      ],
      "images": []
    },
    {
      "id": "ad-gpo-tools",
      "titleHe": "gpupdate, gpresult ואבחון מדיניות שאינה מוחלת",
      "descriptionHe": "אבחון מדיניות שלא הוחלה בעזרת תוצאה בפועל.",
      "contentMarkdown": "## מה צריך לדעת\n`gpupdate` מבקש רענון Group Policy; `gpresult` מציג את תוצאת המדיניות שהוחלה בפועל ואת המידע הרלוונטי לסינון. רענון אינו מתקן קישור או הרשאה שגויים.\n\n```cmd\ngpupdate /force\ngpresult /r\ngpresult /h \"%TEMP%\\gpo-report.html\"\n```\nהרץ בהקשר המתאים; מידע Computer עשוי לדרוש הרשאות מנהל. הפקודה `/force` מחילה מחדש הגדרות, וחלקן ידרשו logoff או reboot לפי סוגן. לפני ואחרי רענון, בדוק האם ה-GPO מופיע כ-Applied או Denied ואת הסיבה. בדוק חיבור ל-DC, DNS, OU של אובייקט המשתמש או המחשב ולוג Microsoft-Windows-GroupPolicy/Operational.\n\n**דוגמה:** GPO שאמור למפות כונן לא מופיע כלל ב-gpresult. בדוק scope וסינון במקום להריץ gpupdate שוב ושוב.",
      "resources": [
        {
          "title": "Microsoft: Group Policy troubleshooting",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/windows-server/group-policy/applying-group-policy-troubleshooting-guidance",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: gpresult",
          "url": "https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpresult",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "ad-gpo-tools-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את gpupdate, gpresult ואבחון מדיניות שאינה מוחלת. התמקד באבחון מדיניות שלא הוחלה בעזרת תוצאה בפועל. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "ad-gpo-tools-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM מצורף לדומיין או פלט מדומה, פתח דוח gpresult וסמן Applied/Denied GPO אחד.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "דוח אבחון שמבדיל בין רענון, scope וכשל עיבוד."
        }
      ],
      "assessments": [
        {
          "id": "ad-gpo-tools-q1",
          "type": "open-ended",
          "question": "האם gpupdate /force מבטיח שה-GPO יחול?",
          "answer": "לא, הוא לא משנה scope, הרשאות או קישוריות."
        },
        {
          "id": "ad-gpo-tools-q2",
          "type": "open-ended",
          "question": "מה היתרון של gpresult?",
          "answer": "מראה תוצאה בפועל ומידע על תחולת המדיניות."
        }
      ],
      "images": []
    },
    {
      "id": "ad-gpo-scope",
      "titleHe": "OU מול Security Groups, Security Filtering ו-Group Policy Inheritance",
      "descriptionHe": "הבנת קישור, ירושה וסינון של GPO.",
      "contentMarkdown": "## מה צריך לדעת\nGPO מקושר ל-Site, Domain או OU; לא מקשרים GPO ישירות ל-Security Group. קבוצה יכולה לשמש Security Filtering להגבלת תחולה באמצעות הרשאות מתאימות (Read ו-Apply Group Policy לפי המקרה). User Configuration ו-Computer Configuration תלויים באובייקטים הרלוונטיים.\n\nסדר עיבוד רגיל: Local, Site, Domain, OU, מ-OU אב לצאצא. הגדרה מאוחרת עשויה לגבור כאשר יש התנגשות, בכפוף לכללי Enforced, Block Inheritance וסוג ההגדרה. WMI filtering יכול לצמצם תחולה לפי מאפייני מערכת. Loopback הוא חריג שימושי במחשבים ייעודיים שמשנה את אופן עיבוד מדיניות המשתמש; אין צורך להגדירו במסגרת רענון זה.\n\n## דוגמה\nמשתמש נמצא ב-OU Sales וחבר בקבוצת IT. GPO שמקושר רק ל-OU IT אינו חל עליו רק בגלל חברות בקבוצה. בדוק קישור, סוג הגדרה, סינון ו-gpresult. אל תוסיף משתמש לקבוצת מנהלים כפתרון זמני.",
      "resources": [
        {
          "title": "Microsoft: Group Policy scope",
          "url": "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-scope",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Group Policy processing",
          "url": "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "ad-gpo-scope-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את OU מול Security Groups, Security Filtering ו-Group Policy Inheritance. התמקד בהבנת קישור, ירושה וסינון של GPO. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "ad-gpo-scope-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "צייר Domain עם OU אב ושני OU ילדים; בחר GPO, קבוצה וסינון והסבר על מי המדיניות תחול.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "יכולת לנבא תחולה בסיסית ולאמת בדוח."
        }
      ],
      "assessments": [
        {
          "id": "ad-gpo-scope-q1",
          "type": "open-ended",
          "question": "האם חברות בקבוצה מעבירה משתמש ל-OU אחר?",
          "answer": "לא. אלו מנגנונים שונים."
        },
        {
          "id": "ad-gpo-scope-q2",
          "type": "open-ended",
          "question": "האם Block Inheritance חוסם גם GPO שמסומן Enforced?",
          "answer": "לא, Enforced יכול לעבור את חסימת הירושה."
        }
      ],
      "images": []
    },
    {
      "id": "ad-secure-channel",
      "titleHe": "תיקון Secure Channel ללא ניתוק מהדומיין: Test-ComputerSecureChannel -Repair",
      "descriptionHe": "תיקון קשר האמון של תחנת דומיין בלי rejoin מיותר.",
      "contentMarkdown": "## מה צריך לדעת\nתחנת Domain מחזיקה חשבון מחשב וסוד משותף מול AD. כאשר הקשר נפגע, כניסת דומיין עלולה להיכשל. לפני הוצאת המחשב מהדומיין, בדוק DNS של הארגון, קישור ל-DC, זמן מערכת וגישה מנהלית מקומית.\n\n```powershell\nTest-ComputerSecureChannel -Verbose\n# רק לאחר אישור והרשאה מתאימים:\nTest-ComputerSecureChannel -Repair -Credential (Get-Credential) -Verbose\n```\nפקודות אלה מיועדות למחשבי member בדומיין, לא ל-Domain Controllers. `False` אינו כשלעצמו הוכחה שהסוד לא תואם; ייתכן שה-DC אינו נגיש. אם תיקון מצליח, בדוק שוב ונסה כניסה רגילה לאחר אתחול אם נדרש. בדוק מדיניות ו-GPO. אם התיקון נכשל, העבר לצוות AD או בצע rejoin רק לפי נוהל וגישה מקומית מאומתת. אין להשאיר מחשב בלי אפשרות כניסה או למחוק חשבון מחשב בפזיזות.",
      "resources": [
        {
          "title": "Microsoft: Test-ComputerSecureChannel",
          "url": "https://learn.microsoft.com/powershell/module/microsoft.powershell.management/test-computersecurechannel",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        },
        {
          "title": "Microsoft: Join computer to domain",
          "url": "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/join-computer-to-domain?tabs=cmd",
          "type": "official-documentation",
          "descriptionHe": "תיעוד להעמקה ולבדיקת צעדים בפועל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "ad-secure-channel-ai",
          "titleHe": "תרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים. למד אותי בעברית את תיקון Secure Channel ללא ניתוק מהדומיין: Test-ComputerSecureChannel -Repair. התמקד בתיקון קשר האמון של תחנת דומיין בלי rejoin מיותר. ולא ביסודות שכבר ידועים לי. תן תרחיש אמיתי אחד בכל פעם, המתן לתשובה שלי, בדוק אותה והסבר רק פערים משמעותיים. אפשר להשתמש בתיעוד; אין צורך לשנן פקודות. אל תמציא מידע."
        }
      ],
      "exercises": [
        {
          "id": "ad-secure-channel-lab",
          "titleHe": "תרגול מעשי",
          "instructions": "ב-VM חבר דומיין, הרץ בדיקה בלבד. כתוב תהליך תיקון במקרה של False, בלי לשבור אמון בכוונה.",
          "requirements": "מחשב בדיקה או VM; אין לבצע שינויים במחשב ייצור.",
          "expectedResult": "בחירה בין בעיית קישוריות, תיקון secure channel ו-rejoin מבוקר."
        }
      ],
      "assessments": [
        {
          "id": "ad-secure-channel-q1",
          "type": "open-ended",
          "question": "מה תבדוק לפני Repair?",
          "answer": "DNS, DC נגיש, זמן והרשאת מנהל מקומית."
        },
        {
          "id": "ad-secure-channel-q2",
          "type": "open-ended",
          "question": "האם Test-ComputerSecureChannel מתאים ל-DC?",
          "answer": "לא; יש להשתמש בכלי אבחון מתאימים ל-DC."
        }
      ],
      "images": []
    }
  ]
};
const input=process.argv[2] || ['curriculum-v3-chapter1-complete.json','curriculum-v3-import-storage.json'].map(f=>path.join(__dirname,f)).find(f=>fs.existsSync(f));
assert(input,'Neither previous curriculum file was found next to this script.');
const base=read(input);
const output=process.argv[3]||path.join(__dirname,'chapters2-4-only-import.json');
assert.notEqual(path.resolve(input),path.resolve(output),'Output must be a new file.');
assert(!fs.existsSync(output),'Output already exists; provide a new output filename.');
assert(!('learningState' in base),'Use a curriculum-only export, not a full backup.');
const all=obj=>obj.chapters.flatMap(c=>c.subchapters.flatMap(s=>s.lessons));
const old=all(base), result=clone(base), updated=all(result);
assert.equal(base.chapters.length,10,'Expected 10 chapters');assert.equal(base.chapters.reduce((n,c)=>n+c.subchapters.length,0),33,'Expected 33 subchapters');assert.equal(old.length,70,'Expected 70 lessons');assert.equal(new Set(old.map(l=>l.id)).size,70,'Duplicate IDs');
const template=old.find(l=>l.id==='hw-storage-interfaces');
const fields=['resources','videos','prompts','exercises','assessments'];
assert(template?.content?.length>0,'Use a current export including the first storage lesson.');
for(const f of fields) assert(template[f]?.length>0,`Missing populated template field: ${f}`);
const targets=new Set(pack.lessons.map(l=>l.id));assert.equal(targets.size,23);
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
    platform:'youtube', language:'en', duration:'', durationMinutes:undefined,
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

let changed=0;const changedIds=new Set();const skipped=[];
for(const src of pack.lessons){
 const dst=updated.find(l=>l.id===src.id);assert(dst,`Missing lesson ${src.id}`);
 assert.equal(typeof dst.content,'string');assert.equal(typeof dst.description,'string');
 for(const f of fields)assert(Array.isArray(dst[f]),`Missing array ${src.id}.${f}`);
 if(dst.content.trim()||dst.description.trim()||fields.some(f=>dst[f].length)|| (Array.isArray(dst.images)&&dst.images.length)){skipped.push(dst.id);continue;}
 dst.description=src.descriptionHe;dst.content=src.contentMarkdown;
 for(const f of fields)dst[f]=src[f].map((x,i)=>adapt(f,x,i,src.id));
 changed++;changedIds.add(dst.id);
}
for(const l of old){const n=updated.find(x=>x.id===l.id);if(!changedIds.has(l.id))assert.deepEqual(n,l,`Unexpected change ${l.id}`);else assert(n.content.length>0);}
assert.equal(updated.length,70);assert.equal(changed+skipped.length,23);
const selected=result.chapters.filter(c=>[2,3,4].includes(c.order));
assert.equal(selected.length,3);
assert.equal(selected.flatMap(c=>c.subchapters.flatMap(s=>s.lessons)).length,23);
assert(selected.every(c=>c.subchapters.every(s=>s.lessons.every(l=>targets.has(l.id)))));
const partial={...result,chapters:selected};
const schemaPath=path.join(__dirname,'curriculum-schema.json');
if(fs.existsSync(schemaPath)){
 let Ajv;try{Ajv=require('ajv')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
 if(Ajv){const a=new Ajv({allErrors:true,strict:false,validateFormats:false});const v=a.compile(read(schemaPath));if(!v(partial))throw Error('Schema validation failed: '+JSON.stringify(v.errors));console.log('JSON schema validation passed.');}
 else console.log('Ajv unavailable; schema validation not run. Application import validation still required.');
}else console.log('Schema file not found; application import validation still required.');
fs.writeFileSync(output,JSON.stringify(partial,null,2)+'\n',{encoding:'utf8',flag:'wx'});
console.log(`Created: ${path.resolve(output)}`);console.log(`Updated: ${changed}; unchanged: ${70-changed}; skipped existing: ${skipped.length}`);console.log(`Only chapters 2–4 included: ${all(partial).filter(l=>l.content?.trim()).length}/23 populated lessons. All other chapters excluded from import.`);if(skipped.length)console.log('Skipped:',skipped.join(', '));
