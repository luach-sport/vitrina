// General app settings in one place.
const env = import.meta.env || {};

export const APP_NAME = 'Vitrina';
export const REPO = 'luach-sport/vitrina';
// SITE = the explanation site (with the download); the phone web app lives at app/, the shop screen at tv/.
export const SITE = 'https://luach-sport.github.io/vitrina/';
export const APP_URL = SITE + 'app/';
export const TV_URL = SITE + 'tv/';
export const APK_URL = 'https://github.com/' + REPO + '/releases/latest/download/vitrina.apk';
export const VERSION = env.VITE_APP_VERSION || '1.0';
export const BUILD = parseInt(env.VITE_BUILD || '0', 10) || 0;

// Feedback goes to the same Apps Script as the other Itzko apps (it e-mails only the developer).
export const FEEDBACK_URL = 'https://script.google.com/macros/s/AKfycbwuxeoRQSIFoCfTrJqJ_QUeF1JANm0H4PY5Mc00Ns8hBm9K8lvJ2S5hBYQOVtA3lZX1lw/exec';
export const FEEDBACK_KEY = 'mc_9-ATPT_LPmYj188PGtCksaLh';
export const FEEDBACK_APP = 'vitrina';

// Limits
export const CHUNK_BYTES = 900 * 1024;        // one Firestore document holds up to 1 MiB
export const MAX_PHONE_VIDEO_MB = 25;         // bigger videos: add them on the shop computer
export const IMAGE_MAX_SIDE = 1920;           // photos from the phone are shrunk to this
export const THUMB_SIDE = 240;
export const PAIR_MINUTES = 15;               // how long a pairing code stays valid
export const HEARTBEAT_MS = 5 * 60e3;         // the screen reports "I'm alive" this often
export const ONLINE_GRACE_MS = 12 * 60e3;
