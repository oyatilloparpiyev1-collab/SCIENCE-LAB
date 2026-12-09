(() => {
  const STORAGE_KEY = "science_lab_state_v1";

  const defaultState = {
    studentName: "Aziza Karimova",
    xp: 120,
    experimentsCount: 2,
    testScores: [80],
    results: [
      {
        time: "Bugun, 10:15",
        subject: "Fizika",
        title: "Matematik mayatnik (L=1.00m, g=9.81)",
        metric: "T = 2.01 s",
        xp: 40
      },
      {
        time: "Bugun, 10:40",
        subject: "Kimyo",
        title: "3D Molekula: Suv (H₂O)",
        metric: "Burchak ~104.5°",
        xp: 40
      },
      {
        time: "Bugun, 11:05",
        subject: "Testlar",
        title: "Boshlang‘ich fanlar testi",
        metric: "80% aniqlik",
        xp: 40
      }
    ],
    leaderboard: [
      { name: "Madina Rasulova", experiments: 9, xp: 540 },
      { name: "Sardorbek Tursunov", experiments: 7, xp: 410 },
      { name: "Dilnoza Ergashova", experiments: 5, xp: 285 },
      { name: "Javohirbek Xolmatov", experiments: 4, xp: 190 }
    ]
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderGlobalStats();
    renderResults();
    renderRanking();
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function addActivity({ subject, title, metric, xp = 35, isExperiment = true }) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });
    state.xp += xp;
    if (isExperiment) state.experimentsCount += 1;
    state.results.unshift({
      time: `Bugun, ${timeStr}`,
      subject,
      title,
      metric,
      xp
    });
    saveState();
    showToast(`+${xp} XP qo‘shildi: ${title}`);
  }

  // SAHIFALAR NAVIGATSIYASI
  const pages = document.querySelectorAll(".page");
  const navLinks = document.querySelectorAll(".nav-link");
  const mainNav = document.getElementById("mainNav");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");

  function navigateTo(pageId) {
    pages.forEach((p) => p.classList.toggle("active", p.id === `page-${pageId}`));
    navLinks.forEach((b) => b.classList.toggle("active", b.dataset.page === pageId));
    mainNav.classList.remove("open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-page]").forEach((el) => {
    el.addEventListener("click", () => navigateTo(el.dataset.page));
  });

  document.getElementById("brandHomeBtn").addEventListener("click", () => navigateTo("home"));

  mobileMenuBtn.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // GLOBAL STATISTIKA, NATIJALAR VA REYTING
  function getLevelName(xp) {
    if (xp >= 500) return "Bosh tadqiqotchi";
    if (xp >= 250) return "Tajribali laborant";
    if (xp >= 100) return "Yosh izlanuvchi";
    return "Boshlovchi";
  }

  function renderGlobalStats() {
    document.getElementById("currentStudentName").textContent = state.studentName;
    document.getElementById("headerXp").textContent = `${state.xp} XP`;
    document.getElementById("homeExperimentsCount").textContent = state.experimentsCount;

    const avg = state.testScores.length
      ? Math.round(state.testScores.reduce((a, b) => a + b, 0) / state.testScores.length)
      : 0;
    document.getElementById("homeAvgScore").textContent = `${avg}%`;
    document.getElementById("studentNameInput").value = state.studentName;
  }

  function renderResults() {
    const tbody = document.getElementById("resultsTableBody");
    if (!state.results.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#94a3b8;">Hali tajriba natijalari saqlanmagan.</td></tr>`;
      return;
    }
    tbody.innerHTML = state.results
      .map(
        (r) => `
        <tr>
          <td class="mono">${r.time}</td>
          <td><span class="badge">${r.subject}</span></td>
          <td>${r.title}</td>
          <td class="mono">${r.metric}</td>
          <td class="mono" style="color:#34d399;">+${r.xp} XP</td>
        </tr>`
      )
      .join("");
  }

  function renderRanking() {
    const combined = [
      ...state.leaderboard,
      {
        name: `${state.studentName} (Siz)`,
        experiments: state.experimentsCount,
        xp: state.xp
      }
    ].sort((a, b) => b.xp - a.xp);

    const tbody = document.getElementById("rankingTableBody");
    tbody.innerHTML = combined
      .map(
        (item, idx) => `
        <tr>
          <td class="mono"><strong>#${idx + 1}</strong></td>
          <td>${item.name}</td>
          <td>${getLevelName(item.xp)}</td>
          <td class="mono">${item.experiments}</td>
          <td class="mono" style="color:#38bdf8;"><strong>${item.xp} XP</strong></td>
        </tr>`
      )
      .join("");
  }

  document.getElementById("updateStudentNameBtn").addEventListener("click", () => {
    const val = document.getElementById("studentNameInput").value.trim();
    if (!val) return showToast("Iltimos, o‘quvchi ismini kiriting.");
    state.studentName = val;
    saveState();
    showToast("O‘quvchi ismi yangilandi!");
  });

  document.getElementById("clearResultsBtn").addEventListener("click", () => {
    state.results = [];
    saveState();
    showToast("Natijalar jurnali tozalandi.");
  });

  // 1. FIZIKA SIMULYATORI
  const physCanvas = document.getElementById("physicsCanvas");
  const physCtx = physCanvas.getContext("2d");

  const physLengthEl = document.getElementById("physLength");
  const physGravityEl = document.getElementById("physGravity");
  const physAngleEl = document.getElementById("physAngle");
  const physMassEl = document.getElementById("physMass");

  let physRunning = true;
  let physTime = 0;

  function getPhysicsMetrics() {
    const L = parseFloat(physLengthEl.value);
    const g = parseFloat(physGravityEl.value);
    const theta0Deg = parseFloat(physAngleEl.value);
    const mass = parseFloat(physMassEl.value);
    const theta0 = (theta0Deg * Math.PI) / 180;
    const omega = Math.sqrt(g / L);
    const T = (2 * Math.PI) / omega;
    const freq = 1 / T;
    const maxVel = L * omega * theta0;
    return { L, g, theta0Deg, theta0, mass, omega, T, freq, maxVel };
  }

  function updatePhysicsLabels() {
    const m = getPhysicsMetrics();
    document.getElementById("physLengthVal").textContent = `${m.L.toFixed(2)} m`;
    document.getElementById("physGravityVal").textContent = `${m.g.toFixed(2)} m/s²`;
    document.getElementById("physAngleVal").textContent = `${m.theta0Deg}°`;
    document.getElementById("physMassVal").textContent = `${m.mass.toFixed(1)} kg`;
    document.getElementById("physPeriod").textContent = `${m.T.toFixed(2)} s`;
    document.getElementById("physFreq").textContent = `${m.freq.toFixed(2)} Hz`;
    document.getElementById("physMaxVel").textContent = `${m.maxVel.toFixed(2)} m/s`;
  }

  [physLengthEl, physGravityEl, physAngleEl, physMassEl].forEach((el) =>
    el.addEventListener("input", updatePhysicsLabels)
  );

  document.querySelectorAll("[data-g]").forEach((btn) => {
    btn.addEventListener("click", () => {
      physGravityEl.value = btn.dataset.g;
      updatePhysicsLabels();
    });
  });

  document.getElementById("togglePhysicsBtn").addEventListener("click", () => {
    physRunning = !physRunning;
    showToast(physRunning ? "Simulyatsiya davom etmoqda" : "Simulyatsiya pauzada");
  });

  document.getElementById("resetPhysicsBtn").addEventListener("click", () => {
    physLengthEl.value = "1.00";
    physGravityEl.value = "9.81";
    physAngleEl.value = "25";
    physMassEl.value = "1.0";
    physTime = 0;
    physRunning = true;
    updatePhysicsLabels();
  });

  document.getElementById("savePhysicsResultBtn").addEventListener("click", () => {
    const m = getPhysicsMetrics();
    addActivity({
      subject: "Fizika",
      title: `Mayatnik (L=${m.L.toFixed(2)}m, g=${m.g.toFixed(2)}m/s²)`,
      metric: `T = ${m.T.toFixed(2)} s, f = ${m.freq.toFixed(2)} Hz`,
      xp: 45
    });
  });

  function drawPhysics() {
    const { L, theta0, mass, omega } = getPhysicsMetrics();
    const w = physCanvas.width;
    const h = physCanvas.height;
    physCtx.clearRect(0, 0, w, h);

    const pivotX = w / 2;
    const pivotY = 56;
    const ropePx = Math.min(265, Math.max(95, L * 105));
    const currentAngle = theta0 * Math.cos(omega * physTime);

    const bobX = pivotX + ropePx * Math.sin(currentAngle);
    const bobY = pivotY + ropePx * Math.cos(currentAngle);
    const radius = 12 + mass * 3.5;

    // Tayanch chizig‘i
    physCtx.strokeStyle = "#475569";
    physCtx.lineWidth = 4;
    physCtx.beginPath();
    physCtx.moveTo(pivotX - 70, pivotY);
    physCtx.lineTo(pivotX + 70, pivotY);
    physCtx.stroke();

    // Vertikal muvozanat chizig‘i
    physCtx.setLineDash([5, 5]);
    physCtx.strokeStyle = "rgba(148,163,184,0.25)";
    physCtx.lineWidth = 1.5;
    physCtx.beginPath();
    physCtx.moveTo(pivotX, pivotY);
    physCtx.lineTo(pivotX, pivotY + ropePx + 30);
    physCtx.stroke();
    physCtx.setLineDash([]);

    // Ip
    physCtx.strokeStyle = "#38bdf8";
    physCtx.lineWidth = 2.5;
    physCtx.beginPath();
    physCtx.moveTo(pivotX, pivotY);
    physCtx.lineTo(bobX, bobY);
    physCtx.stroke();

    // Yuk shar
    const grad = physCtx.createRadialGradient(bobX - 4, bobY - 4, 2, bobX, bobY, radius);
    grad.addColorStop(0, "#7dd3fc");
    grad.addColorStop(1, "#0284c7");
    physCtx.fillStyle = grad;
    physCtx.beginPath();
    physCtx.arc(bobX, bobY, radius, 0, Math.PI * 2);
    physCtx.fill();

    if (physRunning) physTime += 1 / 60;
    requestAnimationFrame(drawPhysics);
  }

  updatePhysicsLabels();
  drawPhysics();

  // 2. KIMYO: 3D MOLEKULA MODELLARI VA XAVFSIZ REAKSIYA
  const molecules = {
    H2O: {
      title: "Suv molekulasi (H₂O)",
      desc: "Burchakli geometriya (~104.5°). Bitta kislorod atomi ikkita vodorod atomi bilan kovalent bog‘langan.",
      atoms: [
        { el: "O", x: 0, y: -0.2, z: 0 },
        { el: "H", x: -0.95, y: 0.65, z: 0.1 },
        { el: "H", x: 0.95, y: 0.65, z: -0.1 }
      ],
      bonds: [
        [0, 1, 1],
        [0, 2, 1]
      ]
    },
    CO2: {
      title: "Karbonat angidrid (CO₂)",
      desc: "Chiziqli molekula (180°). Markaziy uglerod atomi ikkita kislorod atomi bilan qo‘sh bog‘ hosil qiladi.",
      atoms: [
        { el: "C", x: 0, y: 0, z: 0 },
        { el: "O", x: -1.35, y: 0, z: 0 },
        { el: "O", x: 1.35, y: 0, z: 0 }
      ],
      bonds: [
        [0, 1, 2],
        [0, 2, 2]
      ]
    },
    CH4: {
      title: "Metan molekulasi (CH₄)",
      desc: "Tetraedrik shakl (109.5°). Uglerod atomi atrofida to‘rtta vodorod atomi simmetrik joylashgan.",
      atoms: [
        { el: "C", x: 0, y: 0, z: 0 },
        { el: "H", x: 0.9, y: 0.9, z: 0.9 },
        { el: "H", x: -0.9, y: -0.9, z: 0.9 },
        { el: "H", x: -0.9, y: 0.9, z: -0.9 },
        { el: "H", x: 0.9, y: -0.9, z: -0.9 }
      ],
      bonds: [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1],
        [0, 4, 1]
      ]
    },
    NH3: {
      title: "Ammiak molekulasi (NH₃)",
      desc: "Trigonal piramida shakli (~107°). Azot atomi uchta vodorod atomi bilan bog‘langan.",
      atoms: [
        { el: "N", x: 0, y: -0.45, z: 0 },
        { el: "H", x: 0, y: 0.55, z: 1.0 },
        { el: "H", x: -0.86, y: 0.55, z: -0.5 },
        { el: "H", x: 0.86, y: 0.55, z: -0.5 }
      ],
      bonds: [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1]
      ]
    },
    C2H5OH: {
      title: "Etanol molekulasi (C₂H₅OH)",
      desc: "Ikki uglerodli organik molekula bo‘lib, gidroksil (-OH) funksional guruhiga ega.",
      atoms: [
        { el: "C", x: -0.65, y: 0.1, z: 0 },
        { el: "C", x: 0.65, y: -0.1, z: 0 },
        { el: "O", x: 1.55, y: 0.75, z: 0.2 },
        { el: "H", x: 2.35, y: 0.45, z: 0.2 },
        { el: "H", x: -0.8, y: 1.15, z: 0.2 },
        { el: "H", x: -1.4, y: -0.4, z: 0.65 },
        { el: "H", x: -1.0, y: -0.2, z: -0.95 },
        { el: "H", x: 0.8, y: -1.15, z: -0.2 },
        { el: "H", x: 0.9, y: 0.15, z: 1.0 }
      ],
      bonds: [
        [0, 1, 1],
        [1, 2, 1],
        [2, 3, 1],
        [0, 4, 1],
        [0, 5, 1],
        [0, 6, 1],
        [1, 7, 1],
        [1, 8, 1]
      ]
    }
  };

  const atomStyle = {
    H: { color: "#e2e8f0", r: 13 },
    O: { color: "#f43f5e", r: 19 },
    C: { color: "#38bdf8", r: 21 },
    N: { color: "#818cf8", r: 20 }
  };

  let currentMolKey = "H2O";
  let rotX = 0.35;
  let rotY = 0.45;
  let isDraggingMol = false;
  let lastPointer = { x: 0, y: 0 };

  const molCanvas = document.getElementById("moleculeCanvas");
  const molCtx = molCanvas.getContext("2d");

  document.querySelectorAll(".mol-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".mol-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentMolKey = tab.dataset.mol;
      const info = molecules[currentMolKey];
      document.getElementById("molTitle").textContent = info.title;
      document.getElementById("molDesc").textContent = info.desc;
    });
  });

  molCanvas.addEventListener("pointerdown", (e) => {
    isDraggingMol = true;
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener("pointerup", () => {
    isDraggingMol = false;
  });

  molCanvas.addEventListener("pointermove", (e) => {
    if (!isDraggingMol) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    rotY += dx * 0.01;
    rotX += dy * 0.01;
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  document.getElementById("resetMolViewBtn").addEventListener("click", () => {
    rotX = 0.35;
    rotY = 0.45;
  });

  function project3D(pt) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const x1 = pt.x * cosY - pt.z * sinY;
    const z1 = pt.z * cosY + pt.x * sinY;

    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const y2 = pt.y * cosX - z1 * sinX;
    const z2 = z1 * cosX + pt.y * sinX;

    const scale = 95;
    const perspective = 4.2 / (4.2 - z2 * 0.45);
    return {
      x: molCanvas.width / 2 + x1 * scale * perspective,
      y: molCanvas.height / 2 + y2 * scale * perspective,
      z: z2,
      scale: perspective
    };
  }

  function drawMolecule() {
    const autoRotate = document.getElementById("molAutoRotate").checked;
    if (autoRotate && !isDraggingMol) rotY += 0.012;

    const mol = molecules[currentMolKey];
    molCtx.clearRect(0, 0, molCanvas.width, molCanvas.height);

    const projected = mol.atoms.map((a) => ({ ...a, p: project3D(a) }));

    // Bog‘lanishlar
    mol.bonds.forEach(([i, j, order]) => {
      const a = projected[i].p;
      const b = projected[j].p;
      molCtx.strokeStyle = "rgba(203, 213, 225, 0.55)";
      molCtx.lineWidth = order === 2 ? 5 : 3;
      molCtx.beginPath();
      molCtx.moveTo(a.x, a.y);
      molCtx.lineTo(b.x, b.y);
      molCtx.stroke();
    });

    // Atomlar (chuqurlik bo‘yicha saralanadi)
    [...projected]
      .sort((a, b) => a.p.z - b.p.z)
      .forEach((atom) => {
        const st = atomStyle[atom.el] || { color: "#38bdf8", r: 16 };
        const r = st.r * atom.p.scale;
        const g = molCtx.createRadialGradient(atom.p.x - r * 0.3, atom.p.y - r * 0.3, 2, atom.p.x, atom.p.y, r);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.25, st.color);
        g.addColorStop(1, "#0f172a");

        molCtx.fillStyle = g;
        molCtx.beginPath();
        molCtx.arc(atom.p.x, atom.p.y, r, 0, Math.PI * 2);
        molCtx.fill();

        molCtx.fillStyle = "#040812";
        molCtx.font = "bold 12px JetBrains Mono, monospace";
        molCtx.textAlign = "center";
        molCtx.textBaseline = "middle";
        molCtx.fillText(atom.el, atom.p.x, atom.p.y);
      });

    requestAnimationFrame(drawMolecule);
  }

  drawMolecule();

  // Xavfsiz kimyoviy reaksiyalar
  const safeReactions = {
    "NaHCO3+CH3COOH":
      "Ko‘piklanish va karbonat angidrid (CO₂) gazi ajralishi kuzatiladi: NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑ (Xavfsiz o‘quv tajriba).",
    "CaCO3+CH3COOH":
      "Bo‘r kislota bilan reaksiyaga kirishib, mayda pufakchalar (CO₂) hosil qiladi va eritma asta-sekin tiniqlashadi."
  };

  document.getElementById("runReactionBtn").addEventListener("click", () => {
    const a = document.getElementById("reagentA").value;
    const b = document.getElementById("reagentB").value;
    const key = `${a}+${b}`;
    const out = document.getElementById("reactionOutput");
    const msg =
      safeReactions[key] ||
      `Tanlangan (${a} + ${b}) juftligi uchun tez kechuvchi xavfli reaksiya qayd etilmadi; eruvchanlik va muhit xususiyatlari kuzatiladi.`;
    out.innerHTML = `<strong>Reaksiya natijasi:</strong> ${msg}`;
    addActivity({
      subject: "Kimyo",
      title: `Reaksiya: ${a} + ${b}`,
      metric: "Xavfsiz kuzatuv yakunlandi",
      xp: 35
    });
  });

  document.getElementById("saveChemResultBtn").addEventListener("click", () => {
    addActivity({
      subject: "Kimyo",
      title: `3D Molekula tahlili: ${molecules[currentMolKey].title}`,
      metric: `Atomlar: ${molecules[currentMolKey].atoms.length} ta`,
      xp: 40
    });
  });

  // 3. BIOLOGIYA: VIRTUAL MIKROSKOP
  const bioCanvas = document.getElementById("microscopeCanvas");
  const bioCtx = bioCanvas.getContext("2d");
  const bioSpecimenEl = document.getElementById("bioSpecimen");
  const bioFocusEl = document.getElementById("bioFocus");
  const bioLightEl = document.getElementById("bioLight");

  let bioMag = 100;

  const bioNotesMap = {
    plant: "O‘simlik hujayrasi: Mustahkam hujayra devori, markaziy vakuola va yashil xloroplastlar ko‘rinadi.",
    animal: "Hayvon hujayrasi: Yupqa plazmatik membrana, yadro va mitoxondriyalar kuzatiladi.",
    paramecium: "Infuzoriya-tufelka: Bir hujayrali mikroorganizm; harakatlanish uchun kiprikchalari bor.",
    onion: "Piyoz epidermisi: Zich joylashgan cho‘zinchoq hujayralar va aniq ko‘rinadigan yadrolar."
  };

  document.querySelectorAll("#magButtons .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#magButtons .chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      bioMag = Number(btn.dataset.mag);
      drawMicroscope();
    });
  });

  [bioSpecimenEl, bioFocusEl, bioLightEl].forEach((el) => el.addEventListener("input", drawMicroscope));

  function drawMicroscope() {
    const specimen = bioSpecimenEl.value;
    const focus = Number(bioFocusEl.value);
    const light = Number(bioLightEl.value);

    // Optimal fokus 50 atrofida eng aniq
    const sharpness = Math.max(0, 1 - Math.abs(focus - 50) / 50);
    const blurPx = ((1 - sharpness) * 8).toFixed(1);

    document.getElementById("bioMagReadout").textContent = `${bioMag}x`;
    document.getElementById("bioFocusReadout").textContent = `${Math.round(sharpness * 100)}%`;
    document.getElementById("bioLightReadout").textContent = `${light}%`;
    document.getElementById("bioFocusVal").textContent = String(focus);
    document.getElementById("bioLightVal").textContent = `${light}%`;
    document.getElementById("bioNotes").innerHTML = `<strong>Hujayra ma’lumoti:</strong> ${bioNotesMap[specimen]}`;

    const w = bioCanvas.width;
    const h = bioCanvas.height;
    bioCtx.save();
    bioCtx.clearRect(0, 0, w, h);
    bioCtx.filter = `blur(${blurPx}px) brightness(${0.5 + light / 120})`;

    bioCtx.fillStyle = "#16261d";
    bioCtx.fillRect(0, 0, w, h);

    const scale = bioMag / 100;
    const cellW = 135 * scale;
    const cellH = 95 * scale;

    if (specimen === "paramecium") {
      bioCtx.save();
      bioCtx.translate(w / 2, h / 2);
      bioCtx.rotate(-0.25);
      bioCtx.fillStyle = "#86efac";
      bioCtx.beginPath();
      bioCtx.ellipse(0, 0, 110 * scale, 42 * scale, 0, 0, Math.PI * 2);
      bioCtx.fill();

      bioCtx.fillStyle = "#15803d";
      bioCtx.beginPath();
      bioCtx.arc(-20 * scale, 0, 14 * scale, 0, Math.PI * 2);
      bioCtx.fill();
      bioCtx.restore();
    } else {
      const cols = Math.max(2, Math.round(w / cellW));
      const rows = Math.max(2, Math.round(h / cellH));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cellW + 10;
          const y = r * cellH + 10;
          bioCtx.strokeStyle = specimen === "animal" ? "#f472b6" : "#4ade80";
          bioCtx.lineWidth = specimen === "animal" ? 2 : 4;
          bioCtx.strokeRect(x, y, cellW - 20, cellH - 20);

          // Yadro
          bioCtx.fillStyle = specimen === "animal" ? "#c084fc" : "#22c55e";
          bioCtx.beginPath();
          bioCtx.arc(x + (cellW - 20) * 0.5, y + (cellH - 20) * 0.5, Math.min(14, cellW * 0.12), 0, Math.PI * 2);
          bioCtx.fill();

          if (specimen === "plant") {
            bioCtx.fillStyle = "#16a34a";
            bioCtx.beginPath();
            bioCtx.arc(x + 24, y + 24, 5, 0, Math.PI * 2);
            bioCtx.arc(x + cellW - 44, y + cellH - 44, 5, 0, Math.PI * 2);
            bioCtx.fill();
          }
        }
      }
    }

    bioCtx.restore();
  }

  drawMicroscope();

  document.getElementById("saveBioResultBtn").addEventListener("click", () => {
    const focus = Number(bioFocusEl.value);
    const sharpness = Math.round(Math.max(0, 1 - Math.abs(focus - 50) / 50) * 100);
    addActivity({
      subject: "Biologiya",
      title: `Mikroskop: ${bioSpecimenEl.options[bioSpecimenEl.selectedIndex].text.split("(")[0].trim()}`,
      metric: `${bioMag}x, aniqlik ${sharpness}%`,
      xp: 40
    });
  });

  // 4. QUYOSH TIZIMI
  const planets = [
    { name: "Merkuriy", r: 5, distPx: 48, speed: 0.041, color: "#94a3b8", dist: "57.9 mln km", period: "88 kun", moons: "0", summary: "Quyoshga eng yaqin va eng kichik sayyora." },
    { name: "Venera", r: 8, distPx: 74, speed: 0.03, color: "#facc15", dist: "108.2 mln km", period: "224.7 kun", moons: "0", summary: "Qalin atmosferali va eng issiq sirtga ega sayyora." },
    { name: "Yer", r: 9, distPx: 104, speed: 0.02, color: "#38bdf8", dist: "149.6 mln km", period: "365.25 kun", moons: "1 (Oy)", summary: "Hayot mavjudligi aniqlangan yagona sayyora." },
    { name: "Mars", r: 7, distPx: 132, speed: 0.015, color: "#fb7185", dist: "227.9 mln km", period: "687 kun", moons: "2", summary: "Qizil sayyora; baland vulqonlari va kanyonlari bilan mashhur." },
    { name: "Yupiter", r: 17, distPx: 172, speed: 0.008, color: "#fdba74", dist: "778.5 mln km", period: "11.86 yil", moons: "95+", summary: "Quyosh tizimidagi eng yirik gaz giganti." },
    { name: "Saturn", r: 14, distPx: 214, speed: 0.006, color: "#fde68a", dist: "1.43 mlrd km", period: "29.45 yil", moons: "140+", summary: "Yorqin muz va tosh halqalari bilan ajralib turadi." },
    { name: "Uran", r: 11, distPx: 250, speed: 0.004, color: "#67e8f9", dist: "2.87 mlrd km", period: "84 yil", moons: "28", summary: "O‘qi kuchli og‘ishgan muz giganti." },
    { name: "Neptun", r: 11, distPx: 284, speed: 0.003, color: "#818cf8", dist: "4.50 mlrd km", period: "164.8 yil", moons: "16", summary: "Quyoshdan eng uzoq sayyora, kuchli shamollarga ega." }
  ];

  let selectedPlanetIdx = 2;
  let angles = planets.map((_, i) => i * 0.9);
  const solarCanvas = document.getElementById("solarCanvas");
  const solarCtx = solarCanvas.getContext("2d");
  const solarSpeedEl = document.getElementById("solarSpeed");
  const toggleOrbitsEl = document.getElementById("toggleOrbits");

  const planetSelector = document.getElementById("planetSelector");
  planets.forEach((p, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip ${idx === selectedPlanetIdx ? "active" : ""}`;
    btn.textContent = p.name;
    btn.addEventListener("click", () => selectPlanet(idx));
    planetSelector.appendChild(btn);
  });

  function selectPlanet(idx) {
    selectedPlanetIdx = idx;
    document.querySelectorAll("#planetSelector .chip").forEach((c, i) => c.classList.toggle("active", i === idx));
    const p = planets[idx];
    document.getElementById("planetName").textContent = p.name;
    document.getElementById("planetSummary").textContent = p.summary;
    document.getElementById("planetDist").textContent = p.dist;
    document.getElementById("planetPeriod").textContent = p.period;
    document.getElementById("planetMoons").textContent = p.moons;
  }

  selectPlanet(2);

  solarSpeedEl.addEventListener("input", () => {
    document.getElementById("solarSpeedVal").textContent = `${Number(solarSpeedEl.value).toFixed(1)}x`;
  });

  document.getElementById("saveSolarResultBtn").addEventListener("click", () => {
    const p = planets[selectedPlanetIdx];
    addActivity({
      subject: "Astronomiya",
      title: `Quyosh tizimi kuzatuvi: ${p.name}`,
      metric: `Masofa: ${p.dist}`,
      xp: 35
    });
  });

  function drawSolar() {
    const w = solarCanvas.width;
    const h = solarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 620;
    const speed = Number(solarSpeedEl.value);
    const showOrbits = toggleOrbitsEl.checked;

    solarCtx.clearRect(0, 0, w, h);

    // Quyosh
    const sunGrad = solarCtx.createRadialGradient(cx, cy, 4, cx, cy, 28 * scale);
    sunGrad.addColorStop(0, "#fffbeb");
    sunGrad.addColorStop(0.5, "#fbbf24");
    sunGrad.addColorStop(1, "#ea580c");
    solarCtx.fillStyle = sunGrad;
    solarCtx.beginPath();
    solarCtx.arc(cx, cy, 24 * scale, 0, Math.PI * 2);
    solarCtx.fill();

    planets.forEach((p, i) => {
      const rOrbit = p.distPx * scale;
      if (showOrbits) {
        solarCtx.strokeStyle = i === selectedPlanetIdx ? "rgba(56,189,248,0.55)" : "rgba(148,163,184,0.16)";
        solarCtx.lineWidth = i === selectedPlanetIdx ? 1.8 : 1;
        solarCtx.beginPath();
        solarCtx.arc(cx, cy, rOrbit, 0, Math.PI * 2);
        solarCtx.stroke();
      }

      angles[i] += p.speed * speed;
      const px = cx + Math.cos(angles[i]) * rOrbit;
      const py = cy + Math.sin(angles[i]) * rOrbit;

      solarCtx.fillStyle = p.color;
      solarCtx.beginPath();
      solarCtx.arc(px, py, Math.max(3.5, p.r * scale), 0, Math.PI * 2);
      solarCtx.fill();
    });

    requestAnimationFrame(drawSolar);
  }

  drawSolar();

  // 5. ILMIY TESTLAR
  const questions = [
    {
      subject: "Fizika",
      q: "Matematik mayatnikning ip uzunligi 4 marta orttirilsa, tebranish davri (T) qanday o‘zgaradi?",
      options: ["2 marta ortadi", "4 marta ortadi", "2 marta kamayadi", "O‘zgarmaydi"],
      answer: 0
    },
    {
      subject: "Kimyo",
      q: "Suv molekulasining (H₂O) kimyoviy bog‘lanish burchagi taxminan necha gradus?",
      options: ["180°", "104.5°", "90°", "120°"],
      answer: 1
    },
    {
      subject: "Biologiya",
      q: "O‘simlik hujayrasida fotosintez jarayoni qaysi organoidda kechadi?",
      options: ["Mitoxondriya", "Ribosoma", "Xloroplast", "Lizosoma"],
      answer: 2
    },
    {
      subject: "Astronomiya",
      q: "Quyosh tizimida halqalari bilan mashhur gaz giganti qaysi sayyora?",
      options: ["Mars", "Merkuriy", "Saturn", "Venera"],
      answer: 2
    }
  ];

  let activeSubjectFilter = "all";
  let qIndex = 0;
  let correctCount = 0;
  let answeredCurrent = false;

  function getFilteredQuestions() {
    if (activeSubjectFilter === "all") return questions;
    return questions.filter((item) => item.subject === activeSubjectFilter);
  }

  function renderQuiz() {
    const list = getFilteredQuestions();
    const container = document.getElementById("quizContainer");

    if (qIndex >= list.length) {
      const pct = list.length ? Math.round((correctCount / list.length) * 100) : 0;
      container.innerHTML = `
        <span class="badge test">TEST YAKUNLANDI</span>
        <h3>Natijangiz: ${correctCount} / ${list.length} (${pct}%)</h3>
        <p style="color:#94a3b8;">Ballaringiz natijalar jurnaliga va umumiy reytingga qo‘shildi.</p>
        <button type="button" class="btn btn-primary" id="restartQuizBtn">Testni qayta boshlash</button>
      `;
      document.getElementById("restartQuizBtn").addEventListener("click", () => {
        qIndex = 0;
        correctCount = 0;
        answeredCurrent = false;
        renderQuiz();
      });
      return;
    }

    const item = list[qIndex];
    answeredCurrent = false;

    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="badge">${item.subject}</span>
        <span class="mono" style="color:#94a3b8;font-size:0.85rem;">Savol ${qIndex + 1} / ${list.length}</span>
      </div>
      <div class="quiz-question">${item.q}</div>
      <div class="quiz-options">
        ${item.options
          .map(
            (opt, idx) => `<button type="button" class="option-btn" data-opt="${idx}">${opt}</button>`
          )
          .join("")}
      </div>
      <button type="button" class="btn btn-secondary" id="nextQuestionBtn" disabled>Keyingi savol →</button>
    `;

    container.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answeredCurrent) return;
        answeredCurrent = true;
        const chosen = Number(btn.dataset.opt);
        const allOpts = container.querySelectorAll(".option-btn");

        allOpts.forEach((o, i) => {
          if (i === item.answer) o.classList.add("correct");
          else if (i === chosen) o.classList.add("wrong");
        });

        if (chosen === item.answer) {
          correctCount += 1;
          showToast("To‘g‘ri javob!");
        } else {
          showToast("Noto‘g‘ri javob, to‘g‘ri variant yashil rangda ko‘rsatildi.");
        }

        document.getElementById("nextQuestionBtn").disabled = false;
      });
    });

    document.getElementById("nextQuestionBtn").addEventListener("click", () => {
      qIndex += 1;
      if (qIndex === list.length) {
        const pct = Math.round((correctCount / list.length) * 100);
        state.testScores.push(pct);
        addActivity({
          subject: "Testlar",
          title: `Ilmiy test (${activeSubjectFilter === "all" ? "Barcha fanlar" : activeSubjectFilter})`,
          metric: `${correctCount}/${list.length} (${pct}%)`,
          xp: correctCount * 25,
          isExperiment: false
        });
      }
      renderQuiz();
    });
  }

  document.querySelectorAll("#testSubjectFilter .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#testSubjectFilter .chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSubjectFilter = btn.dataset.subject;
      qIndex = 0;
      correctCount = 0;
      renderQuiz();
    });
  });

  renderQuiz();
  renderGlobalStats();
  renderResults();
  renderRanking();
})();