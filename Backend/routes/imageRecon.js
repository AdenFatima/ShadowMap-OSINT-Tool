/**
 * imageRecon.js  —  Route: POST /api/recon/image
 *
 * Accepts a multipart/form-data upload with field "targetImage",
 * proxies through Yandex reverse-image search and returns structured
 * OSINT data (exact matches, similar images, tags, OCR text, objects).
 */

'use strict';

const express   = require('express');
const multer    = require('multer');
const fs        = require('fs');
const path      = require('path');
const https     = require('https');
const axios     = require('axios');
const jwt       = require('jsonwebtoken'); // Added for authentication
const router    = express.Router();
const History   = require('../models/History'); // Added History model

const authenticateToken = require('../middleware/auth');

// ─── Multer: store uploads temporarily ───────────────────────────────────────
const upload = multer({
    dest: 'uploads/',
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only image files are allowed.'), false);
        }
    }
});

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

// Shared axios config for every Yandex call
const axiosCfg = {
  timeout: 30_000,
  headers: {
    'User-Agent': USER_AGENT,
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept': '*/*',
  },
};

// ─── Helper: mime type from file extension ───────────────────────────────────
function mimeFromExt(filename) {
  const ext = (path.extname(filename) || '').toLowerCase();
  const map = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
                '.webp': 'image/webp', '.gif': 'image/gif', '.bmp': 'image/bmp' };
  return map[ext] || 'image/jpeg';
}

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * POST /api/recon/image
 * Body: multipart/form-data — field name: "targetImage"
 */
// Added authenticateToken BEFORE upload.single to secure the route
router.post('/', authenticateToken, upload.single('targetImage'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image uploaded.' });
  }

  const imagePath  = req.file.path;
  const origName   = req.file.originalname || 'upload.jpg';
  const mimeType   = req.file.mimetype || mimeFromExt(origName);

  let historyRecord; // Declare history record

  try {
    // 1. CREATE HISTORY RECORD: Using the original filename as the search target
    historyRecord = new History({
        userId: req.user.id,
        reconType: 'Image Recon',
        targetQuery: origName, 
        status: 'Processing'
    });
    await historyRecord.save();

    // ─── ORIGINAL YANDEX SCRAPER LOGIC STARTS HERE ───
    console.log('[ImageRecon] [1/3] Uploading image to Yandex AppHost...');
    const imageBuffer = fs.readFileSync(imagePath);

    const uploadUrl =
      'https://yandex.com/images-apphost/image-download' +
      '?cbird=117&images_avatars_size=preview&images_avatars_namespace=images-cbir';

    const uploadResp = await axios.post(uploadUrl, imageBuffer, {
      ...axiosCfg,
      headers: {
        ...axiosCfg.headers,
        'Content-Type': mimeType,
        'Content-Length': imageBuffer.length,
      },
      responseType: 'json',
    });

    const uploadData = uploadResp.data;
    if (!uploadData.cbir_id) {
      console.error('[ImageRecon] Yandex AppHost response:', uploadData);
      throw new Error('Failed to obtain CBIR ID from Yandex — check User-Agent or network.');
    }

    const cbirId          = uploadData.cbir_id;
    const uploadedImageUrl = uploadData.url;
    console.log(`[ImageRecon] CBIR ID: ${cbirId}`);

    // SSRF Protection: Validate the URL from Yandex's response
    const ALLOWED_YANDEX_HOSTS = ['yandex.com', 'avatars.mds.yandex.net', 'im0-tub.yandex.net'];
    const parsedUrl = new URL(uploadedImageUrl);
    if (!ALLOWED_YANDEX_HOSTS.some(h => parsedUrl.hostname.endsWith(h))) {
        throw new Error('Unexpected image URL from Yandex response; potential SSRF vector.');
    }

    console.log('[ImageRecon] [2/3] Scraping active template version...');
    const baseSearchUrl =
      `https://yandex.com/images/search?rpt=imageview` +
      `&url=${encodeURIComponent(uploadedImageUrl)}` +
      `&cbir_id=${encodeURIComponent(cbirId)}` +
      `&cbir_page=search-by-image`;

    const htmlResp = await axios.get(baseSearchUrl, {
      ...axiosCfg,
      responseType: 'text',
      headers: {
        ...axiosCfg.headers,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    const html = htmlResp.data;
    const tmplMatch = html.match(/"templateVersion":"([^"]+)"/);
    if (!tmplMatch) {
      console.error('[ImageRecon] HTML snippet (first 500 chars):', html.substring(0, 500));
      throw new Error('Could not extract tmpl_version from Yandex HTML response.');
    }
    const tmplVersion = tmplMatch[1];
    console.log(`[ImageRecon] tmpl_version: ${tmplVersion}`);

    console.log('[ImageRecon] [3/3] Fetching CBIR result JSON...');

    const requestPayload = {
      blocks: [
        { block: 'extra-content', params: {}, version: 2 },
        {
          block:   { block: 'i-react-ajax-adapter:ajax' },
          params:  { type: 'ImagesApp', ajaxKey: 'cbirPage/fetchByCrop' },
          version: 2,
        },
      ],
    };

    const ajaxUrl =
      `https://yandex.com/images/search?tmpl_version=${tmplVersion}` +
      `&format=json&request=${encodeURIComponent(JSON.stringify(requestPayload))}` +
      `&cbir_id=${encodeURIComponent(cbirId)}` +
      `&cbir_page=search-by-image&rpt=imageview` +
      `&url=${encodeURIComponent(uploadedImageUrl)}`;

    const ajaxResp = await axios.get(ajaxUrl, {
      ...axiosCfg,
      responseType: 'json',
      headers: {
        ...axiosCfg.headers,
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });

    const ajaxData = ajaxResp.data;

    const reactAdapterBlock = (ajaxData.blocks || []).find(
      (b) => b.name?.block === 'i-react-ajax-adapter:ajax'
    );
    const coreData = reactAdapterBlock?.params?.adapterData || {};

    const result = {
      exactMatches:      coreData.cbirSites?.sites                        || [],
      similarImages:     coreData.cbirSimilar?.thumbs                     || [],
      tags:              coreData.cbirTags?.tags                          || [],
      textFoundInImage:  coreData.cbirOcr?.plainText                      || '',
      identifiedObjects: coreData.cbirObjectResponses?.objectResponses    || [],
      yandexImageUrl:    uploadedImageUrl,
    };

    console.log(
      `[ImageRecon] Done — ${result.exactMatches.length} exact match(es), ` +
      `${result.similarImages.length} similar image(s), ` +
      `${result.tags.length} tag(s).`
    );
    // ─── ORIGINAL YANDEX SCRAPER LOGIC ENDS HERE ───

    // 2. UPDATE HISTORY RECORD: Mark as "Completed" and save the scraped OSINT data
    historyRecord.status = 'Completed';
    historyRecord.results = result; 
    await historyRecord.save();

    return res.status(200).json({ success: true, data: result });

  } catch (err) {
    const detail = err.response
      ? `HTTP ${err.response.status}: ${JSON.stringify(err.response.data).substring(0, 200)}`
      : err.message;
    console.error('[ImageRecon] Error:', detail);
    
    // 3. HANDLE FAILURES: Update database if the Yandex flow breaks
    if (historyRecord) {
        historyRecord.status = 'Failed';
        await historyRecord.save();
    }

    return res.status(500).json({ success: false, message: detail });
  } finally {
    try { if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath); } catch (_) {}
  }
});

module.exports = router;