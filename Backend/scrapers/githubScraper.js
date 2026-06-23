/**
 * githubScraper.js
 * OSINT scraper for GitHub user profiles.
 * Exported as a pure async function ready for parallel dispatch.
 */

'use strict';

/**
 * Checks whether a GitHub user exists and extracts public OSINT data.
 * @param {string} username
 * @returns {Promise<Object>} Structured result object
 */
async function checkGitHubUser(username) {
    const url = `https://github.com/${encodeURIComponent(username)}`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept':     'text/html,application/xhtml+xml,application/xml;q=0.9'
            },
            signal: AbortSignal.timeout(15_000)   // 15-second hard timeout
        });

        if (response.status === 404) {
            return {
                platform: 'GitHub',
                username,
                exists: false,
                message: 'Received 404 Not Found.'
            };
        }

        if (response.status === 200) {
            const html = await response.text();

            const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
            const descMatch  = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);

            const displayName = titleMatch
                ? titleMatch[1].replace(' - Overview', '').trim()
                : username;

            return {
                platform:    'GitHub',
                username,
                exists:      true,
                displayName,
                bio:         descMatch ? descMatch[1] : null,
                url
            };
        }

        return {
            platform: 'GitHub',
            username,
            exists:   false,
            status:   response.status,
            message:  `Unexpected status code: ${response.status}`
        };

    } catch (error) {
        return {
            platform: 'GitHub',
            username,
            exists:   false,
            error:    error.message
        };
    }
}

module.exports = { checkGitHubUser };
