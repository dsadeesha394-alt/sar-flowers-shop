# S.A.R Flowers Shop වෙබ් අඩවිය ඔබේම GitHub + Cloudflare වලට දාන විදිය

මේක ඔබ කලින් NEXORA ICT එකයි RANASARA එකයි දාපු විදියටමයි.
**සල්ලි යන්නේ නැහැ. කාඩ් එකක් ඕනේ නැහැ.**

එක පියවරක් ඉවර කරලා ඊළඟ එකට යන්න.
හිර වුණොත්, තිරයේ පේන දේ screenshot එකක් එවන්න. එතනින් එහාට යන්න එපා.

---

## කලින් දැනගන්න ඕනේ දේවල්

- මේ zip එක ඇතුළේ **මුරපදයක් (password එකක්) නැහැ, ඇණවුම් (orders) නැහැ,
  පාරිභෝගික විස්තර නැහැ.** Admin password එක අන්තිමට වෙබ් අඩවිය ඇතුළෙම
  ඔබ හදාගන්නවා.
- **R2 කියන එක අරින්න එපා.** ඒක කාඩ් එකක් ඉල්ලනවා. මේ වෙබ් අඩවියට R2 ඕනේ නැහැ.
  Admin එකෙන් දාන photo ටිකත් දත්ත ගබඩාවෙම (D1) තියෙනවා.
- GitHub repository එක **Private** තියාගන්න. වෙබ් අඩවිය හැමෝටම පේනවා,
  කේතය පේන්නේ නැහැ.
- බැනරයේ මල් 7 (ජර්බෙරා, රෝස, ක්‍රිසන්තමම්, ඩේසි, බේබිස් බ්‍රෙත්,
  සුපර් ඩේසි, ඇල්ස්ට්‍රොමේරියා), මල් කළඹ 5යි, quality වර්ග 4යි
  වෙබ් අඩවිය පළමු වතාවට ඇරියාම **ඉබේම හැදෙනවා**.
  **මිලයි තොගයයි හිස්.** ඒවා ඔබේ ඇත්ත අගයන් admin එකෙන් දාන්න ඕනේ.
- GitHub Desktop එකයි Node එකයි කලින් දාපු නිසා ඔබේ පරිගණකයේ
  දැනටමත් තියෙනවා.
- ⚠️ **වැදගත්ම දේ:** වෙබ් අඩවිය live වුණු ගමන්, link එක කාටවත් යවන්න කලින්,
  ඔබම ගිහින් **admin password එක දාන්න** (පියවර 11). මුලින්ම password එක
  දාන කෙනාට තමයි admin එක අයිති වෙන්නේ.

---

## පියවර 1 — Zip එක අරින්න

1. `sar-flowers-shop-hosting-package.zip` එක උඩ දෙපාරක් ඔබන්න.
2. `sar-flowers-shop` කියලා ෆෝල්ඩරයක් හැදෙනවා. ඒක ඇතුළේ
   `src`, `functions`, `server`, `migrations`, `index.html`,
   `package.json`, `wrangler.toml` වගේ දේවල් තියෙනවා.

## පියවර 2 — GitHub එකේ අලුත් Private repository එකක් හදන්න

1. github.com එකට ගිහින් ඔබේ ගිණුමට ඇතුළත් වෙන්න.
2. උඩ දකුණු පැත්තේ **+** ලකුණ ඔබලා **New repository** තෝරන්න.
3. **Repository name** එකට මෙහෙම ලියන්න: `sar-flowers-shop`
4. **Private** කියන එක තෝරන්න.
5. **Add a README file** වගේ කොටු කිසිවක් තෝරන්න එපා.
6. **Create repository** ඔබන්න.

## පියවර 3 — GitHub Desktop එකෙන් ඒක පරිගණකයට ගන්න

1. GitHub Desktop එක අරින්න.
2. **File → Clone repository** ඔබන්න.
3. ලැයිස්තුවෙන් `sar-flowers-shop` තෝරලා **Clone** ඔබන්න.
4. දැන් ඔබේ පරිගණකයේ `Documents/GitHub/sar-flowers-shop` කියලා
   හිස් ෆෝල්ඩරයක් තියෙනවා.

## පියවර 4 — ගොනු ටික ඒ ෆෝල්ඩරයට දාන්න

1. පියවර 1 එකේ හැදුණු `sar-flowers-shop` ෆෝල්ඩරය අරින්න.
2. **Command + Shift + .** (තිත) ඔබන්න. එතකොට `.gitignore` වගේ
   හැංගිලා තියෙන ගොනුත් පේනවා. ඒවත් ඕනේ.
3. **Command + A** ඔබලා ඔක්කොම තෝරලා, **Command + C** ඔබන්න.
4. `Documents/GitHub/sar-flowers-shop` ෆෝල්ඩරය ඇරලා **Command + V** ඔබන්න.
5. දැන් ඒ ෆෝල්ඩරය ඇතුළේ `src`, `functions`, `server`, `migrations`,
   `index.html` පේන්න ඕනේ.
   **ෆෝල්ඩරයක් ඇතුළේ තව ෆෝල්ඩරයක් විදියට තියෙන්න බැහැ.**

**තවම Commit කරන්න එපා.** කලින් දත්ත ගබඩාව හදනවා.

## පියවර 5 — Terminal එකේ අවශ්‍ය දේවල් දාගන්න

Terminal එක ඇරලා, මේ පේළි එකින් එක ලියලා Enter ඔබන්න.

```
cd ~/Documents/GitHub/sar-flowers-shop
```

```
npm install
```

මේකට විනාඩි කීපයක් යනවා. ඉවර වෙනකම් ඉන්න.

## පියවර 6 — Cloudflare දත්ත ගබඩාව (D1) හදන්න

```
npx wrangler login
```

බ්‍රවුසරය ඇරෙනවා. **Allow** ඔබන්න.

```
npx wrangler d1 create sar-flowers-shop
```

Terminal එකේ `database_id = "...."` කියලා දිග අංකයක් පේනවා.
ඒ අංකය පිටපත් කරගන්න (තෝරලා Command + C).

දැන් `Documents/GitHub/sar-flowers-shop` ෆෝල්ඩරයේ තියෙන
**`wrangler.toml`** ගොනුව TextEdit එකෙන් අරින්න.
ඒකේ මේ පේළිය තියෙනවා:

```
database_id = "REPLACE_WITH_YOUR_D1_DATABASE_ID"
```

`REPLACE_WITH_YOUR_D1_DATABASE_ID` කියන කොටස විතරක් මකලා,
ඒ තැනට ඔබ පිටපත් කරගත්ත අංකය දාන්න.
උද්ධෘත ලකුණු (`"`) දෙක එහෙමම තියෙන්න ඕනේ.
ගොනුව save කරලා වහන්න.

## පියවර 7 — දත්ත ගබඩාවේ වගු ටික හදන්න

Terminal එකේ:

```
npm run db:migrate:remote
```

ප්‍රශ්නයක් ඇහුවොත් `y` ලියලා Enter ඔබන්න.

ඊට පස්සේ හරිද කියලා බලන්න:

```
npm run db:counts:remote
```

**products 0, orders 0, invoices 0, admin_password_set 0** කියලා
පේන්න ඕනේ. ඒ කියන්නේ වගු ටික හැදිලා, තවම කිසිම දත්තයක් නැහැ.
මල් 7 වෙබ් අඩවිය පළමු වතාවට ඇරියාම හැදෙනවා (පියවර 11).

## පියවර 8 — GitHub එකට යවන්න

1. GitHub Desktop එකට යන්න. වම් පැත්තේ ගොනු ගොඩක් පේනවා.
2. ඒ අතර `node_modules` කියලා එකක් **පේන්න බැහැ**.
   පේනවා නම් නවතින්න, screenshot එකක් එවන්න.
3. පහළ **Summary** කොටුවට `S.A.R Flowers Shop website` කියලා ලියන්න.
4. **Commit to main** ඔබන්න.
5. උඩ තියෙන **Push origin** (නැත්නම් **Publish branch**) ඔබන්න.

## පියවර 9 — Cloudflare Pages එකට සම්බන්ධ කරන්න

1. dash.cloudflare.com එකට ගිහින් ඇතුළත් වෙන්න.
2. වම් පැත්තේ **Workers & Pages** ඔබන්න.
3. **Create** ඔබන්න. ඊට පස්සේ **Pages** කියන එක තෝරලා
   **Connect to Git** ඔබන්න.
   - ⚠️ අලුත් **Worker** විදියට යන්න එපා. **Pages** එකම තෝරන්න.
     "Continue to Pages" වගේ එකක් පේනවා නම් ඒක ඔබන්න.
4. GitHub ගිණුම තෝරලා, `sar-flowers-shop` repository එක තෝරලා
   **Begin setup** ඔබන්න.
   - `sar-flowers-shop` පේන්නේ නැත්නම්, **Configure GitHub** ඔබලා
     ඒ repository එකටත් අවසර දෙන්න.
5. මේ ටික මෙහෙමම තියන්න:
   - **Project name:** `sar-flowers-shop`
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
6. **Save and Deploy** ඔබන්න. විනාඩි කීපයක් යනවා.

ඔබේ වෙබ් අඩවියේ ලිපිනය: **sar-flowers-shop.pages.dev**
(ඒ නම කවුරුහරි අරන් තියෙනවා නම් Cloudflare එක වෙන නමක් දෙයි.
එතකොට ඒ නම තමයි ඔබේ ලිපිනය.)

## පියවර 10 — දත්ත ගබඩාව සම්බන්ධ වෙලාද බලන්න

1. Cloudflare එකේ `sar-flowers-shop` project එක අරින්න.
2. **Settings → Bindings** යන්න.
3. එතන **DB** කියලා D1 database binding එකක් තියෙනවා නම් හරි.
   (`wrangler.toml` එක නිසා ඒක ඉබේම එන්න පුළුවන්.)
4. නැත්නම් **Add → D1 database** ඔබලා:
   - **Variable name:** `DB`
   - **D1 database:** `sar-flowers-shop`
   කියලා දාලා save කරන්න.
   ඊට පස්සේ **Deployments** එකට ගිහින් අලුත්ම deployment එකේ
   **⋯ → Retry deployment** ඔබන්න. නැත්නම් සම්බන්ධය වැඩ කරන්නේ නැහැ.

## පියවර 11 — වෙබ් අඩවිය අරලා, වහාම admin password එක දාන්න

1. **sar-flowers-shop.pages.dev** එකට යන්න.
   මල් 7 පේන්න ඕනේ. (පළමු වතාවේ මල් ටික හැදෙන්න තත්පර කීපයක් යන්න පුළුවන්.
   පේන්නේ නැත්නම් පිටුව refresh කරන්න.)
2. ⚠️ **Link එක කාටවත් යවන්න කලින්** මේක කරන්න:
   වෙබ් අඩවියේ **පරිපාලක (Admin)** එකට යන්න.
3. "Admin password එකක් දාන්න" කියලා පේනවා. ඔබ කැමති password එකක්
   දාන්න. අකුරු/අංක 6ක්වත්, අමතක නොවෙන එකක්.
   **Password එක කාටවත් එවන්න එපා. මටත් එවන්න එපා.**
4. ඊට පස්සේ admin එකෙන්:
   - මල් 7ට **මිලයි තොගයයි** දාන්න (දැනට හිස්).
   - දුරකථන අංකයි WhatsApp අංකයයි හරිද බලන්න
     (දැනට 071 413 8877 / 072 350 1073, WhatsApp +94 71 946 2424).
   - ඕනේ නම් photo, දීමනා (promotions) දාන්න.
     Photo එකක් **5 MB ට අඩු** නම් හොඳයි.
5. දැන් link එක හැමෝටම යවන්න පුළුවන්. 🎉

---

## පස්සේ වෙබ් අඩවිය වෙනස් කරන්න ඕනේ වුණොත්

- මිල, තොගය, photo, දීමනා වගේ දේවල්: **admin එකෙන්ම** වෙනස් කරන්න.
  Code එක අල්ලන්න ඕනේ නැහැ.
- Design එක හරි code එක හරි වෙනස් කරන්න ඕනේ වුණොත්:
  අලුත් ගොනු ටික `Documents/GitHub/sar-flowers-shop` එකට දාලා,
  GitHub Desktop එකෙන් **Commit + Push** කරන්න.
  Cloudflare එක ඉබේම අලුත් version එක දානවා.
- ⚠️ `migrations` ෆෝල්ඩරයේ ගොනු මකන්නවත් වෙනස් කරන්නවත් එපා.
  දත්ත ගබඩාවේ තියෙන ඇණවුම්, බිල්, මිල ගණන් ඒවායේ තියෙන්නේ.

## Password එක අමතක වුණොත්

ඔබේම Cloudflare ගිණුමෙන් අලුත් එකක් දාන්න පුළුවන්:

1. dash.cloudflare.com → **Workers & Pages → D1** → `sar-flowers-shop`
2. **Console** එකට ගිහින් මේක ලියලා Run කරන්න:

```
DELETE FROM admin_lock; DELETE FROM admin_sessions;
```

3. වෙබ් අඩවියේ admin එකට ගිහින් අලුත් password එකක් දාන්න.
   (මේක කරන්න පුළුවන් ඔබේ Cloudflare ගිණුමට ඇතුළත් වෙන්න පුළුවන්
   කෙනාට විතරයි. ඒ ගිණුමේ password එකත් පරිස්සම් කරන්න.)

## මොකක්හරි හරි ගියේ නැත්නම්

- **මල් පේන්නේ නැහැ / පිටුව හිස්:** පියවර 10 එකේ DB binding එක
  තියෙනවද බලන්න. Binding එක දැම්මට පස්සේ Retry deployment කළාද බලන්න.
- **Build එක fail වෙනවා:** Cloudflare එකේ deployment එකේ log එකේ
  අන්තිම පේළි ටික screenshot එකක් එවන්න.
- **කාඩ් එකක් ඉල්ලනවා:** ඔබ R2 හරි වෙන paid දෙයක් හරි අරින්න ගිහින්.
  ඒක වහලා දාන්න. මේ වෙබ් අඩවියට කාඩ් එකක් ඕනේ නැහැ.
- වෙන ඕනෑම තැනක හිර වුණොත්, තිරයේ පේන දේ screenshot එකක් එවන්න.
