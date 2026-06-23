/**
 * xScraper.js
 * OSINT scraper for X (Twitter) user profiles.
 * Exported as a pure async function ready for parallel dispatch.
 */

'use strict';

/**
 * Checks whether an X (Twitter) user exists and extracts their display name.
 * @param {string} username
 * @returns {Promise<Object>} Structured result object
 */
async function checkXUser(username) {
    const url = `https://twitter.com/${encodeURIComponent(username)}`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept':          'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9'
            },
            signal: AbortSignal.timeout(15_000)
        });

        // X forces unauthenticated requests to a login redirect
        if (response.url.includes('login') || response.url.includes('i/flow')) {
            return {
                platform: 'X (Twitter)',
                username,
                exists:   false,
                status:   'Blocked',
                message:  'Hit the X login wall. Cannot verify silently.'
            };
        }

        const html = await response.text();

        // Pattern confirmed in hydration payload: "name":"DisplayName","screen_name":"username"
        const stateRegex = new RegExp(`"name":"([^"]+)","screen_name":"${username}"`, 'i');
        const match = html.match(stateRegex);

        if (match) {
            return {
                platform:    'X (Twitter)',
                username,
                exists:      true,
                displayName: match[1],
                url
            };
        }

        return {
            platform: 'X (Twitter)',
            username,
            exists:   false,
            message:  'Username not found in hydration state.'
        };

    } catch (error) {
        return {
            platform: 'X (Twitter)',
            username,
            exists:   false,
            error:    error.message
        };
    }
}

module.exports = { checkXUser };
