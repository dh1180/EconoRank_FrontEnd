// Each width belongs to one fixed-size AdFit Web placement.
const units = new Map([
  [728, { id: "DAN-6SGsdygjcd5OgbRH", height: 90 }],
  [320, { id: "DAN-GZsJ9BKdXaicSPHL", height: 100 }],
  [300, { id: "DAN-vqbzjFdcxb2rNUia", height: 250 }],
]);

let sequence = 0;
declare global {
  interface Window {
    [name: `econorankNoAd${number}`]: ((element: HTMLElement) => void) | undefined;
  }
}

// React owns the wrapper. Only the SDK and this effect touch the inner children.
export function attachAdFit(slot: HTMLElement) {
  const host = slot.parentElement!;
  const doc = slot.ownerDocument;
  const view = doc.defaultView;
  if (!view || view.top !== view || !view.ResizeObserver ||
      !["econorank.com", "www.econorank.com"].includes(view.location.hostname)) {
    host.hidden = true;
    return;
  }

  host.hidden = false;
  const callbacks: Window = view;
  let activeWidth = 0;
  let removeUnit: (() => void) | undefined;
  let stopped = false;

  function stop() {
    stopped = true;
    observer.disconnect();
    doc.removeEventListener("visibilitychange", sync);
    removeUnit?.();
  }

  function sync() {
    if (stopped || doc.hidden || !slot.isConnected) return;
    // CSS reserves a native format before hydration. Ignore changes within a size band.
    const width = slot.clientWidth;
    if (activeWidth === width) return;
    removeUnit?.();
    removeUnit = undefined;
    activeWidth = width;
    const unit = units.get(width);
    if (!unit) return;

    const ins = doc.createElement("ins");
    ins.className = "kakao_ad_area";
    ins.style.display = "none";
    ins.dataset.adUnit = unit.id;
    ins.dataset.adWidth = String(width);
    ins.dataset.adHeight = String(unit.height);

    const script = doc.createElement("script");
    script.type = "text/javascript";
    script.async = true;
    script.src = "https://t1.kakaocdn.net/kas/static/ba.min.js";
    const callback = `econorankNoAd${++sequence}` as const;
    const fail = () => {
      if (stopped || ins.parentElement !== slot) return;
      stop();
      host.hidden = true;
    };
    callbacks[callback] = (element) => { if (element === ins) fail(); };
    ins.dataset.adOnfail = callback;
    script.onerror = fail;
    removeUnit = () => {
      script.onerror = null;
      delete callbacks[callback];
      slot.replaceChildren();
    };
    // The SDK scans for the ins tag when it runs, including on client navigation.
    slot.append(ins, script);
  }

  // First delivery is asynchronous, so a cancelled Strict Mode mount creates no request.
  const observer = new view.ResizeObserver(sync);
  observer.observe(slot);
  doc.addEventListener("visibilitychange", sync);
  return stop;
}
