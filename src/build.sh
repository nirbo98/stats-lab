#!/bin/bash
cd "$(dirname "$0")"
OUT=../index.html
{
cat <<'H'
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>סטטיסטיקה מתקדמת: מעבדת לימוד</title>
<meta name="claude:search" content="מעבדת לימוד אינטראקטיבית לקורס שיטות מחקר מתקדמות בפסיכולוגיה: 12 שיעורים מהתפלגות דגימה ובייס ועד אינטראקציה, תיווך ורגרסיה לוגיסטית. מזיזים סליידרים בסימולציות חיות, פותרים תרגילים שנוצרים בלי סוף עם פתרון שלב אחר שלב, ועונים על חידונים, כרטיסיות ומבחן מדומה עם חזרות מרווחות. בסגנון מפה ימית בהירה עם צבעי ים, יבשה וורוד.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;600;700;800&family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet">
<style>
H
cat 09_style.css
echo '</style></head><body><noscript>הכלי דורש JavaScript.</noscript>'
echo '<script>{'
cat 01_engine.js 02_ui.js 03_labs_a.js 04_labs_b.js 05_gen.js 05b_life.js 05c_whatif.js 06_units_a.js 07_units_b.js 08_units_c.js 08b_labs_sim.js 08c_found.js 08d_labs_reg.js 10_app.js
echo '}</script></body></html>'
} > $OUT
node -e "const s=require('fs').readFileSync('$OUT','utf8');const m=s.match(/<script>([\s\S]*)<\/script>/);new Function(m[1]);console.log('syntax ok',s.length)"
