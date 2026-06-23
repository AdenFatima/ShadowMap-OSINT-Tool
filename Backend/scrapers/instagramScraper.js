/**
 * instagramScraper.js
 * OSINT scraper for Instagram user profiles using Puppeteer (headless Chrome).
 * Instagram requires JavaScript rendering; plain HTTP requests return blank pages.
 * Exported as a pure async function ready for parallel dispatch.
 *
 * DEPENDENCY: puppeteer-core
 * The Backend must install it:  npm install puppeteer-core
 */

'use strict';

const puppeteer = require('puppeteer-core');

// Resolve Chrome path: prefer env variable for portability, fall back to Windows default
const CHROME_PATH = process.env.CHROME_EXECUTABLE_PATH ||
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

/**
 * Checks whether an Instagram user exists using a full headless browser render.
 * @param {string} username
 * @returns {Promise<Object>} Structured result object
 */
async function checkInstagramUser(username) {
    const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
    let browser = null;

    try {
        browser = await puppeteer.launch({
            executablePath: CHROME_PATH,
            headless:       'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',   // Prevents crashes in low-memory envs
                '--disable-gpu'
            ]
        });

        const page = await browser.newPage();

        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );

        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30_000 });

        const result = await page.evaluate((uname) => {
            const title   = document.title || '';
            const ogImage = document.querySelector('meta[property="og:image"]')?.content || null;
            const bodyText = document.body?.innerText || '';

            let exists = false;
            let reason = 'No positive signals found.';

            if (title.includes(`@${uname}`)) {
                exists = true;
                reason = 'Valid profile title found in rendered DOM.';
            } else if (ogImage && (ogImage.includes('fbcdn.net') || ogImage.includes('anonymous_profile_pic'))) {
                exists = true;
                reason = 'Valid user avatar found in rendered DOM.';
            }

            // Hard override: explicit "not available" text means 404
            if (bodyText.includes("Sorry, this page isn't available.")) {
                exists = false;
                reason = 'Explicit Instagram 404 text found.';
            }

            return { exists, reason, title, ogImage };
        }, username);

        return {
            platform:    'Instagram',
            username,
            exists:      result.exists,
            reason:      result.reason,
            title:       result.title,
            avatarUrl:   result.ogImage,
            url
        };

    } catch (error) {
        return {
            platform: 'Instagram',
            username,
            exists:   false,
            error:    error.message
        };
    } finally {
        // Always close the browser to free system resources
        if (browser) await browser.close();
    }
}

module.exports = { checkInstagramUser };
