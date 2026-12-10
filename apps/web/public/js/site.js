// Perilaku umum website (dipasang di semua halaman).
(function () {
  var API = (document.body.dataset.api || "https://webapi.remora.co.id") + "/client";

  // Popup WhatsApp
  window.openWaPopup = function () {
    document.getElementById("waPopup").classList.add("active");
  };
  window.closeWaPopup = function (event) {
    if (!event || event.target.id === "waPopup") document.getElementById("waPopup").classList.remove("active");
  };

  // Tombol "Selengkapnya" di bagian layanan beranda
  window.toggleDetail = function (id, btn) {
    var detail = document.getElementById(id);
    var shortText = btn.closest(".ps-4") && btn.closest(".ps-4").querySelector(".short-text");
    detail.classList.toggle("expanded");
    var open = detail.classList.contains("expanded");
    if (shortText) shortText.classList.toggle("hidden", open);
    btn.innerHTML = open ? "▲ Tutup" : "Selengkapnya";
  };

  // Catat kunjungan halaman. Detail (asal kunjungan, browser) hanya bila pengunjung mengizinkan cookie analitik.
  window.remoraTrack = function () {
    if (window.__tracked) return;
    window.__tracked = true;
    var c = window.remoraConsent ? window.remoraConsent() : null;
    fetch(API.replace(/\/client$/, "") + "/public/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location.pathname, referrer: document.referrer, anon: !(c && c.analytics) }),
      keepalive: true,
    }).catch(function () {});
  };
  if (navigator.webdriver !== true) window.remoraTrack();

  // Carousel produk unggulan
  if (window.jQuery && jQuery.fn.owlCarousel) {
    jQuery("#superior-products-wrapper").owlCarousel({
      loop: true, margin: 30, nav: false, autoplay: true, smartSpeed: 1000,
      responsive: { 0: { items: 1 }, 768: { items: 2 }, 992: { items: 3 } },
    });
  }

  // Form Gabung Mitra
  var form = document.getElementById("form-partner");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var box = document.getElementById("response-message");
      var show = function (cls, text) {
        if (!box) return alert(text);
        box.innerHTML = "";
        var div = document.createElement("div");
        div.className = "alert " + cls;
        div.textContent = text;
        box.appendChild(div);
      };
      var btn = form.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      fetch(API + "/requestpartner", { method: "POST", body: new FormData(form) })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.status === 99) { show("alert-success", data.pesan); form.reset(); }
          else show("alert-warning", data.pesan || "Terjadi kesalahan.");
        })
        .catch(function () { show("alert-danger", "Gagal mengirim permintaan."); })
        .finally(function () { if (btn) btn.disabled = false; });
    });
  }

  // Tombol salin link (detail artikel)
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      navigator.clipboard.writeText(b.dataset.copy).then(function () { alert("Link berhasil disalin!"); });
    });
  });
})();
