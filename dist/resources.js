import {launchResources} from './launch-catalog.js';
import {extraResources} from './extra-resources.js';
import {starterResources,starterVideoMeta} from './starter-catalog.js';
import {sitePreviews} from './site-previews.js';
import {linkReview} from './link-review.js';
export const resources = {
  "nodered": {
    "name": "Node-RED",
    "title": "First flow tutorial",
    "url": "https://nodered.org/docs/tutorials/first-flow",
    "type": "Desktop / server",
    "cost": "Free open-source software",
    "caveat": "Requires local setup.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "nodered.org"
  },
  "n8n": {
    "name": "n8n",
    "title": "Quickstart",
    "url": "https://docs.n8n.io/build-your-first-workflow",
    "type": "Web / self-hosted",
    "cost": "Free guide; hosting may cost",
    "caveat": "Check licensing and deployment requirements.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.n8n.io"
  },
  "gha": {
    "name": "GitHub Actions",
    "title": "Workflow quickstart",
    "url": "https://docs.github.com/en/actions/get-started/quickstart",
    "type": "Web / code",
    "cost": "Free guide; usage limits apply",
    "caveat": "GitHub account and a test repository needed.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.github.com"
  },
  "elements": {
    "name": "Elements of AI",
    "title": "Introductory course",
    "url": "https://www.elementsofai.com/",
    "type": "Web course",
    "cost": "Free course content",
    "caveat": "Answers and exercises are for learning.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.elementsofai.com"
  },
  "hf": {
    "name": "Hugging Face Learn",
    "title": "LLM course",
    "url": "https://huggingface.co/learn/llm-course/chapter1/1",
    "type": "Web course",
    "cost": "Free course content",
    "caveat": "Python basics help; compute may cost.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "huggingface.co"
  },
  "ml": {
    "name": "Google ML Crash Course",
    "title": "Machine learning foundations",
    "url": "https://developers.google.com/machine-learning/crash-course",
    "type": "Web course",
    "cost": "Free course content",
    "caveat": "Some exercises require Python or a browser.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "developers.google.com"
  },
  "ytcreate": {
    "name": "YouTube Create",
    "title": "Mobile video editor guide",
    "url": "https://support.google.com/youtube/answer/13521392?hl=en",
    "type": "Mobile",
    "cost": "Free guide",
    "caveat": "App availability, device and account requirements vary.",
    "checked": "2026-12-30",
    "verification": "Official source located",
    "domain": "support.google.com"
  },
  "ytregions": {
    "name": "YouTube Create availability",
    "title": "Supported countries and devices",
    "url": "https://support.google.com/youtube/answer/13952912?hl=en",
    "type": "Mobile",
    "cost": "Free guide",
    "caveat": "Check your country and device before installing.",
    "checked": "2026-12-30",
    "verification": "Official source located",
    "domain": "support.google.com"
  },
  "kdenlive": {
    "name": "Kdenlive",
    "title": "Video editing quickstart",
    "url": "https://docs.kdenlive.org/en/getting_started/quickstart.html",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "Install for your OS.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.kdenlive.org"
  },
  "obs": {
    "name": "OBS Studio",
    "title": "Recording quickstart",
    "url": "https://obsproject.com/kb/quick-start-guide",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "Record only content you have rights to use.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "obsproject.com"
  },
  "audacity": {
    "name": "Audacity",
    "title": "Audio editing tutorial",
    "url": "https://support.audacityteam.org/basics/audacity-editing",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "Install for your OS.",
    "checked": "2026-12-30",
    "verification": "Official source located",
    "domain": "support.audacityteam.org"
  },
  "inkscape": {
    "name": "Inkscape",
    "title": "Vector design basics",
    "url": "https://inkscape.org/doc/tutorials/basic/tutorial-basic.html",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "Vector graphics, not photo editing.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "inkscape.org"
  },
  "photopea": {
    "name": "Photopea",
    "title": "Browser image editing lessons",
    "url": "https://www.photopea.com/learn/",
    "type": "Web",
    "cost": "Free entry; optional paid features",
    "caveat": "Review current service terms and file privacy.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.photopea.com"
  },
  "godot": {
    "name": "Godot",
    "title": "First 2D game",
    "url": "https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "Tutorial uses Godot 4 stable docs.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.godotengine.org"
  },
  "gdevelop": {
    "name": "GDevelop",
    "title": "Game tutorials",
    "url": "https://wiki.gdevelop.io/gdevelop5/tutorials/",
    "type": "Web / desktop",
    "cost": "Free entry; optional paid plans",
    "caveat": "Check export and cloud limits.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "wiki.gdevelop.io"
  },
  "roblox": {
    "name": "Roblox Creator Hub",
    "title": "Create a first experience",
    "url": "https://create.roblox.com/docs/tutorials/curriculums/core",
    "type": "Desktop",
    "cost": "Free guide; account required",
    "caveat": "Age, platform and publishing rules apply.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "create.roblox.com"
  },
  "blender": {
    "name": "Blender",
    "title": "3D modeling fundamentals",
    "url": "https://docs.blender.org/manual/en/latest/modeling/introduction.html",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "3D modeling has a learning curve.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.blender.org"
  },
  "who": {
    "name": "WHO",
    "title": "Physical activity",
    "url": "https://www.who.int/news-room/fact-sheets/detail/physical-activity",
    "type": "Health information",
    "cost": "Free public guidance",
    "caveat": "General information, not individual medical advice.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.who.int"
  },
  "nhs": {
    "name": "NHS",
    "title": "Physical activity for adults",
    "url": "https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/",
    "type": "Health information",
    "cost": "Free public guidance",
    "caveat": "UK adult guidance; adapt with a clinician if needed.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.nhs.uk"
  },
  "sleep": {
    "name": "CDC",
    "title": "About sleep",
    "url": "https://www.cdc.gov/sleep/about/index.html",
    "type": "Health information",
    "cost": "Free public guidance",
    "caveat": "Persistent sleep difficulty warrants clinical advice.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.cdc.gov"
  },
  "rbi": {
    "name": "Reserve Bank of India",
    "title": "Financial awareness: budgeting",
    "url": "https://rbi.org.in/commonman/images/FAME202426022024.pdf#page=7",
    "type": "India · financial education",
    "cost": "Free public guidance",
    "caveat": "India-specific financial literacy; not investment advice.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "rbi.org.in"
  },
  "cfpb": {
    "name": "CFPB",
    "title": "Money toolkit",
    "url": "https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/toolkit/",
    "type": "US · financial education",
    "cost": "Free public toolkit",
    "caveat": "US context; worksheets can be adapted elsewhere.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.consumerfinance.gov"
  },
  "sebi": {
    "name": "SEBI Investor",
    "title": "Investor education",
    "url": "https://investor.sebi.gov.in/",
    "type": "India · investor education",
    "cost": "Free public guidance",
    "caveat": "Education only; no specific product recommendation.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "investor.sebi.gov.in"
  },
  "investor": {
    "name": "Investor.gov",
    "title": "Introduction to investing",
    "url": "https://www.investor.gov/introduction-investing",
    "type": "US · investor education",
    "cost": "Free public guidance",
    "caveat": "US regulatory context; not personalized advice.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.investor.gov"
  },
  "mdn": {
    "name": "MDN Web Docs",
    "title": "Web development lessons",
    "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    "type": "Web course",
    "cost": "Free documentation",
    "caveat": "Use a browser and text editor.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "developer.mozilla.org"
  },
  "fcc": {
    "name": "freeCodeCamp",
    "title": "Interactive coding curriculum",
    "url": "https://www.freecodecamp.org/learn",
    "type": "Web course",
    "cost": "Free curriculum",
    "caveat": "Progress tracking may require account.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.freecodecamp.org"
  },
  "cs50": {
    "name": "Harvard CS50",
    "title": "Introduction to computer science",
    "url": "https://cs50.harvard.edu/x/",
    "type": "Web course",
    "cost": "Free course materials",
    "caveat": "Optional credential/certification may cost.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "cs50.harvard.edu"
  },
  "khan": {
    "name": "Khan Academy",
    "title": "Math courses",
    "url": "https://www.khanacademy.org/math",
    "type": "Web course",
    "cost": "Free educational materials",
    "caveat": "Choose the level you need.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.khanacademy.org"
  },
  "arduino": {
    "name": "Arduino Docs",
    "title": "LED Blink example",
    "url": "https://docs.arduino.cc/built-in-examples/basics/Blink",
    "type": "Electronics",
    "cost": "Free tutorial; hardware costs",
    "caveat": "Use low-voltage educational board; do not connect mains.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.arduino.cc"
  },
  "wokwi": {
    "name": "Wokwi",
    "title": "Get started with a simulator",
    "url": "https://docs.wokwi.com/",
    "type": "Web simulator",
    "cost": "Free entry; optional paid plans",
    "caveat": "Check current limits; use examples offline from external services.",
    "checked": "2026-12-30",
    "verification": "Official source located",
    "domain": "docs.wokwi.com"
  },
  "microbit": {
    "name": "micro:bit",
    "title": "Getting started",
    "url": "https://microbit.org/get-started/getting-started/introduction/",
    "type": "Electronics",
    "cost": "Free tutorial; optional hardware",
    "caveat": "Use built-in low-voltage examples.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "microbit.org"
  },
  "webots": {
    "name": "Webots",
    "title": "Robot simulation tutorials",
    "url": "https://cyberbotics.com/doc/guide/tutorials",
    "type": "Desktop simulator",
    "cost": "Free open-source simulator",
    "caveat": "Use a harmless small virtual robot.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "cyberbotics.com"
  },
  "effpass": {
    "name": "EFF",
    "title": "Create strong passwords",
    "url": "https://ssd.eff.org/module/creating-strong-passwords",
    "type": "Security guide",
    "cost": "Free public guidance",
    "caveat": "Never enter your actual passwords into this platform.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "ssd.eff.org"
  },
  "eff2fa": {
    "name": "EFF",
    "title": "Two-factor authentication",
    "url": "https://ssd.eff.org/module/how-enable-two-factor-authentication",
    "type": "Security guide",
    "cost": "Free public guidance",
    "caveat": "Save backup codes securely.",
    "checked": "2026-12-30",
    "verification": "Official source located",
    "domain": "ssd.eff.org"
  },
  "googlecheck": {
    "name": "Google Account",
    "title": "Security Checkup",
    "url": "https://myaccount.google.com/intro/security-checkup",
    "type": "Account security",
    "cost": "Free official account check",
    "caveat": "Sign in only on Google; never share codes.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "myaccount.google.com"
  },
  "whosocial": {
    "name": "WHO",
    "title": "Social connection",
    "url": "https://www.who.int/news-room/questions-and-answers/item/social-connection",
    "type": "Social wellbeing",
    "cost": "Free public guidance",
    "caveat": "General information and support.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.who.int"
  },
  "whosteps": {
    "name": "WHO",
    "title": "Ways to connect",
    "url": "https://www.who.int/news/item/30-06-2025-social-connection-linked-to-improved-heath-and-reduced-risk-of-early-death",
    "type": "Social wellbeing",
    "cost": "Free public guidance",
    "caveat": "Seek local professional support if needed.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.who.int"
  },
  "meetup": {
    "name": "Meetup",
    "title": "Find local groups",
    "url": "https://www.meetup.com/find/",
    "type": "Community listing",
    "cost": "Free browsing; event fees vary",
    "caveat": "Check organizer, location, and cost before attending.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "www.meetup.com"
  },
  "ftc": {
    "name": "FTC",
    "title": "Romance scam signs",
    "url": "https://consumer.ftc.gov/articles/what-know-about-romance-scams",
    "type": "Safety guide",
    "cost": "Free public guidance",
    "caveat": "US reporting information; use local reporting routes elsewhere.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "consumer.ftc.gov"
  },
  "rainn": {
    "name": "RAINN",
    "title": "Online dating safety",
    "url": "https://rainn.org/strategies-to-reduce-risk-increase-safety/tips-for-safer-dating-online-and-in-person",
    "type": "Safety guide",
    "cost": "Free public guidance",
    "caveat": "US support services; use local equivalents elsewhere.",
    "checked": "2026-12-30",
    "verification": "Official source located",
    "domain": "rainn.org"
  },
  "robloxclothes": {
    "name": "Roblox Creator Hub",
    "title": "Classic clothing",
    "url": "https://create.roblox.com/docs/avatar/classic-clothing",
    "type": "Avatar design",
    "cost": "Free guide; publishing rules apply",
    "caveat": "Platform fees/requirements can change; check before upload.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "create.roblox.com"
  },
  "krita": {
    "name": "Krita",
    "title": "Draw and paint",
    "url": "https://docs.krita.org/en/user_manual/getting_started.html",
    "type": "Desktop",
    "cost": "Free open-source software",
    "caveat": "Install for your OS.",
    "checked": "2026-12-30",
    "verification": "Link reachable",
    "domain": "docs.krita.org"
  }
};

Object.assign(resources,extraResources,launchResources,starterResources);

// Publisher-provided previews downloaded from official public thumbnail metadata.
if(resources.fashionstyle)resources.fashionstyle.previewLocal='previews/fashionstyle.jpg';
if(resources.fashionfilm)resources.fashionfilm.previewLocal='previews/fashionfilm.jpg';

for(const r of Object.values(resources)){const id=r.url.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})(?:&|$)/)?.[1];if(id&&starterVideoMeta[id])Object.assign(r,starterVideoMeta[id]);}

// Exact page screenshots are preferred. A public product or help page
// example is clearly labelled and never passed off as the link's exact page.
const canonicalUrl=u=>{try{const x=new URL(u);return x.origin+x.pathname.replace(/\/$/,'')}catch{return ''}};
const sourceGroup=u=>{try{const x=new URL(u),host=x.hostname.toLowerCase(),part=x.pathname.split('/')[1];return ['support.google.com','developers.google.com'].includes(host)?host+'/'+part:host}catch{return ''}};
const exactSite=new Map(),websiteExamples=new Map();
const keepExample=(key,visual)=>{if(key&&(!websiteExamples.has(key)||websiteExamples.get(key).type!=='Public page snapshot'&&visual.type==='Public page snapshot'))websiteExamples.set(key,visual)};
for(const [id,visual] of Object.entries(sitePreviews)){
 const r=resources[id];if(!r)continue;
 const related=visual.scope==='related'||(visual.scope!=='exact'&&visual.type==='Public page snapshot'&&canonicalUrl(visual.pageUrl)!==canonicalUrl(r.url)&&id!=='try-15');
 r.sitePreview={...visual,related};
 exactSite.set(canonicalUrl(r.url),{...visual,related});
 if(visual.type==='Public page snapshot')exactSite.set(canonicalUrl(visual.pageUrl),{...visual,related:false});
 keepExample(sourceGroup(r.url),visual);keepExample(sourceGroup(visual.pageUrl),visual);
}
for(const r of Object.values(resources)){
 if(r.videoId||r.previewLocal||r.sitePreview)continue;
 const exact=exactSite.get(canonicalUrl(r.url));if(exact){r.sitePreview=exact;continue}
 const related=websiteExamples.get(sourceGroup(r.url));
 if(related)r.sitePreview={...related,related:true};
}

for(const r of Object.values(resources)){const v=linkReview[r.url];if(v){r.checked=v.checked;r.verification=v.verification;}}
