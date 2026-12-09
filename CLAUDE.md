# Vitrina – הוראות לעבודה על הפרויקט

מסך פרסומות לחנות: מחשב ישן עם מסך (HDMI) מציג תמונות וסרטונים בלולאה, והכול נשלט מהטלפון דרך האינטרנט.

## כלל ראשון: הרבה קבצים קטנים
כל יכולת בקובץ משלה (בערך עד 150 שורות), בתיקייה לפי תפקיד. אף פעם לא קובץ אחד ארוך.

## שני חלקים, קוד אחד (Vite, בלי framework)
- `index.html` + `src/control/` – אפליקציית הטלפון (נארזת ל-APK עם Capacitor, ובאייפון דרך Safari "הוסף למסך הבית").
- `tv/index.html` + `src/player/` – המסך בחנות. נפתח בכתובת `luach-sport.github.io/vitrina/tv/` במסך מלא.
- משותף: `src/frames/` (20 המסגרות – `frames.js` רשימה, `render.js` בונה שקופית, `src/styles/frames.css` העיצוב ביחידות cq כדי שאותו עיצוב יתאים לתצוגה המקדימה בטלפון ולמסך הגדול), `src/i18n/` (כל מחרוזת = [עברית, אנגלית, ספרדית]), `src/core/` (עזרים, זמנים, שבת), `src/backend/`.

## הענן
- `src/backend/firebase.js` – Firebase בתוכנית Spark החינמית: Anonymous Auth + Firestore בלבד. בלי Storage ובלי Functions.
- `src/backend/local.js` – "ענן הדגמה" באותו דפדפן (localStorage) עם אותן פונקציות. נבחר אוטומטית כש-`src/config/firebase-config.js` ריק.
- הפרויקט: `my-internal-chat`, **משותף עם חיברתי** (לשונית "מרחוק", אוספים `chibarti_*`). כל האוספים של Vitrina מתחילים ב-`vitrina_`. `firestore.rules` כאן הוא הקובץ המלא של הפרויקט (שני החלקים), וזה מה שמודבק בקונסול. אם משנים את החלק של חיברתי, צריך לעדכן גם כאן וגם ב-`chibarti/firebase/firestore.rules`.
- נתונים: `vitrina_screens/{sid}` (settings, owners, playerUid, status, pairCode, cmd), `vitrina_screens/{sid}/items/{iid}`, `vitrina_screens/{sid}/chunks/{iid}_{n}` (קבצים מהטלפון בחתיכות של 900KB), `vitrina_codes/{code}` → `{ sid, exp }`.
- חיבור טלפון: המסך יוצר קוד 6 ספרות (15 דקות), הטלפון מוסיף את עצמו ל-owners רק עם הקוד הנכון (נבדק בכללים).
- קבצים שנוספו במחשב נשארים רק במחשב (IndexedDB); לענן עולה רק תמונה ממוזערת.
- **כל שינוי במבנה הנתונים: לעדכן יחד את `firestore.rules`, `tests/rules/`, שני ה-backends, ולפרסם את הכללים בקונסולה.**

## המסך בחנות
- מנגן מהקבצים השמורים במחשב גם בלי אינטרנט. `playlist.js` בוחר הבא (סדר/אקראי, מוצג, מתוזמן, מוכן), `stage.js` מציג עם מעבר.
- כיבוי בשבת וחג: `src/core/offtime.js` עם `@hebcal/core` (בלי אינטרנט), לפי העיר בהגדרות. לילה: טווח שעות.
- פקודות מהטלפון בשדה `cmd: { t, at }` (next / prev / pair / reload).
- מתעדכן לבד: בודק `version.json` כל שעה ומרענן כשיש בנייה חדשה.
- `public/vitrina-setup.cmd` – קובץ ל-Windows שמוסיף את המסך להפעלה האוטומטית (Chrome/Edge במצב אפליקציה, פרופיל נפרד).

## בדיקות
- `npm test` – לוגיקה (זמנים, שבת). `npm run test:rules` – כללי האבטחה מול האמולטור (רץ ב-GitHub Actions).
- `tests/e2e/*.mjs` – זרימה מלאה בדפדפן במצב הדגמה (מסך + טלפון), עם צילומי מסך. מריצים `npx vite build && npx vite preview --port 4173`.

## בנייה ופרסום
- כל push ל-main: בדיקות → אתר ל-gh-pages → APK חתום → Release.
- גרסה: `APP_VERSION` ב-`.github/workflows/build.yml`; "מה חדש" ב-`release-notes.txt`.
- חתימה: `signing/release.jks` (alias `vitrina`) נוצר אוטומטית בבנייה החתומה הראשונה מתוך ה-Secret `VITRINA_KEY_PASS`, שהמשתמש בחר בעצמו. הסיסמה לא עוברת דרך Claude ולא נשמרת בקוד.
- פניות: אותו Apps Script של שאר האפליקציות, `app: 'vitrina'`. קרדיט "Developed by Itzko" בהגדרות האפליקציה.
