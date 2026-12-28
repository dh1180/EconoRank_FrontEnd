import test from "node:test";
import assert from "node:assert/strict";
import { attachAdFit } from "../src/lib/adfit.ts";

// A disconnected test environment: generated scripts are plain objects, never executed.
function fixture(hostname = "econorank.com") {
  const view = {
    location: { hostname },
    ResizeObserver: class {
      constructor(sync) { this.sync = sync; }
      observe() { view.resize = this.sync; }
      disconnect() { delete view.resize; }
    },
  };
  view.top = view;
  const doc = {
    defaultView: view,
    createElement: tag => ({ tag, style: {}, dataset: {} }),
    addEventListener(name, fn) { this[name] = fn; },
    removeEventListener(name, fn) { if (fn === this[name]) delete this[name]; },
  };
  const slot = {
    ownerDocument: doc, parentElement: {}, isConnected: true, children: [], requests: 0,
    append(...nodes) {
      this.requests++;
      for (const node of nodes) node.parentElement = this;
      this.children.push(...nodes);
    },
    replaceChildren() {
      for (const node of this.children) node.parentElement = null;
      this.children = [];
    },
  };
  return { view, slot, doc, resize(width) { slot.clientWidth = width; view.resize?.(); } };
}

test("AdFit keeps one native format, cleans up on navigation and ignores stale failures", () => {
  const { slot, view, resize, doc } = fixture();
  const stop = attachAdFit(slot);
  resize(0);
  assert.equal(slot.requests, 0);
  resize(320);
  const [mobile, script] = slot.children;
  assert.equal(mobile.className, "kakao_ad_area");
  assert.equal(mobile.dataset.adUnit, "DAN-GZsJ9BKdXaicSPHL");
  assert.equal(mobile.dataset.adHeight, "100");
  assert.equal(script.src, "https://t1.kakaocdn.net/kas/static/ba.min.js");
  assert.ok(script.async);
  const stale = view[mobile.dataset.adOnfail];
  resize(320);
  doc.visibilitychange();
  assert.equal(slot.requests, 1);
  resize(728);
  stale(mobile);
  assert.equal(view[mobile.dataset.adOnfail], undefined);
  assert.equal(slot.children.length, 2);
  const desktop = slot.children[0];
  assert.equal(desktop.dataset.adUnit, "DAN-6SGsdygjcd5OgbRH");
  assert.equal(desktop.dataset.adWidth, "728");
  assert.equal(desktop.dataset.adHeight, "90");
  stop();
  assert.equal(slot.children.length, 0);
  assert.equal(doc.visibilitychange, undefined);
  assert.equal(view[desktop.dataset.adOnfail], undefined);
  assert.equal(view.resize, undefined);
});

test("AdFit collapses unavailable inventory and blocked scripts without retries", () => {
  for (const blocked of [false, true]) {
    const { slot, view, resize } = fixture();
    const stop = attachAdFit(slot);
    resize(300);
    const [ins, script] = slot.children;
    assert.equal(ins.dataset.adUnit, "DAN-vqbzjFdcxb2rNUia");
    assert.equal(ins.dataset.adHeight, "250");
    if (blocked) script.onerror();
    else view[ins.dataset.adOnfail](ins);
    resize(300);
    assert.equal(slot.requests, 1);
    assert.equal(slot.parentElement.hidden, true);
    assert.equal(slot.children.length, 0);
    stop();
  }
});

test("AdFit skips preview origins, frames, background tabs and cancelled mounts", () => {
  for (const host of ["localhost", "econorank.com.example.org", "econorank.com"]) {
    const { slot, view, resize } = fixture(host);
    if (host === "econorank.com") view.top = {};
    assert.equal(attachAdFit(slot), undefined);
    resize(728);
    assert.equal(slot.requests, 0);
  }
  const { slot, view, doc, resize } = fixture("www.econorank.com");
  const stop = attachAdFit(slot);
  const pending = view.resize;
  stop();
  slot.clientWidth = 320;
  pending();
  assert.equal(slot.requests, 0);
  doc.hidden = true;
  const cleanup = attachAdFit(slot);
  resize(320);
  assert.equal(slot.requests, 0);
  doc.hidden = false;
  doc.visibilitychange();
  assert.equal(slot.requests, 1);
  cleanup();
});
