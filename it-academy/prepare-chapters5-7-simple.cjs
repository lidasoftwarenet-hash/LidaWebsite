// Node.js 18+. Outputs ONLY chapters 5–7. Does not modify input or application.
// Uses the same template-mapping approach as prepare-chapters2-4-simple.cjs.
const fs=require('node:fs'); const path=require('node:path'); const assert=require('node:assert/strict');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const clone=x=>JSON.parse(JSON.stringify(x));
const pack={
  "contentPackVersion": 1,
  "lessons": [
    {
      "id": "entra-ad-comparison",
      "titleHe": "מהו Entra ID וההבדלים מול Active Directory מקומי",
      "descriptionHe": "היכרות עם שירות הזהויות בענן וההבדל בין דומיין מקומי לזהות בענן.",
      "contentMarkdown": "## התמונה הגדולה\nאת Active Directory המקומי אתה כבר מכיר. Microsoft Entra ID (לשעבר Azure AD) הוא שירות ענן לניהול זהויות וגישה. הוא עונה בעיקר על השאלה מי המשתמש, מה היישום המבוקש, והאם יש לאפשר גישה. Tenant הוא סביבת הזהויות הנפרדת של ארגון; הדומיין contoso.onmicrosoft.com הוא דוגמה לשם דומיין ראשוני, וניתן להוסיף דומיין מאומת של הארגון.\n\n| תכונה | AD DS מקומי | Entra ID |\n|---|---|---|\n| תשתית | Domain Controllers | שירות ענן |\n| אימות טיפוסי | Kerberos, NTLM | OAuth 2.0, OpenID Connect, SAML לפי היישום |\n| תחנות | Domain Join, GPO | Entra Join; Intune לניהול תחנות |\n| מבנה | OU, דומיינים | Tenant, משתמשים וקבוצות |\n\nEntra ID אינו Domain Controller בענן ואינו תחליף ישיר ל-LDAP או GPO. Microsoft Entra Domain Services הוא מוצר אחר. בארגון היברידי אפשר לסנכרן זהויות מ-AD מקומי לענן, למשל באמצעות Entra Connect Sync או Cloud Sync לפי התרחיש. לכן חשוב לדעת היכן המשתמש מנוהל במקור.\n\n## תרחיש תמיכה\nעובד מצליח להיכנס למחשב ולשרת הקבצים, אך לא ליישום ענן. כניסה לדומיין אינה מוכיחה שהזהות בענן תקינה. בדוק חשבון ארגוני, tenant, מצב החשבון ורישוי, ולאחר מכן יומני התחברות. אל תתחיל ב-rejoin של המחשב.",
      "resources": [
        {
          "title": "Microsoft Entra: Overview",
          "url": "https://learn.microsoft.com/en-us/azure/active-directory/active-directory-whatis",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Entra FAQ",
          "url": "https://learn.microsoft.com/en-us/entra/fundamentals/faq",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-ad-comparison-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את מהו Entra ID וההבדלים מול Active Directory מקומי. מטרת השיעור: היכרות עם שירות הזהויות בענן וההבדל בין דומיין מקומי לזהות בענן. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-ad-comparison-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "צייר מפת ארגון עם AD מקומי, Entra ID, Microsoft 365 ו-Intune. סמן מי מנהל זהות, מי מספק יישום ומי מנהל תחנה. אם יש tenant ניסוי, אתר את Users ו-Devices ב-entra.microsoft.com ללא שינויים.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "תרשים נכון עם הפרדה בין אימות מקומי, זהות בענן וניהול תחנות."
        }
      ],
      "assessments": [
        {
          "id": "entra-ad-comparison-q1",
          "type": "open-ended",
          "question": "האם Entra ID מספק GPO כמו AD DS?",
          "answer": "לא. ניהול תחנות בענן מתבצע בדרך כלל באמצעות Intune; שירותי דומיין מסורתיים שונים."
        },
        {
          "id": "entra-ad-comparison-q2",
          "type": "open-ended",
          "question": "למה עובד יכול להיכנס ל-Windows אך לא ליישום SaaS?",
          "answer": "הזהות, האימות, הרישוי או מדיניות הגישה בענן יכולים להיות שונים מהאימות המקומי."
        }
      ],
      "images": []
    },
    {
      "id": "entra-identities",
      "titleHe": "משתמשים, קבוצות, זהויות והרשאות בענן",
      "descriptionHe": "הבנת חשבונות, סוגי קבוצות והרשאות אדמיניסטרציה בענן.",
      "contentMarkdown": "## שלושה סוגי החלטות\nמשתמש מזוהה באמצעות UPN, למשל dana@contoso.com, וכן מזהה אובייקט יציב (Object ID). UPN אינו בהכרח כתובת הדואר. Member הוא בדרך כלל משתמש הארגון; Guest מייצג לרוב שיתוף עם גורם חיצוני. בארגון מסונכרן חלק מהמאפיינים מגיעים מה-AD המקומי.\n\nSecurity group משמשת לשיוך הרשאות, יישומים ומדיניות. Microsoft 365 group מספקת גם משאבי שיתוף, לדוגמה אתר צוות ותיבת קבוצה. Assigned membership נקבעת ישירות; Dynamic membership מחושבת לפי כלל ותלויה בתכונות וברישוי. אין להניח ששינוי בקבוצה מתעדכן מיידית בכל שירות.\n\nRole הוא אוסף הרשאות ניהול. לדוגמה Helpdesk Administrator מתאים לפעולות תמיכה מסוימות, ולא כל פעולה מחייבת Global Administrator. רישיון מעניק זכאות לשירות, אך אינו מחליף הרשאה לנתוני השירות.\n\n## טיפול בבקשת גישה\nב-Entra Admin Center אתר את המשתמש לפי UPN ובדוק חשבון פעיל, סוג משתמש, מקור הזהות וחברות בקבוצות. השווה לעובד עם תפקיד זהה, אך אל תעתיק הרשאות בלי אישור. אם קבוצה דינמית לא כוללת את העובד, בדוק את הכלל והמאפיינים ולא הוסף ידנית באופן עוקף. תעד שינוי והמתן להפצה לפני בדיקה חוזרת.",
      "resources": [
        {
          "title": "Microsoft Learn: Users and groups fundamentals",
          "url": "https://learn.microsoft.com/en-us/entra/fundamentals/",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Manage groups",
          "url": "https://learn.microsoft.com/en-us/entra/fundamentals/how-to-manage-groups",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-identities-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את משתמשים, קבוצות, זהויות והרשאות בענן. מטרת השיעור: הבנת חשבונות, סוגי קבוצות והרשאות אדמיניסטרציה בענן. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-identities-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "ב-tenant ניסוי בלבד צור או שרטט משתמש בדיקה וקבוצת Security בשם IT-Lab. השווה ל-Microsoft 365 group ובחר תפקיד תמיכה מוגבל עבור איפוס סיסמה. אל תעניק Global Administrator.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "טבלת משתמש, UPN, סוג קבוצה, הרשאת משאב ותפקיד ניהול מתאים."
        }
      ],
      "assessments": [
        {
          "id": "entra-identities-q1",
          "type": "open-ended",
          "question": "האם רישיון Exchange מאפשר קריאת תיבת מנהל?",
          "answer": "לא. רישיון לשירות אינו מעניק הרשאות לתיבה אחרת."
        },
        {
          "id": "entra-identities-q2",
          "type": "open-ended",
          "question": "משתמש אינו מצטרף לקבוצה דינמית, מה בודקים?",
          "answer": "את כלל החברות, מאפייני המשתמש, מצב העיבוד והרישוי, ולא עקיפה ידנית."
        }
      ],
      "images": []
    },
    {
      "id": "entra-device-join",
      "titleHe": "Entra Joined, Entra Registered ו-Hybrid Join",
      "descriptionHe": "הבחנה בין זהות תחנה, בעלות וניהול MDM.",
      "contentMarkdown": "## שלושת המצבים\n| מצב | משמעות | שימוש טיפוסי |\n|---|---|---|\n| Entra Registered | חשבון ארגוני משויך למכשיר, כניסה ל-Windows יכולה להיות מקומית | BYOD |\n| Entra Joined | תחנה מצורפת ל-Entra ID והמשתמש נכנס עם זהות ארגונית | מחשב ארגוני Cloud-native |\n| Hybrid Joined | התחנה חברה בדומיין AD מקומי וגם מזוהה ב-Entra | ארגון היברידי |\n\nDevice Object הוא הזהות של המחשב בענן, לא בהכרח הוכחה שהמחשב מנוהל. Enrollment ב-Intune הוא שלב נפרד; גם Compliant הוא מצב נפרד. תחנה יכולה להיות Joined אך לא מנוהלת או לא עומדת במדיניות.\n\n## בדיקה בפועל\nב-Windows פתח Settings > Accounts > Access work or school. בדוק אילו חשבונות מחוברים; בדוק `dsregcmd /status` לפי השיעור הייעודי. ב-Entra Admin Center חפש Devices לפי מזהה המכשיר ולא רק שם, וב-Intune בדוק אם יש רשומת מכשיר תואמת. ברר אם התחנה פרטית או ארגונית לפני שינוי. פעולת Disconnect או Join על תחנה קיימת עלולה לשנות את גישת המשתמש לפרופיל שלו, ולכן אינה בדיקת אבחון ראשונה.",
      "resources": [
        {
          "title": "Microsoft Learn: Device identity",
          "url": "https://learn.microsoft.com/en-gb/entra/identity/devices/overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Entra joined devices",
          "url": "https://learn.microsoft.com/en-us/azure/active-directory/devices/concept-azure-ad-join",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-device-join-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Entra Joined, Entra Registered ו-Hybrid Join. מטרת השיעור: הבחנה בין זהות תחנה, בעלות וניהול MDM. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-device-join-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בדוק Access work or school במחשב שלך ללא צירוף או ניתוק. תאר איזה מצב מתאים ללפטופ פרטי, ללפטופ ענן של הארגון ולתחנת דומיין היברידית.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "זיהוי שלושת מצבי הזהות והבנה שמצב ניהול אינו זהה למצב Join."
        }
      ],
      "assessments": [
        {
          "id": "entra-device-join-q1",
          "type": "open-ended",
          "question": "האם Entra Joined מבטיח שהתחנה Compliant?",
          "answer": "לא, יש לבדוק Enrollment ומדיניות Intune בנפרד."
        },
        {
          "id": "entra-device-join-q2",
          "type": "open-ended",
          "question": "מחשב פרטי מחובר לחשבון עבודה אך Windows נפתח עם משתמש מקומי. מה סביר?",
          "answer": "Entra Registered, אך יש לאמת במידע התחנה."
        }
      ],
      "images": []
    },
    {
      "id": "entra-mfa-sso",
      "titleHe": "MFA ו-Single Sign-On",
      "descriptionHe": "הבנת אימות רב-גורמי וכניסה יחידה לצורך אבחון תקלות.",
      "contentMarkdown": "## שני מושגים שונים\nMFA דורש הוכחות זהות מקטגוריות שונות: משהו שיודעים (סיסמה), משהו שיש (מכשיר או מפתח אבטחה) או משהו שהמשתמש הוא (ביומטריה). Microsoft Authenticator, passkeys ומפתחות FIDO2 הם דוגמאות לשיטות; השיטות המותרות נקבעות במדיניות הארגון. שתי סיסמאות אינן שני גורמים. שיטות עמידות לפישינג עדיפות כאשר הן זמינות ומאושרות.\n\nSSO מאפשר שימוש ביישומים נוספים על בסיס סשן או אסימון זהות שכבר נוצר. היישום מקבל token או assertion ולא את סיסמת המשתמש בהכרח. לכן המשתמש לא נדרש להקליד סיסמה לכל אפליקציה. SSO אינו מבטל MFA: ייתכן שנדרשת הוכחה נוספת בהתאם ליישום או למצב הכניסה. ב-Windows, Primary Refresh Token (PRT) מסייע לחוויית SSO במצבים נתמכים.\n\n## תמיכה\nאם טלפון הוחלף, בדוק את שיטות האימות הקיימות ואת מסך Authentication methods. לאחר אימות זהות המשתמש לפי נוהל, ניתן להשתמש בשיטה חלופית מאושרת, או לדרוש רישום מחדש בתפקיד המתאים. Temporary Access Pass עשוי לסייע אם מופעל ומותר. אין לבקש קוד MFA מהעובד ואין לאשר בקשה בלתי צפויה. יומן ההתחברות יראה את שלב האימות ומדיניות הגישה.",
      "resources": [
        {
          "title": "Microsoft Learn: Authentication methods",
          "url": "https://learn.microsoft.com/en-us/entra/identity/authentication/concept-authentication-methods",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Single sign-on",
          "url": "https://learn.microsoft.com/en-gb/entra/identity/enterprise-apps/what-is-single-sign-on",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-mfa-sso-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את MFA ו-Single Sign-On. מטרת השיעור: הבנת אימות רב-גורמי וכניסה יחידה לצורך אבחון תקלות. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-mfa-sso-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בסימולציה עובד החליף טלפון ומקבל MFA שלא יכול לאשר. כתוב תהליך אימות זהות, בדיקת שיטות קיימות ורישום מחדש. אם יש tenant ניסוי, עיין בשיטות ללא שינוי חשבון מנהל.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "תהליך שחזור גישה מאושר ללא בקשת קודים או ביטול MFA גורף."
        }
      ],
      "assessments": [
        {
          "id": "entra-mfa-sso-q1",
          "type": "open-ended",
          "question": "האם SSO מבטל את MFA?",
          "answer": "לא. הוא מאפשר שימוש חוזר בהקשר אימות, אך מדיניות עשויה לדרוש אימות נוסף."
        },
        {
          "id": "entra-mfa-sso-q2",
          "type": "open-ended",
          "question": "מה תעשה אם המשתמש מקבל MFA שלא ביקש?",
          "answer": "לא לאשר, לדווח לפי נוהל אבטחה ולחקור את ניסיון ההתחברות."
        }
      ],
      "images": []
    },
    {
      "id": "entra-conditional-access",
      "titleHe": "Conditional Access",
      "descriptionHe": "הבנת מנגנון החלטות גישה מבוסס תנאים ואבחון חסימה.",
      "contentMarkdown": "## חשיבה כמו מנוע כללים\nConditional Access (CA) בודק אותות כגון זהות המשתמש, אפליקציה, מיקום, מצב תחנה ולעיתים סיכון. הכלל קובע אם לחסום, לדרוש MFA, לדרוש תחנה Compliant או להפעיל בקרות סשן. CA דורש רישוי מתאים (בדרך כלל Entra ID P1; בקרות סיכון מסוימות דורשות P2). Security Defaults הוא מנגנון בסיסי נפרד ואינו מאפשר לבנות כללי CA מפורטים.\n\n| דוגמה לתנאי | בקרת גישה |\n|---|---|\n| משתמשי כספים ניגשים ליישום עסקי | דרוש MFA |\n| גישה לנתוני חברה ממכשיר לא תואם | חסימה לפי המדיניות |\n| קבוצת ניסוי ניגשת ליישום בדיקה | Report-only לפני אכיפה |\n\nמספר מדיניות יכולות לחול על אותה כניסה; אין להניח שהכלל האחרון מנצח. מדיניות חסימה חלה גם אם כלל אחר מאפשר גישה. הגדרת AND/OR בבקרות הענקה משפיעה על מה נדרש.\n\n## סדר חקירה\nמצא את אירוע הכניסה ב-Sign-in logs. פתח Conditional Access ובדוק איזו מדיניות חלה, תוצאה, מצב המכשיר והדרישה שלא סופקה. השתמש ב-What If לבדיקת תרחיש מדומה. מדיניות Report-only אינה אוכפת את הבקרה, אך מאפשרת ללמוד השפעה צפויה. שינוי כלל דורש אישור ופיילוט; אין לכבות מדיניות עבור הארגון כדי לפתור קריאה אחת. שמור חשבונות חירום בהתאם לנוהל.",
      "resources": [
        {
          "title": "Microsoft Learn: Conditional Access overview",
          "url": "https://learn.microsoft.com/en-us/entra/identity/conditional-access/overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Troubleshoot Conditional Access",
          "url": "https://learn.microsoft.com/en-us/entra/identity/conditional-access/troubleshoot-conditional-access",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-conditional-access-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Conditional Access. מטרת השיעור: הבנת מנגנון החלטות גישה מבוסס תנאים ואבחון חסימה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-conditional-access-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בנה על הנייר כלל המחייב תחנה Compliant לגישה ליישום של קבוצת Lab בלבד. הסבר איך לבדוק Report-only ו-What If. אל תפעיל מדיניות על כל המשתמשים.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "יכולת להסביר איזה אות נכשל, איזו מדיניות חלה ומה נדרש כדי לתקן בלי לעקוף אבטחה."
        }
      ],
      "assessments": [
        {
          "id": "entra-conditional-access-q1",
          "type": "open-ended",
          "question": "עובד מזין סיסמה נכונה ומקבל חסימה. האם בהכרח הבעיה בסיסמה?",
          "answer": "לא. בדוק CA, מצב תחנה, MFA ותוצאת האירוע."
        },
        {
          "id": "entra-conditional-access-q2",
          "type": "open-ended",
          "question": "מדוע לא לבטל CA לכל הארגון?",
          "answer": "כי שינוי גורף מבטל הגנה ועלול ליצור חשיפה; יש לתקן את התנאי או המדיניות באופן מאושר וממוקד."
        }
      ],
      "images": []
    },
    {
      "id": "entra-password-reset",
      "titleHe": "איפוס סיסמאות",
      "descriptionHe": "איפוס סיסמה בענן, SSPR והבדלים בסביבה היברידית.",
      "contentMarkdown": "## מסלולי שחזור\nSelf-Service Password Reset (SSPR) מאפשר למשתמשים מורשים לאפס סיסמה לאחר אימות בשיטות שנרשמו מראש. זהו מנגנון שונה מהזדהות רגילה ב-MFA, אף ששיטות מסוימות משמשות לשניהם. הארגון קובע מי זכאי ואילו שיטות מותרות. משתמש יכול לגשת ל-passwordreset.microsoftonline.com לפי מדיניות הארגון.\n\nכאשר SSPR אינו זמין, מנהל תמיכה בעל תפקיד מתאים יכול לאפס סיסמה. יש לאמת את זהות הפונה לפני איפוס; אסור להעביר סיסמה או קוד בערוץ לא מאושר. חשבונות בעלי תפקידי ניהול עשויים לדרוש תפקיד ניהולי גבוה יותר. אין להניח שכל חשבון ניתן לאיפוס בידי Helpdesk.\n\n## סביבה היברידית\nאם הסיסמה מנוהלת ב-AD המקומי, צריך לבדוק מהו מקור הזהות והאם Password Writeback מוגדר ונתמך. Writeback מחזיר שינוי סיסמה מהענן ל-AD; סנכרון hash בכיוון ההפוך אינו אותו דבר. אם שירות זה אינו זמין, איפוס נעשה במסלול הארגוני המתאים.\n\nלאחר איפוס בדוק כניסה חדשה ליישום בדיקה. אם Outlook או תחנה עדיין משתמשים בפרטים קודמים, טפל בהם בלי לאפס שוב סיסמה באופן אוטומטי. אירוע חשד לפריצה עשוי לדרוש גם שלילת סשנים וטיפול אבטחה.",
      "resources": [
        {
          "title": "Microsoft Learn: How SSPR works",
          "url": "https://learn.microsoft.com/en-us/entra/identity/authentication/concept-sspr-howitworks",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: SSPR deployment",
          "url": "https://learn.microsoft.com/en-us/entra/identity/authentication/concept-sspr-deploy",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-password-reset-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את איפוס סיסמאות. מטרת השיעור: איפוס סיסמה בענן, SSPR והבדלים בסביבה היברידית. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-password-reset-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "ב-tenant ניסוי עם משתמש רגיל בדוק זמינות SSPR ושיטות רשומות. ללא tenant, כתוב שני נהלים נפרדים: Cloud-only ו-Hybrid ללא Writeback. אל תאפס חשבון מנהל או חשבון אמיתי.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "בחירת מסלול האיפוס הנכון לפי מקור הזהות וההרשאה."
        }
      ],
      "assessments": [
        {
          "id": "entra-password-reset-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין Password Hash Sync ל-Password Writeback?",
          "answer": "הראשון מסנכרן נגזרת סיסמה מה-AD לענן; השני מאפשר החזרת שינוי סיסמה מאושר מהענן ל-AD."
        },
        {
          "id": "entra-password-reset-q2",
          "type": "open-ended",
          "question": "איפוס סיסמה פתר כניסה אך החשבון חשוד בפריצה. האם סיימנו?",
          "answer": "לא. צריך לפעול לפי נוהל אירוע אבטחה, כולל בדיקת סשנים ושיטות אימות לפי הצורך."
        }
      ],
      "images": []
    },
    {
      "id": "entra-signin-logs",
      "titleHe": "אבחון התחברות ו-Sign-in Logs",
      "descriptionHe": "חקירת ניסיון התחברות באמצעות Sign-in logs ולא לפי ניחוש.",
      "contentMarkdown": "## מה רואים ביומן\nב-Entra Admin Center, תחת Monitoring & health, נמצאים Sign-in logs. גישה תלויה בתפקיד וברישוי; זמינות ומשך שמירת הנתונים תלויים בסביבה. סנן לפי משתמש, זמן ויישום. יש אירועים אינטראקטיביים וגם ניסיונות רקע (non-interactive) ולכן אל תבחר אירוע אקראי.\n\n| שדה | מה הוא נותן לך |\n|---|---|\n| Status / Failure reason | תוצאה והסבר ראשוני |\n| Application / Resource | לאיזה שירות ניסו לגשת |\n| Authentication Details | שיטות אימות ושלבים |\n| Device Info | פרטי תחנה ומצב כפי שנצפה באירוע |\n| Conditional Access | מדיניות שהוערכה ותוצאתה |\n| Correlation ID | מזהה שעוזר לקשור אירועים ולתמיכה |\n\n## תרחיש\nעובד לא נכנס ל-Teams ב-09:12. בקש שעת אירוע עם אזור זמן, טקסט שגיאה ומזהה קורלציה אם יש. חפש את האירוע; אם האימות הצליח אך מדיניות דרשה מכשיר Compliant, העבר לבדיקה ב-Intune. אם האירוע הצליח, עדיין ייתכן כשל הרשאה בתוך Teams. אם אין אירוע כלל, בדוק חשבון או tenant שגוי, קישוריות או שלב לפני הגעה ל-Entra. מידע ביומן יכול להגיע באיחור. לא שולחים טוקנים או פרטים אישיים לא מאושרים.",
      "resources": [
        {
          "title": "Microsoft Learn: Sign-in log details",
          "url": "https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-in-log-activity-details",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Troubleshoot sign-in errors",
          "url": "https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-troubleshoot-sign-in-errors",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-signin-logs-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את אבחון התחברות ו-Sign-in Logs. מטרת השיעור: חקירת ניסיון התחברות באמצעות Sign-in logs ולא לפי ניחוש. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-signin-logs-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "סימולציה: User A, App Teams, 09:12 UTC, Authentication success, CA failure, device not compliant. צור כרטיס תקלה עם ממצאים והשלב הבא. אם קיים tenant ניסוי, אתר אירוע כניסה של משתמש הבדיקה.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "הבחנה בין כשל אימות, מדיניות גישה וכשל בתוך האפליקציה."
        }
      ],
      "assessments": [
        {
          "id": "entra-signin-logs-q1",
          "type": "open-ended",
          "question": "כניסה מוצגת Success אבל אין גישה לקובץ. מה ייתכן?",
          "answer": "הרשאה למשאב עצמו, רישוי או תקלה ביישום לאחר אימות."
        },
        {
          "id": "entra-signin-logs-q2",
          "type": "open-ended",
          "question": "מה תאסוף לצורך חיפוש אירוע מדויק?",
          "answer": "משתמש, זמן ואזור זמן, אפליקציה, קוד שגיאה ומזהה קורלציה אם זמין."
        }
      ],
      "images": []
    },
    {
      "id": "entra-dsregcmd",
      "titleHe": "בדיקת מצב תחנה באמצעות dsregcmd /status",
      "descriptionHe": "פענוח מצב זהות התחנה ו-SSO באמצעות פקודה לקריאה בלבד.",
      "contentMarkdown": "## פקודת אבחון\nהרץ מתוך CMD או PowerShell בהקשר המשתמש הרלוונטי, בדרך כלל ללא elevation לצורך User State ו-SSO State:\n\n```powershell\ndsregcmd /status\n```\n\n| שדה | פרשנות |\n|---|---|\n| AzureAdJoined | התחנה מצורפת ל-Entra ID |\n| DomainJoined | התחנה חברה בדומיין AD |\n| WorkplaceJoined | חשבון רשום בהקשר המשתמש |\n| DeviceId / TenantId | מזהים להשוואה מול פורטל הניהול |\n| DeviceAuthStatus | תקינות אובייקט המכשיר, כשמוצג |\n| AzureAdPrt | האם PRT קיים עבור המשתמש |\n\nAzureAdJoined=YES ו-DomainJoined=YES מצביעים על Hybrid Join; YES ו-NO מצביעים על Entra Join. Registered נבחן גם ב-User State. ערך AzureAdPrt=NO עשוי לעזור בחקירת SSO, אך אינו לבדו הוכחה לכשל מסוים. נוכחות MDM URL אינה הוכחה ל-enrollment בפועל. התאם ל-Intune וליומנים.\n\n## דרך עבודה\nהשווה DeviceId לרשומה בענן. בדוק tenant, זמן מערכת וקישוריות אם יש כשל. אם תחנה היברידית אינה מצורפת לענן, בדוק תהליך הרישום והסנכרון מול צוות הזהויות. אל תריץ `dsregcmd /leave` רק כדי לראות מה יקרה; זו פעולת שינוי ולא בדיקת מצב.",
      "resources": [
        {
          "title": "Microsoft Learn: dsregcmd troubleshooting",
          "url": "https://learn.microsoft.com/en-us/entra/identity/devices/troubleshoot-device-dsregcmd",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Hybrid join troubleshooting",
          "url": "https://learn.microsoft.com/en-us/entra/identity/devices/troubleshoot-hybrid-join-windows-current",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "entra-dsregcmd-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את בדיקת מצב תחנה באמצעות dsregcmd /status. מטרת השיעור: פענוח מצב זהות התחנה ו-SSO באמצעות פקודה לקריאה בלבד. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "entra-dsregcmd-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "הרץ dsregcmd /status במחשב שלך וקרא Device State ו-SSO State. תעד רק YES/NO; אל תשתף מזהים ופרטים רגישים. פרש גם דוגמה מדומה AzureAdJoined=YES, DomainJoined=YES, AzureAdPrt=NO.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "פענוח Hybrid Join וזיהוי צורך בבדיקת SSO, בלי ניתוק תחנה."
        }
      ],
      "assessments": [
        {
          "id": "entra-dsregcmd-q1",
          "type": "open-ended",
          "question": "מה מצב התחנה כאשר AzureAdJoined ו-DomainJoined הם YES?",
          "answer": "Hybrid Joined."
        },
        {
          "id": "entra-dsregcmd-q2",
          "type": "open-ended",
          "question": "האם MdmUrl מוכיח שהתחנה מנוהלת?",
          "answer": "לא. יש לאמת את רשומת המכשיר ב-Intune ואת מצב ה-enrollment."
        }
      ],
      "images": []
    },
    {
      "id": "m365-admin-center",
      "titleHe": "מבנה הסביבה ו-Microsoft 365 Admin Center",
      "descriptionHe": "מפת שירותי Microsoft 365 והיכרות עם מרכזי הניהול.",
      "contentMarkdown": "## מהו Microsoft 365\nMicrosoft 365 הוא אוסף שירותים ויישומים במנוי ארגוני. Entra ID משמש לניהול זהויות, Exchange Online לדואר וללוח שנה, Teams לתקשורת, SharePoint לקבצים ואתרים משותפים, OneDrive לקבצים של המשתמש. Intune מנהל תחנות כאשר כלול או מורשה בנפרד. Office המותקן במחשב הוא רק חלק מהמערכת.\n\n| מרכז ניהול | כתובת | שימוש |\n|---|---|---|\n| Microsoft 365 | admin.microsoft.com | משתמשים, רישוי, בריאות שירות |\n| Entra | entra.microsoft.com | זהויות וגישה |\n| Exchange | admin.exchange.microsoft.com | דואר, תיבות, תעבורת דואר |\n| Teams | admin.teams.microsoft.com | משתמשים, מדיניות ושיחות |\n| Intune | intune.microsoft.com | תחנות, תוכנות ומדיניות |\n\nSharePoint Admin Center נפתח מתוך מרכז הניהול של 365 או באמצעות כתובת tenant ייעודית. לא כל מנהל יכול לפתוח כל מרכז; תפקידים והרשאות קובעים את האפשרויות.\n\n## טיפול בקריאה\nהתחל בהיקף התקלה ובמשתמש. למשל משתמש לא מקבל דואר: תחילה זהות ורישיון, אחר כך Outlook בדפדפן, Exchange ו-Message Trace. אם כל המחלקה נפגעה, בדוק Service Health. אל תעניק Global Administrator רק כדי לפתוח פורטל. שמות תפריטים עשויים להשתנות; השתמש בחיפוש ובתיעוד.",
      "resources": [
        {
          "title": "Microsoft Learn: Admin center overview",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/admin/admin-overview/admin-center-overview?view=o365-worldwide",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Admin center video overview",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/business-video/admin-center-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [
        {
          "title": "Overview of the Microsoft 365 admin center",
          "url": "https://www.youtube.com/watch?v=TQepkapBq3Q",
          "descriptionHe": "סרטון רשמי משנת 2022; מבוא לפורטל, לא מדריך למסכים העדכניים. אותר לפי תיאור, ללא צפייה מלאה."
        }
      ],
      "prompts": [
        {
          "id": "m365-admin-center-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את מבנה הסביבה ו-Microsoft 365 Admin Center. מטרת השיעור: מפת שירותי Microsoft 365 והיכרות עם מרכזי הניהול. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-admin-center-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בנה טבלת ניתוב לחמש קריאות: בעיית רישוי, איפוס MFA, דואר חסר, בעיית שיחה והתקנת אפליקציה. ב-tenant ניסוי פתח רק פורטלים המותרים לתפקידך.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "התאמת כל קריאה לפורטל ולשירות הנכון."
        }
      ],
      "assessments": [
        {
          "id": "m365-admin-center-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין Microsoft 365 ל-Office במחשב?",
          "answer": "Microsoft 365 כולל שירותי ענן, זהות ורישוי; יישומי Office הם רק חלק ממנו."
        },
        {
          "id": "m365-admin-center-q2",
          "type": "open-ended",
          "question": "באיזה פורטל בודקים תחנת עבודה מנוהלת?",
          "answer": "Intune Admin Center, עם הצלבה ל-Entra לפי הצורך."
        }
      ],
      "images": []
    },
    {
      "id": "m365-users-licenses",
      "titleHe": "משתמשים ורישיונות",
      "descriptionHe": "תהליך הכנת משתמש לשירותים ואבחון רישוי חסר.",
      "contentMarkdown": "## חשבון אינו מנוי\nיצירת משתמש ב-Entra אינה נותנת לו אוטומטית תיבת Exchange, Teams או יישומי Office. רישיון הוא זכאות לשירותים מסוימים; Service plans הם רכיבי השירות בתוך חבילת הרישוי. לדוגמה, שתי חבילות שונות יכולות לכלול שירותים שונים, ובאזורים או הסכמים מסוימים Teams נרכש בנפרד. אין להסיק מהרישיון לפי שם בלבד.\n\nב-Microsoft 365 Admin Center בדוק Users > Active users, בחר משתמש ובדוק Licenses and apps. לעיתים הרישיון משויך לקבוצה והמשתמש מקבל אותו מכוח החברות. בדוק Usage location, זמינות רישיון, Service plan פעיל ושגיאות הקצאה. אם אין מספיק רישיונות, אל תרכוש או תסיר מאחר ללא אישור.\n\n## תהליך קליטה\n1. יצירת חשבון לפי מקור הזהות הארגוני.\n2. שיוך קבוצות ורישיונות מאושרים.\n3. אימות הקצאה ובדיקת יצירת שירותים בפועל; ייתכן עיכוב provisioning.\n4. בדיקת כניסה ליישומים הנדרשים עם המשתמש.\n\nבסיום העסקה פועלים לפי נוהל שמירת מידע, העברת בעלות וחסימת גישה. הסרת רישיון או מחיקה יכולה להשפיע על הנתונים, לכן אינה צעד ראשון לטיפול בתקלת רישוי.",
      "resources": [
        {
          "title": "Microsoft Learn: Assign licenses",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/admin/manage/assign-licenses-to-users",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: License users and groups",
          "url": "https://learn.microsoft.com/en-us/entra/fundamentals/license-users-groups",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-users-licenses-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את משתמשים ורישיונות. מטרת השיעור: תהליך הכנת משתמש לשירותים ואבחון רישוי חסר. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-users-licenses-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תרחיש מדומה: לעובד יש חשבון פעיל ורישיון אך אין Exchange Online ברכיבי השירות הפעילים. כתוב תהליך זיהוי, בקשת אישור, שיוך ובדיקה. ב-tenant ניסוי אפשר לבחון רישוי ללא רכישה.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "הפרדה בין חשבון, רישיון, Service plan והרשאת משאב."
        }
      ],
      "assessments": [
        {
          "id": "m365-users-licenses-q1",
          "type": "open-ended",
          "question": "האם רישיון תמיד כולל כל מוצר Microsoft 365?",
          "answer": "לא. יש לבדוק את החבילה ורכיבי השירות בפועל."
        },
        {
          "id": "m365-users-licenses-q2",
          "type": "open-ended",
          "question": "משתמש בקבוצה מורשית לא קיבל רישיון. מה בודקים?",
          "answer": "חברות, עיבוד, מלאי, Usage location ושגיאת הקצאה."
        }
      ],
      "images": []
    },
    {
      "id": "m365-exchange-outlook",
      "titleHe": "Exchange Online ו-Outlook ברמת תמיכה",
      "descriptionHe": "בידוד תקלה בין תיבת דואר בענן לבין לקוח Outlook.",
      "contentMarkdown": "## שתי שכבות\nExchange Online הוא שירות הדואר; Outlook הוא לקוח. Outlook on the web הוא דרך בדיקה חשובה משום שאינו תלוי בפרופיל המקומי של Outlook. ב-Outlook קלאסי ניתן לעבוד עם OST במצב cached; OST הוא מטמון ולא תחליף לגיבוי. קובצי PST עשויים לכלול מידע מקומי ייחודי, לכן אין למחוק אותם ללא בדיקה.\n\n## דואר שלא מגיע\nבדוק שולח, נמען, זמן ואזור זמן והודעת NDR אם קיימת. האם הדואר נמצא ב-Outlook בדפדפן, Junk, quarantine או תיקייה אחרת? בדוק כללי תיבה והעברה. ב-Exchange Admin Center פתח Mail flow > Message trace בתפקיד מתאים. מצב Delivered מראה מסירת שירות, אך לא בהכרח שהמשתמש רואה את ההודעה בתיקייה הראשית. סטטוס כשל או עיכוב מחייב בדיקת הפרטים.\n\n## Outlook לא מתחבר\nנסה דפדפן, בדוק Service Health, מצב תיבה ורישיון, ואז יומני Entra לפי הצורך. אם דפדפן עובד ורק Outlook קלאסי נכשל, בדוק גרסה, תוספים, מצב חיבור ופרופיל. `outlook.exe /safe` מתאים ל-Outlook הקלאסי ולא לחדש. פרופיל בדיקה חדש עדיף על מחיקת פרופיל קיים; שמור מידע מקומי לפני פעולות שינוי. אם גם הדפדפן לא עובד, המשך ברמת השירות והזהות.",
      "resources": [
        {
          "title": "Microsoft Learn: Exchange monitoring and message trace",
          "url": "https://learn.microsoft.com/en-us/exchange/monitoring/monitoring",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Microsoft application sign-in troubleshooting",
          "url": "https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-sign-in-problem-first-party-microsoft",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-exchange-outlook-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Exchange Online ו-Outlook ברמת תמיכה. מטרת השיעור: בידוד תקלה בין תיבת דואר בענן לבין לקוח Outlook. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-exchange-outlook-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "סימולציה: הודעה נמצאת ב-Outlook בדפדפן אך לא בלקוח הקלאסי. כתוב סדר בדיקות שמתחיל בסנכרון ותצוגה ומתקדם לפרופיל בדיקה. אם יש תיבת Lab, שלח הודעת מבחן בלבד.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "הוכחת כיוון התקלה לפני מחיקת פרופיל או קבצים."
        }
      ],
      "assessments": [
        {
          "id": "m365-exchange-outlook-q1",
          "type": "open-ended",
          "question": "הודעה לא מופיעה ב-Outlook אך מופיעה בדפדפן. היכן תתמקד?",
          "answer": "בצד הלקוח, תצוגה, סנכרון או פרופיל, לאחר אימות שהשרת תקין להודעה זו."
        },
        {
          "id": "m365-exchange-outlook-q2",
          "type": "open-ended",
          "question": "מה אפשר ללמוד מ-Message Trace?",
          "answer": "מה קרה להודעה במהלך זרימת הדואר, למשל מסירה, עיכוב או כשל."
        }
      ],
      "images": []
    },
    {
      "id": "m365-shared-mailboxes",
      "titleHe": "Shared Mailboxes",
      "descriptionHe": "תיבות משותפות, הרשאות פתיחה ושליחה בשם תיבה.",
      "contentMarkdown": "## מהי תיבה משותפת\nתיבה כמו support@contoso.com מאפשרת למספר עובדים לקרוא ולשלוח דואר מהכתובת המשותפת באמצעות החשבונות האישיים שלהם. אין צורך לספק סיסמה משותפת לעובדים. בדרך כלל משתמש חייב בתיבת Exchange מורשית; לתיבה המשותפת עצמה עשויות להיות דרישות רישוי לפי גודל ותכונות, למשל ארכיון או שמירת מידע.\n\n| הרשאה | משמעות |\n|---|---|\n| Full Access | קריאה וניהול תוכן התיבה |\n| Send As | שליחה כאילו התיבה היא השולחת |\n| Send on Behalf | שליחה בשם התיבה, עם ציון השולח |\n\nFull Access לבדו אינו נותן Send As. ב-Exchange Admin Center בדוק את התיבה ו-Mailbox delegation. ניתן גם לנהל חברות והרשאות מתאימות מתוך Microsoft 365 Admin Center לפי התפקיד. פתיחה אוטומטית ב-Outlook תלויה בסוג השיוך ובתצורה; אם אין Auto-mapping, ניתן לבדוק פתיחה ידנית או דרך הדפדפן. ייתכן עיכוב בהפצת הרשאה.\n\n## תרחיש\nעובד רואה את התיבה אך מקבל שגיאה בשליחה ממנה. בדוק את כתובת From ואת הרשאות השליחה. אל תיתן הרשאת גישה מלאה לכל משתמש ואל תשתמש בחשבון התיבה כסיסמה משותפת.",
      "resources": [
        {
          "title": "Microsoft Learn: About shared mailboxes",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/admin/email/about-shared-mailboxes?hc_location=ufi",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Microsoft 365 admin center",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/admin/admin-overview/admin-center-overview?view=o365-worldwide",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-shared-mailboxes-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Shared Mailboxes. מטרת השיעור: תיבות משותפות, הרשאות פתיחה ושליחה בשם תיבה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-shared-mailboxes-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בסביבת ניסוי בלבד צור תיבה משותפת או תאר תהליך יצירה. הקצה Full Access למשתמש בדיקה, ו-Send As רק אם התפקיד דורש. בדוק פתיחה ושליחה כשתי בדיקות נפרדות.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "הוכחת ההבדל בין הרשאות קריאה ושליחה, ללא חשבון משותף."
        }
      ],
      "assessments": [
        {
          "id": "m365-shared-mailboxes-q1",
          "type": "open-ended",
          "question": "עובד פותח תיבה אך אינו שולח. מה בודקים?",
          "answer": "Send As או Send on Behalf בהתאם לדרישה, וגם כתובת From."
        },
        {
          "id": "m365-shared-mailboxes-q2",
          "type": "open-ended",
          "question": "האם Shared Mailbox תמיד חינמית?",
          "answer": "לא. קיימים תנאי נפח ותכונות; משתמשי התיבה צריכים רישיון מתאים."
        }
      ],
      "images": []
    },
    {
      "id": "m365-teams",
      "titleHe": "Microsoft Teams ברמת תמיכה",
      "descriptionHe": "חקירת תקלות Teams: חשבון, מדיניות, לקוח ואיכות שיחה.",
      "contentMarkdown": "## מבנה Teams\nTeam הוא סביבת שיתוף קבוצתית; Channel הוא מרחב בתוך צוות. הצ'אט, הפגישות, הקבצים והטלפוניה עשויים להיות תלויים בשירותים ובהרשאות שונים. קבצי ערוץ רגיל נשמרים בדרך כלל בספריית SharePoint של הצוות; קבצי צ'אט משותפים בדרך כלל באמצעות OneDrive. לערוצים פרטיים או משותפים יש מבנה גישה שונה.\n\n## שיטות אבחון\nאם המשתמש לא נכנס, בדוק Teams בדפדפן ובחשבון הארגוני הנכון, רישוי, Entra Sign-in ו-Service Health. אם הוא נכנס אבל אינו רואה ערוץ, בדוק חברות בצוות או בערוץ, לא התקנה מחדש. אם מיקרופון אינו עובד, בדוק הרשאות Windows, התקן ברירת מחדל והגדרות Teams. בצע שיחת מבחן כאשר זמינה.\n\nבאיכות שיחה, הפרד בין בעיית שמע מקומית לבין בעיית תעבורת מדיה. במרכז Teams, בעלי תפקיד מתאים יכולים לבדוק נתוני פגישה או Call Analytics: packet loss, jitter ו-round-trip time. השווה את התוצאות למשתמשים אחרים באותה רשת ובזמן דומה. נתונים הם אינדיקציה, לא אבחנה אוטומטית. בדוק גם Wi-Fi, VPN, התקן ודרייבר.",
      "resources": [
        {
          "title": "Microsoft Learn: Teams meeting and call troubleshooting",
          "url": "https://learn.microsoft.com/en-us/Microsoftteams/monitor-troubleshoot-teams-meetings-calls",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Call Analytics",
          "url": "https://learn.microsoft.com/en-us/microsoftteams/use-call-analytics-to-troubleshoot-poor-call-quality",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-teams-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Microsoft Teams ברמת תמיכה. מטרת השיעור: חקירת תקלות Teams: חשבון, מדיניות, לקוח ואיכות שיחה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-teams-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בדוק ב-Teams או בסימולציה התקני שמע, הרשאות מיקרופון והבדל בין דפדפן ללקוח. תרחיש מדומה: כמה עובדים באותו Wi-Fi מדווחים על קיטועים; כתוב בדיקות וממצאים שתרצה לאסוף.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "יכולת להבדיל בין תקלה בהרשאה, התקן, לקוח ורשת."
        }
      ],
      "assessments": [
        {
          "id": "m365-teams-q1",
          "type": "open-ended",
          "question": "עובד אינו רואה ערוץ פרטי אך רואה את הצוות. מה בודקים?",
          "answer": "חברות בערוץ הפרטי והרשאות מתאימות."
        },
        {
          "id": "m365-teams-q2",
          "type": "open-ended",
          "question": "איזה מדדים רלוונטיים לקיטועים בשיחה?",
          "answer": "Packet loss, jitter ו-RTT, יחד עם הקשר רשת והתקן."
        }
      ],
      "images": []
    },
    {
      "id": "m365-onedrive",
      "titleHe": "OneDrive: סנכרון, שחזור קבצים וגרסאות",
      "descriptionHe": "סנכרון קבצים, Files On-Demand, שחזור קבצים וגרסאות.",
      "contentMarkdown": "## איך הסנכרון עובד\nOneDrive לעבודה הוא שטח קבצים אישי ארגוני בענן. לקוח הסנכרון של Windows מחבר את התיקייה המקומית לשירות. Files On-Demand מאפשר לקובץ להיות Online-only (סמל ענן), זמין מקומית או מסומן לשמירה תמיד על המכשיר. קובץ שנראה ב-Explorer לא בהכרח שמור פיזית במלואו.\n\n## סדר טיפול\n1. בדוק האם הקובץ קיים ב-OneDrive בדפדפן ובחשבון הנכון.\n2. בדוק סמל סנכרון, הודעה בלקוח, שטח פנוי, קישוריות, חשבון ושמות קבצים לפי המגבלות.\n3. אם הבעיה מקומית בלבד, נסה Resume/Restart של הלקוח או פעולות תיקון מתועדות. לפני unlink או reset, שמור בנפרד קבצים מקומיים שטרם סונכרנו.\n4. אם הקובץ נמחק, בדוק Recycle Bin בענן. אם דרוסה גרסה, השתמש ב-Version history. זמינות ותקופות שימור תלויות בשירות ובמדיניות. Restore entire OneDrive, אם זמין, הוא פעולה רחבה הדורשת הבנת השפעה ואישור.\n\n## דוגמה\nעובד רואה אתמול קובץ תקין והיום גרסה פגומה. עדיף לשחזר גרסה יחידה במקום לגלגל את כל החשבון אחורה. סנכרון משכפל גם שינויים ומחיקות ולכן אינו גיבוי עצמאי.",
      "resources": [
        {
          "title": "Microsoft Support: Fix OneDrive sync problems",
          "url": "https://support.microsoft.com/en-gb/onedrive/fix-onedrive-sync-problems",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Support: Restore a previous version",
          "url": "https://support.microsoft.com/en-us/onedrive/restore-a-previous-version-of-a-file-stored-in-onedrive",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Support: Restore deleted files",
          "url": "https://support.microsoft.com/en-us/onedrive/restore-your-onedrive-files",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-onedrive-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את OneDrive: סנכרון, שחזור קבצים וגרסאות. מטרת השיעור: סנכרון קבצים, Files On-Demand, שחזור קבצים וגרסאות. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-onedrive-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בתיקיית ניסוי בלבד צור קובץ טקסט, ערוך אותו ובדוק Version history. לאחר גיבוי מחק את קובץ הבדיקה ושחזר מסל המחזור בענן. ללא OneDrive, שרטט את סדר הפעולות לפי התרחיש.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "שחזור קובץ יחיד וגרסה קודמת בלי לפגוע בקבצים אחרים."
        }
      ],
      "assessments": [
        {
          "id": "m365-onedrive-q1",
          "type": "open-ended",
          "question": "למה לא לנתק מיד חשבון OneDrive עם כשל סנכרון?",
          "answer": "כי ייתכנו קבצים מקומיים שעדיין לא עלו לענן; יש לשמור אותם תחילה."
        },
        {
          "id": "m365-onedrive-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין Version history ל-Recycle Bin?",
          "answer": "הראשון משחזר גרסה קודמת; השני משחזר פריט שנמחק."
        }
      ],
      "images": []
    },
    {
      "id": "m365-sharepoint",
      "titleHe": "SharePoint, שיתופים והרשאות",
      "descriptionHe": "אתרים, ספריות מסמכים, שיתופים והרשאות ברמת תמיכה.",
      "contentMarkdown": "## מודל שיתוף\nSharePoint Online מספק אתרי צוות, ספריות מסמכים ורשימות. לעומת OneDrive שממוקד בקבצי משתמש, אתר צוות משמש בדרך כלל לנכסים משותפים. בסביבה המחוברת ל-Microsoft 365 group, חברות בקבוצה קובעת בדרך כלל גישה לאתר; יש גם Owners, Members ו-Visitors לפי מבנה האתר. פריטי ספרייה יכולים לרשת הרשאות או לקבל הרשאות ייחודיות.\n\n| קישור | מה המשמעות |\n|---|---|\n| Specific people | רק אנשים שנקבעו, לאחר אימות בהתאם להגדרות |\n| People in organization | משתמשים בארגון לפי תנאי השיתוף |\n| Anyone | מי שמחזיק בקישור, אם הארגון והאתר מאפשרים |\n| Existing access | קישור שאינו מוסיף הרשאה חדשה |\n\nלכל קישור יכולות להיות מגבלות צפייה/עריכה, תפוגה והגבלות הורדה לפי ההגדרות. מדיניות tenant, אתר ומדיניות שיתוף חיצוני קובעות אילו אפשרויות זמינות.\n\n## טיפול ב-Access Denied\nבדוק URL וחשבון, חברות באתר/קבוצה, Manage access על הפריט, inheritance, סוג קישור והגבלות אורח. אם זה קובץ בערוץ Teams פרטי, בדוק את האתר והחברות של אותו ערוץ. אל תשבור ירושת הרשאות או תפתח שיתוף לכל אדם כפתרון מהיר. בקש אישור מבעל האתר והענק הרשאה מינימלית.",
      "resources": [
        {
          "title": "Microsoft Learn: SharePoint sharing and permissions",
          "url": "https://learn.microsoft.com/sharepoint/modern-experience-sharing-permissions",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: External sharing",
          "url": "https://learn.microsoft.com/en-us/sharepoint/external-sharing-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-sharepoint-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את SharePoint, שיתופים והרשאות. מטרת השיעור: אתרים, ספריות מסמכים, שיתופים והרשאות ברמת תמיכה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-sharepoint-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "באתר ניסוי או בסימולציה תן למשתמש A הרשאת קריאה לקובץ בלבד, ולא לכל האתר. השווה קישור Specific people לקישור Existing access. אל תשתף מסמך אמיתי עם אורח.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "בחירת הרשאה מצומצמת ומיפוי מקור הגישה של המשתמש."
        }
      ],
      "assessments": [
        {
          "id": "m365-sharepoint-q1",
          "type": "open-ended",
          "question": "האם שליחת קישור Existing access מעניקה הרשאה חדשה?",
          "answer": "לא, הוא מיועד למי שכבר מורשה."
        },
        {
          "id": "m365-sharepoint-q2",
          "type": "open-ended",
          "question": "למה עובד בצוות יכול להיכשל בגישה לקובץ מסוים?",
          "answer": "ייתכנו הרשאות ייחודיות, אתר ערוץ נפרד, קישור שגוי או הגבלה אחרת."
        }
      ],
      "images": []
    },
    {
      "id": "m365-app-signin",
      "titleHe": "אבחון התחברות ליישומי Microsoft 365 תוך יישום Entra ID",
      "descriptionHe": "יישום הידע מ-Entra ID באבחון התחברות ליישומי 365.",
      "contentMarkdown": "## שיטת בידוד בארבע בדיקות\nהשתמש במטריצה: אותו משתמש בדפדפן וביישום, אותו משתמש במחשב אחר מורשה, משתמש בדיקה במחשב הבעייתי אם נוהל מאפשר, והשוואה לעובדים אחרים. תעד איזה שילוב מצליח. בדיקת דפדפן פרטי יכולה לסייע בבידוד cookies או session, אך אינו בהכרח שקול ללקוח שולחני או למכשיר מזוהה.\n\n| ממצא | כיוון חקירה |\n|---|---|\n| הדפדפן והלקוח נכשלו | זהות, רישוי, CA או שירות |\n| רק Outlook נכשל | פרופיל, גרסה, token cache, מדיניות לקוח |\n| רק תחנה אחת נכשלת | מצב Join, זמן, רשת, WAM/SSO או ניהול |\n| מספר משתמשים ושירותים נפגעו | Service Health או תשתית משותפת |\n\nWAM (Web Account Manager) משמש חלק מיישומי Windows לניהול אימות. בעיה בו אינה מצדיקה מחיקת מטמון או Registry ללא תיעוד המתאים לגרסה. בדוק חשבון ארגוני מול אישי, הפעלה מחדש, מצב רישוי וגרסת Office, ואירוע Entra בשעת התקלה. שלילת session או הסרת חשבון Windows הן פעולות שינוי ויש לבצע באישור ובזהירות.\n\nבסיום תעד קוד שגיאה, יישום, מכשיר, זמן, בדיקה שהצליחה וממצאי יומן. אל תשלח טוקנים.",
      "resources": [
        {
          "title": "Microsoft Learn: Problems signing in to Microsoft applications",
          "url": "https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-sign-in-problem-first-party-microsoft",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Sign-in diagnostics",
          "url": "https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-use-sign-in-diagnostics",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-app-signin-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את אבחון התחברות ליישומי Microsoft 365 תוך יישום Entra ID. מטרת השיעור: יישום הידע מ-Entra ID באבחון התחברות ליישומי 365. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-app-signin-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תרחיש: אותו משתמש נכנס ל-Excel בדפדפן אך היישום במחשב חוזר למסך Sign in. בנה מטריצת בדיקות וכתוב שלושה ממצאים אפשריים שיבדילו בין פרופיל, מצב תחנה ורישוי.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "תוכנית אבחון מבוקרת, בלי למחוק פרופיל או לבצע reset עיוור."
        }
      ],
      "assessments": [
        {
          "id": "m365-app-signin-q1",
          "type": "open-ended",
          "question": "האם כניסה בדפדפן מבטיחה שיישום שולחני יעבוד?",
          "answer": "לא. ייתכנו הבדלי לקוח, מצב מכשיר, מדיניות ורישוי."
        },
        {
          "id": "m365-app-signin-q2",
          "type": "open-ended",
          "question": "למה זמן וקוד שגיאה חשובים?",
          "answer": "מאפשרים איתור האירוע המתאים וחקירה של שלב הכשל."
        }
      ],
      "images": []
    },
    {
      "id": "m365-service-health",
      "titleHe": "Microsoft 365 Service Health",
      "descriptionHe": "זיהוי אירוע שירות בענן לפני חקירת עשרות תחנות.",
      "contentMarkdown": "## מה לבדוק\nב-Microsoft 365 Admin Center, Health > Service health, בעלי הרשאה מתאימה יכולים לראות אירועי שירות שעשויים להשפיע על הארגון. פתח את השירות המדובר, קרא Impact, תיאור התקלה, זמן התחלה, סטטוס ועדכונים. Incident מתאר לרוב שיבוש שירות; Advisory מספק מידע על בעיה או השפעה מוגבלת לפי הפרסום. אין להסיק מהכותרת לבדה שכל משתמש מושפע.\n\nMessage center שונה: מיועד להודעות ושינויים מתוכננים במוצר, לא רק לאירועים פעילים. אם לא ניתן להיכנס לפורטל, אפשר לבדוק ערוץ סטטוס ציבורי רשמי, אך ייתכן שלא יראה אירוע ספציפי ל-tenant.\n\n## תרחיש עבודה\nשמונה עובדים ממחלקות שונות לא מצליחים לשלוח דואר. בדוק אם יש אירוע Exchange Online המתאים בזמן ובתסמין, השווה משתמש שאינו מושפע ובדוק האם Outlook בדפדפן עובד. אם יש התאמה, צרף מזהה אירוע לכרטיס המרכזי, עדכן את המשתמשים בהתאם לנוהל והצע מעקף מאושר אם קיים. אם אין אירוע רשום, זה לא מוכיח שאין תקלה בענן; המשך בידוד ובמידת הצורך דווח לספק. לאחר הודעת פתרון, אמת עם משתמשים לפני סגירת הקריאה.",
      "resources": [
        {
          "title": "Microsoft Learn: View service health",
          "url": "https://learn.microsoft.com/en-us/microsoft-365/enterprise/view-service-health?trk=public_post_comment-text",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Health dashboard",
          "url": "https://learn.microsoft.com/microsoft-365/admin/manage/health-dashboard-overview?view=o365-worldwide",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "m365-service-health-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Microsoft 365 Service Health. מטרת השיעור: זיהוי אירוע שירות בענן לפני חקירת עשרות תחנות. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "m365-service-health-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "צור כרטיס אירוע מדומה: Exchange Online, 8 משתמשים, התחלה 09:10, אירוע רשמי עם Impact תואם. כתוב הודעת סטטוס קצרה ותנאי סגירה. אם יש tenant ניסוי, עיין ב-Service Health.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "תיעוד היקף, אירוע, מעקף, אימות פתרון, בלי תיקון מיותר בכל תחנה."
        }
      ],
      "assessments": [
        {
          "id": "m365-service-health-q1",
          "type": "open-ended",
          "question": "אם אין אירוע ב-Service Health, האם שירות Microsoft בוודאות תקין?",
          "answer": "לא. ייתכן שהאירוע טרם זוהה או אינו מוצג; ממשיכים אבחון."
        },
        {
          "id": "m365-service-health-q2",
          "type": "open-ended",
          "question": "מתי סוגרים קריאה אחרי הודעת פתרון?",
          "answer": "לאחר אימות שהתסמין נפתר אצל המשתמשים הרלוונטיים."
        }
      ],
      "images": []
    },
    {
      "id": "intune-mdm",
      "titleHe": "Mobile Device Management ו-Endpoint Management",
      "descriptionHe": "הבנת Intune כמערכת ניהול תחנות בענן וההבדל בין MDM ל-MAM.",
      "contentMarkdown": "## מה Intune עושה\nIntune מנהל תחנות ומכשירים דרך מדיניות ושירות ענן, בלי צורך שהטכנאי יגיע לכל מחשב. Entra ID מזהה משתמשים ומכשירים; Intune מנהל תצורה, יישומים, מלאי, עדכונים ומצב תאימות. נדרשת זכאות רישוי מתאימה, ויכולות מסוימות דורשות תוספת רישוי.\n\n| מושג | משמעות |\n|---|---|\n| MDM | ניהול המכשיר באמצעות enrollment ומדיניות מערכת |\n| MAM | ניהול והגנת מידע ביישומים נתמכים; בחלק מהתרחישים ללא MDM |\n| Enrollment | רישום המכשיר לשירות הניהול |\n| Compliance | הערכת המכשיר מול דרישות הארגון |\n| Assignment | קביעת קבוצות היעד של מדיניות/אפליקציה |\n\nתחשוב על Intune ככלי ניהול בדומה ל-GPO ולמערכת הפצת תוכנות, אבל לא זהה: המדיניות מגיעה משירות ענן, נבדקת לפי פלטפורמה ושיוך, ומיושמת עם check-in. מחשב שאינו מקוון לא מקבל כל פקודה מייד. Intune אינו כלי שליטה מרחוק אינטראקטיבי כברירת מחדל; Remote Help הוא יכולת נפרדת בתנאים מתאימים.\n\n## פורטל\nב-intune.microsoft.com עיין ב-Devices, Apps, Endpoint security ו-Troubleshooting + support. בחר תחנה ובדוק בעלות, primary user, last check-in, OS ו-compliance. אל תבלבל בין פריט Entra לבין רשומת Intune.",
      "resources": [
        {
          "title": "Microsoft Learn: Intune getting started",
          "url": "https://learn.microsoft.com/en-us/intune/intune-service/fundamentals/get-started-with-intune",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Windows device management guide",
          "url": "https://learn.microsoft.com/en-us/intune/fundamentals/platform-guide-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-mdm-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Mobile Device Management ו-Endpoint Management. מטרת השיעור: הבנת Intune כמערכת ניהול תחנות בענן וההבדל בין MDM ל-MAM. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-mdm-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "שרטט תהליך שבו Entra נותן זהות, Intune מחיל מדיניות, התחנה מדווחת תאימות ו-CA מקבל החלטת גישה. ב-tenant ניסוי פתח Devices ללא שינויים.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "הפרדה ברורה בין Identity, Management ו-Access."
        }
      ],
      "assessments": [
        {
          "id": "intune-mdm-q1",
          "type": "open-ended",
          "question": "האם תחנת Entra Joined תמיד מנוהלת ב-Intune?",
          "answer": "לא. Enrollment והקצאת רישוי/ניהול נפרדים."
        },
        {
          "id": "intune-mdm-q2",
          "type": "open-ended",
          "question": "האם Intune הוא תוכנת Remote Desktop?",
          "answer": "לא. ניהול מרחוק באמצעות מדיניות ופקודות אינו זהה לשליטה במסך."
        }
      ],
      "images": []
    },
    {
      "id": "intune-enrollment",
      "titleHe": "Device Enrollment ו-Company Portal",
      "descriptionHe": "הצטרפות לשירות ניהול, Company Portal ובדיקת הצלחה.",
      "contentMarkdown": "## לפני הצטרפות\nבדוק בעלות (ארגוני או BYOD), מערכת הפעלה וגרסה נתמכת, רישיון, MDM authority, תחום משתמשים ל-auto enrollment אם נדרש, הגבלות פלטפורמה ומספר מכשירים. ודא שחשבון המשתמש שייך ל-tenant הנכון ויש קישוריות לשירותי Microsoft. על תחנת Windows קיימות דרכי הצטרפות שונות; Entra Join עם automatic enrollment הוא נתיב ארגוני נפוץ, ו-Company Portal עשוי לשמש בהצטרפות נתמכת או להתקנת אפליקציות.\n\nCompany Portal הוא ממשק למשתמש: אפליקציות מאושרות, מצב תחנה והנחיות תיקון. התקנת Company Portal לבדה אינה הוכחה שהתחנה מנוהלת. בדוק ב-Intune את ה-Device ID, primary user, ownership, last check-in וסטטוס compliance. בתחנה בדוק Access work or school ו-Info/Sync כשהאפשרות קיימת. ב-Entra בדוק את מצב ה-Join.\n\n## תרחיש\nעובד מתחבר ל-Windows עם חשבון ארגוני אך לא רואה אפליקציה נדרשת. תחילה ודא שהמכשיר מופיע ב-Intune ושויך לקבוצה. אם אין רשומה, חקור enrollment; אם יש רשומה, בדוק App assignment. לא מבצעים Disconnect/Join מחדש לפני הבנת הבעיה והגנה על פרופיל ונתונים.",
      "resources": [
        {
          "title": "Microsoft Learn: Device enrollment guide",
          "url": "https://learn.microsoft.com/intune/intune-service/fundamentals/deployment-guide-enrollment",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Windows device management",
          "url": "https://learn.microsoft.com/en-us/intune/fundamentals/platform-guide-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-enrollment-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Device Enrollment ו-Company Portal. מטרת השיעור: הצטרפות לשירות ניהול, Company Portal ובדיקת הצלחה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-enrollment-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "ב-tenant ניסוי מורשה וב-VM ייעודי, תכנן enrollment של Windows ובדוק רשומה ב-Intune ו-Entra ו-Company Portal. אם אין tenant, כתוב checklist עם צילומי התיעוד הרשמי במקום ביצוע. אין לצרף מחשב אישי פעיל.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "רשימת הוכחות שהתחנה נרשמה, מזוהה ומתקשרת עם שירות הניהול."
        }
      ],
      "assessments": [
        {
          "id": "intune-enrollment-q1",
          "type": "open-ended",
          "question": "מה תבדוק אם Company Portal מותקן אך התחנה לא מופיעה?",
          "answer": "זכאות, MDM scope, הגבלות enrollment, זהות tenant ויומני MDM."
        },
        {
          "id": "intune-enrollment-q2",
          "type": "open-ended",
          "question": "האם הצלחת Join מוכיחה אפליקציה משויכת?",
          "answer": "לא. יש לבדוק enrollment ו-App assignment בנפרד."
        }
      ],
      "images": []
    },
    {
      "id": "intune-policies",
      "titleHe": "Configuration Profiles ו-Compliance Policies",
      "descriptionHe": "ההבדל בין מדיניות שמגדירה מצב לבין מדיניות שמעריכה מצב.",
      "contentMarkdown": "## Configuration לעומת Compliance\nConfiguration Profile מגדיר תצורת תחנה, למשל הגדרות Wi-Fi, VPN או מערכת. Settings Catalog מרכז הגדרות לפי פלטפורמה. Compliance Policy בודקת האם התחנה עומדת בדרישות כגון גרסה מינימלית, הצפנה או מצב אבטחה. היא יכולה להפעיל פעולות בהתאם למצב; CA משתמש במידע כדי להחליט על גישה. אין להניח שכל דרישת תאימות מתקנת אוטומטית את התחנה.\n\n| תרחיש | כלי |\n|---|---|\n| קביעת הגדרת מערכת | Configuration / Endpoint security policy מתאימה |\n| בדיקה שהגרסה עומדת בדרישה | Compliance |\n| חסימת גישה משירות ענן במקרה של Noncompliance | Conditional Access |\n\n## Assignment וסטטוס\nמדיניות משויכת לקבוצות משתמשים או מכשירים, ולעיתים מסוננת לפי מאפייני מכשיר. בדוק Included/Excluded, סוג קבוצה, פלטפורמה, מצב התכונה, last check-in וסטטוס לכל הגדרה. Pending אינו בהכרח Failure. Conflict מעיד על הגדרות מתנגשות שצריך לזהות, לא להוסיף מדיניות נוספת באופן עיוור. חלק מההגדרות עשויות להישאר לאחר הסרת שיוך; בדוק התנהגות לפני שינוי.\n\nעבוד עם קבוצת ניסוי לפני הרחבה. אם תחנה Noncompliant, קרא את הסיבה הספציפית, תקן בהתאם לנוהל וסנכרן. אין להחליש את דרישת האבטחה כדי לשנות צבע לירוק.",
      "resources": [
        {
          "title": "Microsoft Learn: Compliance policies overview",
          "url": "https://learn.microsoft.com/en-us/intune/intune-service/protect/device-compliance-get-started",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Configuration profiles",
          "url": "https://learn.microsoft.com/en-us/intune/fundamentals/deploy-configuration-step-4",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-policies-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Configuration Profiles ו-Compliance Policies. מטרת השיעור: ההבדל בין מדיניות שמגדירה מצב לבין מדיניות שמעריכה מצב. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-policies-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תכנן שתי מדיניות לקבוצת Lab: הגדרה שאינה הרסנית ודרישת תאימות לגרסה. תאר כיצד תבדוק סטטוס ו-Conflict, בלי להפעיל CA על ארגון אמיתי.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "הבחנה בין החלת תצורה, הערכת תאימות והחלטת גישה."
        }
      ],
      "assessments": [
        {
          "id": "intune-policies-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין Configuration ו-Compliance?",
          "answer": "הראשונה מגדירה; השנייה מעריכה מצב מול דרישה."
        },
        {
          "id": "intune-policies-q2",
          "type": "open-ended",
          "question": "מדוע תחנה יכולה להיות Configured אבל Noncompliant?",
          "answer": "ייתכן שדרישה אחרת לא התקיימה או שטרם התעדכן מצב ההערכה."
        }
      ],
      "images": []
    },
    {
      "id": "intune-apps",
      "titleHe": "הפצת תוכנות: חבילות, שיוך, זיהוי הצלחה, לוגים וניסיון חוזר",
      "descriptionHe": "הפצת Win32 apps: אריזה, שיוך, זיהוי ולוגים.",
      "contentMarkdown": "## מחזור חיי אפליקציה\nאפליקציית Win32 נארזת בדרך כלל ל-intunewin בעזרת Microsoft Win32 Content Prep Tool. במרכז Intune מגדירים פרטי אפליקציה, פקודות install/uninstall, Requirements (מערכת, ארכיטקטורה ותנאים), Detection rules (כיצד יודעים שהותקנה), return codes, Dependencies לפי הצורך ושיוך.\n\n| שיוך | תוצאה רצויה |\n|---|---|\n| Required | התקנה אוטומטית למכשיר/משתמש יעד נתמך |\n| Available | משתמש מורשה יכול לבחור התקנה, למשל ב-Company Portal |\n| Uninstall | הסרה בהתאם לשיוך ולסוג האפליקציה |\n\nהתקנה יכולה לפעול בהקשר System או User לפי הצורך. Detection rule שגוי עלול לדווח כשל למרות שקובץ הותקן, או לדווח הצלחה בלי הגרסה הנכונה. MSI product code, קובץ, Registry או סקריפט זיהוי הם אפשרויות, בהתאם לסוג החבילה.\n\n## אבחון\nבדוק שהתחנה משויכת והאפליקציה Applicable. בדוק device install status, return code, detection, והאם Intune Management Extension פעילה. לוגים נפוצים תחת `C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs`, כולל IntuneManagementExtension.log ו-AppWorkload.log לפי הגרסה. בדוק install command בסביבת ניסוי באותו הקשר. לאחר תיקון, עקוב אחר check-in וניסיון חוזר; אל תפיץ קובץ לא מאומת לכל התחנות.",
      "resources": [
        {
          "title": "Microsoft Learn: Win32 app management",
          "url": "https://learn.microsoft.com/intune/app-management/deployment/win32",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Intune Management Extension",
          "url": "https://learn.microsoft.com/en-us/intune/device-management/tools/management-extension-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-apps-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את הפצת תוכנות: חבילות, שיוך, זיהוי הצלחה, לוגים וניסיון חוזר. מטרת השיעור: הפצת Win32 apps: אריזה, שיוך, זיהוי ולוגים. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-apps-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "ב-VM ניסוי בחר אפליקציה מאושרת קטנה, תכנן install/uninstall ו-detection לפי קובץ או גרסה. אם יש tenant מתאים, ארוז והפץ לקבוצת Lab בלבד. אחרת כתוב מפרט פריסה ונתח דוגמה של detection mismatch.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "מפרט הפצה שמבדיל בין התקנה שהושלמה לבין זיהוי התקנה, כולל מסלול תיקון."
        }
      ],
      "assessments": [
        {
          "id": "intune-apps-q1",
          "type": "open-ended",
          "question": "אפליקציה קיימת אך Intune מציג כשל. מה בודקים?",
          "answer": "Detection rule, return code, גרסה והקשר ההתקנה לצד לוגי IME."
        },
        {
          "id": "intune-apps-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין Required ל-Available?",
          "answer": "Required נועד להתקנה אוטומטית; Available מאפשר בחירה עצמית למשתמש מורשה."
        }
      ],
      "images": []
    },
    {
      "id": "intune-updates",
      "titleHe": "Windows Update Rings ויישום פיילוט",
      "descriptionHe": "יישום פיילוט באמצעות Update Rings וניהול גרסאות Windows.",
      "contentMarkdown": "## סוגי מדיניות עדכונים\nUpdate Rings מגדירים התנהגות Windows Update: דחיות, מועדי התקנה והפעלה מחדש, deadlines וחוויית משתמש לפי ההגדרות הזמינות. Feature Updates policy מאפשרת לשלוט בגרסת היעד של Windows במצבים נתמכים. Quality Updates עוסקים בעדכוני איכות ואבטחה; מדיניות expedited עשויה לשמש להאצה לפי דרישה. אין לערבב הגדרות סותרות ב-GPO, Settings Catalog או מספר טבעות.\n\n| קבוצת דוגמה | תפקיד |\n|---|---|\n| Lab | בדיקת התאמה ראשונית |\n| Pilot | קבוצת משתמשים מייצגת |\n| Production | פריסה רחבה לאחר בדיקות |\n\nההיגיון של rollout מדורג כבר מוכר לך מפיתוח תוכנה. ב-Intune השיוך הוא לקבוצות תחנות, והתקדמות נקבעת לפי דיווחים, זמינות תחנות ומצב עדכון. אין לקבוע דחייה ארוכה רק כדי להימנע מקריאות שירות; חשוב לשקול אבטחה ואת לוח הזמנים הארגוני.\n\n## אבחון\nבדוק ring assignment, exclusions, OS version, Windows Update history, last check-in, reboot pending, שטח פנוי וקודי שגיאה. בדוק האם Feature Update policy, GPO או מדיניות נוספת קובעות דרישה אחרת. מחיקת טבעת אינה מבטיחה שהגדרות קודמות יתבטלו. במקרה בעייתי ניתן לשקול pause, שינוי פריסה או rollback נתמך לפי נוהל, לא באופן גורף.",
      "resources": [
        {
          "title": "Microsoft Learn: Update rings",
          "url": "https://learn.microsoft.com/en-us/intune/device-updates/windows/update-rings",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Windows update settings",
          "url": "https://learn.microsoft.com/en-us/intune/device-updates/windows/ref-update-ring-settings",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Troubleshoot update rings",
          "url": "https://learn.microsoft.com/troubleshoot/mem/intune/device-protection/troubleshoot-update-rings",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-updates-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Windows Update Rings ויישום פיילוט. מטרת השיעור: יישום פיילוט באמצעות Update Rings וניהול גרסאות Windows. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-updates-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תכנן שלוש קבוצות פריסה מדומות עם תנאי מעבר על סמך תוצאות, לא רק זמן. כתוב בדיקות במקרה של תחנה שנשארה מאחור. ב-tenant ניסוי צור ring רק לקבוצת Lab אם מורשה.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "תכנון מבוקר הכולל זיהוי עדכון חסר, בדיקת conflicts והחלטת המשך פריסה."
        }
      ],
      "assessments": [
        {
          "id": "intune-updates-q1",
          "type": "open-ended",
          "question": "האם Update Ring תמיד קובע גרסת יעד מדויקת?",
          "answer": "לא. Feature Updates policy מיועדת לניהול גרסת יעד במכשירים נתמכים."
        },
        {
          "id": "intune-updates-q2",
          "type": "open-ended",
          "question": "מה תבדוק כשמחשב לא מקבל עדכון שהוקצה?",
          "answer": "שיוך, דיווחים, הגדרות סותרות, קישוריות, שטח פנוי ושגיאת Windows Update."
        }
      ],
      "images": []
    },
    {
      "id": "intune-remote-actions",
      "titleHe": "ניהול מרחוק: Sync, Restart, Retire ו-Wipe",
      "descriptionHe": "בחירה בטוחה בין פעולות ניהול מרחוק ופעולות מחיקה.",
      "contentMarkdown": "## משמעות הפעולות\n| פעולה | שימוש |\n|---|---|\n| Sync | בקשת check-in של המכשיר להחלת מדיניות |\n| Restart | אתחול, עלול להפריע לעבודה |\n| Retire | הסרת ניהול/נתונים ארגוניים נתמכים, לא factory reset |\n| Wipe | איפוס ומחיקת נתונים לפי הפלטפורמה והאפשרויות |\n| Delete | הסרת רשומת ניהול; אין להניח שזו הוכחה למחיקת מידע מהמכשיר |\n\nהפעולות הזמינות תלויות ב-OS, סוג ניהול, הרשאה ומצב המכשיר. Wipe ו-Retire הן פעולות בעלות השלכות: במחשב מוצפן יש להבין גם את ההשפעה על גישה ומפתחות לפי הנחיות Microsoft. מחשב שאינו מחובר לאינטרנט עשוי לא לבצע פקודה עד שיתחבר, ולא תמיד ניתן לוודא שבוצעה.\n\n## נוהל בטוח\nלפני פעולה בדוק Device ID, serial, primary user, ownership, last check-in ויעד הבקשה. התחבר בתפקיד מתאים, קבל אישור, תעד פקודה והשלכות ובדוק סטטוס הפעולה. במקרה של מחשב אבוד, פעל לפי נוהל אבטחה; Wipe אינו תחליף לשלילת גישה. Sync הוא בדיקה פחות מסוכנת, אבל אינו מבטיח שמדיניות תוחל מייד.",
      "resources": [
        {
          "title": "Microsoft Learn: Remote device actions",
          "url": "https://learn.microsoft.com/en-us/intune/intune-service/remote-actions/device-management",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Retire action",
          "url": "https://learn.microsoft.com/intune/device-management/actions/retire",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-remote-actions-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את ניהול מרחוק: Sync, Restart, Retire ו-Wipe. מטרת השיעור: בחירה בטוחה בין פעולות ניהול מרחוק ופעולות מחיקה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-remote-actions-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תרחיש שולחני: אפליקציה לא הותקנה, מחשב תקוע, BYOD שעוזב, ולפטופ אבוד. בחר פעולה לכל אחד והסבר תנאי אישור. ב-VM ניסוי בלבד אפשר לבצע Sync. אין לבצע Wipe או Retire על מכשיר אמיתי.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "בחירה מנומקת בפעולה מתאימה לפי סיכון, בעלות ואימות זהות המכשיר."
        }
      ],
      "assessments": [
        {
          "id": "intune-remote-actions-q1",
          "type": "open-ended",
          "question": "האם Wipe על מחשב offline מבטיח שהמידע נמחק?",
          "answer": "לא, הפקודה עשויה להמתין וצריך לוודא סטטוס; יש לנהל את הסיכון בנפרד."
        },
        {
          "id": "intune-remote-actions-q2",
          "type": "open-ended",
          "question": "מה ההבדל בין Retire ל-Wipe?",
          "answer": "Retire מסיר ניהול ומידע ארגוני נתמך; Wipe הוא איפוס/מחיקה רחב יותר לפי התצורה."
        }
      ],
      "images": []
    },
    {
      "id": "intune-troubleshooting",
      "titleHe": "אבחון תקלות Enrollment ומדיניות שאינה מוחלת",
      "descriptionHe": "חקירה שיטתית של Enrollment, Check-in ו-Policy failures.",
      "contentMarkdown": "## סדר הבדיקה\n1. ודא שהמשתמש והתחנה ב-tenant הנכון, עם רישיון מתאים וגרסת OS נתמכת.\n2. בדוק MDM scope, enrollment restrictions, מכסה, בעלות וקישוריות כולל proxy או זמן מערכת.\n3. השווה `dsregcmd /status` ורשומת Entra ל-Device ID של Intune.\n4. אם enrolled, בדוק last check-in, primary user, שיוך לקבוצות והחרגות.\n5. בדוק סטטוס המדיניות לכל הגדרה: Error, Conflict, Not applicable או Pending. ב-Intune Troubleshooting + support אפשר לחקור לפי משתמש.\n\nב-Windows פתח Event Viewer > Applications and Services Logs > Microsoft > Windows > DeviceManagement-Enterprise-Diagnostics-Provider > Admin. תעד קוד שגיאה, זמן ופעולה. ב-Access work or school ניתן לייצא דוח MDM לפי האפשרויות הזמינות. לאפליקציות Win32 בדוק גם לוגים של IME מהשיעור הקודם. סנכרון יזום יכול לעזור לבדוק את ההתקדמות, אך לא לפתור שגיאת הרשאה או מדיניות סותרת.\n\n## תרחיש\nמדיניות חלה על 30 מתוך 31 מחשבים. בדוק מה שונה במכשיר היחיד: שיוך, OS, check-in וסטטוס ספציפי. אם הבעיה נרחבת, בדוק שינוי מדיניות, שירות או קבוצת יעד. אל תבצע unenroll או re-enroll ללא נוהל שמגן על נתונים וגישה.",
      "resources": [
        {
          "title": "Microsoft Learn: Troubleshoot enrollment",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/mem/intune/troubleshoot-device-enrollment-in-intune",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Troubleshoot configuration profiles",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/mem/intune/device-configuration/troubleshoot-policies-in-microsoft-intune",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Diagnose MDM enrollment failures",
          "url": "https://learn.microsoft.com/en-us/windows/client-management/mdm-diagnose-enrollment",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-troubleshooting-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את אבחון תקלות Enrollment ומדיניות שאינה מוחלת. מטרת השיעור: חקירה שיטתית של Enrollment, Check-in ו-Policy failures. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-troubleshooting-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "סימולציה: תחנה נרשמה ל-Entra אך אינה מופיעה ב-Intune; לאחר מכן תרחיש תחנה מופיעה אך מדיניות Not applicable. צור שתי תוכניות בדיקה נפרדות. ב-VM נהל קריאה בלבד ליומני MDM.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "יכולת לזהות את שלב הכשל ולצרף ראיות לפני תיקון או הסלמה."
        }
      ],
      "assessments": [
        {
          "id": "intune-troubleshooting-q1",
          "type": "open-ended",
          "question": "מה ההבדל בין Not applicable ל-Conflict?",
          "answer": "הראשון מצביע על חוסר התאמה להגדרה; השני על התנגשות מדיניות. יש לבדוק את הפרטים בפועל."
        },
        {
          "id": "intune-troubleshooting-q2",
          "type": "open-ended",
          "question": "למה Sync אינו פתרון לכל בעיה?",
          "answer": "כי הוא מבקש עדכון; אינו משנה זכאות, שיוך, התאמה או מדיניות סותרת."
        }
      ],
      "images": []
    },
    {
      "id": "autopilot-provisioning",
      "titleHe": "הכנת מחשב לעובד, Cloud Provisioning ו-Autopilot Profiles",
      "descriptionHe": "הכנת מחשב ארגוני חדש באמצעות Windows Autopilot.",
      "contentMarkdown": "## מה קורה למחשב חדש\nAutopilot משתמש בדרך כלל בהתקנת Windows הקיימת ומגדיר אותה בהתאם לדרישות הארגון, במקום שהטכנאי ישכפל image לכל מחשב. ב-Windows Autopilot הקלאסי מזהה המכשיר נרשם לשירות (למשל ע\"י ספק חומרה או באמצעות hardware hash). פרופיל פריסה משויך לתחנה דרך הקבוצה המתאימה. בעת OOBE (המסכים הראשונים של Windows) התחנה מתחברת לאינטרנט ומקבלת את חוויית ההצטרפות הארגונית.\n\nזרימה טיפוסית: רישום Autopilot → שיוך deployment profile → OOBE → אימות משתמש / Entra Join → enrollment ב-Intune → מדיניות ואפליקציות → שולחן עבודה. הפרופיל יכול לקבוע סוג פריסה והגדרות OOBE, אך אינו מחליף את מדיניות Intune. User-driven הוא מצב שבו המשתמש מבצע כניסה; קיימים גם מצבים נוספים בתנאים שונים.\n\nMicrosoft מציעה גם Windows Autopilot device preparation, תהליך שונה עם מודל פריסה ודיווח משלו, שלא דורש בהכרח רישום hardware hash מראש. אין לערבב את הוראות שני המסלולים. למד את הקלאסי תחילה והשתמש בהשוואה הרשמית כדי לבחור בסביבה האמיתית.\n\n## לפני מסירה\nבדוק רישום, שיוך פרופיל, רישוי, OS נתמך, אינטרנט, קבוצות ואפליקציות. תעד תוצאה עם משתמש בדיקה. אין לרשום מכשיר אישי או של לקוח ל-tenant אחר.",
      "resources": [
        {
          "title": "Microsoft Learn: Autopilot overview",
          "url": "https://learn.microsoft.com/en-us/autopilot/windows-autopilot/",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Autopilot registration",
          "url": "https://learn.microsoft.com/en-us/autopilot/registration-overview",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Compare device preparation and Autopilot",
          "url": "https://learn.microsoft.com/en-us/autopilot/device-preparation/compare",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [
        {
          "title": "Windows Autopilot | How It Works & How to Set It Up (Microsoft Mechanics)",
          "url": "https://www.youtube.com/watch?v=zqwkaWTzsRo",
          "descriptionHe": "סרטון רשמי משנת 2022 על Autopilot הקלאסי; שמות ותפריטים עשויים להשתנות. אותר לפי תיאור, ללא צפייה מלאה."
        }
      ],
      "prompts": [
        {
          "id": "autopilot-provisioning-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את הכנת מחשב לעובד, Cloud Provisioning ו-Autopilot Profiles. מטרת השיעור: הכנת מחשב ארגוני חדש באמצעות Windows Autopilot. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "autopilot-provisioning-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "שרטט מסלול מחשב חדש שמגיע מהספק לעובד מרוחק. סמן מי רושם, מי משייך פרופיל, מתי המשתמש מזדהה ומתי Intune מתקין אפליקציות. ניתן לבצע user-driven במעבדת Windows ו-tenant מתאים בלבד.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "יכולת להסביר את הפריסה והבדיקות לפני מסירה, כולל ההבדל בין שני מוצרי Autopilot."
        }
      ],
      "assessments": [
        {
          "id": "autopilot-provisioning-q1",
          "type": "open-ended",
          "question": "האם Autopilot הוא כלי imaging קלאסי?",
          "answer": "לא. הוא מתזמר הכנת התקנת Windows בהתאם לסביבה הארגונית."
        },
        {
          "id": "autopilot-provisioning-q2",
          "type": "open-ended",
          "question": "מי מנהל את היישומים והמדיניות לאחר ההצטרפות?",
          "answer": "Intune, בעוד Entra מטפל בזהות ו-Autopilot בתהליך ההכנה."
        }
      ],
      "images": []
    },
    {
      "id": "autopilot-esp",
      "titleHe": "Enrollment Status Page והקשר בין Entra ID, Intune ו-Autopilot",
      "descriptionHe": "הבנת Enrollment Status Page ובידוד שלב הכשל בפריסה.",
      "contentMarkdown": "## ESP בפריסת Autopilot הקלאסית\nEnrollment Status Page (ESP) מציג התקדמות הגדרת המכשיר במהלך הצטרפות. לפי התצורה, הוא יכול לחסום מעבר לשולחן העבודה עד שהגדרות ויישומים מוגדרים הושלמו. שלבים אופייניים הם Device preparation, Device setup ו-Account setup. היישומים הנדרשים בשלב זה מוגדרים בהתאם לפרופיל ESP ולשיוכים.\n\n| רכיב | אחריות |\n|---|---|\n| Entra ID | אימות המשתמש וזהות המכשיר |\n| Autopilot | ניתוב והגדרות פריסה במהלך OOBE |\n| Intune | Enrollment, מדיניות, אפליקציות ודיווח |\n| ESP | תצוגת מעקב והמתנה לפריטים נדרשים |\n\n## תקוע על Installing apps\nצלם את השלב, קוד השגיאה ושעת האירוע. בדוק אם התחנה מופיעה ב-Entra וב-Intune ומה סטטוס האפליקציות. אם אפליקציה חוסמת, בדוק assignment, dependencies, install command, detection ו-IME logs לפי השלב. אם אין enrollment, בדוק רישוי וקישוריות לפני התמקדות באפליקציה. בדוק timeout והאם הפרופיל מתאים; אל תדלג על ESP או תסיר אפליקציית אבטחה בלי אישור. Device preparation החדש משתמש בחוויית התקדמות שונה; השתמש בתיעוד שמתאים למסלול.",
      "resources": [
        {
          "title": "Microsoft Learn: Enrollment Status Page",
          "url": "https://learn.microsoft.com/en-us/mem/autopilot/enrollment-status",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Autopilot user-driven mode",
          "url": "https://learn.microsoft.com/en-us/autopilot/user-driven",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "autopilot-esp-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Enrollment Status Page והקשר בין Entra ID, Intune ו-Autopilot. מטרת השיעור: הבנת Enrollment Status Page ובידוד שלב הכשל בפריסה. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "autopilot-esp-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "סימולציה: Device preparation הצליח, Device setup נכשל על אפליקציה אחת. כתוב רשימת ראיות שתאסוף מהפורטל ומה-IME. אם יש מעבדת Autopilot, עיין בסטטוס פריסה של מכשיר בדיקה.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "זיהוי שלב הכשל והבחנה בין הצטרפות, enrollment והתקנת אפליקציה."
        }
      ],
      "assessments": [
        {
          "id": "autopilot-esp-q1",
          "type": "open-ended",
          "question": "מה ESP עושה?",
          "answer": "מציג התקדמות פריסה ויכול לעכב גישה לשולחן העבודה עד השלמת פריטים נדרשים."
        },
        {
          "id": "autopilot-esp-q2",
          "type": "open-ended",
          "question": "מה לבדוק כאשר אפליקציה נדרשת תקועה ב-ESP?",
          "answer": "שיוך, סטטוס, דרישות, תלויות, התקנה, detection ולוגי IME לפי השלב."
        }
      ],
      "images": []
    },
    {
      "id": "autopilot-reset",
      "titleHe": "Autopilot Reset והכנת מחשב לשימוש חוזר",
      "descriptionHe": "הכנת מכשיר לשימוש חוזר ובחירת מסלול איפוס מתאים.",
      "contentMarkdown": "## מטרת Autopilot Reset\nבעת העברה של מחשב ארגוני נתמך לעובד אחר, Autopilot Reset נועד להסיר נתוני משתמש, אפליקציות והגדרות אישיות תוך שמירה על זהות Entra Join ורישום Intune. הוא אינו שווה ל-Wipe ואינו שווה ל-Retire. נדרשים תנאים מתאימים, כולל Entra Join ולא Hybrid Join; יש לבדוק גם זמינות Windows Recovery Environment והדרישות המעודכנות. פעולות מקומיות ומרחוק שונות בפרטי ההרשאות והביצוע.\n\n| מצב | כיוון פעולה אפשרי |\n|---|---|\n| העברה פנימית של תחנה תואמת | Autopilot Reset לפי נוהל |\n| הסרת ניהול ממכשיר פרטי | Retire אם מתאים לסוג המכשיר |\n| הוצאה משימוש או דרישת מחיקה | Wipe או תהליך מחיקה מאושר בהתאם למדיניות |\n\n## לפני ואחרי\nאמת Device ID ו-serial, ודא העברת מידע/גיבוי ואישור, הגן על מידע נדרש משפטית ובדוק מצב ההצפנה. אל תשתמש ב-Reset רק לצורך אבחון תקלה קטנה. לאחר הפעולה אמת שהמחשב עדיין מזוהה ומנוהל, שהנתונים הישנים אינם זמינים, וששיוך משתמש ואפליקציות מתאים לעובד החדש. עדכן primary user או שיוכים לפי הנוהל והתנהגות המסלול. למחיקת נתונים לצורך הוצאה משימוש, בדוק מדיניות sanitization נפרדת; Reset אינו הוכחת מחיקה מוסמכת.",
      "resources": [
        {
          "title": "Microsoft Learn: Windows Autopilot Reset",
          "url": "https://learn.microsoft.com/en-us/mem/autopilot/windows-autopilot-reset",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Intune Autopilot Reset action",
          "url": "https://learn.microsoft.com/en-us/intune/device-management/actions/autopilot-reset",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "autopilot-reset-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את Autopilot Reset והכנת מחשב לשימוש חוזר. מטרת השיעור: הכנת מכשיר לשימוש חוזר ובחירת מסלול איפוס מתאים. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "autopilot-reset-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "תרחיש מדומה: מחשב Entra Joined ומנוהל עובר לעובד חדש. בנה checklist לפני ואחרי והסבר למה Hybrid Joined דורש מסלול אחר. אין לבצע איפוס על מחשב המכיל מידע אמיתי.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "נוהל מאושר שמגן על מידע ומאמת מצב התחנה לפני מסירתה."
        }
      ],
      "assessments": [
        {
          "id": "autopilot-reset-q1",
          "type": "open-ended",
          "question": "האם Autopilot Reset שומר על Entra Join ו-Intune enrollment?",
          "answer": "כן במכשירים ובמסלולים נתמכים, זו מטרת הפעולה."
        },
        {
          "id": "autopilot-reset-q2",
          "type": "open-ended",
          "question": "האם Autopilot Reset תומך ב-Hybrid Join?",
          "answer": "לא, לפי תיעוד Microsoft של Autopilot Reset."
        }
      ],
      "images": []
    },
    {
      "id": "intune-integrated-lab",
      "titleHe": "תרגול: משתמש בענן, צירוף מחשב, החלת מדיניות, התקנת תוכנות וטיפול ב-Noncompliance",
      "descriptionHe": "מעבדת סיכום: קליטת עובד, מדיניות, הפצה ואבחון Noncompliance.",
      "contentMarkdown": "## מטרת המעבדה\nלבצע תהליך תמיכה מקצה לקצה בחברה מדומה. הדרישות: tenant ניסוי מורשה עם רישיונות מתאימים, תפקידים מוגבלים, משתמשי בדיקה וקבוצת Lab, VM Windows נתמך עם snapshot. אם אין גישה ל-tenant, בצע tabletop: השתמש בתיעוד ובנתוני הדוגמה, כתוב תוצאות צפויות וממצאים; אל תסמן הצלחה מעשית שלא נבדקה. אין חובה לרכוש מנוי ואין להניח שחשבון Microsoft אישי מספיק.\n\n## שלבים\n1. צור משתמש ניסוי או שרטט אותו עם UPN וקבוצת Lab. שייך רישיון מתאים אם זמין ומאושר.\n2. תכנן Entra Join ו-Intune enrollment. אמת Device ID, last check-in ו-`dsregcmd /status`.\n3. שייך פרופיל תצורה פשוט לקבוצה בלבד, ובדוק סטטוס הגדרה בתחנה.\n4. שייך אפליקציה מאושרת, בדוק install status, וודא detection ותפקוד בפועל.\n5. צור תרחיש Noncompliance מבוקר, למשל דרישת גרסה שאינה מתקיימת במעבדה. זהה את הסיבה, תכנן תיקון (עדכון מתאים או תיקון דרישה שגויה באישור), בצע sync והערכה חוזרת. אין צורך להפעיל חסימת CA בפועל.\n6. בדוק כניסה ליישום 365 לפי הזכאות, תעד תוצאות והעבר לצוות הרלוונטי כשל שלא נפתר.\n\n## מסירה וסגירה\nרשום לכל שלב Expected, Observed, Pass/Fail, ראיה והצעד הבא. נקה משאבי ניסוי רק לאחר גיבוי וודאות שאינם משותפים. אם עבודה בוצעה על הנייר בלבד, ציין זאת במפורש. המדד הוא היכולת להסביר ולאבחן, לא שינון מסכים.",
      "resources": [
        {
          "title": "Microsoft Learn: Intune get started",
          "url": "https://learn.microsoft.com/en-us/intune/intune-service/fundamentals/get-started-with-intune",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Windows device deployment guide",
          "url": "https://learn.microsoft.com/en-us/intune/fundamentals/platform-guide-windows",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        },
        {
          "title": "Microsoft Learn: Troubleshoot profiles",
          "url": "https://learn.microsoft.com/en-us/troubleshoot/mem/intune/device-configuration/troubleshoot-policies-in-microsoft-intune",
          "type": "official-documentation",
          "descriptionHe": "תיעוד רשמי באנגלית. השתמש בו להעמקה ולאימות שלבי העבודה לפי גרסת הפורטל."
        }
      ],
      "videos": [],
      "prompts": [
        {
          "id": "intune-integrated-lab-ai",
          "titleHe": "לימוד ותרגול עם AI",
          "content": "אני איש IT ותיק עם ניסיון ב-AD מקומי, Windows ופיתוח, אך חדש בשירותי Microsoft בענן. למד אותי בעברית את תרגול: משתמש בענן, צירוף מחשב, החלת מדיניות, התקנת תוכנות וטיפול ב-Noncompliance. מטרת השיעור: מעבדת סיכום: קליטת עובד, מדיניות, הפצה ואבחון Noncompliance. הסבר את הרכיבים מהבסיס והשתמש בהשוואה למערכות שאני מכיר. תן לי תרחיש תמיכה אחד בכל פעם והמתן לתשובתי. אפשר להשתמש בתיעוד הרשמי, אל תדרוש שינון פקודות. אם יש צורך ב-tenant או רישוי, הסבר את הדרישות והצע סימולציה כתובה במקום שינוי בסביבת ייצור. אל תמציא נתונים, מסכים או קישורים. בדוק את ההבנה שלי לפי התשובה ולא לפי שמות כלים."
        }
      ],
      "exercises": [
        {
          "id": "intune-integrated-lab-lab",
          "titleHe": "תרגול מעשי או סימולציה",
          "instructions": "בצע את ששת השלבים המפורטים בשיעור, או סימולציה כתובה אם אין tenant. צור דוח תוצאות עם ראיות: זהות, מכשיר, מדיניות, אפליקציה, תאימות וגישה. הגבל כל פעולה לקבוצת Lab ול-VM ניסוי.",
          "requirements": "סביבת ניסוי מורשית בלבד; אם נדרש tenant ארגוני, רישוי ותפקידים מתאימים. אם אין גישה, בצע סימולציה כתובה. אין לשנות סביבת ייצור.",
          "expectedResult": "דוח שמראה בכל שלב הצלחה מאומתת או כשל עם גורם חשוד, ראיות והמשך טיפול. ציין מה נוסה בפועל ומה מדומה."
        }
      ],
      "assessments": [
        {
          "id": "intune-integrated-lab-q1",
          "type": "open-ended",
          "question": "תחנה Joined, enrolled ומותקנת בה האפליקציה אך CA חוסם גישה. מה הצעד הבא?",
          "answer": "בדוק Sign-in logs ומדיניות CA, מצב compliance והגדרה שלא התקיימה; תקן אותה לפי הנוהל."
        },
        {
          "id": "intune-integrated-lab-q2",
          "type": "open-ended",
          "question": "איך מוכיחים שהתקנת אפליקציה הצליחה?",
          "answer": "דיווח Intune, detection מתאים ובדיקת האפליקציה בפועל במכשיר."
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
const output=process.argv[3]||path.join(__dirname,'chapters5-7-only-import.json');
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
const targets=new Set(pack.lessons.map(l=>l.id));assert.equal(targets.size,28);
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
assert.equal(updated.length,70);assert.equal(changed+skipped.length,28);
const selected=result.chapters.filter(c=>[5,6,7].includes(c.order));
assert.equal(selected.length,3);
assert.equal(selected.flatMap(c=>c.subchapters.flatMap(s=>s.lessons)).length,28);
assert(selected.every(c=>c.subchapters.every(s=>s.lessons.every(l=>targets.has(l.id)))));
const partial={...result,chapters:selected};
const schemaPath=path.join(__dirname,'curriculum-schema.json');
if(fs.existsSync(schemaPath)){
 let Ajv;try{Ajv=require('ajv')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
 if(Ajv){const a=new Ajv({allErrors:true,strict:false,validateFormats:false});const v=a.compile(read(schemaPath));if(!v(partial))throw Error('Schema validation failed: '+JSON.stringify(v.errors));console.log('JSON schema validation passed.');}
 else console.log('Ajv unavailable; schema validation not run. Application import validation still required.');
}else console.log('Schema file not found; application import validation still required.');
fs.writeFileSync(output,JSON.stringify(partial,null,2)+'\n',{encoding:'utf8',flag:'wx'});
console.log(`Created: ${path.resolve(output)}`);console.log(`Updated: ${changed}; unchanged: ${70-changed}; skipped existing: ${skipped.length}`);console.log(`Only chapters 5–7 included: ${all(partial).filter(l=>l.content?.trim()).length}/28 populated lessons. All other chapters excluded from import.`);if(skipped.length)console.log('Skipped:',skipped.join(', '));
