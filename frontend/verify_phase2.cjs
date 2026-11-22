const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));
  
  try {
    // Navigate to login first
    console.log('Navigating to login...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3000);
    
    // Wait for the React app to render
    await page.waitForSelector('input[type="email"]', { timeout: 30000 });
    
    // Log in
    console.log('Logging in...');
    await page.fill('input[type="email"]', 'harshavardhan@gmail.com');
    await page.fill('input[type="password"]', 'test1234');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(5000);
    
    // Check current URL
    console.log('Current URL after login:', page.url());
    
    // Try to navigate to image-generation
    console.log('Navigating to Image Studio...');
    await page.goto('http://localhost:5173/image-generation', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    
    console.log('Current URL:', page.url());
    
    // Get page content
    const bodyText = await page.textContent('body');
    console.log('Page body text preview:', bodyText.substring(0, 1000));
    
    // Check for model dropdown (CustomSelect component)
    const modelSelect = await page.$('button[aria-haspopup="listbox"]');
    if (modelSelect) {
      console.log('✓ CustomSelect model dropdown found (ERROR 1 fixed)');
      await modelSelect.click();
      await page.waitForTimeout(500);
      const options = await page.$$('ul[role="listbox"] li[role="option"]');
      console.log(`  Model options: ${options.length} found`);
      for (const opt of options) {
        const text = await opt.textContent();
        console.log(`    - ${text.trim()}`);
      }
      await page.keyboard.press('Escape');
    } else {
      console.log('✗ Model dropdown NOT found');
    }
    
    // Check for img-fx ImageGeneration component
    const imgGenComponent = await page.$('canvas');
    console.log('img-fx canvas component present:', !!imgGenComponent);
    
    // Check VisualPreviewArea
    const previewArea = await page.$('.aspect-video, .aspect-square');
    console.log('VisualPreviewArea present:', !!previewArea);
    
    // Check for prompt textarea
    const promptArea = await page.$('textarea');
    console.log('Prompt textarea present:', !!promptArea);
    
    // Check Generate button
    const generateBtn = await page.$('button:has-text("Generate")');
    console.log('Generate button present:', !!generateBtn);
    
    console.log('\n--- Console Errors ---');
    if (errors.length > 0) {
      errors.forEach(e => console.log('ERROR:', e));
    } else {
      console.log('No console errors!');
    }
    
    await page.waitForTimeout(5000);
    await browser.close();
    
  } catch (e) {
    console.error('Playwright error:', e.message);
    await browser.close();
    process.exit(1);
  }
})();
