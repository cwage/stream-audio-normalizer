const COMP_DEFAULTS = {
  threshold: -30,
  ratio: 4,
  knee: 10,
  makeupGain: 8,
};

const UNITS = {
  threshold: " dB",
  ratio: ":1",
  knee: " dB",
  makeupGain: " dB",
};

let currentDomain = null;

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function render(domain, enabledDomains, compSettings) {
  const main = document.getElementById("main");

  if (!domain) {
    main.innerHTML = '<div class="not-applicable">Not available on this page</div>';
    return;
  }

  const isEnabled = enabledDomains.includes(domain);
  const settings = { ...COMP_DEFAULTS, ...compSettings };

  let sitesHtml = "";
  if (enabledDomains.length > 0) {
    const items = enabledDomains
      .map((d) => `<li><span>${d}</span><button class="remove" data-domain="${d}">&times;</button></li>`)
      .join("");
    sitesHtml = `
      <div class="enabled-sites">
        <div class="section">Enabled Sites</div>
        <ul class="site-list">${items}</ul>
      </div>`;
  }

  main.innerHTML = `
    <div class="site-toggle">
      <input type="checkbox" id="siteEnabled" ${isEnabled ? "checked" : ""}>
      <label for="siteEnabled">Enable on <span class="domain-name">${domain}</span></label>
    </div>

    <div class="section">Compressor</div>
    <div class="row">
      <label>Threshold</label>
      <input type="range" id="threshold" min="-50" max="-10" step="1" value="${settings.threshold}">
      <span class="value" id="threshold-val">${settings.threshold} dB</span>
    </div>
    <div class="row">
      <label>Ratio</label>
      <input type="range" id="ratio" min="1" max="20" step="0.5" value="${settings.ratio}">
      <span class="value" id="ratio-val">${settings.ratio}:1</span>
    </div>
    <div class="row">
      <label>Knee</label>
      <input type="range" id="knee" min="0" max="30" step="1" value="${settings.knee}">
      <span class="value" id="knee-val">${settings.knee} dB</span>
    </div>

    <div class="section">Makeup Gain</div>
    <div class="row">
      <label>Gain</label>
      <input type="range" id="makeupGain" min="0" max="20" step="0.5" value="${settings.makeupGain}">
      <span class="value" id="makeupGain-val">${settings.makeupGain} dB</span>
    </div>

    <button class="reset" id="reset">Reset to Defaults</button>
    ${sitesHtml}
  `;

  // Site toggle
  document.getElementById("siteEnabled").addEventListener("change", (e) => {
    const domains = [...enabledDomains];
    if (e.target.checked) {
      if (!domains.includes(domain)) domains.push(domain);
    } else {
      const idx = domains.indexOf(domain);
      if (idx !== -1) domains.splice(idx, 1);
    }
    chrome.storage.local.set({ enabledDomains: domains }, () => {
      loadAndRender();
    });
  });

  // Sliders
  for (const id of ["threshold", "ratio", "knee", "makeupGain"]) {
    const slider = document.getElementById(id);
    slider.addEventListener("input", () => {
      const val = parseFloat(slider.value);
      const valEl = document.getElementById(id + "-val");
      valEl.textContent = val + (UNITS[id] || "");
      settings[id] = val;
      chrome.storage.local.set({ compressorSettings: settings });
    });
  }

  // Reset
  document.getElementById("reset").addEventListener("click", () => {
    chrome.storage.local.set({ compressorSettings: { ...COMP_DEFAULTS } }, () => {
      loadAndRender();
    });
  });

  // Remove buttons
  for (const btn of document.querySelectorAll(".remove")) {
    btn.addEventListener("click", () => {
      const d = btn.dataset.domain;
      const domains = enabledDomains.filter((x) => x !== d);
      chrome.storage.local.set({ enabledDomains: domains }, () => {
        loadAndRender();
      });
    });
  }
}

function loadAndRender() {
  chrome.storage.local.get(["enabledDomains", "compressorSettings"], (stored) => {
    const domains = stored.enabledDomains || [];
    const settings = stored.compressorSettings || {};
    render(currentDomain, domains, settings);
  });
}

// Get current tab's domain
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs[0]?.url) {
    currentDomain = getDomain(tabs[0].url);
  }
  loadAndRender();
});
