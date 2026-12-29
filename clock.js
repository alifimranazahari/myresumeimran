// --- 1. JAM LIVE ---
function kemaskiniMasa() {
  const elemenJam = document.getElementById("jam-live");
  if (!elemenJam) return;

  const sekarang = new Date();
  const pilihan = {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  };

  elemenJam.textContent = sekarang.toLocaleString('en-MY', pilihan);
}

kemaskiniMasa();
setInterval(kemaskiniMasa, 1000);

// --- 2. TUKAR WARNA NAV SECARA AUTOMATIK IKUT PAGE SEMASA ---
const halamanSemasa = window.location.pathname.split("/").pop() || "home.html";
const pautanNav = document.querySelectorAll("#navbar a");

pautanNav.forEach(link => {
  link.classList.remove("active");
  if (link.getAttribute("href") === halamanSemasa) {
    link.classList.add("active");
  }
});

// --- 3. POP-UP SELAMAT DATANG (KELUAR SEKALI SAHAJA) ---
function tutupPopup() {
  const popup = document.getElementById("welcomePopup");
  if (popup) {
    popup.style.display = "none";
    sessionStorage.setItem("popupDitutup", "ya");
  }
}

window.addEventListener("DOMContentLoaded", function () {
  const popup = document.getElementById("welcomePopup");
  if (popup && sessionStorage.getItem("popupDitutup") === "ya") {
    popup.style.display = "none";
  }

  const closeBtn = document.getElementById("closePopup");
  if (closeBtn) {
    closeBtn.addEventListener("click", tutupPopup);
  }
});

// Terapkan tema yang disimpan sebaik sahaja halaman dimuatkan
window.addEventListener("DOMContentLoaded", function () {
  const temaSimpanan = localStorage.getItem("temaPilihan");
  if (temaSimpanan === "dark") {
    document.body.classList.add("dark-mode");
    kemaskiniButangTema(true);
  } else {
    kemaskiniButangTema(false);
  }
});

// --- 5. LIGHTBOX GALLERY (TEKAN GAMBAR JADI BESAR) ---
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");

if (lightbox && lightboxImg) {
  document.querySelectorAll(".gallery-card img").forEach(img => {
    img.addEventListener("click", () => {
      lightboxImg.src = img.src;
      if (lightboxCaption) {
        lightboxCaption.textContent = img.alt || "";
      }
      lightbox.classList.add("show");
    });
  });

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox || e.target.classList.contains("lightbox-close")) {
      lightbox.classList.remove("show");
    }
  });
}

function tutupLightbox() {
  if (lightbox) {
    lightbox.classList.remove("show");
  }
}

function kemaskiniButangTema(isDark) {
  const btn = document.getElementById("toggleTema");
  if (btn) btn.textContent = isDark ? "Light Mode" : "Dark Mode";
}