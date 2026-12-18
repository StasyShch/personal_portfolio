// Optional Umami analytics. The third-party script is loaded only after opt-in.
(() => {
    "use strict";
    const WEBSITE_ID = "8142f439-1b1e-460b-af13-bb63c95409d7";
    const TRACKER_URL = "https://cloud.umami.is/script.js";
    const CONSENT_KEY = "portfolio.analytics.consent.v1";
    const SOURCE_KEY = "portfolio.analytics.source.v1";
    const SIX_MONTHS = 180 * 24 * 60 * 60 * 1000;
    const SOURCE_TIMEOUT = 30 * 60 * 1000;
    const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    const PROJECTS = {
        "fmcg-planning": "Replenishment Exception Management",
        "coffee-shop": "Coffee Shop Sales Analysis",
        "customer-behaviour": "Customer Behaviour Analysis"
    };
    const isPrivacyPage = location.pathname.endsWith("/privacy.html");
    let choice = null;
    let tracker = null;
    let ready = false;
    let source = {};
    let sourceTime = 0;

    function savedChoice() {
        try {
            const item = JSON.parse(localStorage.getItem(CONSENT_KEY));
            if (item && ["accepted", "declined"].includes(item.choice)
                && Number.isFinite(item.time) && Date.now() - item.time < SIX_MONTHS
                && item.time <= Date.now()) return item.choice;
        } catch (_) { /* browser storage may be unavailable */ }
        return null;
    }

    function saveChoice(value) {
        try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice: value, time: Date.now() })); }
        catch (_) { /* preference is still respected on this page */ }
    }

    function clearSource() {
        source = {};
        sourceTime = 0;
        try { sessionStorage.removeItem(SOURCE_KEY); } catch (_) {}
    }

    function mayTrack() {
        return choice === "accepted" && !isPrivacyPage;
    }

    // Reject arbitrary query values and never intentionally send personal identifiers.
    function safeUTMs(params) {
        const cleaned = {};
        for (const key of UTM_KEYS) {
            const value = typeof params.get === "function" ? params.get(key) : params[key];
            if (typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value)) {
                cleaned[key] = value;
            }
        }
        return cleaned;
    }

    // Keep application-level attribution within the current tab for up to
    // 30 minutes of inactivity. Only read/write it after consent.
    function initSource() {
        const incoming = safeUTMs(new URLSearchParams(location.search));
        if (Object.keys(incoming).length) {
            source = incoming;
        } else {
            try {
                const previous = JSON.parse(sessionStorage.getItem(SOURCE_KEY));
                if (previous && previous.params && Date.now() - previous.time < SOURCE_TIMEOUT
                    && previous.time <= Date.now()) source = safeUTMs(previous.params);
            } catch (_) {}
        }
        sourceTime = Date.now();
    }

    function makePayload(event) {
        const params = new URLSearchParams(location.search);
        const id = params.get("id");
        const validId = Object.prototype.hasOwnProperty.call(PROJECTS, id);
        const url = new URL(location.pathname, location.origin);
        if (validId && location.pathname.endsWith("/project.html")) url.searchParams.set("id", id);
        if (Date.now() - sourceTime > SOURCE_TIMEOUT) clearSource();
        if (Object.keys(source).length) {
            for (const [k,v] of Object.entries(source)) url.searchParams.set(k, v);
            sourceTime = Date.now();
            try { sessionStorage.setItem(SOURCE_KEY, JSON.stringify({params: source, time: sourceTime})); }
            catch (_) {}
        }
        let title = "Analytics Portfolio";
        if (location.pathname.endsWith("/project.html")) title = validId ? PROJECTS[id] + " | Analytics Portfolio" : "Project | Analytics Portfolio";
        let referrer = "";
        try {
            const ref = new URL(document.referrer);
            if (ref.origin !== location.origin && ["http:", "https:"].includes(ref.protocol)) referrer = ref.origin;
        } catch (_) {}
        const payload = {
            website: WEBSITE_ID, hostname: location.hostname,
            url: url.pathname + url.search, title, referrer
        };
        if (event) payload.name = event;
        return payload;
    }

    // Also guard the tracker itself against sends after withdrawal.
    window.portfolioAnalyticsBeforeSend = (_type, payload) => mayTrack() ? payload : false;

    function send(event) {
        if (!ready || !mayTrack() || typeof window.umami?.track !== "function") return;
        try { Promise.resolve(window.umami.track(makePayload(event))).catch(() => {}); }
        catch (_) { /* analytics must not interrupt the portfolio */ }
    }

    function startAnalytics() {
        if (!mayTrack() || tracker) return;
        initSource();
        tracker = document.createElement("script");
        tracker.src = TRACKER_URL;
        tracker.async = true;
        tracker.referrerPolicy = "no-referrer";
        tracker.setAttribute("data-website-id", WEBSITE_ID);
        // Manual pageviews and selected events only; no automatic click capture.
        tracker.setAttribute("data-auto-track", "false");
        tracker.setAttribute("data-before-send", "portfolioAnalyticsBeforeSend");
        tracker.setAttribute("data-domains", "stasyshch.github.io");
        tracker.onload = () => {
            if (!mayTrack()) return;
            ready = true;
            send();
        };
        tracker.onerror = () => { ready = false; };
        document.head.appendChild(tracker);
    }

    const notice = document.createElement("section");
    notice.className = "privacy-notice";
    notice.setAttribute("aria-label", "Website analytics preferences");
    notice.hidden = true;
    notice.innerHTML = `
        <h2 tabindex="-1">Website analytics</h2>
        <p>With your permission, I use Umami to understand how visitors discover and interact with this portfolio, including application links, page visits and selected button clicks. Analytics is optional and does not use tracking cookies.</p>
        <p><a href="privacy.html">Privacy policy</a></p>
        <div class="privacy-options">
            <button type="button" data-choice="declined">Decline</button>
            <button type="button" data-choice="accepted">Accept analytics</button>
        </div>`;
    document.body.appendChild(notice);

    function showNotice(focus) {
        notice.hidden = false;
        if (focus) notice.querySelector("h2").focus();
    }
    function choose(value) {
        const hadTracker = Boolean(tracker);
        choice = value; // stop sending immediately, before changing storage
        saveChoice(value);
        notice.hidden = true;
        if (value === "accepted") startAnalytics();
        else {
            clearSource();
            ready = false;
            if (hadTracker) location.reload(); // unload previously accepted third-party code
        }
    }

    notice.querySelectorAll("[data-choice]").forEach(button => {
        button.addEventListener("click", () => choose(button.dataset.choice));
    });
    document.querySelectorAll("[data-privacy-settings]").forEach(button => {
        button.addEventListener("click", () => showNotice(true));
    });
    document.addEventListener("click", event => {
        const target = event.target instanceof Element ? event.target.closest("[data-analytics-event]") : null;
        if (!target || target.disabled || !mayTrack()) return;
        const name = target.dataset.analyticsEvent;
        if (/^[a-z0-9_-]{1,50}$/.test(name)) send(name);
    }, true);

    // Keep already-open tabs consistent with a decision made in another tab.
    window.addEventListener("storage", event => {
        if (event.key !== CONSENT_KEY && event.key !== null) return;
        const updated = savedChoice();
        if (updated === choice) return;
        choice = updated;
        if (choice !== "accepted") {
            clearSource();
            ready = false;
            if (tracker) { location.reload(); return; }
        }
        if (choice === null) showNotice(false);
        else notice.hidden = true;
        if (choice === "accepted") startAnalytics();
    });
    window.addEventListener("pageshow", event => {
        if (event.persisted && savedChoice() !== choice) location.reload();
    });

    choice = savedChoice();
    if (choice === "accepted") startAnalytics();
    else {
        clearSource();
        if (choice === null && !isPrivacyPage) showNotice(false);
    }
})();
