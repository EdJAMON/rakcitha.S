// Typing effect
const words = ["clean interfaces.", "web applications.", "user-friendly designs."];
const typed = document.getElementById("typed");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let w = 0, c = 0, deleting = false;
function type() {
  const word = words[w];
  typed.textContent = word.slice(0, c);
  if (!deleting && c === word.length) { deleting = true; return setTimeout(type, 1400); }
  if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; }
  c += deleting ? -1 : 1;
  setTimeout(type, deleting ? 40 : 80);
}
if (reduce) { typed.textContent = words[0]; } else { type(); }

// Mobile menu
const menuBtn = document.getElementById("menuBtn");
const nav = document.getElementById("nav");
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", false);
}));

// Project filter
document.querySelectorAll(".filter").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const f = btn.dataset.filter;
    document.querySelectorAll(".card").forEach(card => {
      card.classList.toggle("hide", f !== "all" && card.dataset.type !== f);
    });
  });
});

// Highlight current section in nav
const links = [...nav.querySelectorAll("a")];
const obs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
    }
  });
}, { rootMargin: "-50% 0px -50% 0px" });
document.querySelectorAll("main section").forEach(s => obs.observe(s));

// Contact form -> opens email app (change the address below)
document.getElementById("contactForm").addEventListener("submit", e => {
  e.preventDefault();
  const n = encodeURIComponent(document.getElementById("name").value);
  const em = encodeURIComponent(document.getElementById("email").value);
  const m = encodeURIComponent(document.getElementById("message").value);
  window.location.href = `mailto:rakcithas4@gmail.com subject=Portfolio message from ${n}&body=${m}%0A%0AFrom: ${n} (${em})`;
});

document.getElementById("year").textContent = new Date().getFullYear();
