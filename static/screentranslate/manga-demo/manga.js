(() => {
  "use strict";

  const measurementId = "G-89JB2JVTTQ";
  const siteMeasurementId = "G-Z2G11N82NH"; // WTAO Websites property, same consent
  const experimentKey = "screen_translate_manga_demo_v1";
  const arms = ["paid-first", "lite-first"];
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview");
  const fixedWindow = query.get("window");
  const isPreview = arms.includes(preview);
  const isFixedWindow = !isPreview && arms.includes(fixedWindow);
  const isProduction = location.protocol === "https:" && location.hostname === "wtao.top";
  const read = (storage, key) => {
    try {
      return window[storage].getItem(key);
    } catch {
      return null;
    }
  };
  const write = (storage, key, value) => {
    try {
      window[storage].setItem(key, value);
    } catch {
      // The page and its Play links still work when browser storage is blocked.
    }
  };
  const consentKey = experimentKey + "_consent";
  const armKey = experimentKey + "_arm";
  let consent = read("localStorage", consentKey);
  const saved = consent === "allow" ? read("localStorage", armKey) : null;
  const previous = saved || read("sessionStorage", armKey);
  let arm = arms.includes(previous) ? previous : arms[Number(Math.random() < 0.5)];
  if (isPreview) arm = preview;
  if (isFixedWindow) arm = fixedWindow;
  const armName = arm.replace("-", "_");
  const group = isFixedWindow ? "window_" + armName : armName;
  const viewKey = experimentKey + "_" + group + "_counted";
  if (!isPreview && !isFixedWindow) write("sessionStorage", armKey, arm);

  const choices = document.querySelector(".choices");
  const links = Array.from(choices.querySelectorAll("[data-edition]"));
  const primary = arm === "lite-first" ? "lite" : "paid";
  for (const link of links) {
    const edition = link.dataset.edition;
    const isPrimary = edition === primary;
    link.classList.toggle("primary", isPrimary);
    link.classList.toggle("secondary", !isPrimary);
    if (isPrimary) choices.prepend(link);
    if (!isPreview) {
      const play = new URL(link.href);
      const referrer = new URLSearchParams({
        utm_source: "wtao",
        utm_medium: "referral",
        utm_campaign: "manga_demo_" + group,
        utm_content: edition,
      });
      play.searchParams.set("referrer", referrer.toString());
      link.href = play.toString();
    }
  }

  if (!isProduction || isPreview) return;

  const controls = document.querySelector("#measurement");
  const settings = document.querySelector("#measurement-settings");
  let tagLoaded = false;
  let viewSent = false;

  function record(event, options = {}) {
    if (consent !== "allow") return;
    window.gtag("event", "manga_" + group + "_" + event, options);
  }

  function enableMeasurement() {
    window["ga-disable-" + measurementId] = false;
    window["ga-disable-" + siteMeasurementId] = false;
    if (!tagLoaded) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      window.gtag("config", siteMeasurementId, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      const tag = document.createElement("script");
      tag.async = true;
      tag.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
      document.head.append(tag);
      tagLoaded = true;
    }
    if (!viewSent && !read("sessionStorage", viewKey)) {
      record("view");
      viewSent = true;
      write("sessionStorage", viewKey, "1");
    }
  }

  function setConsent(value) {
    consent = value;
    write("localStorage", consentKey, value);
    controls.hidden = true;
    if (value === "allow") {
      if (!isFixedWindow) write("localStorage", armKey, arm);
      enableMeasurement();
    } else {
      window["ga-disable-" + measurementId] = true;
      window["ga-disable-" + siteMeasurementId] = true;
      try { window.localStorage.removeItem(armKey); } catch { /* Storage is unavailable. */ }
    }
  }

  settings.hidden = false;
  settings.addEventListener("click", () => {
    controls.hidden = !controls.hidden;
    if (!controls.hidden) document.querySelector("#accept-measurement").focus();
  });
  document.querySelector("#accept-measurement").addEventListener("click", () => setConsent("allow"));
  document.querySelector("#skip-measurement").addEventListener("click", () => setConsent("skip"));
  controls.hidden = consent === "allow" || consent === "skip";
  if (consent === "allow") enableMeasurement();

  for (const link of links) {
    link.addEventListener("click", (event) => {
      if (consent !== "allow") return;
      const name = link.dataset.edition + "_click";
      window.gtag("event", "store_click", {store: "google_play", edition: link.dataset.edition, page_path: location.pathname, send_to: siteMeasurementId});
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        record(name);
        return;
      }
      event.preventDefault();
      let leaving = false;
      function openPlay() {
        if (leaving) return;
        leaving = true;
        location.assign(link.href);
      }
      setTimeout(openPlay, 400);
      record(name, {event_callback: openPlay, event_timeout: 400});
    });
  }
})();
