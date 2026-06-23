/**
 * redditScraper.js
 * OSINT scraper for Reddit user profiles via the public JSON API.
 * Exported as a pure async function ready for parallel dispatch.
 */

'use strict';

/**
 * Checks whether a Reddit user exists and extracts karma/account metadata.
 * @param {string} username
 * @returns {Promise<Object>} Structured result object
 */
async function checkRedditUser(username) {
    const url = `https://www.reddit.com/user/${encodeURIComponent(username)}/about.json`;

    try {
        const response = await fetch(url, {
            headers: {
                // Reddit requires a descriptive User-Agent; generic agents are rate-limited
                'User-Agent': 'ShadowMap:OSINT-Scanner:v1.0.0 (by /u/ShadowMapDev)'
            },
            signal: AbortSignal.timeout(15_000)
        });

        if (response.status === 404) {
            return {
                platform: 'Reddit',
                username,
                exists:   false,
                reason:   'Server returned 404 Not Found'
            };
        }

        const data = await response.json();

        if (data.error === 404 || data.message === 'Not Found') {
            return {
                platform: 'Reddit',
                username,
                exists:   false,
                reason:   'JSON payload returned Not Found'
            };
        }

        const u = data.data;
        return {
            platform:       'Reddit',
            username:       u.name,
            exists:         true,
            avatarUrl:      u.icon_img || u.snoovatar_img || null,
            karma:          u.total_karma,
            accountCreated: new Date(u.created_utc * 1000).toISOString().split('T')[0],
            isSuspended:    u.is_suspended || false,
            url:            `https://www.reddit.com/user/${u.name}`
        };

    } catch (error) {
        return {
            platform: 'Reddit',
            username,
            exists:   false,
            error:    error.message
        };
    }
}

module.exports = { checkRedditUser };
