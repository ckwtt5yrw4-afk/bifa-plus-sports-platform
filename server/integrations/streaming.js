// Streaming provider adapters (replaceable). Each adapter creates a live input with an RTMPS/SRT
// ingest for OBS / vMix / hardware encoders / mobile broadcasters, and returns an HLS playback URL
// (adaptive bitrate). The 'manual' adapter lets an admin register any existing HLS origin
// (e.g. self-hosted nginx-rtmp / SRS / Wowza) without a third-party account.
import crypto from 'node:crypto';

const manual = {
  id: 'manual',
  configured: () => true,
  async createLiveInput() {
    return { provider_ref: null, ingest_url: null, stream_key: null, playback_url: null, note: 'Enter your encoder ingest and HLS playback URL manually.' };
  },
};

// Mux Video (https://docs.mux.com) – live streams with RTMPS ingest + signed/public HLS playback.
const mux = {
  id: 'mux',
  configured: () => !!(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET),
  async createLiveInput({ paid }) {
    const auth = Buffer.from(`${process.env.MUX_TOKEN_ID}:${process.env.MUX_TOKEN_SECRET}`).toString('base64');
    const r = await fetch('https://api.mux.com/video/v1/live-streams', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ playback_policy: [paid ? 'signed' : 'public'], new_asset_settings: { playback_policy: [paid ? 'signed' : 'public'] }, latency_mode: 'low', reconnect_window: 60 }),
    });
    if (!r.ok) throw new Error(`mux ${r.status}`);
    const { data } = await r.json();
    const pid = data.playback_ids?.[0]?.id;
    return { provider_ref: data.id, ingest_url: 'rtmps://global-live.mux.com:443/app', stream_key: data.stream_key, playback_url: pid ? `https://stream.mux.com/${pid}.m3u8` : null };
  },
};

export const STREAM_PROVIDERS = { manual, mux };
export const streamingStatus = () => Object.values(STREAM_PROVIDERS).map((p) => ({ id: p.id, configured: p.configured() }));

/**
 * Short-lived playback token for paid streams. The HLS origin / CDN edge validates this HMAC
 * (or the provider's signed-URL mechanism is used instead when available).
 */
export function playbackToken(streamId, userId, ttlSec = 3600) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const secret = process.env.PLAYBACK_SIGNING_SECRET || process.env.SESSION_SECRET || 'dev-only-secret';
  const sig = crypto.createHmac('sha256', secret).update(`${streamId}.${userId}.${exp}`).digest('base64url');
  return `${exp}.${sig}`;
}
