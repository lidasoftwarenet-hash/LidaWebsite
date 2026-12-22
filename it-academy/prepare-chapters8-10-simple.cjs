// Node.js 18+. Outputs ONLY chapters 8–10. Does not modify input or application.
// Uses the same template-mapping approach as prepare-chapters2-4-simple.cjs.
const fs=require('node:fs'); const path=require('node:path'); const assert=require('node:assert/strict');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const clone=x=>JSON.parse(JSON.stringify(x));
const pack={
  "contentPackVersion": 1,
  "lessons": [
    {
      "id": "sec-antivirus-edr",
      "titleHe": "Antivirus מול EDR ויכולות Microsoft Defender for Endpoint",
      "descriptionHe": "להבחין בין הגנה מקומית לבין גילוי, חקירה ותגובה מרכזיים.",
      "contentMarkdown": "## מה ההבדל בפועל?\nאת העיקרון של Antivirus אתה כבר מכיר. הפער כאן הוא המידע והפעולות שמערכת EDR נותנת לצוות האבטחה מעבר לזיהוי קובץ זדוני.\n\n| יכולת | Antivirus | EDR |\n|---|---|---|\n| מיקוד | מניעה, סריקה וזיהוי | תיעוד פעילות, גילוי וחקירה לאורך זמן |\n| מידע | תוצאת זיהוי ופעולת הגנה | הקשר בין תהליכים, קבצים, משתמשים וחיבורי רשת |\n| תגובה | חסימה או הסגר לפי מנגנון ההגנה | פעולות תגובה מנוהלות, בהתאם למוצר והרשאות |\n\nההבדל אינו מוחלט: גם אנטי-וירוס מודרני עשוי לזהות התנהגות, ו-EDR אינו מחליף בהכרח את רכיב ההגנה בזמן אמת. Microsoft Defender Antivirus הוא רכיב האנטי-וירוס של Windows. Microsoft Defender for Endpoint (MDE) הוא שירות ארגוני הכולל יכולות נוספות, בהתאם לרישוי. Intune מנהל הגדרות ותחנות, ואילו Defender מתמקד בהגנה ובחקירה. XDR מחבר אותות גם מתחומים אחרים כגון זהויות ודואר, כאשר השירותים המתאימים זמינים.\n\n## איך נראה תהליך תמיכה?\n1. זהה את המחשב לפי שם ומזהה, ובדוק שהוא onboarded ומדווח לפורטל האבטחה.\n2. בדוק את ההתראה: זמן, חומרה, משתמש, נכס מושפע והפעולה שכבר בוצעה.\n3. בחן את ציר הזמן ואת הקשר ההתראה. התראה אינה הוכחה סופית להדבקה, והיעדר התראה אינו הוכחה שהמחשב נקי.\n4. אם הנוהל דורש containment, פנה לצוות האבטחה או השתמש בפעולת בידוד מורשית. במערכות נתמכות, בידוד EDR עשוי לשמור על ערוץ הניהול של Defender.\n5. עקוב אחר ההחלטה, תעד ובדוק שהתחנה חוזרת לשירות רק לאחר אישור.\n\n## דוגמה\nמשתמש מדווח על חלון חשוד והאנטי-וירוס לא מצא קובץ. EDR עשוי לספק מידע על פעולות שהתרחשו סביב זמן הדיווח. אתה לא צריך לבצע חקירת פורנזיקה עצמאית: עליך לאסוף הקשר, למנוע המשך פגיעה בהתאם לנוהל ולהסלים עם נתונים שימושיים.\n\n**חשוב:** היכולות, שמות המסכים והרשאות התגובה תלויים ברישוי, בפלטפורמה ובמדיניות הארגון. אין להפעיל נוזקה לצורך התרגול.",
      "resources": [
        {
          "title": "Defender for Endpoint overview",
          "url": "https://learn.microsoft.com/microsoft-365/security/defender-endpoint/microsoft-defender-endpoint",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "EDR capabilities",
          "url": "https://learn.microsoft.com/microsoft-365/security/defender-endpoint/overview-endpoint-detection-response",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Device response actions",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/security/defender-endpoint/respond-machine-alerts",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "sec-antivirus-edr-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את Antivirus מול EDR ויכולות Microsoft Defender for Endpoint. התמקד בהבדל Antivirus/EDR, קריאת התראה והסלמה. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "sec-antivirus-edr-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בסימולציה: התראת EDR מופיעה בתחנה LAB-01 בשעה 10:15, Antivirus מציין שלא נמצא קובץ בסריקה האחרונה. כתוב אילו פרטים תאסוף, מי יחליט על בידוד ומה תבדוק לאחר הטיפול. אם יש פורטל ניסוי, אתר את דף המכשיר ואת ההתראות ללא ביצוע פעולות.",
          "requirements": "סביבת ניסוי מורשית בלבד. אם אין רישוי או גישה לפורטל, בצע סימולציה על נייר. אין לבצע פעולות בסביבת ייצור.",
          "expectedResult": "הפרדה ברורה בין סריקה מקומית לבין חקירת אירוע, תיעוד והסלמה עם הקשר."
        }
      ],
      "assessments": [
        {
          "id": "sec-antivirus-edr-q1",
          "type": "open-ended",
          "question": "האם סריקת Antivirus נקייה מוכיחה שאין אירוע אבטחה?",
          "answer": "לא. יש לבדוק גם את אותות ה-EDR, ההקשר וציר הזמן לפי הנוהל."
        },
        {
          "id": "sec-antivirus-edr-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין Intune ל-Defender for Endpoint?",
          "answer": "Intune מנהל תחנות ומדיניות; Defender מספק יכולות הגנה, גילוי ותגובה. הם יכולים להשתלב."
        }
      ],
      "images": []
    },
    {
      "id": "sec-incident-response",
      "titleHe": "טיפול באירוע ארגוני, שימור ראיות ותיאום מול Security",
      "descriptionHe": "תרגול מסירת אירוע לצוות Security תוך שימור ראיות.",
      "contentMarkdown": "## הטכנאי כחלק מצוות תגובה\nכבר זיהית במבחן את הצורך לנתק תחנה חשודה מהרשת. הדגש כאן הוא מה לא לעשות לאחר הבידוד: אין למהר להפעיל ניקוי, למחוק קבצים, להעתיק חומר לכונן אישי או לבצע התקנה מחדש לפני תיאום עם Security. פעולות כאלה עלולות לשנות ראיות או להעביר מידע רגיש.\n\n### סדר עבודה מעשי\n- **דיווח:** זהה משתמש ומכשיר, מועד תחילת התסמין, תיאור מדויק, מזהה ההתראה והיקף הפגיעה הידוע.\n- **Containment:** בידוד רשת לפי נוהל ובתיאום. במקרה של פגיעה פעילה, אין לעכב בידוד נחוץ רק לשם איסוף ראיות. הימנע מכיבוי או אתחול כשאפשר לשמר את המצב בבטחה; אם אי אפשר לבודד אחרת, פעל לפי נוהל חירום.\n- **שימור:** שמור נתוני התראה ולוגים בערוץ מאושר. רשום מה נעשה, מתי ועל ידי מי. אל תשלח קבצים חשודים לשירותי ענן ציבוריים.\n- **הסלמה:** מסור לצוות המוסמך את מה שידוע ואת מה שעדיין לא ידוע. איסוף ראיות מתקדם וניתוח פורנזי אינם בהכרח באחריות טכנאי תחנות.\n- **שיקום:** פעל לפי החלטת Security, למשל תיקון או התקנה מחדש בסביבה מאושרת; שחזר נתונים ממקור שנבדק. אמת תקינות, ניטור והחזרה לרשת באישור.\n\n### תבנית קריאת שירות לאירוע\n| שדה | דוגמה פיקטיבית |\n|---|---|\n| נכס | LAB-02 |\n| זמן | 09:20, שעון מקומי |\n| תסמין | התראה על פעילות חריגה |\n| היקף | תחנה אחת ידועה, לא נבדקו אחרות |\n| פעולות | בידוד לפי הנוהל, דיווח לצוות |\n| סטטוס | ממתין להחלטה; אין אישור לחיבור מחדש |\n\nהמטרה אינה להוכיח מי ביצע את האירוע, אלא למסור לצוות האחראי תמונה מדויקת ולהימנע מהחמרתו.",
      "resources": [
        {
          "title": "Defender incidents and alerts",
          "url": "https://learn.microsoft.com/en-us/defender-xdr/incidents-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Investigate incident cases",
          "url": "https://learn.microsoft.com/defender-xdr/investigate-incident-cases",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Device response actions",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/security/defender-endpoint/respond-machine-alerts",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "sec-incident-response-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את טיפול באירוע ארגוני, שימור ראיות ותיאום מול Security. התמקד בשימור ראיות, containment והסלמה. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "sec-incident-response-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "כתוב כרטיס אירוע על תחנת LAB-02 שקיבלה התראה. פרט מה היית עושה לפני מסירה ל-Security, מה לא היית עושה ומה התנאים לחזרה לשירות. אין צורך להריץ נוזקה או סימולציית תקיפה אמיתית.",
          "requirements": "סביבת ניסוי מורשית בלבד. אם אין רישוי או גישה לפורטל, בצע סימולציה על נייר. אין לבצע פעולות בסביבת ייצור.",
          "expectedResult": "כרטיס מסודר עם עובדות, פעולות, החלטות פתוחות ומצב בידוד."
        }
      ],
      "assessments": [
        {
          "id": "sec-incident-response-q1",
          "type": "open-ended",
          "question": "למה לא לפרמט תחנה חשודה מיד?",
          "answer": "הפרמוט עלול למחוק ראיות ולפגוע בחקירה; שיקום מבוצע לפי החלטת הצוות המוסמך."
        },
        {
          "id": "sec-incident-response-q2",
          "type": "open-ended",
          "question": "מה תעשה אם המשתמש דורש חיבור מחדש?",
          "answer": "תסביר שהחיבור מחדש תלוי באישור Security ובהערכת הסיכון, ותציע חלופת עבודה מאושרת."
        }
      ],
      "images": []
    },
    {
      "id": "sec-lost-device",
      "titleHe": "תרחיש מחשב שאבד: דיווח, שלילת Sessions ו-Tokens, חסימת גישה, אימות הצפנה ו-Wipe באישור",
      "descriptionHe": "יישום Entra, BitLocker ו-Intune בתרחיש אובדן מחשב.",
      "contentMarkdown": "## מחשב שאבד: שלושה מישורים\nהידע על הצפנת הכונן נלמד בפרק 2, ושל פעולות Intune בפרק 7. עכשיו נתרגל את החיבור ביניהם.\n\n| מישור | סיכון | טיפול אפשרי לפי נוהל |\n|---|---|---|\n| מכשיר | גישה פיזית למחשב | אימות מצב הצפנה, חסימת גישת המכשיר ופעולת ניהול מורשית |\n| זהות | שימוש בחשבון ובסשנים | שלילת סשנים והגבלת גישה לפי הערכת סיכון |\n| מידע | נתונים מקומיים ובענן | בדיקת סוג המידע, הגנתו והסלמה |\n\n### תהליך עבודה\n1. רשום מתי ואיפה אבד המחשב, האם היה נעול, ומי המשתמש. זהה באופן ודאי את המכשיר באמצעות מזהי נכס ומכשיר ולא רק שם דומה.\n2. דווח ל-Security לפי נוהל הארגון. בדוק מועד דיווח אחרון ומצב BitLocker הידוע. הצפנה במנוחה מפחיתה חשיפה, אך לא מבטלת סיכון של סשן פתוח.\n3. ב-Entra יש אפשרות לבטל סשנים ולחסום התחברות של חשבון, בהתאם לסיכון ולהרשאה. ניתן גם לחסום מכשיר מזוהה בהתאם לנוהל. שלילת refresh tokens לא מבטיחה שכל access token או סשן יישום מתבטל מיידית; לעתים נדרש טיפול גם ביישום עצמו.\n4. ב-Intune בדוק האם המכשיר מנוהל ומה פעולת הניהול המתאימה. Wipe הוא פעולה הרסנית; שלח רק לאחר אישור ואימות זהות המחשב. מכשיר לא מקוון עשוי לא לקבל את הפקודה עד שיתחבר. אל תסמן מחיקה כבוצעה רק כי הבקשה נשלחה.\n5. אל תמחק את רשומת הניהול לפני בירור השפעת המחיקה על פעולות ממתינות. תעד סטטוס, המשך מעקב והכן מחשב חלופי בהתאם לנוהל.\n\n## דוגמה\nמחשב מוצפן שאבד אתמול מופיע כלא מקוון. אין אישור למחיקה ואין עדות לגישה לא מורשית. אינך מניח שהכול בטוח, וגם אינך מוחק אוטומטית. מסור את הממצאים לצוות האחראי, בדוק הגבלת גישה וסטטוס הסשנים, והמשך מעקב אחר ההחלטה המאושרת.",
      "resources": [
        {
          "title": "Entra emergency access revocation",
          "url": "https://learn.microsoft.com/en-us/entra/identity/users/users-revoke-access",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Intune Wipe",
          "url": "https://learn.microsoft.com/en-us/intune/device-management/actions/wipe",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Intune device actions",
          "url": "https://learn.microsoft.com/en-us/intune/intune-service/remote-actions/device-management",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "sec-lost-device-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את תרחיש מחשב שאבד: דיווח, שלילת Sessions ו-Tokens, חסימת גישה, אימות הצפנה ו-Wipe באישור. התמקד בטיפול באובדן מחשב וניהול מצב פקודות ממתינות. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "sec-lost-device-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "סימולציה בלבד: מחשב LAB-03 אבד, BitLocker דווח פעיל בבדיקה הקודמת, המכשיר offline. כתוב רצף פעולות כולל החלטות הדורשות אישור, משמעות שליחת Wipe ודרך לוודא הצלחה. אין לשלוח Wipe אמיתי.",
          "requirements": "סביבת ניסוי מורשית בלבד. אם אין רישוי או גישה לפורטל, בצע סימולציה על נייר. אין לבצע פעולות בסביבת ייצור.",
          "expectedResult": "תוכנית טיפול נפרדת בזהות, במכשיר ובמידע, ללא הנחת מחיקה מיידית."
        }
      ],
      "assessments": [
        {
          "id": "sec-lost-device-q1",
          "type": "open-ended",
          "question": "האם Wipe במצב Pending אומר שהנתונים נמחקו?",
          "answer": "לא, יש להמתין לדיווח על ביצוע או לקבל החלטה לפי הנוהל."
        },
        {
          "id": "sec-lost-device-q2",
          "type": "open-ended",
          "question": "האם שלילת סשנים מבטיחה שכל יישום ינותק מיד?",
          "answer": "לא, התנהגות access tokens וסשנים תלויה גם ביישום וביכולת האכיפה."
        }
      ],
      "images": []
    },
    {
      "id": "sec-laps",
      "titleHe": "Windows LAPS: סיסמה מקומית ייחודית, החלפה אוטומטית וגישה מורשית",
      "descriptionHe": "היכרות עם Windows LAPS ופעולות התמיכה הנפוצות.",
      "contentMarkdown": "## למה LAPS?\nאם אותה סיסמת Administrator מקומית משמשת תחנות רבות, חשיפה שלה יוצרת סיכון רוחבי. Windows LAPS (Local Administrator Password Solution) מנהל סיסמאות של חשבון ניהול מקומי באופן מרכזי, עם סיסמה נפרדת לכל מכשיר והחלפה בהתאם למדיניות.\n\nהסיסמה נשמרת באופן מבוקר ב-Active Directory או ב-Microsoft Entra ID בהתאם לתצורה ולסוג ההצטרפות. הטכנאי מקבל גישה רק אם הוקצו לו ההרשאות המתאימות. LAPS אינו מנהל את סיסמת משתמש הדומיין או סיסמת Microsoft 365.\n\n### רכיבים בתהליך\n- **מדיניות:** קובעת חשבון מנוהל, יעד גיבוי, מאפייני סיסמה ותזמון החלפה. תצורת החשבון תלויה בגרסת Windows ובמצב הניהול; אין להניח שחשבון מותאם נוצר אוטומטית.\n- **תחנה:** מחילה את המדיניות ומגבה את הסיסמה ליעד המוגדר.\n- **תמיכה:** מאמתת זהות מכשיר והרשאה, ניגשת לסיסמה דרך הערוץ המאושר ומשתמשת בה רק לצורך המשימה.\n- **לאחר טיפול:** בהתאם למדיניות, מתבצעת החלפה מתוזמנת או פעולה מאושרת להחלפה. בודקים דיווח ואירועים במקרה של כשל.\n\n### אבחון כשהסיסמה לא זמינה\nבדוק שמדובר במכשיר הנכון, לאן הוגדר הגיבוי, האם המדיניות חלה והאם החשבון המנוהל קיים במצב המתאים. בדוק הרשאות לשחזור, חיבור ויומן Windows LAPS תחת Microsoft > Windows > LAPS > Operational. אם נדרש שינוי הגדרות, הסלם למנהל המתאים. אל תחליף את המדיניות בסיסמה משותפת.\n\n### מה חשוב לזכור\nאין לשמור סיסמאות LAPS ב-Ticket, בצילום מסך, בקובץ CSV או ב-AI. רשום רק שבוצעה גישה מורשית ושהטיפול הסתיים. LAPS מסייע בניהול גישה מקומית; EPM בשיעור הבא מיועד להעלאת הרשאות ממוקדת למשימה, ולא לחשיפת סיסמת מנהל.",
      "resources": [
        {
          "title": "Windows LAPS overview",
          "url": "https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Windows LAPS with Intune",
          "url": "https://learn.microsoft.com/en-us/intune/device-security/laps/overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "sec-laps-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את Windows LAPS: סיסמה מקומית ייחודית, החלפה אוטומטית וגישה מורשית. התמקד בLAPS, יעד גיבוי, הרשאות ואבחון מדיניות. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "sec-laps-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "צייר תהליך של טיפול בתחנה מקומית עם LAPS. אם יש מעבדת AD או Intune שבה LAPS מוגדר, בדוק את סטטוס המדיניות והיומן בלי להעתיק סיסמה אמיתית. אם אין, הסבר כיצד תחקור מצב שבו סיסמת LAB-04 לא מופיעה.",
          "requirements": "סביבת ניסוי מורשית בלבד. אם אין רישוי או גישה לפורטל, בצע סימולציה על נייר. אין לבצע פעולות בסביבת ייצור.",
          "expectedResult": "תהליך גישה מבוקר וניתוח תקלת מדיניות ללא חשיפת סודות."
        }
      ],
      "assessments": [
        {
          "id": "sec-laps-q1",
          "type": "open-ended",
          "question": "מה היתרון של LAPS על סיסמת מנהל מקומית אחידה?",
          "answer": "סיסמאות נפרדות והחלפה מבוקרת מפחיתות את היקף הסיכון במקרה של חשיפה."
        },
        {
          "id": "sec-laps-q2",
          "type": "open-ended",
          "question": "האם LAPS מאפס את סיסמת העובד ב-Entra?",
          "answer": "לא. הוא מנהל סיסמת חשבון מנהל מקומי במכשיר."
        }
      ],
      "images": []
    },
    {
      "id": "sec-epm",
      "titleHe": "Endpoint Privilege Management והעלאת הרשאות מבוקרת",
      "descriptionHe": "העלאת הרשאה למשימה מסוימת בלי לתת Administrator קבוע.",
      "contentMarkdown": "## מהו EPM?\nEndpoint Privilege Management הוא יכולת של Intune המאפשרת למשתמש רגיל להפעיל משימות מאושרות בהרשאות מוגברות בלי להפוך אותו למנהל מקומי קבוע. היא דורשת זכאות, מכשיר נתמך ומדיניות מתאימה. השימוש ב-Company Portal להפצת תוכנה כבר נלמד בפרק 7; כאן הדגש הוא משימות שמחייבות elevation.\n\n| מנגנון | מתי משתמשים |\n|---|---|\n| Company Portal | התקנת חבילה ארגונית שהופצה באופן מנוהל |\n| EPM | העלאה מבוקרת של הרשאות לקובץ או פעולה נתמכים |\n| LAPS | שימוש מורשה בחשבון ניהול מקומי כאשר נדרש |\n\n### דוגמה מעשית\nמשתמש צריך להפעיל כלי כיול מאושר, שדורש elevation מדי פעם. במקום לצרף אותו לקבוצת Administrators, בודקים אם ניתן להפיץ את הכלי בצורה מנוהלת או להגדיר כלל EPM מתאים. כללים יכולים להתבסס על מאפייני קובץ כגון חתימה, hash ומאפיינים נוספים; אין לאשר קובץ רק משום ששמו מוכר. כלל רחב מדי או קובץ שניתן לשנות על ידי המשתמש עלולים ליצור סיכון.\n\nכאשר מדיניות Support approved חלה, המשתמש יכול להגיש בקשה דרך מנגנון EPM. איש תמיכה מוסמך בודק את הצדקת הבקשה, זהות הקובץ והמשתמש, ורק לאחר אישור לפי הנוהל מתאפשרת ההעלאה בהתאם לתנאי המדיניות. לא כל פעולה או התקנה נתמכת.\n\n### אבחון\nאם משימה מאושרת אינה פועלת, בדוק רישוי ותמיכה במכשיר, שיוך המדיניות, סטטוס סנכרון, התאמת הקובץ לכלל והאם יש בקשה ממתינה או דחייה. אל תבטל UAC או בקרות אבטחה כפתרון. תעד את הממצא והסלם שינוי מדיניות למי שמוסמך לבצע אותו.",
      "resources": [
        {
          "title": "Intune EPM overview",
          "url": "https://learn.microsoft.com/en-us/intune/epm/overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "EPM elevation rules",
          "url": "https://learn.microsoft.com/intune/epm/create-elevation-rules",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "EPM support approvals",
          "url": "https://learn.microsoft.com/intune/epm/manage-support-approvals",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "sec-epm-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את Endpoint Privilege Management והעלאת הרשאות מבוקרת. התמקד בEPM מול Company Portal ו-LAPS, ואבחון בקשות elevation. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "sec-epm-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תרחיש: עובד רגיל צריך להריץ כלי חתום ומאושר פעם בשבוע. כתוב האם תבחר בהפצה מנוהלת, EPM או טיפול ידני, מה תבדוק לפני אישור ומה תעשה כאשר כלל אינו חל. אין לתת הרשאות קבועות במעבדה לצורך עקיפת התקלה.",
          "requirements": "סביבת ניסוי מורשית בלבד. אם אין רישוי או גישה לפורטל, בצע סימולציה על נייר. אין לבצע פעולות בסביבת ייצור.",
          "expectedResult": "החלטה מנומקת והגדרת בדיקות ממוקדת לכלי המאושר."
        }
      ],
      "assessments": [
        {
          "id": "sec-epm-q1",
          "type": "open-ended",
          "question": "האם EPM מחייב להוסיף את העובד לקבוצת Administrators?",
          "answer": "לא. הוא מאפשר elevation מבוקר ללא הרשאת מנהל קבועה, בכפוף למדיניות."
        },
        {
          "id": "sec-epm-q2",
          "type": "open-ended",
          "question": "מה תבדוק כאשר כלי מאושר לא מצליח לבצע elevation?",
          "answer": "שיוך ותוקף המדיניות, תמיכה ורישוי, התאמת הקובץ לכלל, סנכרון וסטטוס האישור."
        }
      ],
      "images": []
    },
    {
      "id": "tools-rmm-practice",
      "titleHe": "תרגול RMM: התחברות מורשית, ניטור, התראות, מלאי ועדכונים",
      "descriptionHe": "התנסות בכלי RMM אחד, ללא לימוד חוזר של עקרונות שליטה מרחוק.",
      "contentMarkdown": "## בחירת כלי לתרגול\nנשתמש ב-MeshCentral כדוגמת מעבדה אחת, משום שהוא מציע ממשק ניהול מרכזי, agent, קבוצות מכשירים וחיבור מרחוק. זו דוגמה ליכולות ניהול מרחוק ולא הבטחה שהוא מכסה את כל יכולות מוצר RMM מסחרי. ניהול עדכוני Windows ומלאי תוכנה מפורט תלויים במוצר, בגרסה ובתצורה; תהליך Update Rings כבר נלמד בפרק 7.\n\n## תרגול בסביבה מקומית מבודדת\n1. קרא את מדריך Quickstart הרשמי. התקן את שרת המעבדה לפי ההוראות העדכניות על מחשב ניסוי או VM. אל תחשוף את הממשק לאינטרנט.\n2. צור חשבון ניהול מוגן וקבוצת מכשירים בשם LAB. הגדר הרשאות מצומצמות ומנגנון אימות מתאים. אל תשתמש בסיסמה ארגונית.\n3. חבר agent רק לתחנת Windows ניסיונית שבבעלותך ובהרשאתך. ודא ששם התחנה וסטטוס החיבור נכונים.\n4. התחבר לשולחן העבודה מרחוק בהסכמה, בדוק פרטי מערכת, ודא שתוכל לסגור את החיבור. בדוק אם הכלי מציג אירועי חיבור וניתוק.\n5. כבה את ה-VM באופן רגיל ובדוק כיצד הכלי מסמן אותה כלא מקוונת. הפעל אותה שוב ובדוק חזרה לחיבור. אם יש יכולת התראות בגרסה שהותקנה, הגדר התראת ניסוי מצומצמת; אחרת תעד את האירוע ידנית.\n6. רשום כיצד היית מטפל בעדכון מאושר: פיילוט, תזמון, דיווח הצלחה או כשל ואימות לאחר התקנה. אל תניח שקיימת מערכת Patch Management מובנית אם לא מצאת כזו. אין צורך לבצע עדכון הרסני.\n7. בסיום נתק את תחנת הניסוי והסר את רכיבי המעבדה אם אינך זקוק להם עוד.\n\n### תרחיש תמיכה\nמכשיר מסומן offline, אך המשתמש טוען שהוא גולש. בדוק אם ה-agent עובד, האם התחנה שייכת לקבוצה הנכונה, מועד הדיווח האחרון וקישוריות לשרת הניהול. Offline ב-RMM אינו בהכרח ניתוק אינטרנט כללי. אין להשבית Firewall או EDR לצורך חיבור.\n\n**המטרה:** היכרות מעשית עם כלי אחד, לא שינון מסכים של כל ספק.",
      "resources": [
        {
          "title": "MeshCentral Quickstart",
          "url": "https://docs.meshcentral.com/install/quickstart/",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "MeshCentral documentation",
          "url": "https://docs.meshcentral.com/meshcentral/",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "MeshCentral device tabs",
          "url": "https://docs.meshcentral.com/meshcentral/devicetabs/",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "tools-rmm-practice-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את תרגול RMM: התחברות מורשית, ניטור, התראות, מלאי ועדכונים. התמקד בהתנסות ב-MeshCentral, מלאי בסיסי, ניטור וסטטוס ניהול. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "tools-rmm-practice-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "חבר שתי תחנות ניסוי, אמת גישה מרחוק בהסכמה, בדוק פרטי מערכת וסטטוס online/offline, ותעד דוגמת תקלה ותוכנית עדכון מאושר. אם אין VM, בצע סימולציה של זרימת העבודה לפי המדריך הרשמי.",
          "requirements": "VM או מחשב ניסוי בבעלותך, רשת מעבדה מקומית, והרשאה מפורשת. אפשר לבצע סימולציה במקום התקנה.",
          "expectedResult": "טבלת שתי תחנות עם מצב חיבור, פעולות שבוצעו, תוצאת אימות ומגבלות הכלי."
        }
      ],
      "assessments": [
        {
          "id": "tools-rmm-practice-q1",
          "type": "open-ended",
          "question": "תחנה offline ב-RMM: האם ברור שאין לה אינטרנט?",
          "answer": "לא. ייתכן כשל agent, שרת ניהול, קישוריות אליו או שיוך/הרשאה."
        },
        {
          "id": "tools-rmm-practice-q2",
          "type": "open-ended",
          "question": "האם שליטה מרחוק מוכיחה שהכלי כולל ניהול עדכונים מלא?",
          "answer": "לא. צריך לבדוק את יכולות המוצר הספציפי ולוודא תוצאות בפועל."
        }
      ],
      "images": []
    },
    {
      "id": "tools-ps-remoting",
      "titleHe": "איסוף נתוני תחנות מרחוק: הרשאות, תוצאות, שגיאות וייצוא מרוכז",
      "descriptionHe": "איסוף מידע מרוכז ממספר תחנות ב-PowerShell.",
      "contentMarkdown": "## החיבור לידע הקיים שלך\nאתה כבר יודע לכתוב סקריפטים ולאסוף נתונים. כאן נלמד את מנגנון ההרצה מרחוק, במקום לכתוב agent נפרד לכל תחנה. Windows PowerShell Remoting משתמש בדרך כלל ב-WinRM וב-WS-Management. ב-PowerShell 7 קיימת גם אפשרות SSH, בהתאם לתצורה. נתרגל את אפשרות WinRM בסביבת Windows מורשית.\n\n### לפני ההרצה\nודא שהתחנות נמצאות במעבדה, שהמנגנון מוגדר בהתאם למדיניות, שניתן לפתור את שמותיהן ושיש הרשאות מתאימות. בדומיין משתמשים בדרך כלל באימות Kerberos כשמתקיימים התנאים. במחשבים שאינם בדומיין דרושה תצורת אימות מתאימה; אל תוסיף TrustedHosts עם wildcard או תפתח WinRM לכל הרשת. אם ההרשאות אינן זמינות, פנה למנהל הסביבה.\n\n### איסוף נתוני מערכת (קריאה בלבד)\n```powershell\n$computers = 'LAB-PC01', 'LAB-PC02'\n$results = foreach ($pc in $computers) {\n    try {\n        Invoke-Command -ComputerName $pc -ErrorAction Stop -ScriptBlock {\n            $os = Get-CimInstance Win32_OperatingSystem\n            $disk = Get-CimInstance Win32_LogicalDisk -Filter \"DeviceID='C:'\"\n            [pscustomobject]@{\n                Computer = $env:COMPUTERNAME\n                OS = $os.Caption\n                FreeGB = if ($disk) { [math]::Round($disk.FreeSpace / 1GB, 1) } else { $null }\n                Status = 'OK'\n                Error = ''\n            }\n        } | Select-Object Computer, OS, FreeGB, Status, Error\n    } catch {\n        [pscustomobject]@{\n            Computer = $pc\n            OS = ''\n            FreeGB = $null\n            Status = 'Failed'\n            Error = $_.Exception.Message\n        }\n    }\n}\n$results | Export-Csv -Path '.\\inventory.csv' -NoTypeInformation -Encoding UTF8\n$results | Format-Table\n```\nהסקריפט הוא דוגמת מעבדה להמחשת התהליך. הוא אינו מתקין תוכנות, אינו משנה תחנות ואינו אוסף סודות. הוא מניח WinRM פעיל ושמות תחנות תקינים. ניתן להשתמש ב-`Test-WSMan` לבדיקת שירות הניהול, אך הצלחתו אינה מוכיחה הרשאה לביצוע כל פקודה. `Enter-PSSession` מתאים למפגש אינטראקטיבי, `Invoke-Command` להרצה מרוכזת, ו-`New-PSSession` לשימוש חוזר בחיבור.\n\n### מה עושים בכשל?\nהפרד בין שם מכשיר לא פתיר, חוסר קישוריות, בעיית אימות, הרשאה חסרה ושגיאה בפקודה עצמה. אל תבטל בקרות אבטחה כדי לגרום לסקריפט לעבוד. במאות תחנות יש לשקול הגבלת מקביליות, פיילוט ואיסוף שגיאות. הדוגמה כאן סדרתית כדי שיהיה קל להבין ולעקוב.",
      "resources": [
        {
          "title": "Running remote commands",
          "url": "https://learn.microsoft.com/en-us/powershell/scripting/security/remoting/running-remote-commands",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Invoke-Command reference",
          "url": "https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/invoke-command",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Remote troubleshooting",
          "url": "https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_remote_troubleshooting?view=powershell-5.1",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "tools-ps-remoting-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את איסוף נתוני תחנות מרחוק: הרשאות, תוצאות, שגיאות וייצוא מרוכז. התמקד בWinRM, Invoke-Command, תוצאות ושגיאות. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "tools-ps-remoting-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "הרץ את דוגמת האיסוף על שתי תחנות מורשות במעבדה שכבר הוגדרה. השאר אחת לא זמינה בסבב שני. בדוק שב-CSV מופיעות שורת הצלחה ושורת כשל. ללא תחנות נוספות, הסבר את פלט ה-CSV הצפוי עבור שני המצבים.",
          "requirements": "שתי תחנות Windows במעבדה שבה Remoting מוגדר ומאושר מראש. אין לשנות מדיניות או לפתוח פורטים בסביבת ייצור.",
          "expectedResult": "CSV עם עמודות זהות לכל התחנות, שגיאות ברורות וללא פרטי התחברות או מידע רגיש."
        }
      ],
      "assessments": [
        {
          "id": "tools-ps-remoting-q1",
          "type": "open-ended",
          "question": "למה חשוב להחזיר שורה גם עבור תחנה שלא הגיבה?",
          "answer": "כדי להבדיל בין תחנה שלא נבדקה לבין תוצאה תקינה ולתכנן טיפול חוזר."
        },
        {
          "id": "tools-ps-remoting-q2",
          "type": "open-ended",
          "question": "האם Test-WSMan מוצלח מבטיח שהפקודה תרוץ?",
          "answer": "לא. עדיין נדרשים אימות, הרשאות והרשאה לנקודת הקצה ולפקודה."
        }
      ],
      "images": []
    },
    {
      "id": "final-integrated-practice",
      "titleHe": "תרגול מסכם של פרקים 1–9: אבחון, פתרון או הסלמה, אימות ותיעוד",
      "descriptionHe": "יישום בלבד של הידע מפרקים 1–9, ללא חומר תאורטי חדש.",
      "contentMarkdown": "## איך להשתמש בשיעור\nזהו תרגול מסכם, לא קורס חדש. הקצה 3–4 שעות לכל התרחישים יחד. מותר להשתמש בתיעוד, ב-AI ובדפי עזר. כל הנתונים הבאים פיקטיביים. אין לבצע שינוי ממשי, מחיקה או פעולה אבטחתית בסביבה שאינה מעבדה.\n\nלכל תרחיש כתוב: **היקף התקלה | שתי השערות | בדיקות להפרדה | החלטה | אימות | תיעוד/הסלמה**. אל תתחיל מהחלפת רכיב או התקנה מחדש ללא אבחון. נסה לענות לפני פתיחת לשונית ההערכה.\n\n### א. תחנת עבודה חדשה\nמחשב Windows 11 חדש, מחובר ל-Entra, מופיע ב-Intune אך Company Portal לא מציג אפליקציה נדרשת. עובד אחר באותה מחלקה כן רואה אותה. הגדר מה לבדוק ברישוי, שיוך, מצב ניהול ודיווח. איך תוודא שהאפליקציה באמת הותקנה?\n\n### ב. חיבורי חומרה\nDock מחובר ב-USB-C, עכבר פועל אך מסך וטעינה לא. יש לך מחשב נוסף, כבל נוסף ומפרטי היצרן. הפרד בין יכולת יציאת המחשב, הכבל, ספק הכוח, ה-Dock והדרייבר. אל תניח שכל USB-C תומך באותן יכולות.\n\n### ג. תקלה לאחר עדכון\nמחשב נכנס ללולאת אתחול ומבקש BitLocker Recovery. קיים מידע עסקי שאין אישור למחוק. הצג מה תעשה לפני ניסיון תיקון, היכן תוודא שקיים מפתח שחזור מורשה, ואיך תבחר פעולות WinRE מבוקרות.\n\n### ד. זהות ודואר\nמשתמש נכנס ל-Windows, אבל Outlook מציג שוב ושוב חלון התחברות. בדפדפן ממחשב אחר השירות פועל. הצג בדיקות שיוכיחו האם המקור בפרופיל האפליקציה, זהות מקומית או בענן, Conditional Access או מצב המכשיר. בדוק את זמן התקלה לפני פנייה ללוגים.\n\n### ה. התראת אבטחה\nתחנה אחת מדווחת התראה ו-RMM מציג אותה offline. המשתמש דורש להמשיך לעבוד. הגדר כיצד תתאם עם Security, תשמר את המידע הידוע ותוודא שקיים אישור לפני חיבור מחדש. אל תניח ש-offline מבטיח בידוד או ניקוי.\n\n### ו. תקלה קבוצתית\nשישה עובדים באותה מחלקה לא מצליחים לפתוח תיקייה ברשת, אבל משתמשים במחלקה אחרת מצליחים. חלק מהעובדים מחוברים ב-VPN. הגדר בדיקת הרשאות, DNS, נתיב ו-SMB ביחס לתחנה עובדת; בדוק האם יש שינוי אחרון משותף. הצג כיצד תמדוד הצלחה בלי לשנות הרשאות בצורה רחבה.\n\n## מדד עצמי\n- 0: לא הצלחת לזהות מסלול בדיקה.\n- 1: זיהית כיוון אבל לא הצלחת להפריד בין השערות.\n- 2: בנית מסלול סביר עם עזרה משמעותית.\n- 3: ביצעת אבחון והצעת טיפול עם אימות והסלמה לפי הצורך.\n\nזהו מדד תרגול אישי בלבד. רק פער שחוזר בפועל מצדיק פתיחה חוזרת של יחידת הלימוד המתאימה.",
      "resources": [
        {
          "title": "Intune device diagnostics",
          "url": "https://learn.microsoft.com/en-us/intune/intune-service/remote-actions/collect-diagnostics",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "BitLocker recovery overview",
          "url": "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/bitlocker-recovery-guide-plan",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        },
        {
          "title": "Defender incident response",
          "url": "https://learn.microsoft.com/en-us/defender-xdr/pilot-deploy-investigate-respond",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי להעמקה ולבדיקת הפעולות הזמינות בסביבה שלך."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "final-integrated-practice-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT מנוסה המשלים פערים בכלים מודרניים. למד אותי בעברית את תרגול מסכם של פרקים 1–9: אבחון, פתרון או הסלמה, אימות ותיעוד. התמקד בתרחישי תמיכה משולבים, שאלה אחת בכל פעם, בלי לחזור על חומר תאורטי. תן תרחיש אחד בכל פעם, המתן לתשובה, בדוק את ההיגיון ולא שינון פקודות. אפשר שימוש בתיעוד הרשמי. אל תמציא נתונים, רישוי או מסכי פורטל. השתמש בנתונים פיקטיביים בלבד ובסביבת ניסוי; אל תבקש סיסמאות או סודות."
        }
      ],
      "exercises": [
        {
          "id": "final-integrated-practice-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "פתור את ששת התרחישים לפי סדר העבודה המוצע. בחר לפחות שניים לביצוע במעבדה אם קיימת. כתוב כרטיס שירות אחד לכל מקרה. סמן פעולות שמצריכות הרשאה או החלטת צוות אחר.",
          "requirements": "סביבת ניסוי מורשית בלבד. אם אין רישוי או גישה לפורטל, בצע סימולציה על נייר. אין לבצע פעולות בסביבת ייצור.",
          "expectedResult": "שישה כרטיסי טיפול הכוללים בדיקות ממוקדות, תוצאות צפויות ואימות; רק פערים חוזרים מועברים לרשימת רענון."
        }
      ],
      "assessments": [
        {
          "id": "final-integrated-practice-q1",
          "type": "open-ended",
          "question": "א: אפליקציה חסרה ב-Company Portal, מה תבדוק?",
          "answer": "שיוך משתמש/מכשיר וקבוצות, רישוי ומצב enrollment/compliance, תחולת האפליקציה, סנכרון ודיווח. לאחר התקנה, בדוק detection והפעלה בפועל."
        },
        {
          "id": "final-integrated-practice-q2",
          "type": "open-ended",
          "question": "ב: USB-C מעביר נתונים אך לא תמונה וטעינה, מה תבדוק?",
          "answer": "מפרט היציאה וה-Dock, תמיכה ב-DP Alt Mode/Thunderbolt לפי הצורך, PD והספק, כבל תואם, ספק כוח ובדיקת רכיב חלופי."
        },
        {
          "id": "final-integrated-practice-q3",
          "type": "open-ended",
          "question": "ג: WinRE מבקש BitLocker Recovery, מה הצעד הראשון?",
          "answer": "אימות זהות המכשיר והרשאות, איתור מפתח בערוץ מאושר, הגנת הנתונים ובחירת פעולת שחזור לא הרסנית לפי התקלה. אין למחוק או לבטל TPM באופן אוטומטי."
        },
        {
          "id": "final-integrated-practice-q4",
          "type": "open-ended",
          "question": "ד: Outlook נכנס ללולאת התחברות, איך תבודד?",
          "answer": "בדיקת web ומחשב נוסף, תזמון בלוגי Entra, מצב חשבון/רישוי/מכשיר, Conditional Access, פרופיל ונתוני יישום. לא לשנות מדיניות כללית בלי ממצא."
        },
        {
          "id": "final-integrated-practice-q5",
          "type": "open-ended",
          "question": "ה: תחנה חשודה מסומנת offline, האם אפשר לחבר אותה?",
          "answer": "לא על בסיס הסטטוס בלבד. יש לברר את מצב הבידוד בפועל עם Security ולחזור לשירות רק לאחר אישור."
        },
        {
          "id": "final-integrated-practice-q6",
          "type": "open-ended",
          "question": "ו: גישה לתיקייה נכשלת אצל מחלקה אחת, מה ההיגיון?",
          "answer": "מיפוי היקף ושינוי משותף, השוואה לתחנה עובדת, בדיקות DNS/נתיב/SMB, קבוצות והרשאות. אימות עם המשתמשים ללא הרחבת הרשאות מיותרת."
        }
      ],
      "images": []
    }
  ]
};
const input=process.argv[2] || ['curriculum-v3-chapter1-complete.json','curriculum-v3-import-storage.json'].map(f=>path.join(__dirname,f)).find(f=>fs.existsSync(f));
assert(input,'Neither previous curriculum file was found next to this script.');
const base=read(input);
console.log(`Using base: ${path.resolve(input)}`);
const output=process.argv[3]||path.join(__dirname,'chapters8-10-only-import.json');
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
const targets=new Set(pack.lessons.map(l=>l.id));assert.equal(targets.size,8);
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
assert.equal(updated.length,70);assert.equal(changed+skipped.length,8);
const selected=result.chapters.filter(c=>[8,9,10].includes(c.order));
assert.equal(selected.length,3);
assert.equal(selected.flatMap(c=>c.subchapters.flatMap(s=>s.lessons )).length,8);
assert(selected.every(c=>c.subchapters.every(s=>s.lessons.every(l=>targets.has(l.id)))));
const partial={...result,chapters:selected};
const schemaPath=path.join(__dirname,'curriculum-schema.json');
if(fs.existsSync(schemaPath)){
 let Ajv;try{Ajv=require('ajv')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
 if(Ajv){const a=new Ajv({allErrors:true,strict:false,validateFormats:false});const v=a.compile(read(schemaPath));if(!v(partial))throw Error('Schema validation failed: '+JSON.stringify(v.errors));console.log('JSON schema validation passed.');}
 else console.log('Ajv unavailable; schema validation not run. Application import validation still required.');
}else console.log('Schema file not found; application import validation still required.');
fs.writeFileSync(output,JSON.stringify(partial,null,2)+'\n',{encoding:'utf8',flag:'wx'});
console.log(`Created: ${path.resolve(output)}`);console.log(`Updated: ${changed}; unchanged: ${70-changed}; skipped existing: ${skipped.length}`);console.log(`Only chapters 8–10 included: ${all(partial).filter(l=>l.content?.trim()).length}/8 populated lessons. All other chapters excluded from import.`);if(skipped.length)console.log('Skipped:',skipped.join(', '));
