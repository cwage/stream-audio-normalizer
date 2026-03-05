# Stream Audio Normalizer

A Chrome/Chromium browser extension that applies real-time dynamic audio compression on a per-site basis. Designed to solve the common problem of quiet Twitch streams (and other sites) forcing you to crank your volume, only to get blasted when switching to YouTube or other audio sources.

## How it works

The extension uses the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) to insert a dynamic compressor and gain node into the audio path of `<video>` and `<audio>` elements. When enabled for a site, it intercepts the media element's audio output and routes it through a processing chain:

```
media element → DynamicsCompressor → GainNode (makeup gain) → speakers
```

- **Quiet signals** get boosted up toward a consistent level
- **Loud signals** get attenuated to prevent clipping
- The result is a more consistent listening volume without manual adjustment

The extension only activates on domains you explicitly enable — all other sites are completely unaffected.

## Installation

1. Clone or download this repository
2. Open `chrome://extensions` in Chrome/Chromium
3. Enable **Developer mode** (top right toggle)
4. Click **Load unpacked** and select the repository directory
5. Navigate to a stream and click the extension icon to enable it for that site

## Usage

Click the extension icon on any page to open the popup:

- **Enable on [domain]** — toggle compression for the current site. This setting is remembered across sessions.
- **Compressor controls** — adjust the compression parameters (see below).
- **Enabled Sites** — view and remove sites you've previously enabled.

## Settings

### Compressor

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| Threshold | -30 dB | -50 to -10 dB | The level above which compression kicks in. Signals below this are boosted by the makeup gain. Lower values mean more of the signal gets compressed. |
| Ratio | 4:1 | 1:1 to 20:1 | How aggressively to compress signals above the threshold. 4:1 means a signal 4 dB over the threshold is reduced to 1 dB over. Higher ratios = more compression. |
| Knee | 10 dB | 0 to 30 dB | How gradually compression transitions around the threshold. A soft knee (higher value) sounds more natural; a hard knee (0) is more aggressive. |

### Makeup Gain

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| Gain | 8 dB | 0 to 20 dB | Boost applied after compression to bring the overall level back up. Since compression reduces loud parts, makeup gain compensates so the output isn't quieter than the input. |

### Internal defaults (not exposed in UI)

| Setting | Default | Description |
|---------|---------|-------------|
| Attack | 0.005s (5ms) | How quickly the compressor reacts to signals exceeding the threshold. Fast attack catches transients. |
| Release | 0.15s (150ms) | How quickly the compressor stops compressing after the signal drops below the threshold. |

## Limitations

- **CORS restrictions**: The extension cannot process audio from cross-origin streams that don't send proper CORS headers. Sites like Twitch and YouTube work fine; some internet radio streams (e.g. SomaFM) may not.
- **Single media element**: The extension attaches to the first `<video>` or `<audio>` element found on the page. Sites with multiple media elements may not be fully supported.
- **Page reload required**: When first enabling the extension for a site, you may need to reload the page for it to attach to the media element.

## How is this different from just turning up the volume?

Turning up the volume amplifies everything equally — quiet and loud parts alike. A compressor reduces the dynamic range: quiet parts get louder and loud parts get tamed. This means a streamer who is generally quiet but occasionally has loud game audio will sound more balanced, and you won't need to constantly reach for the volume slider.

## License

MIT License — see [LICENSE](LICENSE).
