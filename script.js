/* ========= EDIT YOUR CONTENT HERE ========= */
const CONTACT_EMAIL = "kazinazmulmail@gmail.com";

// status: "current" | "past". image: path like "assets/projects/board1.jpg" (optional).
// Without an image, a generated board thumbnail is shown.
const PROJECTS = [
  {
    title: "Innovus place-and-route flow",
    status: "current",
    desc: "Studying a Cadence Innovus flow from synthesized netlist to final layout on a 45nm library.",
    tags: ["Cadence Innovus", "TCL", "Physical design"],
    link: ""
  },
  {
    title: "Your current PCB project",
    status: "current",
    desc: "Replace this with a board you're working on: purpose, layers, key components.",
    tags: ["KiCad", "4-layer", "Mixed-signal"],
    image: "",
    link: ""
  },
  {
    title: "16-bit RISC processor",
    status: "past",
    desc: "A 16-bit RISC processor designed and verified in Verilog.",
    tags: ["Verilog", "Digital design", "Simulation"],
    link: "https://github.com/knazmulhasan"
  },
  {
    title: "Stand-alone PV system sizing",
    status: "past",
    desc: "Sizing of panels, battery and inverter for a stand-alone household solar system.",
    tags: ["Solar PV", "System design", "Analysis"],
    link: "https://github.com/knazmulhasan"
  },
  {
    title: "Your past PCB project",
    status: "past",
    desc: "Replace this with a finished board: what it does, tools used, what you learned.",
    tags: ["Altium", "2-layer", "Power"],
    image: "",
    link: ""
  }
];
/* ========================================== */

const $ = (s, el = document) => el.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- Seeded generator for thumbnails ---- */
function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507)) >>> 0) / 4294967296;
}

function thumbSVG(title) {
  const r = seeded(title), g = 20;
  let paths = "", pads = "";
  for (let i = 0; i < 9; i++) {
    let x = Math.floor(r() * 16) * g, y = Math.floor(r() * 10) * g;
    let d = `M${x} ${y}`;
    pads += `<circle cx="${x}" cy="${y}" r="3.5" class="p"/>`;
    for (let s = 0; s < 3; s++) {
      const dir = Math.floor(r() * 4), len = (1 + Math.floor(r() * 4)) * g;
      if (dir === 0) x += len; else if (dir === 1) y += len;
      else if (dir === 2) { x += len / 2; y += len / 2; } else { x += len / 2; y -= len / 2; }
      d += ` L${x} ${y}`;
    }
    pads += `<circle cx="${x}" cy="${y}" r="3.5" class="p"/>`;
    paths += `<path d="${d}" class="t"/>`;
  }
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <style>.t{fill:none;stroke:#E3A15B;stroke-width:1.6;stroke-linejoin:round;opacity:.85}.p{fill:#0A1B18;stroke:#E3A15B;stroke-width:1.4}</style>
    ${paths}${pads}</svg>`;
}

/* ---- Projects ---- */
const grid = $("#grid");
function renderProjects(filter = "all") {
  grid.innerHTML = "";
  PROJECTS.filter(p => filter === "all" || p.status === filter).forEach(p => {
    const card = document.createElement("article");
    card.className = "card";
    const thumb = p.image
      ? `<img src="${p.image}" alt="${p.title} board" loading="lazy">`
      : thumbSVG(p.title);
    card.innerHTML = `
      <div class="thumb">${thumb}</div>
      <div class="card-body">
        <span class="status ${p.status}">${p.status === "current" ? "In progress" : "Completed"}</span>
        <h3></h3>
        <p></p>
        <div class="tags">${p.tags.map(t => `<span></span>`).join("")}</div>
        ${p.link ? `<a class="more" href="${p.link}" target="_blank" rel="noopener">View project</a>` : ""}
      </div>`;
    $("h3", card).textContent = p.title;
    $("p", card).textContent = p.desc;
    card.querySelectorAll(".tags span").forEach((el, i) => (el.textContent = p.tags[i]));
    grid.appendChild(card);
  });
}
renderProjects();

document.querySelectorAll(".chip").forEach(chip =>
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach(c => {
      c.classList.toggle("active", c === chip);
      c.setAttribute("aria-selected", c === chip);
    });
    renderProjects(chip.dataset.filter);
  })
);

/* ---- Nav ---- */
const toggle = $(".nav-toggle"), menu = $("#menu");
toggle.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
menu.addEventListener("click", e => {
  if (e.target.tagName === "A") { menu.classList.remove("open"); toggle.setAttribute("aria-expanded", false); }
});

/* ---- Contact form (opens the visitor's email app) ---- */
$("#mail-link").href = `mailto:${CONTACT_EMAIL}`;
$("#mail-link").textContent = CONTACT_EMAIL;
$("#form").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, note = $("#form-note");
  let ok = true;
  f.querySelectorAll("input,textarea").forEach(el => {
    const bad = !el.value.trim() || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value));
    el.classList.toggle("invalid", bad);
    if (bad) ok = false;
  });
  if (!ok) { note.style.color = "#E26D6D"; note.textContent = "Please fill in all fields with a valid email."; return; }
  const subject = encodeURIComponent(`Portfolio message from ${f.name.value}`);
  const body = encodeURIComponent(`${f.message.value}\n\n${f.name.value}\n${f.email.value}`);
  note.style.color = "";
  note.textContent = "Opening your email app...";
  location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
});

$("#year").textContent = new Date().getFullYear();

/* ---- Hero: PCB traces with signal pulses ---- */
(function board() {
  const cv = $("#board"), ctx = cv.getContext("2d");
  const GRID = 40;
  let W, H, traces, pulses, raf;

  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const r = seeded("knh-board");
    const count = Math.round((W * H) / 38000);
    traces = [];
    for (let i = 0; i < count; i++) {
      let x = Math.floor((W / GRID) * (0.35 + r() * 0.65)) * GRID;
      let y = Math.floor((H / GRID) * r()) * GRID;
      const pts = [[x, y]];
      for (let s = 0; s < 3 + Math.floor(r() * 3); s++) {
        const dir = Math.floor(r() * 4), len = (1 + Math.floor(r() * 4)) * GRID;
        if (dir === 0) x -= len; else if (dir === 1) y += len;
        else if (dir === 2) { x -= len / 2; y += len / 2; } else { x -= len / 2; y -= len / 2; }
        pts.push([x, y]);
      }
      let total = 0;
      const segs = pts.slice(1).map((p, k) => {
        const l = Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]); total += l; return l;
      });
      traces.push({ pts, segs, total });
    }
    pulses = traces.map((t, i) => ({ t, p: r(), speed: 0.06 + r() * 0.08, hue: i % 3 === 0 ? "140,200,255" : "227,161,91" }));
  }

  function at(t, d) {
    let k = 0;
    while (k < t.segs.length - 1 && d > t.segs[k]) { d -= t.segs[k]; k++; }
    const a = t.pts[k], b = t.pts[k + 1], f = d / t.segs[k];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    traces.forEach(t => {
      ctx.beginPath();
      t.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.strokeStyle = "rgba(227,161,91,.22)"; ctx.lineWidth = 2; ctx.stroke();
      [t.pts[0], t.pts[t.pts.length - 1]].forEach(p => {
        ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, 7);
        ctx.fillStyle = "#071513"; ctx.fill(); ctx.strokeStyle = "rgba(227,161,91,.4)"; ctx.stroke();
      });
    });
  }

  let last = 0;
  function frame(ts) {
    const dt = Math.min((ts - last) / 1000, 0.05); last = ts;
    drawStatic();
    pulses.forEach(u => {
      u.p = (u.p + u.speed * dt) % 1;
      const [x, y] = at(u.t, u.p * u.t.total);
      const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
      g.addColorStop(0, `rgba(${u.hue},.95)`); g.addColorStop(1, `rgba(${u.hue},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
    });
    raf = requestAnimationFrame(frame);
  }

  function start() {
    cancelAnimationFrame(raf); build();
    if (reduceMotion) drawStatic(); else raf = requestAnimationFrame(frame);
  }
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(start, 150); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf); else if (!reduceMotion) raf = requestAnimationFrame(frame);
  });
  start();
})();
