(() => {
  "use strict";

  /* ===== Datos del camp (editar acá si cambia algo) ===== */
  const WHATSAPP = "5491141989954"; // WhatsApp de inscripciones
  const DIAS = ["Lun", "Mié", "Jue"]; // confirmado el 2026-12-09
  const SEMANAS = [[4, 6, 7], [11, 13, 14], [18, 20, 21], [25, 27, 28]];
  const GRUPOS = [
    { step: "Step 1", min: 6, max: 8, nombre: "6 a 8 años", horario: "9.30 a 12.30 h", color: "#b9a6f0" },
    { step: "Step 2", min: 9, max: 11, nombre: "9 a 11 años", horario: "9.30 a 12.30 h", color: "#5ccbd3" },
    { step: "Step 3", min: 12, max: 17, nombre: "12 a 17 años", horario: "10.00 a 12.30 h", color: "#4fd17e" },
  ];
  const MODOS = { dia: "Día suelto", semana: "Semana", quincena: "Quincena", mes: "Mes completo" };
  const TODOS = SEMANAS.flat();

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ===== Lamparitas alrededor del cartel ===== */
  const bulbs = $(".marquee__bulbs");
  function placeBulbs() {
    if (!bulbs) return;
    bulbs.innerHTML = "";
    const w = bulbs.clientWidth, h = bulbs.clientHeight, gap = 22;
    const pts = [];
    const nx = Math.max(2, Math.round(w / gap)), ny = Math.max(2, Math.round(h / gap));
    // recorrido en orden (arriba, derecha, abajo, izquierda) para que titilen alternadas
    for (let i = 0; i < nx; i++) pts.push([(i / nx) * w, 0]);
    for (let j = 0; j < ny; j++) pts.push([w, (j / ny) * h]);
    for (let i = nx; i > 0; i--) pts.push([(i / nx) * w, h]);
    for (let j = ny; j > 0; j--) pts.push([0, (j / ny) * h]);
    const frag = document.createDocumentFragment();
    pts.forEach(([x, y]) => { const b = document.createElement("b"); b.style.left = x + "px"; b.style.top = y + "px"; frag.appendChild(b); });
    bulbs.appendChild(frag);
  }
  placeBulbs();
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(placeBulbs, 150); });
  document.fonts && document.fonts.ready.then(placeBulbs);

  /* ===== Chicos ===== */
  const kidsBox = $("#kids");
  let kidSeq = 0;
  function grupoDe(edad) { return GRUPOS.find(g => edad >= g.min && edad <= g.max); }

  function addKid() {
    const id = ++kidSeq;
    const div = document.createElement("div");
    div.className = "kid";
    div.dataset.id = id;
    const edades = Array.from({ length: 14 }, (_, i) => i + 5)
      .map(n => `<option value="${n}">${n} años</option>`).join("");
    div.innerHTML = `
      <div class="kid__head"><b>Artista ${id === 1 ? "" : "#" + kidsBox.children.length + 1}</b></div>
      <div class="row row--kid">
        <label class="field">
          <span>Nombre y apellido</span>
          <input name="kid-nombre" autocomplete="off" required>
          <em class="field__error" hidden>Falta el nombre.</em>
        </label>
        <label class="field">
          <span>Edad</span>
          <select name="kid-edad" required><option value="">—</option>${edades}</select>
          <em class="field__error" hidden>Falta la edad.</em>
        </label>
      </div>
      <p class="kid__group"><i></i><span>Elegí la edad y te decimos el grupo</span></p>
      <div style="margin-top:16px">
        <span class="check__label">¿Ya va a Step by Step durante el año?</span>
        <div class="check">
          ${["No", "Sí, en Tigre", "Sí, en Pilar", "Sí, en Hindú Club"].map((t, i) =>
            `<label><input type="radio" name="kid-sbs-${id}" value="${t}"><span>${t}</span></label>`).join("")}
        </div>
        <em class="field__error kid__sbs-err" hidden>Contanos si ya va a Step by Step.</em>
      </div>`;
    kidsBox.appendChild(div);
    renumber();
    if (id > 1) $("input", div).focus();
    update();
  }

  function renumber() {
    $$(".kid", kidsBox).forEach((k, i, all) => {
      const head = $(".kid__head", k);
      head.innerHTML = `<b>${all.length > 1 ? "Artista " + (i + 1) : "Artista"}</b>` +
        (i > 0 ? `<button type="button" class="kid__remove">Quitar</button>` : "");
    });
  }

  kidsBox.addEventListener("click", e => {
    if (e.target.classList.contains("kid__remove")) {
      e.target.closest(".kid").remove(); renumber(); update();
    }
  });
  $("#add-kid").addEventListener("click", addKid);

  function readKids() {
    return $$(".kid", kidsBox).map(k => {
      const nombre = $("[name=kid-nombre]", k).value.trim();
      const edad = parseInt($("[name=kid-edad]", k).value, 10);
      const sbs = ($("input[type=radio]:checked", k) || {}).value || "";
      return { el: k, nombre, edad, sbs, grupo: grupoDe(edad) };
    });
  }

  /* ===== Calendario ===== */
  const cal = $("#cal");
  let modo = null;      // nada elegido de entrada
  let sel = new Set();

  function buildCal() {
    let html = `<div class="cal__head"><span></span>${DIAS.map(d => `<span>${d}</span>`).join("")}</div>`;
    SEMANAS.forEach((sem, i) => {
      if (i === 2) html += `<div class="cal__q" aria-hidden="true"></div>`;
      html += `<div class="cal__week" data-w="${i}">
        <button type="button" class="cal__wk" data-w="${i}">Semana ${i + 1}</button>
        ${sem.map((d, j) => `<button type="button" class="cal__day" data-d="${d}" aria-pressed="false"><small>${DIAS[j]}</small>${d}</button>`).join("")}
      </div>`;
    });
    cal.innerHTML = html;
  }

  function semanaDe(d) { return SEMANAS.findIndex(s => s.includes(d)); }

  cal.addEventListener("click", e => {
    const day = e.target.closest(".cal__day");
    const wk = e.target.closest(".cal__wk");
    if (!day && !wk) return;
    if (!modo) { modo = "dia"; $("input[name=modo][value=dia]").checked = true; }
    const d = day ? +day.dataset.d : null;
    const w = day ? semanaDe(d) : +wk.dataset.w;
    if (modo === "dia") {
      if (day) sel.has(d) ? sel.delete(d) : sel.add(d);
      else { const all = SEMANAS[w].every(x => sel.has(x)); SEMANAS[w].forEach(x => all ? sel.delete(x) : sel.add(x)); }
    } else if (modo === "semana") {
      sel = new Set(SEMANAS[w]);
    } else if (modo === "quincena") {
      sel = new Set(w < 2 ? [...SEMANAS[0], ...SEMANAS[1]] : [...SEMANAS[2], ...SEMANAS[3]]);
    }
    update(true);
  });

  const hints = {
    dia: "Tocá los días que quieras. Tocá \"Semana\" para marcar los tres de una vez.",
    semana: "Tocá cualquier día de la semana que elijas.",
    quincena: "Tocá un día de la primera o de la segunda quincena.",
    mes: "Las 12 mañanas, del lunes 4 al jueves 28 de enero.",
    null: "Elegí arriba cuántos días, o tocá directamente los días sueltos que quieras.",
  };

  $$("input[name=modo]").forEach(r => r.addEventListener("change", () => {
    modo = r.value;
    if (modo === "mes") sel = new Set(TODOS);
    else if (modo === "semana") sel = new Set(SEMANAS[0]);
    else if (modo === "quincena") sel = new Set([...SEMANAS[0], ...SEMANAS[1]]);
    else sel = new Set();
    update(true);
  }));

  function listar(arr) {
    if (arr.length <= 1) return arr.join("");
    return arr.slice(0, -1).join(", ") + " y " + arr[arr.length - 1];
  }

  const ORD = ["1ra", "2da", "3ra", "4ta"];
  const dd = n => String(n).padStart(2, "0") + "/01";
  function periodo() {
    const d = [...sel].sort((a, b) => a - b);
    if (!d.length) return "";
    if (modo === "mes") return "Mes completo (04/01 - 28/01)";
    if (modo === "quincena") return d[0] === 4 ? "1ra quincena (04/01 - 14/01)" : "2da quincena (18/01 - 28/01)";
    if (modo === "semana") return `${ORD[semanaDe(d[0])]} semana (${dd(d[0])} - ${dd(d[d.length - 1])})`;
    return `Día suelto: ${d.map(dd).join(", ")}`;
  }

  function textoFechas() {
    const d = [...sel].sort((a, b) => a - b);
    if (!d.length) return "";
    if (modo === "mes") return "Mes completo: del 4 al 28 de enero";
    if (modo === "quincena") return d[0] === 4 ? "Primera quincena: del 4 al 14 de enero" : "Segunda quincena: del 18 al 28 de enero";
    if (modo === "semana") return `Semana del ${d[0]} al ${d[d.length - 1]} de enero`;
    return (d.length === 1 ? "Día " : "Días ") + listar(d) + " de enero";
  }

  /* ===== Entrada en vivo ===== */
  const pass = $("#pass");
  const form = $("#form");
  function update(pop) {
    $$(".cal__day", cal).forEach(b => {
      const on = sel.has(+b.dataset.d);
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on);
      b.disabled = modo === "mes";
    });
    $$(".cal__week", cal).forEach(w => w.classList.toggle("is-pickable", modo !== "mes"));
    $("#cal-hint").textContent = hints[modo];
    if (sel.size) $("#err-dias").hidden = true;

    const kids = readKids();
    kids.forEach(k => {
      const g = $(".kid__group", k.el);
      if (k.grupo) { g.innerHTML = `<i style="background:${k.grupo.color}"></i><span>${k.grupo.step} · ${k.grupo.horario}</span>`; }
      else if (k.edad) { g.innerHTML = `<i></i><span>El camp es de 6 a 17 años. Mandalo igual y lo vemos por WhatsApp.</span>`; }
      else { g.innerHTML = `<i></i><span>Elegí la edad y te decimos el grupo</span>`; }
    });

    // "¿Cómo nos conociste?" solo si todos contestaron que todavía no van
    const origen = $("#origen");
    if (origen) origen.hidden = !kids.every(k => k.sbs === "No");
    kids.forEach(k => { if (k.sbs) $(".kid__sbs-err", k.el).hidden = true; });

    // la entrada aparece recién cuando se empieza a completar
    const f = form.elements;
    const empezo = modo || kids.some(k => k.nombre || k.edad || k.sbs) ||
      ["adulto", "adulto2", "cel", "mail"].some(n => f[n].value.trim());
    if (empezo && pass.hidden) { pass.hidden = false; pop = true; }

    const nombres = kids.map(k => k.nombre.split(" ")[0]).filter(Boolean);
    $("#pass-names").textContent = nombres.length ? listar(nombres) : (kids.length > 1 ? "Tus artistas" : "Tu artista");
    $("#pass-kids").innerHTML = kids.filter(k => k.grupo)
      .map(k => `<li style="--c:${k.grupo.color}">${k.grupo.step} · ${k.grupo.nombre}</li>`).join("");
    $("#pass-modo").textContent = MODOS[modo] || "—";
    $("#pass-count").textContent = sel.size || "—";
    $("#pass-dates").textContent = textoFechas() || "Elegí los días en el calendario";
    if (!pass.hidden) placeNotches();
    if (pop && !pass.hidden) { pass.classList.remove("pop"); void pass.offsetWidth; pass.classList.add("pop"); }
  }

  // los recortes de la entrada van a la altura de la línea punteada
  function placeNotches() {
    const shape = $(".pass__shape", pass), tear = $(".pass__tear", pass);
    shape.style.setProperty("--ty", tear.offsetTop + "px");
  }
  addEventListener("resize", () => { if (!pass.hidden) placeNotches(); });

  /* ===== Mensaje y envío ===== */
  form.addEventListener("input", () => update());
  form.addEventListener("change", () => update());

  function mensaje() {
    const f = form.elements;
    const kids = readKids();
    const lineas = kids.map(k => {
      const g = k.grupo ? `${k.grupo.step} (${k.grupo.horario})` : "edad fuera de los grupos, lo charlamos";
      const sbs = k.sbs === "No" ? "todavía no va a SBS" : "ya va a SBS, sede " + k.sbs.replace("Sí, en ", "");
      return `- ${k.nombre}, ${k.edad} años: ${g}. ${sbs[0].toUpperCase() + sbs.slice(1)}.`;
    });
    const plural = kids.length > 1;
    const quien = listar(kids.map(k => k.nombre.split(" ")[0]));
    let t = `Hola! Quiero preinscribir a ${quien} al SBS Broadway Camp (enero 2027, El SUM de Tigre).\n\n`;
    t += `*${plural ? "Chicos" : "Artista"}*\n${lineas.join("\n")}\n\n`;
    t += `*Período:* ${periodo()} (${sel.size} ${sel.size === 1 ? "mañana" : "mañanas"})\n\n`;
    t += `*Adulto responsable 1:* ${f.adulto.value.trim()}\n*Adulto responsable 2:* ${f.adulto2.value.trim()}\n`;
    t += `*Celular:* ${f.cel.value.trim()}\n*Correo:* ${f.mail.value.trim()}\n`;
    if (f.salud.value.trim()) t += `*Salud / alergias:* ${f.salud.value.trim()}\n`;
    if (!$("#origen").hidden) {
      const o = (form.querySelector("input[name=origen]:checked") || {}).value;
      const quien = f.origen_quien.value.trim();
      if (o || quien) t += `*Cómo nos conoció:* ${[o, quien].filter(Boolean).join(". ")}\n`;
    }
    if (f.comentario.value.trim()) t += `*Comentario:* ${f.comentario.value.trim()}\n`;
    t += `\n¿Me pasan el valor y los datos para la seña? Gracias!`;
    return t;
  }

  function setBad(input, bad) {
    const field = input.closest(".field");
    field.classList.toggle("is-bad", bad);
    const err = $(".field__error", field);
    if (err) err.hidden = !bad;
    input.setAttribute("aria-invalid", bad);
    return bad;
  }

  function validar() {
    let primero = null;
    const check = (input, bad) => { if (setBad(input, bad) && !primero) primero = input; };
    readKids().forEach(k => {
      check($("[name=kid-nombre]", k.el), !k.nombre);
      check($("[name=kid-edad]", k.el), !k.edad);
      const err = $(".kid__sbs-err", k.el);
      err.hidden = !!k.sbs;
      if (!k.sbs && !primero) primero = $(".check", k.el);
    });
    check(form.elements.adulto, !form.elements.adulto.value.trim());
    check(form.elements.adulto2, !form.elements.adulto2.value.trim());
    check(form.elements.cel, form.elements.cel.value.replace(/\D/g, "").length < 8);
    check(form.elements.mail, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.elements.mail.value.trim()));
    const sinDias = !modo || sel.size === 0;
    $("#err-dias").hidden = !sinDias;
    if (sinDias && !primero) primero = cal;
    if (primero) { primero.scrollIntoView({ behavior: "smooth", block: "center" }); primero.focus && primero.focus({ preventScroll: true }); }
    return !primero;
  }

  form.addEventListener("input", e => { if (e.target.closest(".field.is-bad")) setBad(e.target, false); });

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validar()) return;
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje())}`;
    window.open(url, "_blank", "noopener");
  });

  $("#copy").addEventListener("click", async () => {
    if (!validar()) return;
    try { await navigator.clipboard.writeText(mensaje()); $("#copied").hidden = false; }
    catch { prompt("Copiá el mensaje:", mensaje()); }
  });

  /* ===== Botón fijo en celular: se esconde cerca del formulario ===== */
  const sticky = $(".sticky-cta");
  const target = $("#preinscripcion");
  if (sticky && "IntersectionObserver" in window) {
    // se esconde mientras se ve el botón del inicio o el formulario
    const visible = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => en.isIntersecting ? visible.add(en.target) : visible.delete(en.target));
      sticky.classList.toggle("is-hidden", visible.size > 0);
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(target);
    io.observe($(".stage__cta"));
  }

  buildCal();
  addKid();
})();
