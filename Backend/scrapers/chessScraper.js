/**
 * chessScraper.js
 * OSINT scraper for Chess.com user profiles via the public REST API.
 * Exported as a pure async function ready for parallel dispatch.
 */

'use strict';

/**
 * Checks whether a Chess.com player exists and extracts profile metadata.
 * @param {string} username
 * @returns {Promise<Object>} Structured result object
 */
async function checkChessComUser(username) {
    const url = `https://api.chess.com/pub/player/${encodeURIComponent(username)}`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                // Chess.com requests that scrapers identify themselves in the UA
                'User-Agent': 'ShadowMap OSINT Scanner - production v1.0'
            },
            signal: AbortSignal.timeout(15_000)
        });

        if (response.status === 404) {
            return {
                platform: 'Chess.com',
                username,
                exists:   false,
                message:  'Player not found.'
            };
        }

        if (response.status === 200) {
            const data = await response.json();

            return {
                platform:    'Chess.com',
                username,
                exists:      true,
                displayName: data.name   || 'Not provided',
                followers:   data.followers || 0,
                status:      data.status,   // "premium" | "basic" | "closed" | etc.
                lastOnline:  data.last_online ? new Date(data.last_online * 1000).toISOString() : null,
                joinedDate:  data.joined     ? new Date(data.joined     * 1000).toISOString() : null,
                url:         data.url
            };
        }

        return {
            platform: 'Chess.com',
            username,
            exists:   false,
            status:   response.status,
            message:  `Unexpected HTTP status: ${response.status}`
        };

    } catch (error) {
        return {
            platform: 'Chess.com',
            username,
            exists:   false,
            error:    error.message
        };
    }
}

module.exports = { checkChessComUser };
