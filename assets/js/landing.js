/* ==========================================================================
   산곡역자이힐스테이트하늘채 — 당근 전용 고전환 랜딩 (2026-12-18)
   · 방문예약 폼: 기존 eruda.kr 자체 폼과 같은 구글폼 백엔드 + 유입경로 자동 기록
   · GA4(G-5RS30373VJ): page_view 의 utm_content 자동 수집 + 접수 시 generate_lead
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------------------------------------------------------
     구글폼 (apt.eruda.kr 자체 폼과 같은 폼·필드)
     접수 즉시 Apps Script 이메일·텔레그램 알림이 같은 응답을 읽습니다.
  ---------------------------------------------------------------- */
  var GF = {
    action: "https://docs.google.com/forms/d/e/1FAIpQLSdqUy4WBMFuWrciAhOCYx-BhXFupqbf_LggzlmqCD-ial2TWQ/formResponse",
    entry: {
      name: "entry.1323426107",
      phone: "entry.1738718895",
      when: "entry.1263458129",
      agree: "entry.78958199",
      utm: "entry.116777553"
    }
  };

  /* ── 유입경로 = 접속 도메인 | utm_source·medium·campaign·content …
     당근 예) https://xxx/?utm_source=daangn&utm_medium=paid_social&utm_campaign=sgxh_video&utm_content=SGXH_D_VPRICEALL001
       → "도메인 | daangn·medium=paid_social·campaign=sgxh_video·content=SGXH_D_VPRICEALL001"
     같은 사이트 안에서는 30일간 값이 유지됩니다. (기존 eruda.kr 사이트와 동일 로직) */
  var SRC = (function () {
    var PARAM_KEYS = [["utm_source", ""], ["utm_medium", "medium="], ["utm_campaign", "campaign="],
                      ["utm_content", "content="], ["utm_term", "term="], ["n_media", "media="],
                      ["n_keyword", "keyword="], ["n_query", "query="]];
    var STORE = "sgxi_src_v2";
    function clean(v, max) {
      return String(v == null ? "" : v).trim().slice(0, max || 32).replace(/[^0-9A-Za-z\uAC00-\uD7A3._\-]/g, "");
    }
    var host = "";
    try { host = String(location.hostname || "").replace(/^www\./, "").slice(0, 40); } catch (e) {}

    var bits = [];
    try {
      var q = new URLSearchParams(location.search);
      PARAM_KEYS.forEach(function (kv) {
        var v = clean(q.get(kv[0]), 32);
        v = v ? kv[1] + v : "";
        if (v && bits.indexOf(v) < 0) bits.push(v);
      });
      if (!q.get("utm_source")) {
        var cv = clean(q.get("c"), 32);
        if (cv && bits.indexOf(cv) < 0) bits.unshift(cv);
      }
    } catch (e2) {}

    var stored = null;
    try { stored = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e3) { stored = null; }
    if (stored && (!stored.t || (Date.now() - stored.t) > 30 * 864e5)) stored = null;
    if (stored && stored.host && stored.host !== host) stored = null;

    function fromRef(r) {
      if (!r) return "";
      var h = "";
      try { h = new URL(r).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
      if (h === host) return "";
      if (/(^|\.)naver\.com$|naver\.me$/.test(h)) return h.indexOf("blog.") === 0 ? "네이버블로그" : "네이버";
      if (/(^|\.)google\./.test(h)) return "구글";
      if (/(^|\.)instagram\.com$|(^|\.)facebook\.com$|fb\.me$/.test(h)) return "인스타그램";
      if (/(^|\.)daangn\.com$|karrotmarket\.com$/.test(h)) return "당근";
      if (/(^|\.)kakao\.com$/.test(h)) return "카카오톡";
      if (/(^|\.)youtube\.com$|youtu\.be$/.test(h)) return "유튜브";
      if (/(^|\.)tistory\.com$/.test(h)) return "블로그";
      if (/(^|\.)daum\.net$|(^|\.)nate\.com$/.test(h)) return "다음";
      return h.slice(0, 24);
    }

    var detail = bits.length ? bits.join("·") : "";
    if (!detail) detail = (stored && stored.detail) ? stored.detail : (fromRef(document.referrer) || "직접(링크)");
    var value = (host ? host + " | " : "") + detail;
    value = value.slice(0, 120);  /* 당근 utm_content 18자(예: SGXH_D_VPRICEALL001)까지 잘리지 않게 120자 */
    try {
      if (bits.length || !stored) localStorage.setItem(STORE, JSON.stringify({ host: host, detail: detail, t: Date.now() }));
    } catch (e4) {}
    return { value: value, host: host, detail: detail };
  })();

  function send(formBody) {
    if (typeof fetch !== "function") return Promise.reject(new Error("fetch unsupported"));
    return fetch(GF.action, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: formBody
    });
  }

  /* 방문예약(날짜·시간 포함) */
  function sendReservation(p) {
    var parts = [];
    function add(k, v) { parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(v)); }
    add(GF.entry.name, p.name);
    add(GF.entry.phone, p.phone);
    add(GF.entry.when + "_year", p.year);
    add(GF.entry.when + "_month", p.month);
    add(GF.entry.when + "_day", p.day);
    add(GF.entry.when + "_hour", p.hour);
    add(GF.entry.when + "_minute", p.minute);
    add(GF.entry.agree, "동의합니다");
    if (GF.entry.utm && SRC.value) add(GF.entry.utm, SRC.value);
    add("fvv", "1");
    add("pageHistory", "0");
    return send(parts.join("&"));
  }

  function digits(v) { return String(v || "").replace(/[^0-9]/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mark(el, bad) { if (!el) return; if (bad) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
  function phoneOk(v) { var d = digits(v); return d.length >= 10 && d.length <= 11 && /^0/.test(d); }
  function pad2(n) { return ("0" + n).slice(-2); }

  /* ---------------------------------------------------------------
     헤더 그림자
  ---------------------------------------------------------------- */
  var topbar = document.getElementById("topbar");
  function onScroll() {
    if (!topbar) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    topbar.classList.toggle("on", y > 4);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------------------------------------------------------
     접수 완료 모달
  ---------------------------------------------------------------- */
  var done = document.getElementById("done");
  var doneTitle = document.getElementById("doneTitle");
  var doneSub = document.getElementById("doneSub");
  var doneSummary = document.getElementById("doneSummary");
  var lastFocus = null;

  function openDone() {
    if (!done) return;
    lastFocus = document.activeElement;
    done.hidden = false;
    document.body.classList.add("locked");
    var b = done.querySelector("[data-close]");
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeDone() {
    if (!done || done.hidden) return;
    done.hidden = true;
    document.body.classList.remove("locked");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  if (done) {
    done.querySelectorAll("[data-close]").forEach(function (el) {
      if (el.classList.contains("modal-bg")) el.addEventListener("click", closeDone);
      else el.addEventListener("click", closeDone);
    });
  }

  /* ---------------------------------------------------------------
     방문예약 폼 (상단·하단 2개)
  ---------------------------------------------------------------- */
  function initForm(formEl, loc) {
    if (!formEl) return;
    var nm = formEl.querySelector('[name="name"]');
    var hp = formEl.querySelector('[name="phone"]');
    var dy = formEl.querySelector('[name="date"]');
    var tm = formEl.querySelector('[name="time"]');
    var ag = formEl.querySelector('[name="agree"]');
    var eAgree = formEl.querySelector(".err-agree");
    var eForm = formEl.querySelector(".err-form");
    var submitBtn = formEl.querySelector(".submit");
    var sending = false;

    try {
      var t = new Date();
      var iso = t.getFullYear() + "-" + pad2(t.getMonth() + 1) + "-" + pad2(t.getDate());
      dy.min = iso;
    } catch (e) {}

    [nm, hp, dy, tm].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true" && el.value) mark(el, false); });
      el.addEventListener("change", function () { if (el.value) mark(el, false); });
    });
    if (ag) ag.addEventListener("change", function () { if (ag.checked && eAgree) eAgree.textContent = ""; });

    formEl.addEventListener("submit", function (e) {
      e.preventDefault();
      if (eForm) eForm.textContent = "";
      if (eAgree) eAgree.textContent = "";

      var nameOk = nm.value.trim().length >= 2;
      var pOk = phoneOk(hp.value);
      var dOk = !!dy.value;
      var tOk = !!tm.value;
      mark(nm, !nameOk); mark(hp, !pOk); mark(dy, !dOk); mark(tm, !tOk);
      if (!nameOk) eForm.textContent = "성함을 2자 이상 입력해 주세요.";
      else if (!pOk) eForm.textContent = "휴대전화번호를 정확히 입력해 주세요.";
      else if (!dOk) eForm.textContent = "방문 희망일을 선택해 주세요.";
      else if (!tOk) eForm.textContent = "방문 희망 시간을 선택해 주세요.";
      if (!ag.checked && eAgree) eAgree.textContent = "개인정보 수집 및 이용에 동의해 주세요.";

      if (!nameOk || !pOk || !dOk || !tOk || !ag.checked) {
        var bad = formEl.querySelector('[aria-invalid="true"]');
        var target = bad || (!ag.checked ? ag : null);
        if (target) {
          if (target.scrollIntoView) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
          try { target.focus({ preventScroll: true }); } catch (er) {}
        }
        return;
      }
      if (sending) return;

      try {
        var last = Number(localStorage.getItem("sgxi_last_lead") || 0);
        if (Date.now() - last < 30000) { eForm.textContent = "방금 접수되었습니다. 잠시 후 다시 시도해 주세요."; return; }
      } catch (e2) {}

      var dp = dy.value.split("-"), tp = tm.value.split(":");
      var payload = {
        name: nm.value.trim(),
        phone: hp.value.trim(),
        year: Number(dp[0]), month: Number(dp[1]), day: Number(dp[2]),
        hour: Number(tp[0] || 0), minute: Number(tp[1] || 0)
      };
      var timeLabel = tm.options && tm.selectedIndex >= 0 ? tm.options[tm.selectedIndex].text : tm.value;
      var dateLabel = dp[0] + "년 " + Number(dp[1]) + "월 " + Number(dp[2]) + "일 " + timeLabel;

      sending = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "접수 중…"; }

      sendReservation(payload).then(function () {
        try { localStorage.setItem("sgxi_last_lead", String(Date.now())); } catch (e3) {}
        if (doneSummary) {
          doneSummary.innerHTML = [
            ["성함", payload.name],
            ["연락처", payload.phone],
            ["방문 희망", dateLabel]
          ].map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("");
        }
        if (doneTitle) doneTitle.textContent = "방문예약이 접수되었습니다";
        if (doneSub) doneSub.innerHTML = "담당자가 확인 후 순차적으로 연락드립니다.<br />급하신 경우 분양문의 <b>1800-8919</b>로 연락 주세요.";
        formEl.reset();
        openDone();
        try {
          if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { form_location: loc, currency: "KRW", value: 0 });
        } catch (e4) {}
      }, function () {
        if (doneTitle) doneTitle.textContent = "접수하지 못했습니다";
        if (doneSub) doneSub.innerHTML = "네트워크 상태를 확인하신 뒤 다시 한 번 신청해 주시거나,<br />분양문의 <b>1800-8919</b>로 연락 주세요.";
        if (doneSummary) doneSummary.innerHTML = "";
        openDone();
      }).then(function () {
        sending = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "방문예약 신청하기"; }
      });
    });
  }

  initForm(document.getElementById("tForm"), "상단");
  initForm(document.getElementById("bForm"), "하단");

  /* ---------------------------------------------------------------
     확대 보기 (사진 · 평면도 공용)
  ---------------------------------------------------------------- */
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbCap = document.getElementById("lbCap");
  var lbCount = document.getElementById("lbCount");
  var lbPrev = document.getElementById("lbPrev");
  var lbNext = document.getElementById("lbNext");
  var lbItems = [], lbIdx = 0, lbFromGallery = false;

  function renderLB() {
    var it = lbItems[lbIdx];
    if (!it) return;
    lbImg.src = it.src;
    lbImg.alt = it.cap || "";
    lbCap.textContent = it.cap || "";
    var multi = lbItems.length > 1;
    lbCount.textContent = multi ? (lbIdx + 1) + " / " + lbItems.length : "";
    lbPrev.hidden = !multi;
    lbNext.hidden = !multi;
  }
  function openLB(items, idx) {
    if (!lb || !items || !items.length) return;
    lbItems = items; lbIdx = idx || 0;
    renderLB();
    lb.hidden = false;
    document.body.classList.add("locked");
  }
  function closeLB() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.classList.remove("locked");
  }
  function stepLB(dir) {
    if (!lbItems.length) return;
    lbIdx = (lbIdx + dir + lbItems.length) % lbItems.length;
    renderLB();
  }
  if (lb) {
    lb.querySelectorAll("[data-lb-close]").forEach(function (el) { el.addEventListener("click", closeLB); });
    lbPrev.addEventListener("click", function () { stepLB(-1); });
    lbNext.addEventListener("click", function () { stepLB(1); });
  }
  document.addEventListener("keydown", function (e) {
    if (!lb || lb.hidden) {
      if (e.key === "Escape" && done && !done.hidden) closeDone();
      return;
    }
    if (e.key === "Escape") closeLB();
    else if (e.key === "ArrowLeft") stepLB(-1);
    else if (e.key === "ArrowRight") stepLB(1);
  });

  /* ---------------------------------------------------------------
     평면 안내 탭 (평수 4개 → 타입 9개)
  ---------------------------------------------------------------- */
  var stabs = $$(".stab");
  var utabs = $$(".utab");
  var uGroups = $$(".utab-group");
  var planPanels = $$(".planpanel");

  function showPlan(type) {
    if (!type) return;
    var size = type.slice(0, 2);
    stabs.forEach(function (s) {
      var on = s.getAttribute("data-size") === size;
      s.setAttribute("aria-selected", on ? "true" : "false");
      s.tabIndex = on ? 0 : -1;
    });
    uGroups.forEach(function (g) { g.hidden = g.getAttribute("data-size") !== size; });
    utabs.forEach(function (u) {
      var on = u.getAttribute("data-type") === type;
      u.setAttribute("aria-selected", on ? "true" : "false");
      u.tabIndex = on ? 0 : -1;
    });
    planPanels.forEach(function (p) { p.hidden = p.id !== "pp-" + type; });
  }
  stabs.forEach(function (s) {
    s.addEventListener("click", function () {
      var grp = document.querySelector('.utab-group[data-size="' + s.getAttribute("data-size") + '"]');
      var first = grp ? grp.querySelector(".utab") : null;
      if (first) showPlan(first.getAttribute("data-type"));
    });
  });
  utabs.forEach(function (u) {
    u.addEventListener("click", function () { showPlan(u.getAttribute("data-type")); });
  });
  showPlan("59A");

  /* 평면도 확대 */
  $$(".planzoom").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openLB([{ src: btn.getAttribute("data-src"), cap: btn.getAttribute("data-cap") || "" }], 0);
      lbFromGallery = false;
    });
  });

  /* ---------------------------------------------------------------
     세대 내부 사진 슬라이드
  ---------------------------------------------------------------- */
  var galTabs = $$(".gtab");
  var gTracks = $$(".gtrack");
  var gThumbGroups = $$(".gthumbs");
  var gStage = document.getElementById("gstage");
  var gPrev = document.getElementById("gPrev");
  var gNext = document.getElementById("gNext");
  var gCount = document.getElementById("gCount");
  var gTypes = galTabs.map(function (t) { return t.getAttribute("data-gtype"); });
  var gActive = gTypes[0] || null;
  var gIndex = {};

  function gTrack(type) { return document.querySelector('.gtrack[data-gtype="' + type + '"]'); }
  function gSlides(type) { var tr = gTrack(type); return tr ? $$(".gslide", tr) : []; }

  function gUpdate(type) {
    var tr = gTrack(type);
    var n = gSlides(type).length;
    if (!tr || !n) return;
    var i = Math.max(0, Math.min(gIndex[type] || 0, n - 1));
    gIndex[type] = i;
    tr.style.transform = "translateX(" + (-i * 100) + "%)";
    if (type !== gActive) return;

    if (gCount) gCount.innerHTML = "<b>" + (i + 1) + "</b> / " + n;
    if (gPrev) gPrev.disabled = (i === 0);
    if (gNext) gNext.disabled = (i === n - 1);

    var box = document.querySelector('.gthumbs[data-gtype="' + type + '"]');
    if (box) {
      var ths = box.children;
      for (var k = 0; k < ths.length; k++) ths[k].setAttribute("aria-current", k === i ? "true" : "false");
      if (ths[i]) {
        try { box.scrollTo({ left: Math.max(0, ths[i].offsetLeft - box.clientWidth / 2 + ths[i].clientWidth / 2), behavior: reduceMotion ? "auto" : "smooth" }); } catch (e) {}
      }
    }
  }

  function selectGType(type) {
    if (!gTrack(type)) return;
    gActive = type;
    if (gIndex[type] == null) gIndex[type] = 0;
    galTabs.forEach(function (t) {
      var on = t.getAttribute("data-gtype") === type;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    gTracks.forEach(function (tr) { tr.hidden = tr.getAttribute("data-gtype") !== type; });
    gThumbGroups.forEach(function (tg) { tg.hidden = tg.getAttribute("data-gtype") !== type; });
    gUpdate(type);
  }

  galTabs.forEach(function (t) {
    t.addEventListener("click", function () { selectGType(t.getAttribute("data-gtype")); });
  });
  if (gPrev) gPrev.addEventListener("click", function () { if (gActive&&(gIndex[gActive]||0)>0) { gIndex[gActive]--; gUpdate(gActive); } });
  if (gNext) gNext.addEventListener("click", function () { if (gActive&&(gIndex[gActive]||0)<gSlides(gActive).length-1) { gIndex[gActive]++; gUpdate(gActive); } });

  /* 썸네일 클릭 */
  gThumbGroups.forEach(function (box) {
    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".gthumb") : null;
      if (!b) return;
      var type = box.getAttribute("data-gtype");
      gIndex[type] = Number(b.getAttribute("data-idx")) || 0;
      if (type !== gActive) selectGType(type); else gUpdate(type);
    });
  });

  /* 큰 사진 열기 */
  gTracks.forEach(function (tr) {
    var type = tr.getAttribute("data-gtype");
    tr.addEventListener("click", function (e) {
      var openBtn = e.target.closest ? e.target.closest(".gopen") : null;
      if (!openBtn) return;
      var slides = gSlides(type);
      var items = slides.map(function (s) { return { src: s.getAttribute("data-src"), cap: s.getAttribute("data-cap") || "" }; });
      var slide = openBtn.closest(".gslide");
      var idx = slides.indexOf(slide);
      lbFromGallery = true;
      openLB(items, idx < 0 ? 0 : idx);
    });
  });

  /* 좌우 스와이프 */
  if (gStage) {
    var sx = 0, sy = 0, tracking = false;
    gStage.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    gStage.addEventListener("touchend", function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) || !gActive) return;
      var n = gSlides(gActive).length, i = gIndex[gActive] || 0;
      if (dx < 0 && i < n - 1) { gIndex[gActive] = i + 1; gUpdate(gActive); }
      else if (dx > 0 && i > 0) { gIndex[gActive] = i - 1; gUpdate(gActive); }
    }, { passive: true });
  }

  if (gActive) selectGType(gActive);

  /* ---------------------------------------------------------------
     방문예약 앵커 클릭 시 해당 폼 첫 칸으로 포커스
  ---------------------------------------------------------------- */
  $$('a[href="#booking-bottom"], a[href="#booking-top"]').forEach(function (a) {
    a.addEventListener("click", function () {
      var target = a.getAttribute("href") === "#booking-bottom" ? "b-name" : "t-name";
      window.setTimeout(function () {
        var el = document.getElementById(target);
        if (el) { try { el.focus({ preventScroll: true }); } catch (e) {} }
      }, reduceMotion ? 60 : 600);
    });
  });

  /* ---------------------------------------------------------------
     전화 연결 클릭 GA4 이벤트
  ---------------------------------------------------------------- */
  $$('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener("click", function () {
      try { if (typeof window.gtag === "function") window.gtag("event", "contact_call", { method: "tel" }); } catch (e) {}
    });
  });
})();
