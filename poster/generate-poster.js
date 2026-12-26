const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const POSTER_DIR = __dirname;
const DATA_PATH = path.join(POSTER_DIR, 'poster-data.json');
const TEMPLATE_PATH = path.join(POSTER_DIR, 'voluntech-poster.template.html');
const OUT_HTML = path.join(POSTER_DIR, 'voluntech-poster.html');
const OUT_PDF = path.join(POSTER_DIR, 'VOLUNTECH_Standee_24x60.pdf');
const OUT_PNG = path.join(POSTER_DIR, 'VOLUNTECH_Standee_Preview.png');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildOfficialUcpLogoSvg() {
  // Faithful vector representation of the UCP emblem from SDS Phase II Page 1
  return `
    <svg viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <defs>
        <path id="ucpTopArc" d="M 32,112 A 78,78 0 1,1 188,112" />
        <path id="ucpBotArc" d="M 32,118 A 78,78 0 0,0 188,118" />
      </defs>
      <circle cx="110" cy="110" r="106" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
      <text font-family="Georgia, 'Times New Roman', serif" font-size="17" font-weight="bold" fill="#1E1B4B" letter-spacing="0.4">
        <textPath href="#ucpTopArc" startOffset="50%" text-anchor="middle">University of Central Punjab</textPath>
      </text>
      <text font-family="Georgia, 'Times New Roman', serif" font-size="16" font-weight="bold" fill="#1E1B4B" letter-spacing="0.5">
        <textPath href="#ucpBotArc" startOffset="50%" text-anchor="middle">Lahore, Pakistan 2002</textPath>
      </text>

      <!-- Red stylized vertical spires / tower inside -->
      <g stroke="#C8372D" stroke-width="4" stroke-linecap="round" fill="none">
        <line x1="110" y1="54" x2="110" y2="118"/>
        <line x1="100" y1="62" x2="100" y2="116"/>
        <line x1="120" y1="62" x2="120" y2="116"/>
        <line x1="90" y1="74" x2="90" y2="112"/>
        <line x1="130" y1="74" x2="130" y2="112"/>
      </g>

      <!-- Blue open book ribs -->
      <g stroke="#262262" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M68 92 L110 124 L152 92"/>
        <path d="M68 104 L110 134 L152 104"/>
        <path d="M68 116 L110 144 L152 116"/>
      </g>

      <!-- Red UCP curved banner -->
      <path d="M64 134 Q110 156 156 134 L152 152 Q110 172 68 152 Z" fill="#C8372D"/>
      <text x="110" y="154" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="900" fill="#FFFFFF" letter-spacing="5">UCP</text>
    </svg>
  `;
}

function fileToDataUrl(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.join(POSTER_DIR, filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing required image asset: ${abs}`);
  }
  const ext = path.extname(abs).toLowerCase().replace('.', '') || 'png';
  const b64 = fs.readFileSync(abs).toString('base64');
  return `data:image/${ext};base64,${b64}`;
}

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Neither Chrome nor Edge was found.');
}

async function main() {
  const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');

  let ucpLogoMarkup = buildOfficialUcpLogoSvg();
  if (data.ucpLogoPath) {
    ucpLogoMarkup = `<img src="${fileToDataUrl(data.ucpLogoPath)}" alt="UCP Logo" />`;
  }

  const membersHtml = (data.members || [])
    .map(
      (m) => `
      <div class="member-pill">
        <span class="member-name">${escapeHtml(m.name)}</span>
        <span class="member-reg">${escapeHtml(m.regNo)}</span>
      </div>`
    )
    .join('\n');

  const webStudentShot = fileToDataUrl('screenshots/web-student-dashboard.png');
  const webNgoShot = fileToDataUrl('screenshots/web-ngo-dashboard.png');
  const mobileAppShot = fileToDataUrl('screenshots/mobile-student-dashboard.png');
  const qrDataUrl = fileToDataUrl(data.qrImagePath || 'assets/voluntech-qr.png');
  const heroBgUrl = fileToDataUrl('assets/hero-volunteers.jpg');

  const html = template
    .replace('{{HERO_BG_URL}}', heroBgUrl)
    .replace('{{UCP_LOGO_MARKUP}}', ucpLogoMarkup)
    .replace('{{TERM_BADGE}}', escapeHtml(data.termBadge))
    .replace('{{PROJECT_TITLE}}', escapeHtml(data.projectTitle))
    .replace('{{PROJECT_SUBTITLE}}', escapeHtml(data.projectSubtitle))
    .replace('{{TAGLINE}}', escapeHtml(data.tagline))
    .replace(/{{GROUP_ID}}/g, escapeHtml(data.groupId))
    .replace('{{ADVISOR_NAME}}', escapeHtml(data.advisorName))
    .replace('{{MEMBERS_HTML}}', membersHtml)
    .replace('{{WEB_STUDENT_SHOT}}', webStudentShot)
    .replace('{{WEB_NGO_SHOT}}', webNgoShot)
    .replace('{{MOBILE_APP_SHOT}}', mobileAppShot)
    .replace('{{LIVE_URL_LABEL}}', escapeHtml(data.liveUrlLabel || 'voluntechai.vercel.app'))
    .replace('{{QR_DATA_URL}}', qrDataUrl);

  fs.writeFileSync(OUT_HTML, html, 'utf8');
  console.log('Generated HTML:', OUT_HTML);

  const browser = findBrowser();
  const fileUrl = 'file:///' + OUT_HTML.replace(/\\/g, '/');

  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${OUT_PDF}`,
      fileUrl,
    ],
    { stdio: 'inherit' }
  );
  console.log('Generated PDF:', OUT_PDF);

  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--window-size=2304,5760',
      '--force-device-scale-factor=0.5',
      `--screenshot=${OUT_PNG}`,
      fileUrl,
    ],
    { stdio: 'inherit' }
  );
  console.log('Generated PNG Preview:', OUT_PNG);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
