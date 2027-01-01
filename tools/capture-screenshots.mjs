import { firefox } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BASE_URL = 'http://127.0.0.1:8787';
const OUTPUT_DIR = path.join(process.cwd(), 'docs', 'screenshots');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function md5(filePath) {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('md5').update(buffer).digest('hex');
}

async function waitForImagesLoaded(page, timeout = 15000) {
  await page.waitForFunction(
    () => {
      const images = Array.from(document.querySelectorAll('img'));
      return images.every(img => img.complete && img.naturalWidth > 0);
    },
    { timeout }
  ).catch(() => {
    console.log('Some images may not have loaded fully, continuing...');
  });
}

async function scrollToShowContent(page) {
  await page.evaluate(() => window.scrollBy(0, 600));
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.scrollBy(0, 600));
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
}

async function selectProfile(page) {
  console.log('Selecting profile...');
  await page.evaluate(() => {
    localStorage.setItem('netflix:avatar:v1', 'avatar-1.png');
    sessionStorage.setItem('netflix:profile-selected:v1', '1');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await page.waitForFunction(
    () => !document.querySelector('.account-picker'),
    { timeout: 10000 }
  ).catch(() => console.log('Profile picker still visible, continuing...'));
}

async function captureProfilePicker(page) {
  console.log('Capturing profile picker...');
  await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.evaluate(() => {
    sessionStorage.removeItem('netflix:profile-selected:v1');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await waitForImagesLoaded(page);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'profile.png'), fullPage: false });
  console.log('Saved profile.png');
}

async function captureHome(page) {
  console.log('Capturing home page...');
  await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
  await waitForImagesLoaded(page);
  await scrollToShowContent(page);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'home.png'), fullPage: false });
  console.log('Saved home.png');
}

async function captureTitle(page) {
  console.log('Capturing title page...');
  await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
  await waitForImagesLoaded(page);
  await page.waitForTimeout(2000);

  const titleLink = await page.$('a[href^="/title/"]');
  if (!titleLink) {
    console.log('No title link found on home page');
    return;
  }

  await titleLink.click();
  await page.waitForURL('**/title/**', { timeout: 10000 });
  await waitForImagesLoaded(page);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'title.png'), fullPage: false });
  console.log('Saved title.png');
}

async function waitForPlayerUI(page) {
  console.log('Waiting for player UI...');
  // Wait for player overlay to appear
  await page.waitForSelector('.player-overlay', { timeout: 30000 });
  console.log('Player overlay appeared');
  
  // Wait for video element to be present
  await page.waitForSelector('.player-video', { timeout: 30000 });
  console.log('Video element present');
  
  // Wait for loading to complete (loading spinner to disappear or video to start playing)
  await page.waitForFunction(
    () => {
      const overlay = document.querySelector('.player-overlay');
      if (!overlay) return false;
      const loading = overlay.querySelector('.player-status');
      const video = overlay.querySelector('.player-video');
      // Consider ready if no loading spinner AND video has content or controls visible
      const controls = overlay.querySelector('.player-chrome--bottom');
      return (!loading || loading.offsetParent === null) && video && controls;
    },
    { timeout: 30000 }
  ).catch(() => console.log('Loading state check timed out, continuing...'));
  
  // Move mouse to reveal controls (they auto-hide after 3.4s)
  await page.mouse.move(960, 540);
  await page.waitForTimeout(500);
  
  // Wait a bit more for any buffering to settle
  await page.waitForTimeout(3000);
  
  // Verify the screenshot won't be blank by checking pixel variance
  const isBlank = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const video = document.querySelector('.player-video');
    if (!video) return true;
    canvas.width = video.videoWidth || 1920;
    canvas.height = video.videoHeight || 1080;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    // Check variance - if all pixels are nearly the same, it's blank
    let sum = 0, sumSq = 0, count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2];
      const lum = 0.299*r + 0.587*g + 0.114*b;
      sum += lum;
      sumSq += lum*lum;
      count++;
    }
    const mean = sum / count;
    const variance = sumSq / count - mean*mean;
    return variance < 100; // Very low variance = blank/uniform
  });
  
  if (isBlank) {
    console.log('Warning: Video appears blank, but capturing player chrome anyway');
  } else {
    console.log('Video has content (variance > 100)');
  }
}

async function capturePlayer(page) {
  console.log('Capturing player...');
  const knownTitleKey = '914';
  await page.goto(BASE_URL + '/title/' + knownTitleKey, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForImagesLoaded(page);
  await page.waitForTimeout(3000);
  
  // Click play button
  const playButton = await page.$('button:has-text("Play"), button:has-text("Resume"), button.button--primary:has(svg.lucide-play), button[aria-label*="Play" i], button[aria-label*="Resume" i]');
  if (!playButton) {
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const html = await btn.evaluate(el => el.innerHTML);
      if (html.includes('Play') || html.includes('lucide-play') || html.includes('stroke="currentColor"')) {
        await btn.click();
        await waitForPlayerUI(page);
        await page.screenshot({ path: path.join(OUTPUT_DIR, 'player.png'), fullPage: false });
        console.log('Saved player.png');
        return;
      }
    }
    console.log('Play button not found');
    return;
  }
  
  await playButton.click();
  await waitForPlayerUI(page);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'player.png'), fullPage: false });
  console.log('Saved player.png');
}

async function captureSearch(page) {
  console.log('Capturing search page...');
  await page.goto(BASE_URL + '/search?q=star', { waitUntil: 'networkidle', timeout: 30000 });
  await waitForImagesLoaded(page);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'search.png'), fullPage: false });
  console.log('Saved search.png');
}

async function captureSettings(page) {
  console.log('Capturing settings page...');
  await page.goto(BASE_URL + '/settings', { waitUntil: 'networkidle', timeout: 30000 });
  await waitForImagesLoaded(page);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'settings.png'), fullPage: false });
  console.log('Saved settings.png');
}

async function captureMobile(page) {
  console.log('Capturing mobile home page...');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
  await waitForImagesLoaded(page);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'mobile.png'), fullPage: false });
  console.log('Saved mobile.png');
}

async function main() {
  const browser = await firefox.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  console.log('Checking app availability...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  console.log('App is accessible');

  try { await captureProfilePicker(page); } catch (e) { console.error('Failed profile:', e.message); }
  try { await selectProfile(page); } catch (e) { console.error('Failed to select profile:', e.message); }
  try { await captureHome(page); } catch (e) { console.error('Failed home:', e.message); }
  try { await captureTitle(page); } catch (e) { console.error('Failed title:', e.message); }
  try { await capturePlayer(page); } catch (e) { console.error('Failed player:', e.message); }
  try { await captureSearch(page); } catch (e) { console.error('Failed search:', e.message); }
  try { await captureSettings(page); } catch (e) { console.error('Failed settings:', e.message); }
  try { await captureMobile(page); } catch (e) { console.error('Failed mobile:', e.message); }

  await browser.close();
  console.log('Done!');

  // Verify all files
  console.log('\n=== Verification ===');
  const files = ['home.png', 'title.png', 'player.png', 'search.png', 'profile.png', 'settings.png', 'mobile.png'];
  const hashes = {};
  for (const f of files) {
    const p = path.join(OUTPUT_DIR, f);
    if (fs.existsSync(p)) {
      const h = md5(p);
      hashes[f] = h;
      const stats = fs.statSync(p);
      console.log(`${f}: ${h} (${stats.size} bytes)`);
    } else {
      console.log(`${f}: MISSING`);
    }
  }

  const uniqueHashes = new Set(Object.values(hashes));
  if (uniqueHashes.size !== files.length) {
    console.log('\n⚠️  WARNING: Duplicate screenshots detected!');
  } else {
    console.log('\n✓ All screenshots are distinct');
  }
}

main().catch(console.error);