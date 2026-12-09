# חיבור Vitrina ל-Firebase (פעם אחת)

1. נכנסים ל-https://console.firebase.google.com ← **Create a project** ← שם: `vitrina` (בלי Google Analytics).
2. **Build ← Authentication ← Get started ← Sign-in method ← Anonymous ← Enable ← Save**.
3. **Build ← Firestore Database ← Create database** ← מיקום `eur3` (או `me-west1`) ← **Start in production mode**.
4. **Firestore ← Rules**: מדביקים את כל התוכן של `firestore.rules` ← **Publish**.
5. **Project settings (גלגל השיניים) ← Your apps ← Web (</>)** ← שם `vitrina` ← **Register app** ← מעתיקים את `firebaseConfig` אל `src/config/firebase-config.js`.

## למה כל דבר
- **Anonymous** – אף אחד לא צריך חשבון. הטלפון מקבל זהות אוטומטית, והקוד שעל המסך הוא מה שנותן לו גישה.
- **מצב Production** – הכול חסום, ורק הכללים פותחים מה שצריך. מסך של חנות אחת לא נראה לאף אחד אחר.
- **המפתח ב-`firebase-config.js` אינו סוד** – הוא רק מזהה את הפרויקט.
- **עלות** – תוכנית Spark החינמית, בלי כרטיס אשראי. בלי Storage: קבצים מהטלפון נשמרים בחתיכות ב-Firestore, וסרטונים גדולים מוסיפים מהמחשב.
