/* ==========================================================
   BMI Calculator - Fixed Version with Better Error Handling
   ========================================================== */

(() => {
  "use strict";

  // ---------- DOM Elements ----------
  const $ = (id) => document.getElementById(id);
  const form = $("bmiForm");
  const heightInput = $("height");
  const inchesInput = $("inches");
  const weightInput = $("weight");
  const heightUnit = $("heightUnit");
  const weightUnit = $("weightUnit");
  const inchesWrap = $("inchesWrap");
  const errorMsg = $("errorMsg");
  const loader = $("loader");
  const resultBox = $("result");
  const bmiNumber = $("bmiNumber");
  const bmiCategory = $("bmiCategory");
  const bmiPointer = $("bmiPointer");
  const healthMsg = $("healthMsg");
  const idealWeight = $("idealWeight");
  const caloriesEl = $("calories");
  const waterEl = $("water");
  const tipsList = $("tipsList");
  const historyList = $("historyList");
  const themeToggle = $("themeToggle");
  const notifications = $("notifications");
  const confettiCanvas = $("confetti");
  const chartCanvas = $("bmiChart");

  // ---------- Constants ----------
  const STORAGE_KEY = "bmi_history";
  const THEME_KEY = "bmi_theme";

  const CATEGORIES = {
    underweight: { label: "Underweight", min: 0, max: 18.5, color: "#3498db" },
    normal: { label: "Normal Weight", min: 18.5, max: 24.9, color: "#27ae60" },
    overweight: { label: "Overweight", min: 25, max: 29.9, color: "#f39c12" },
    obese: { label: "Obese", min: 30, max: 100, color: "#e74c3c" },
  };

  const TIPS = {
    underweight: [
      { icon: "fa-utensils", title: "Eat More Frequently", text: "Have 5–6 smaller meals throughout the day." },
      { icon: "fa-dumbbell", title: "Strength Training", text: "Focus on resistance exercises to build muscle mass." },
      { icon: "fa-apple-whole", title: "Nutrient-Dense Foods", text: "Add nuts, avocado, whole grains, and lean protein." },
      { icon: "fa-bed", title: "Rest Well", text: "Sleep 7–9 hours to support healthy weight gain." },
    ],
    normal: [
      { icon: "fa-heart", title: "Keep It Up!", text: "Maintain your balanced diet and active lifestyle." },
      { icon: "fa-person-running", title: "Stay Active", text: "Aim for 150 minutes of moderate exercise weekly." },
      { icon: "fa-apple-whole", title: "Balanced Diet", text: "Include fruits, vegetables, lean proteins, and whole grains." },
      { icon: "fa-glass-water", title: "Stay Hydrated", text: "Drink at least 8 glasses of water every day." },
    ],
    overweight: [
      { icon: "fa-person-walking", title: "Move More", text: "Start with 30-minute daily walks and increase gradually." },
      { icon: "fa-utensils", title: "Portion Control", text: "Reduce portion sizes and avoid processed foods." },
      { icon: "fa-ban", title: "Limit Sugar", text: "Cut back on sugary drinks and refined carbs." },
      { icon: "fa-dumbbell", title: "Mix Cardio + Strength", text: "Combine aerobic and resistance training for best results." },
    ],
    obese: [
      { icon: "fa-stethoscope", title: "Consult a Doctor", text: "Get professional guidance before starting any program." },
      { icon: "fa-person-walking", title: "Start Small", text: "Begin with gentle activities like walking or swimming." },
      { icon: "fa-utensils", title: "Whole Foods", text: "Focus on vegetables, lean proteins, and fiber-rich foods." },
      { icon: "fa-brain", title: "Mental Health", text: "Consider counseling for sustainable lifestyle changes." },
    ],
  };

  // ---------- Theme ----------
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", saved);
    updateThemeIcon(saved);
  }
  function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector("i");
    icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
  }
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    updateThemeIcon(next);
    drawChart();
  });

  // ---------- Unit Toggle ----------
  heightUnit.addEventListener("change", () => {
    inchesWrap.hidden = heightUnit.value !== "ft";
    heightInput.placeholder = heightUnit.value === "cm" ? "e.g. 170" : "Feet (e.g. 5)";
  });

  // ---------- Validation ----------
  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.add("show");
    notify(msg, "error");
    console.error("Validation Error:", msg);
  }
  function clearError() {
    errorMsg.textContent = "";
    errorMsg.classList.remove("show");
  }

  function validateInputs() {
    const h = parseFloat(heightInput.value);
    const w = parseFloat(weightInput.value);
    const inches = parseFloat(inchesInput.value) || 0;
    const age = parseFloat($("age").value);

    console.log("Validating:", { h, w, inches, heightUnit: heightUnit.value, weightUnit: weightUnit.value });

    if (isNaN(h) || heightInput.value.trim() === "") {
      return "Please enter a valid height.";
    }
    if (h <= 0) {
      return "Height must be greater than 0.";
    }
    if (isNaN(w) || weightInput.value.trim() === "") {
      return "Please enter a valid weight.";
    }
    if (w <= 0) {
      return "Weight must be greater than 0.";
    }
    
    if (heightUnit.value === "ft") {
      if (h < 1 || h > 9) {
        return "Feet should be between 1 and 9.";
      }
      if (inches < 0 || inches >= 12) {
        return "Inches should be between 0 and 11.";
      }
    } else {
      if (h < 50 || h > 270) {
        return "Height in cm should be between 50 and 270.";
      }
    }
    
    if (weightUnit.value === "kg") {
      if (w < 10 || w > 500) {
        return "Weight in kg should be between 10 and 500.";
      }
    } else {
      if (w < 22 || w > 1100) {
        return "Weight in lbs should be between 22 and 1100.";
      }
    }
    
    if (!isNaN(age) && (age < 2 || age > 120)) {
      return "Age should be between 2 and 120.";
    }
    
    return null;
  }

  // ---------- BMI Calculation ----------
  function calculateBMI() {
    let heightCm, weightKg;

    if (heightUnit.value === "cm") {
      heightCm = parseFloat(heightInput.value);
    } else {
      const ft = parseFloat(heightInput.value);
      const inches = parseFloat(inchesInput.value) || 0;
      heightCm = (ft * 30.48) + (inches * 2.54);
    }

    if (weightUnit.value === "kg") {
      weightKg = parseFloat(weightInput.value);
    } else {
      weightKg = parseFloat(weightInput.value) * 0.453592;
    }

    const heightM = heightCm / 100;
    const bmi = weightKg / (heightM * heightM);
    
    console.log("Calculated:", { heightCm, weightKg, heightM, bmi });
    
    return { bmi, heightCm, weightKg };
  }

  function getCategory(bmi) {
    if (bmi < 18.5) return "underweight";
    if (bmi < 25) return "normal";
    if (bmi < 30) return "overweight";
    return "obese";
  }

  function getHealthMessage(cat, bmi) {
    const msgs = {
      underweight: `Your BMI of ${bmi} suggests you're underweight. Consider consulting a healthcare provider to discuss a healthy weight-gain plan.`,
      normal: `Great job! Your BMI of ${bmi} falls within the healthy range. Keep up your balanced lifestyle!`,
      overweight: `Your BMI of ${bmi} indicates you're overweight. Small changes in diet and activity can make a big difference.`,
      obese: `Your BMI of ${bmi} falls in the obese range. Please consider speaking with a healthcare professional for personalized guidance.`,
    };
    return msgs[cat];
  }

  // ---------- Ideal Weight ----------
  function idealWeightRange(heightCm, gender) {
    const inchesOver5ft = (heightCm - 152.4) / 2.54;
    let baseKg;
    if (gender === "female") {
      baseKg = 45.5 + 2.3 * inchesOver5ft;
    } else {
      baseKg = 50 + 2.3 * inchesOver5ft;
    }
    if (heightCm < 152.4) baseKg = gender === "female" ? 45.5 : 50;
    const low = (baseKg * 0.9).toFixed(1);
    const high = (baseKg * 1.1).toFixed(1);
    return `${low} – ${high} kg`;
  }

  // ---------- Calories ----------
  function estimateCalories(weightKg, heightCm, age, gender) {
    if (!age || !gender) return "—";
    const base =
      gender === "male"
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    return `${Math.round(base)} kcal (sedentary)`;
  }

  // ---------- Water intake ----------
  function estimateWater(weightKg) {
    const liters = (weightKg * 0.033).toFixed(1);
    return `${liters} L / day`;
  }

  // ---------- Render Result ----------
  function renderResult(data) {
    try {
      const { bmi, heightCm, weightKg } = data;
      const cat = getCategory(bmi);
      const info = CATEGORIES[cat];
      const bmiRounded = bmi.toFixed(2);

      console.log("Rendering result:", { bmi: bmiRounded, category: cat });

      bmiNumber.textContent = bmiRounded;
      bmiCategory.textContent = info.label;
      bmiCategory.style.background = info.color;
      healthMsg.textContent = getHealthMessage(cat, bmiRounded);

      const clamped = Math.max(15, Math.min(40, bmi));
      const pct = ((clamped - 15) / 25) * 100;
      bmiPointer.style.left = `calc(${pct}% - 2px)`;

      const gender = $("gender").value || "male";
      idealWeight.textContent = idealWeightRange(heightCm, gender);
      const age = parseFloat($("age").value);
      caloriesEl.textContent = estimateCalories(weightKg, heightCm, age, gender);
      waterEl.textContent = estimateWater(weightKg);

      renderTips(cat);

      document.querySelectorAll(".bmi-table tbody tr").forEach((tr) => {
        tr.classList.toggle("active", tr.dataset.cat === cat);
      });

      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });

      if (cat === "normal") launchConfetti();

      drawChart(bmi);

      saveHistory({
        bmi: bmiRounded,
        category: info.label,
        catKey: cat,
        date: new Date().toISOString(),
        height: heightCm.toFixed(1) + " cm",
        weight: weightKg.toFixed(1) + " kg",
      });

      notify("BMI calculated successfully!", "success");
    } catch (error) {
      console.error("Error in renderResult:", error);
      showError("Error displaying results. Please try again.");
    }
  }

  // ---------- Tips ----------
  function renderTips(cat) {
    tipsList.innerHTML = "";
    TIPS[cat].forEach((t) => {
      const div = document.createElement("div");
      div.className = "tip-card";
      div.innerHTML = `
        <i class="fa-solid ${t.icon}"></i>
        <h4>${t.title}</h4>
        <p>${t.text}</p>
      `;
      tipsList.appendChild(div);
    });
  }

  // ---------- History ----------
  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }
  function saveHistory(entry) {
    const hist = loadHistory();
    hist.unshift(entry);
    if (hist.length > 10) hist.pop();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hist));
    renderHistory();
  }
  function renderHistory() {
    const hist = loadHistory();
    historyList.innerHTML = "";
    if (hist.length === 0) {
      historyList.innerHTML = `<li class="muted" style="justify-content:center">No history yet. Calculate your BMI to get started!</li>`;
      return;
    }
    hist.forEach((h) => {
      const d = new Date(h.date);
      const dateStr = d.toLocaleString();
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="hist-info">
          <span class="hist-bmi">${h.bmi} <span class="muted small">BMI</span></span>
          <span class="hist-date">${dateStr} • ${h.height} • ${h.weight}</span>
        </div>
        <span class="hist-cat cat-${h.catKey}">${h.category}</span>
      `;
      historyList.appendChild(li);
    });
  }
  $("clearHistoryBtn").addEventListener("click", () => {
    if (!confirm("Clear all BMI history?")) return;
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
    notify("History cleared", "info");
  });

  // ---------- Notifications ----------
  function notify(msg, type = "info") {
    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-exclamation",
      info: "fa-circle-info",
    };
    const el = document.createElement("div");
    el.className = `notification ${type}`;
    el.innerHTML = `<i class="fa-solid ${icons[type]}"></i><span>${msg}</span>`;
    notifications.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(120%)";
      setTimeout(() => el.remove(), 400);
    }, 3500);
  }

  // ---------- Chart ----------
  function drawChart(userBmi = null) {
    if (!chartCanvas) return;
    const ctx = chartCanvas.getContext("2d");
    const W = chartCanvas.width;
    const H = chartCanvas.height;
    ctx.clearRect(0, 0, W, H);

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const textColor = isDark ? "#e2e8f0" : "#1f2544";
    const gridColor = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)";

    const cats = [
      { key: "underweight", label: "Under", val: 17, color: "#3498db" },
      { key: "normal", label: "Normal", val: 22, color: "#27ae60" },
      { key: "overweight", label: "Over", val: 27, color: "#f39c12" },
      { key: "obese", label: "Obese", val: 35, color: "#e74c3c" },
    ];

    const padding = 40;
    const chartW = W - padding * 2;
    const chartH = H - padding * 2;
    const barW = chartW / cats.length - 20;
    const maxVal = 40;

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(W - padding, y);
      ctx.stroke();
    }

    cats.forEach((c, i) => {
      const x = padding + i * (chartW / cats.length) + 10;
      const h = (c.val / maxVal) * chartH;
      const y = padding + chartH - h;

      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, c.color);
      grad.addColorStop(1, c.color + "88");
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, barW, h, 8);
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.font = "600 13px Poppins, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.label, x + barW / 2, H - 15);

      ctx.font = "500 11px Poppins, sans-serif";
      ctx.fillText(c.val, x + barW / 2, y - 6);
    });

    if (userBmi !== null && userBmi > 0) {
      const xPos = padding + (userBmi / maxVal) * chartW;
      ctx.strokeStyle = isDark ? "#fff" : "#1f2544";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(xPos, padding);
      ctx.lineTo(xPos, padding + chartH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isDark ? "#fff" : "#1f2544";
      ctx.font = "700 12px Poppins, sans-serif";
      ctx.fillText(`You: ${userBmi.toFixed(1)}`, xPos, padding - 8);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ---------- Confetti ----------
  function launchConfetti() {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext("2d");
    const parent = confettiCanvas.parentElement;
    confettiCanvas.width = parent.offsetWidth;
    confettiCanvas.height = parent.offsetHeight;

    const colors = ["#6c5ce7", "#00b894", "#fdcb6e", "#e74c3c", "#0984e3", "#fd79a8"];
    const pieces = [];
    for (let i = 0; i < 120; i++) {
      pieces.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * 200,
        r: 4 + Math.random() * 6,
        c: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.2,
      });
    }

    let frames = 0;
    const maxFrames = 180;
    function animate() {
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6);
        ctx.restore();
      });
      frames++;
      if (frames < maxFrames) requestAnimationFrame(animate);
      else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
    animate();
  }

  // ---------- Voice Input ----------
  $("voiceBtn").addEventListener("click", () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      notify("Voice input not supported in this browser.", "error");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript.toLowerCase();
      notify(`Heard: "${text}"`, "info");
      const nums = text.match(/[\d.]+/g);
      if (nums && nums.length >= 2) {
        heightInput.value = nums[0];
        weightInput.value = nums[1];
        notify("Height and weight filled from voice.", "success");
      } else {
        notify("Could not parse numbers. Please say e.g. '170 65'.", "error");
      }
    };
    rec.onerror = () => notify("Voice error. Please try again.", "error");
    rec.start();
  });

  // ---------- Print / Download / Share ----------
  $("printBtn").addEventListener("click", () => window.print());

  $("downloadBtn").addEventListener("click", () => {
    const bmi = bmiNumber.textContent;
    const cat = bmiCategory.textContent;
    const msg = healthMsg.textContent;
    const report = `
========================================
          BMI HEALTH REPORT
========================================
Date: ${new Date().toLocaleString()}

Height: ${heightInput.value} ${heightUnit.value}${
      heightUnit.value === "ft" ? " " + (inchesInput.value || 0) + " in" : ""
    }
Weight: ${weightInput.value} ${weightUnit.value}

BMI: ${bmi}
Category: ${cat}

${msg}

Ideal Weight: ${idealWeight.textContent}
Daily Calories: ${caloriesEl.textContent}
Water Intake: ${waterEl.textContent}
========================================
    `.trim();

    const blob = new Blob([report], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BMI-Report-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Report downloaded!", "success");
  });

  $("shareBtn").addEventListener("click", async () => {
    const bmi = bmiNumber.textContent;
    const cat = bmiCategory.textContent;
    const text = `My BMI is ${bmi} (${cat}). Calculate yours too!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "My BMI Result", text });
      } catch {
        /* user cancelled */
      }
    } else {
      navigator.clipboard.writeText(text).then(() => {
        notify("Result copied to clipboard!", "success");
      });
    }
  });

  // ---------- Form Submit ----------
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearError();

    console.log("Form submitted");

    const err = validateInputs();
    if (err) {
      showError(err);
      return;
    }

    resultBox.hidden = true;
    loader.hidden = false;

    setTimeout(() => {
      try {
        const data = calculateBMI();
        renderResult(data);
      } catch (error) {
        console.error("Calculation error:", error);
        showError("Something went wrong. Please check your inputs.");
      } finally {
        loader.hidden = true;
      }
    }, 700);
  });

  // ---------- Reset ----------
  $("resetBtn").addEventListener("click", () => {
    form.reset();
    inchesWrap.hidden = true;
    resultBox.hidden = true;
    clearError();
    tipsList.innerHTML = "";
    document.querySelectorAll(".bmi-table tbody tr").forEach((tr) => tr.classList.remove("active"));
    notify("Form reset", "info");
  });

  // ---------- Init ----------
  function init() {
    console.log("Initializing BMI Calculator...");
    initTheme();
    renderHistory();
    drawChart();
    $("year").textContent = new Date().getFullYear();

    const last = loadHistory()[0];
    if (last) {
      notify(`Welcome back! Last BMI: ${last.bmi} (${last.category})`, "info");
    }
    
    console.log("BMI Calculator ready!");
  }

  window.addEventListener("resize", () => drawChart());

  // Wait for DOM to be ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();