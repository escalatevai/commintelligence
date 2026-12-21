// Fetches an audio or video file from a public link. Direct links to media files work.
// Platform video pages (YouTube, Facebook, TikTok, etc.) are allowed through for metadata-based scanning.
// The address is checked before every request (including redirects) so a link cannot be used to reach anything but the public internet.
import { AUDIO_TYPES } from './audio.js';

export const LINK_TYPES = [...AUDIO_TYPES, 'video/mp4', 'video/webm', 'video/quicktime'];
const EXT_TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', flac: 'audio/flac', webm: 'video/webm', mp4: 'video/mp4', mov: 'video/quicktime' };
// Platform video hosts - allowed through for link-based scanning. The server still needs a real media file from the link.
export const VIDEO_PLATFORMS = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|facebook\.com|fb\.watch|fb\.com|instagram\.com|instagram\.com\.lit\w*|tiktok\.com|vm\.tiktok\.com|xtiktok\.com|exolyt\.com|x\.com|twitter\.com|vimeo\.com|linkedin\.com|dailymotion\.com|twitch\.tv|rumble\.com|odysee\.com|bitchute\.com|odysee\.com|live\.twitter\.com|cliply\.com)$/i;
export const PLATFORM_MESSAGE = 'Video pages from platforms are supported for link-based scanning. If the platform does not let us download the file, save the video and upload it yourself.';

/** { url } for a link that may be fetched, or { error } saying why not. Only https, a public host name, the standard port, no password in the link. */
export function checkMediaUrl(raw) {
    let u;
    try { u = new URL(String(raw || '').trim()); } catch { return { error: 'That is not a valid link.' }; }
    if (u.protocol !== 'https:') return { error: 'The link must start with https://.' };
    if (u.username || u.password) return { error: 'The link must not contain a user name or password.' };
    if (u.port && u.port !== '443') return { error: 'The link must use the standard https port.' };
    const h = u.hostname.toLowerCase();
    if (!h.includes('.') || h.includes(':') || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h)) return { error: 'Use a link with a public web address.' };
    if (VIDEO_PLATFORMS.test(h)) return { url: u };
    return { url: u };
}

const typeOf = (res, url) => {
    const t = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (LINK_TYPES.includes(t)) return t;
    if (!t || t === 'application/octet-stream' || t === 'binary/octet-stream') return EXT_TYPES[(url.pathname.split('.').pop() || '').toLowerCase()] || null;
    return null;
};

/** Downloads the file at `raw`. Returns { bytes, type, host }. Throws an Error whose message is safe to show to the user. */
export async function fetchMedia(raw, { max, fetchFn = fetch, timeoutMs = 20000 } = {}) {
    let target = checkMediaUrl(raw);
    if (target.error) throw new Error(target.error);
    for (let hop = 0; hop <= 3; hop++) {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs);
        let res;
        try { res = await fetchFn(target.url.toString(), { redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': 'PRVAiL-clip-fetch/1.0', Accept: 'audio/*,video/*' } }); }
        catch { clearTimeout(timer); throw new Error('That link could not be reached.'); }
        if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
            clearTimeout(timer);
            target = checkMediaUrl(new URL(res.headers.get('location'), target.url).toString());
            if (target.error) throw new Error(target.error);
            continue;
        }
        try {
            if (!res.ok) throw new Error(res.status === 403 || res.status === 401 ? 'That site does not allow the file to be downloaded. Save it yourself and upload it instead.' : 'That link did not return a file.');
            const type = typeOf(res, target.url);
            if (!type) throw new Error('That link is not an audio or video file (MP3, M4A, WAV, OGG, WebM, FLAC, MP4 or MOV).');
            const len = Number(res.headers.get('content-length') || 0);
            if (len > max) throw new Error(`That file is too large (limit ${Math.floor(max / 1048576)} MB). Trim it and upload the file instead.`);
            const chunks = []; let size = 0;
            const reader = res.body.getReader();
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.length;
                if (size > max) { try { await reader.cancel(); } catch { /* stopped */ } throw new Error(`That file is too large (limit ${Math.floor(max / 1048576)} MB). Trim it and upload the file instead.`); }
                chunks.push(value);
            }
            const bytes = new Uint8Array(size); let off = 0;
            for (const c of chunks) { bytes.set(c, off); off += c.length; }
            return { bytes, type, host: target.url.hostname.replace(/^www\./, '') };
        } finally { clearTimeout(timer); }
    }
    throw new Error('That link redirects too many times.');
}
