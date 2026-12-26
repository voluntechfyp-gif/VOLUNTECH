const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const FRONTEND_DIR = path.resolve(__dirname, '../frontend');
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function makeFakeJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 86400 })).toString('base64url');
  return `${header}.${body}.sig`;
}

const STUDENT_TOKEN = makeFakeJwt({ id: 'stu-1', role: 'Student' });
const NGO_TOKEN = makeFakeJwt({ id: 'ngo-1', role: 'NGO' });

const STUDENT_ME = {
  success: true,
  data: {
    user: { _id: 'stu-1', name: 'Ashfaq Haider Khan', email: 'ashfaq.khan@ucp.edu.pk', role: 'Student', isActive: true, isSuspended: false },
    profile: {
      _id: 'sp-1',
      universityName: 'University of Central Punjab',
      registrationNumber: 'L1F21BSSE0014',
      department: 'Software Engineering',
      city: 'Lahore',
      skillTags: ['React.js', 'Node.js', 'Teaching', 'Leadership'],
      interests: ['Education', 'Environment', 'Tech for Good'],
      totalApprovedHours: 128,
      totalPendingHours: 8,
      eventsCompleted: 24,
      badges: [{ name: 'Bronze' }, { name: 'Silver' }],
    },
  },
};

const NGO_ME = {
  success: true,
  data: {
    user: { _id: 'ngo-1', name: 'Al-Khidmat Foundation', email: 'ngo@alkhidmat.org', role: 'NGO', isActive: true, isSuspended: false },
    profile: {
      _id: 'np-1',
      organizationName: 'Al-Khidmat Foundation',
      city: 'Lahore',
      verificationStatus: 'Approved',
      isVerified: true,
    },
  },
};

function startMockApiServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'http://127.0.0.1:3099');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        return res.end();
      }
      const auth = req.headers.authorization || '';
      if (req.url.startsWith('/api/v1/auth/me')) {
        if (auth.includes(NGO_TOKEN)) {
          return res.end(JSON.stringify(NGO_ME));
        }
        return res.end(JSON.stringify(STUDENT_ME));
      }
      // Return 503 for other endpoints so pages use their built-in rich demo fallback datasets
      res.statusCode = 503;
      res.end(JSON.stringify({ success: false, message: 'Demo mode' }));
    });
    server.listen(5000, '127.0.0.1', () => resolve(server));
  });
}

function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = async () => {
      try {
        const r = await fetch(url);
        if (r.ok || r.status < 500) return resolve();
      } catch {}
      if (Date.now() - start > timeoutMs) return reject(new Error(`Timeout waiting for ${url}`));
      setTimeout(check, 400);
    };
    check();
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function capturePage(cdp, { url, token, userObj, profileObj, width, height, isMobile, outFile, waitMs = 2200 }) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: isMobile ? 2 : 1.5,
    mobile: !!isMobile,
  });

  // First open origin to set localStorage cleanly
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:3099/login' });
  await new Promise((r) => setTimeout(r, 900));

  await cdp.send('Runtime.evaluate', {
    expression: `
      localStorage.setItem('accessToken', ${JSON.stringify(token)});
      localStorage.setItem('voluntech_user', ${JSON.stringify(JSON.stringify(userObj))});
      localStorage.setItem('voluntech_profile', ${JSON.stringify(JSON.stringify(profileObj))});
    `,
  });

  await cdp.send('Page.navigate', { url });
  await new Promise((r) => setTimeout(r, waitMs));

  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(outFile, Buffer.from(shot.data, 'base64'));
  console.log('Saved screenshot:', outFile);
}

async function main() {
  const apiServer = await startMockApiServer();
  console.log('Mock auth responder listening on 5000');

  const viteProc = spawn(
    process.platform === 'win32' ? 'cmd.exe' : 'npx',
    process.platform === 'win32'
      ? ['/c', 'node', './node_modules/vite/bin/vite.js', '--port', '3099', '--host', '127.0.0.1']
      : ['vite', '--port', '3099', '--host', '127.0.0.1'],
    {
      cwd: FRONTEND_DIR,
      stdio: 'pipe',
      env: { ...process.env, VITE_API_BASE_URL: 'http://127.0.0.1:5000/api/v1' },
    }
  );
  viteProc.stdout.on('data', (d) => process.stdout.write('[vite] ' + d));
  viteProc.stderr.on('data', (d) => process.stderr.write('[vite-err] ' + d));

  const userDataDir = path.join(SCREENSHOT_DIR, '_chrome_profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  let chromeProc;
  try {
    await waitForUrl('http://127.0.0.1:3099', 45000);
    console.log('Vite frontend ready on 3099');

    const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    chromeProc = spawn(chromeExe, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--remote-debugging-port=9223',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ]);

    await waitForUrl('http://127.0.0.1:9223/json/version');
    const targets = await (await fetch('http://127.0.0.1:9223/json/list')).json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    // 1. Web: Student AI Dashboard
    await capturePage(cdp, {
      url: 'http://127.0.0.1:3099/student/dashboard',
      token: STUDENT_TOKEN,
      userObj: STUDENT_ME.data.user,
      profileObj: STUDENT_ME.data.profile,
      width: 1360,
      height: 860,
      isMobile: false,
      outFile: path.join(SCREENSHOT_DIR, 'web-student-dashboard.png'),
      waitMs: 2500,
    });

    // 2. Web: NGO Dashboard
    await capturePage(cdp, {
      url: 'http://127.0.0.1:3099/ngo/dashboard',
      token: NGO_TOKEN,
      userObj: NGO_ME.data.user,
      profileObj: NGO_ME.data.profile,
      width: 1360,
      height: 860,
      isMobile: false,
      outFile: path.join(SCREENSHOT_DIR, 'web-ngo-dashboard.png'),
      waitMs: 2500,
    });

    // 3. Web: NGO QR Attendance (/ngo/attendance)
    await capturePage(cdp, {
      url: 'http://127.0.0.1:3099/ngo/attendance',
      token: NGO_TOKEN,
      userObj: NGO_ME.data.user,
      profileObj: NGO_ME.data.profile,
      width: 1360,
      height: 860,
      isMobile: false,
      outFile: path.join(SCREENSHOT_DIR, 'web-ngo-qr.png'),
      waitMs: 2500,
    });

    // 4. Mobile App: Student Dashboard (mobile viewport)
    await capturePage(cdp, {
      url: 'http://127.0.0.1:3099/student/dashboard',
      token: STUDENT_TOKEN,
      userObj: STUDENT_ME.data.user,
      profileObj: STUDENT_ME.data.profile,
      width: 390,
      height: 800,
      isMobile: true,
      outFile: path.join(SCREENSHOT_DIR, 'mobile-student-dashboard.png'),
      waitMs: 2500,
    });

    // 5. Mobile App: Student QR Scanner (/student/scan)
    await capturePage(cdp, {
      url: 'http://127.0.0.1:3099/student/scan',
      token: STUDENT_TOKEN,
      userObj: STUDENT_ME.data.user,
      profileObj: STUDENT_ME.data.profile,
      width: 390,
      height: 800,
      isMobile: true,
      outFile: path.join(SCREENSHOT_DIR, 'mobile-qr-scanner.png'),
      waitMs: 2500,
    });

    // 6. Mobile App: Student Opportunities (/student/opportunities)
    await capturePage(cdp, {
      url: 'http://127.0.0.1:3099/student/opportunities',
      token: STUDENT_TOKEN,
      userObj: STUDENT_ME.data.user,
      profileObj: STUDENT_ME.data.profile,
      width: 390,
      height: 800,
      isMobile: true,
      outFile: path.join(SCREENSHOT_DIR, 'mobile-opportunities.png'),
      waitMs: 2500,
    });

    cdp.close();
  } finally {
    if (chromeProc) chromeProc.kill();
    if (viteProc) {
      if (process.platform === 'win32') {
        try { require('child_process').execFileSync('taskkill', ['/pid', String(viteProc.pid), '/f', '/t']); } catch {}
      } else {
        viteProc.kill();
      }
    }
    apiServer.closeAllConnections?.();
    apiServer.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    process.exit(0);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
