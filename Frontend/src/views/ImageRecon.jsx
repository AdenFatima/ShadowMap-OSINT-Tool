'use client';

import React, { useState, useRef } from 'react';
import { navigate } from '../lib/navigation';
import DashboardLayout from '../components/layout/DashboardLayout';
import { API_BASE_URL } from '../lib/api';

// ─── Constants ────────────────────────────────────────────────────────────────

const INITIAL_SHOW = 4; // exact matches shown before "Load More"

const SEARCH_ENGINES = [
  {
    id: 'google',
    label: 'Google',
    icon: 'fa-brands fa-google',
    color: '#4285F4',
    buildUrl: (imgUrl) =>
      `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(imgUrl)}`,
  },
  {
    id: 'bing',
    label: 'Bing',
    icon: 'fa-brands fa-microsoft',
    color: '#00809d',
    buildUrl: (imgUrl) =>
      `https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:${encodeURIComponent(imgUrl)}`,
  },
  {
    id: 'yandex',
    label: 'Yandex',
    icon: 'fa-solid fa-magnifying-glass',
    color: '#FC3F1D',
    buildUrl: (imgUrl) =>
      `https://yandex.com/images/search?rpt=imageview&url=${encodeURIComponent(imgUrl)}`,
  },
  {
    id: 'tineye',
    label: 'TinEye',
    icon: 'fa-solid fa-eye',
    color: '#42a8c0',
    buildUrl: (imgUrl) =>
      `https://tineye.com/search?url=${encodeURIComponent(imgUrl)}`,
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

// Prepend https: to protocol-relative URLs (e.g. //avatars.mds.yandex.net/...)
function fixUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) return 'https:' + url;
  return url;
}

function ExactMatchCard({ site, index }) {
  // Prefer Yandex CDN thumb (always loads) over original source image
  const thumb   = fixUrl(site.thumb?.url) || fixUrl(site.originalImage?.url) || null;
  const title   = site.title  || site.domain || 'Unknown Source';
  const domain  = site.domain || '';
  const pageUrl = site.url    || site.pageUrl || '#';
  const w       = site.originalImage?.width;
  const h       = site.originalImage?.height;
  const [imgError, setImgError] = React.useState(false);

  return (
    <div className="ir-match-card" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="ir-match-thumb-wrap">
        {thumb && !imgError ? (
          <img
            src={thumb}
            alt={title}
            className="ir-match-thumb"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="ir-thumb-placeholder">
            <i className="fa-solid fa-image" />
          </div>
        )}
        <div className="ir-match-index">#{index + 1}</div>
      </div>
      <div className="ir-match-body">
        <p className="ir-match-title" title={title}>{title}</p>
        {domain && <span className="ir-match-domain"><i className="fa-solid fa-globe" />{domain}</span>}
        {w && h && <span className="ir-match-dims"><i className="fa-solid fa-expand" />{w} × {h}px</span>}
      </div>
      <a href={pageUrl} target="_blank" rel="noopener noreferrer" className="ir-match-link">
        <i className="fa-solid fa-arrow-up-right-from-square" /> Open Source
      </a>
    </div>
  );
}

function IdentifiedObjectCard({ obj }) {
  const thumb = fixUrl(obj.thumbUrl) || null;
  const [imgError, setImgError] = React.useState(false);
  return (
    <div className="ir-obj-card">
      {thumb && !imgError && (
        <img src={thumb} alt={obj.title} className="ir-obj-thumb" onError={() => setImgError(true)} />
      )}
      <div className="ir-obj-body">
        <p className="ir-obj-title">{obj.title}</p>
        {obj.subtitle && <p className="ir-obj-subtitle">{obj.subtitle}</p>}
        {obj.description && <p className="ir-obj-desc">{obj.description}</p>}
        {obj.sourceUrl && (
          <a href={obj.sourceUrl} target="_blank" rel="noopener noreferrer" className="ir-obj-link">
            <i className="fa-solid fa-arrow-up-right-from-square" />
            {obj.sourceName || 'View Source'}
          </a>
        )}
      </div>
    </div>
  );
}

// Safely extract a human-readable label from whatever shape Yandex returns for a tag
function resolveTagLabel(tag) {
  if (tag == null) return null;
  if (typeof tag === 'string') return tag.trim() || null;
  if (typeof tag === 'number') return String(tag);
  // Object shapes seen from Yandex: { name }, { tag }, { text }, { value }, { title }
  const label =
    tag.name  ??
    tag.tag   ??
    tag.text  ??
    tag.value ??
    tag.title ??
    // last resort: first string value in the object
    Object.values(tag).find((v) => typeof v === 'string' && v.trim().length > 0);
  return label != null ? String(label).trim() || null : null;
}

function TagPill({ tag }) {
  const label = resolveTagLabel(tag);
  if (!label) return null;
  return (
    <span className="ir-tag-pill">
      <i className="fa-solid fa-tag" />
      {label}
    </span>
  );
}

function SearchEngineBar({ yandexImageUrl }) {
  if (!yandexImageUrl) return null;

  return (
    <div className="ir-engine-bar">
      <div className="ir-engine-bar-header">
        <i className="fa-solid fa-share-nodes" />
        <span>Search this image manually on another engine</span>
      </div>
      <div className="ir-engine-buttons">
        {SEARCH_ENGINES.map((engine) => (
          <a
            key={engine.id}
            href={engine.buildUrl(yandexImageUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="ir-engine-btn"
            style={{ '--engine-color': engine.color }}
            title={`Search on ${engine.label}`}
          >
            <i className={engine.icon} />
            <span>{engine.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ImageRecon(props) {
  const [file, setFile]               = useState(null);
  const [preview, setPreview]         = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult]           = useState(null);
  const [error, setError]             = useState(null);
  const [shownCount, setShownCount]   = useState(INITIAL_SHOW);
  const [isDragging, setIsDragging]   = useState(false);
  const fileInputRef                  = useRef(null);

  // ── File selection ──────────────────────────────────────────────────────────
  function applyFile(f) {
    if (!f || !f.type.startsWith('image/')) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setError(null);
    setShownCount(INITIAL_SHOW);
  }

  function onFileChange(e) {
    applyFile(e.target.files[0]);
  }

  function onDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    applyFile(e.dataTransfer.files[0]);
  }

  // ── Submit ──────────────────────────────────────────────────────────────────
  async function handleSearch() {
    if (!file) return;
    setIsSearching(true);
    setError(null);
    setResult(null);
    setShownCount(INITIAL_SHOW);

    try {
      const formData = new FormData();
      formData.append('targetImage', file);

      const res  = await fetch(`${API_BASE_URL}/api/recon/image`, {
        method: 'POST',
        credentials: 'include', // <--- CRUCIAL FIX: Sends the authentication token
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Analysis failed.');
      setResult(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSearching(false);
    }
  }

  // ── Derived data ────────────────────────────────────────────────────────────
  const exactMatches    = result?.exactMatches     || [];
  const tags            = result?.tags             || [];
  const ocrText         = result?.textFoundInImage || '';
  const yandexImageUrl  = result?.yandexImageUrl   || '';
  const identifiedObjs  = result?.identifiedObjects || [];
  const visibleMatches  = exactMatches.slice(0, shownCount);
  const hasMore         = shownCount < exactMatches.length;

  return (
    <DashboardLayout title="IMAGE INTELLIGENCE" {...props}>
      <div className="clean-tool-page reveal" style={{ padding: '0px' }}>
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          <i className="fa-solid fa-arrow-left" /> Back to Dashboard
        </button>

        {/* ── Upload Card ──────────────────────────────────────────────── */}
        <div className="search-container-card">
          <i className="fa-solid fa-fingerprint" style={{ fontSize: '3.8rem', color: '#722F37', marginBottom: '16px' }} />
          <h2 style={{ color: '#fff', marginBottom: '8px' }}>Reverse Image Intelligence</h2>
          <p style={{ color: '#888', marginBottom: '28px' }}>
            Upload an image to find exact matches, detect objects, and trace its origin across the web.
          </p>

          {/* Drop Zone */}
          <div
            className={`ir-dropzone${isDragging ? ' ir-dropzone-active' : ''}${preview ? ' ir-dropzone-has-file' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={onFileChange}
            />
            {preview ? (
              <div className="ir-preview-wrap">
                <img src={preview} alt="Preview" className="ir-preview-img" />
                <div className="ir-preview-overlay">
                  <i className="fa-solid fa-repeat" />
                  <span>Click to change image</span>
                </div>
              </div>
            ) : (
              <div className="ir-drop-hint">
                <i className="fa-solid fa-cloud-arrow-up ir-drop-icon" />
                <span className="ir-drop-primary">Drag & drop your image here</span>
                <span className="ir-drop-sub">or click to browse — JPG, PNG, WEBP supported</span>
              </div>
            )}
          </div>

          {file && (
            <div className="ir-file-meta">
              <i className="fa-solid fa-file-image" />
              <span>{file.name}</span>
              <span className="ir-file-size">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
          )}

          <button
            className="btn-wine-search ir-submit-btn"
            onClick={handleSearch}
            disabled={!file || isSearching}
            type="button"
          >
            {isSearching
              ? <><i className="fa-solid fa-spinner fa-spin" />&nbsp;Analysing…</>
              : <><i className="fa-solid fa-magnifying-glass" />&nbsp;Start Analysis</>}
          </button>
        </div>

        {/* ── Loading ───────────────────────────────────────────────────── */}
        {isSearching && (
          <div className="er-loading-bar">
            <div className="er-loading-pulse" />
            <span>Scanning image across global databases — this may take a few seconds…</span>
          </div>
        )}

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {error && (
          <div className="er-error-box">
            <i className="fa-solid fa-triangle-exclamation" />
            <span>{error}</span>
          </div>
        )}

        {/* ── Results ───────────────────────────────────────────────────── */}
        {result && (
          <div className="ir-results-wrapper">

            {/* ── Summary Strip ─────────────────────────────────────────── */}
            <div className="er-summary-strip">
              <div className="er-summary-card">
                <div className="er-summary-icon" style={{ color: '#722F37' }}>
                  <i className="fa-solid fa-images" />
                </div>
                <div className="er-summary-info">
                  <span className="er-summary-label">Exact Matches</span>
                  <span className="er-summary-value">{exactMatches.length}</span>
                </div>
              </div>
              <div className="er-summary-card">
                <div className="er-summary-icon" style={{ color: '#9b6dff' }}>
                  <i className="fa-solid fa-tags" />
                </div>
                <div className="er-summary-info">
                  <span className="er-summary-label">Tags Detected</span>
                  <span className="er-summary-value">{tags.length}</span>
                </div>
              </div>
              {identifiedObjs.length > 0 && (
                <div className="er-summary-card">
                  <div className="er-summary-icon" style={{ color: '#f59e0b' }}>
                    <i className="fa-solid fa-magnifying-glass-chart" />
                  </div>
                  <div className="er-summary-info">
                    <span className="er-summary-label">Objects ID'd</span>
                    <span className="er-summary-value">{identifiedObjs.length}</span>
                  </div>
                </div>
              )}
              <div className="er-summary-card">
                <div className="er-summary-icon" style={{ color: '#22c55e' }}>
                  <i className="fa-solid fa-font" />
                </div>
                <div className="er-summary-info">
                  <span className="er-summary-label">OCR Text</span>
                  <span className="er-summary-value">{ocrText ? 'Detected' : 'None'}</span>
                </div>
              </div>
            </div>

            {/* ── Search Engine Bar ─────────────────────────────────────── */}
            <SearchEngineBar yandexImageUrl={yandexImageUrl} />

            {/* ── Tags ──────────────────────────────────────────────────── */}
            {tags.length > 0 && (
              <div className="ir-section">
                <div className="ir-section-header">
                  <i className="fa-solid fa-tags" />
                  <h3>Detected Tags</h3>
                </div>
                <div className="ir-tags-row">
                  {tags.map((tag, i) => <TagPill key={i} tag={tag} />)}
                </div>
              </div>
            )}

            {/* ── OCR Text ──────────────────────────────────────────────── */}
            {ocrText && (
              <div className="ir-section">
                <div className="ir-section-header">
                  <i className="fa-solid fa-font" />
                  <h3>Text Found in Image (OCR)</h3>
                </div>
                <div className="ir-ocr-box">{ocrText}</div>
              </div>
            )}

            {/* ── Identified Objects ────────────────────────────────────── */}
            {identifiedObjs.length > 0 && (
              <div className="ir-section">
                <div className="ir-section-header">
                  <i className="fa-solid fa-magnifying-glass-chart" />
                  <h3>Identified Objects</h3>
                  <span className="ir-section-count">{identifiedObjs.length} detected</span>
                </div>
                <div className="ir-obj-list">
                  {identifiedObjs.map((obj, i) => <IdentifiedObjectCard key={i} obj={obj} />)}
                </div>
              </div>
            )}

            {/* ── Exact Matches ─────────────────────────────────────────── */}
            <div className="ir-section">
              <div className="ir-section-header">
                <i className="fa-solid fa-clone" />
                <h3>Exact Matches</h3>
                <span className="ir-section-count">{exactMatches.length} found</span>
              </div>

              {exactMatches.length === 0 ? (
                <div className="er-empty-state">
                  <i className="fa-solid fa-image-slash" />
                  <p>No exact matches found for this image.</p>
                </div>
              ) : (
                <>
                  <div className="ir-match-grid">
                    {visibleMatches.map((site, i) => (
                      <ExactMatchCard key={i} site={site} index={i} />
                    ))}
                  </div>

                  {hasMore && (
                    <div className="ir-load-more-wrap">
                      <button
                        className="ir-load-more-btn"
                        onClick={() => setShownCount((c) => c + 8)}
                      >
                        <i className="fa-solid fa-chevron-down" />
                        Load More ({exactMatches.length - shownCount} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
