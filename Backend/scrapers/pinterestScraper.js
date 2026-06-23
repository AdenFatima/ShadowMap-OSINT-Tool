/**
 * pinterestScraper.js
 * OSINT scraper for Pinterest user profiles via OG meta tags.
 * Exported as a pure async function ready for parallel dispatch.
 */

'use strict';

/**
 * Checks whether a Pinterest user exists and extracts display name / bio.
 * @param {string} username
 * @returns {Promise<Object>} Structured result object
 */
async function checkPinterestUser(username) {
    const url = `https://www.pinterest.com/${encodeURIComponent(username)}/`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept':          'text/html,application/xhtml+xml,application/xml;q=0.9',
                'Accept-Language': 'en-US,en;q=0.9'
            },
            signal: AbortSignal.timeout(15_000)
        });

        const html = await response.text();

        // Pinterest sets og:type="profile" for valid user pages
        const isProfileType = html.includes('content="profile"') &&
                              (html.includes('name="og:type"') || html.includes('property="og:type"'));

        const titleMatch = html.match(/<meta[^>]+(?:name|property)="og:title"[^>]+content="([^"]+)"/i);
        const descMatch  = html.match(/<meta[^>]+(?:name|property)="og:description"[^>]+content="([^"]+)"/i);

        if (isProfileType || (titleMatch && titleMatch[1].includes('- Profile'))) {
            const displayName = titleMatch
                ? titleMatch[1].split(' - Profile')[0].trim()
                : 'Found';

            return {
                platform:    'Pinterest',
                username,
                exists:      true,
                displayName,
                bio:         descMatch ? descMatch[1] : null,
                url
            };
        }

        return {
            platform: 'Pinterest',
            username,
            exists:   false,
            message:  'No profile meta tags found.'
        };

    } catch (error) {
        return {
            platform: 'Pinterest',
            username,
            exists:   false,
            error:    error.message
        };
    }
}

module.exports = { checkPinterestUser };
