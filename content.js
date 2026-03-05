(() => {
  "use strict";

  const DEFAULTS = {
    threshold: -30,
    ratio: 4,
    knee: 10,
    attack: 0.005,
    release: 0.15,
    makeupGain: 8,
  };

  const domain = location.hostname.replace(/^www\./, "");

  let audioCtx = null;
  let sourceNode = null;
  let compressorNode = null;
  let gainNode = null;
  let currentMedia = null;
  let settings = { ...DEFAULTS };
  let enabled = false;
  let attached = false;

  function applySettings() {
    if (!compressorNode || !gainNode) return;
    compressorNode.threshold.value = settings.threshold;
    compressorNode.ratio.value = settings.ratio;
    compressorNode.knee.value = settings.knee;
    compressorNode.attack.value = settings.attack;
    compressorNode.release.value = settings.release;
    gainNode.gain.value = Math.pow(10, settings.makeupGain / 20);
  }

  function rewire() {
    if (!sourceNode || !compressorNode || !gainNode || !audioCtx) return;
    sourceNode.disconnect();
    compressorNode.disconnect();
    gainNode.disconnect();

    if (enabled) {
      sourceNode.connect(compressorNode);
      compressorNode.connect(gainNode);
      gainNode.connect(audioCtx.destination);
    } else {
      sourceNode.connect(audioCtx.destination);
    }
  }

  function attachToMedia(media) {
    if (attached && currentMedia === media) {
      rewire();
      return;
    }
    detach();

    try {
      audioCtx = new AudioContext();
      sourceNode = audioCtx.createMediaElementSource(media);
      compressorNode = audioCtx.createDynamicsCompressor();
      gainNode = audioCtx.createGain();
      applySettings();

      if (enabled) {
        sourceNode.connect(compressorNode);
        compressorNode.connect(gainNode);
        gainNode.connect(audioCtx.destination);
      } else {
        sourceNode.connect(audioCtx.destination);
      }

      currentMedia = media;
      attached = true;
      console.log("[Audio Normalizer] Attached to", media.tagName, "on", domain, "| enabled:", enabled);
    } catch (e) {
      console.error("[Audio Normalizer] Failed to attach:", e);
    }
  }

  function detach() {
    try {
      if (sourceNode) sourceNode.disconnect();
      if (compressorNode) compressorNode.disconnect();
      if (gainNode) gainNode.disconnect();
      if (audioCtx && audioCtx.state !== "closed") audioCtx.close();
    } catch (e) { /* ignore */ }
    audioCtx = null;
    sourceNode = null;
    compressorNode = null;
    gainNode = null;
    currentMedia = null;
    attached = false;
  }

  function findAndAttach() {
    const media = document.querySelector("video, audio");
    if (media && (media.srcObject !== null || media.src)) {
      attachToMedia(media);
    }
  }

  function init(siteEnabled) {
    enabled = siteEnabled;
    if (enabled) {
      findAndAttach();
      // Watch for video elements appearing (SPAs like Twitch)
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(findAndAttach, 2000);
      setTimeout(findAndAttach, 5000);
    }
  }

  const observer = new MutationObserver(() => {
    if (enabled && !attached) findAndAttach();
  });

  // Listen for settings/state changes from popup
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.enabledDomains) {
      const domains = changes.enabledDomains.newValue || [];
      const nowEnabled = domains.includes(domain);
      if (nowEnabled !== enabled) {
        enabled = nowEnabled;
        if (enabled && !attached) {
          findAndAttach();
          observer.observe(document.body, { childList: true, subtree: true });
        } else if (enabled && attached) {
          rewire();
        } else if (!enabled && attached) {
          rewire(); // passthrough
        }
      }
    }
    if (changes.compressorSettings) {
      const s = changes.compressorSettings.newValue || {};
      Object.assign(settings, s);
      applySettings();
    }
  });

  // Load saved state
  chrome.storage.local.get(["enabledDomains", "compressorSettings"], (stored) => {
    const domains = stored.enabledDomains || [];
    if (stored.compressorSettings) {
      Object.assign(settings, stored.compressorSettings);
    }
    init(domains.includes(domain));
  });
})();
