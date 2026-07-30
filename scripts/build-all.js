/* =====================================================================
   Run the whole site build in the correct order.

   Order matters:
     1. build-zh-hant.js  converts the finished /zh/ top-level pages to
        /zh-hant/, so the Traditional shells (incl. jobs.html with its
        JOBS:START/END markers) exist before step 2 injects into them.
     2. build-jobs.js     injects the openings list into jobs.html for all
        four languages and regenerates every job detail page.
     3. build-blog.js     regenerates the insights listings, article pages
        and RSS feeds for all four languages.
     4. build-sitemap.js  rewrites sitemap.xml from whatever now exists on
        disk, so it can never fall behind the generated pages.

   Use this instead of calling the scripts individually — the /admin panel
   does too, so a content edit always refreshes Traditional Chinese as well.

   Run:  node scripts/build-all.js
   ===================================================================== */
'use strict';
const { execFileSync } = require('child_process');
const path = require('path');

const steps = ['build-zh-hant.js', 'build-jobs.js', 'build-blog.js', 'build-sitemap.js'];

for (const s of steps) {
  execFileSync(process.execPath, [path.join(__dirname, s)], { stdio: 'inherit' });
}
