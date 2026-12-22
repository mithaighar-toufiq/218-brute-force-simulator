"use strict";
/* 218 Brute-Force Simulator - EDUCATIONAL SIMULATION ONLY.
   Analyses a sample password locally. It never stores or sends the
   password, and it does not attack any account, site or file. */
var CLASSES = [
  { id: "lower", label: "lowercase letters", size: 26, test: /[a-z]/ },
  { id: "upper", label: "uppercase letters", size: 26, test: /[A-Z]/ },
  { id: "digit", label: "digits", size: 10, test: /[0-9]/ },
  { id: "symbol", label: "symbols and space", size: 33, test: /[^a-zA-Z0-9]/ }
];
var RATES = [
  { id: "online", label: "Online, throttled", perSecond: 100 / 3600, stated: "100 guesses per hour" },
  { id: "offline", label: "Offline fast hash", perSecond: 1e10, stated: "10 billion guesses per second" },
  { id: "gpu", label: "GPU rig", perSecond: 1e11, stated: "100 billion guesses per second" }
];
var COMMON = ["password", "123456", "123456789", "qwerty", "abc123", "password1",
  "12345", "12345678", "iloveyou", "admin", "letmein", "welcome", "monkey",
  "dragon", "football", "sunshine", "master", "shadow", "superman", "trustno1"];

function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function analyze(pw) {
  pw = String(pw == null ? "" : pw);
  var used = CLASSES.filter(function (c) { return c.test.test(pw); });
  var charset = used.reduce(function (sum, c) { return sum + c.size; }, 0);
  var length = pw.length;
  var entropy = charset > 1 && length > 0 ? length * Math.log2(charset) : 0;
  var log10Keyspace = charset > 1 && length > 0 ? length * Math.log10(charset) : 0;
  var keyspace = null;
  if (charset > 0 && length > 0 && length <= 200) {
    try { keyspace = (BigInt(charset) ** BigInt(length)).toString(); } catch (e) { keyspace = null; }
  }
  var times = RATES.map(function (r) {
    /* average seconds = (keyspace / 2) / rate, computed in log space */
    var log10Seconds = log10Keyspace - Math.log10(2) - Math.log10(r.perSecond);
    return { id: r.id, label: r.label, stated: r.stated, perSecond: r.perSecond,
             log10Seconds: log10Seconds, seconds: Math.pow(10, log10Seconds) };
  });
  return {
    length: length, charset: charset,
    classes: used.map(function (c) { return c.id; }),
    classLabels: used.map(function (c) { return c.label + " (" + c.size + ")"; }),
    entropy: entropy, log10Keyspace: log10Keyspace, keyspace: keyspace,
    times: times,
    isCommon: COMMON.indexOf(pw.toLowerCase()) !== -1,
    verdict: verdictFor(entropy, length)
  };
}
function verdictFor(entropy, length) {
  if (!length) return { label: "No password yet", level: 0 };
  if (entropy < 28) return { label: "Very weak - falls almost instantly offline", level: 1 };
  if (entropy < 40) return { label: "Weak - a fast offline attack gets it quickly", level: 2 };
  if (entropy < 60) return { label: "Fair - fine against throttled online guessing, risky offline", level: 3 };
  if (entropy < 80) return { label: "Strong - offline cracking takes serious time and money", level: 4 };
  return { label: "Excellent - brute force is not the weak point anymore", level: 5 };
}
function groupDigits(digits) {
  return String(digits).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function formatKeyspace(a) {
  if (!a.length) return "0";
  if (a.keyspace && a.keyspace.length <= 24) return groupDigits(a.keyspace);
  var exp = Math.floor(a.log10Keyspace);
  var mantissa = Math.pow(10, a.log10Keyspace - exp);
  return mantissa.toFixed(2) + " x 10^" + exp;
}
function formatDuration(log10Seconds) {
  if (!isFinite(log10Seconds)) return "effectively forever";
  var seconds = Math.pow(10, log10Seconds);
  if (seconds < 1) return "under a second";
  var units = [
    ["second", 1], ["minute", 60], ["hour", 3600], ["day", 86400],
    ["year", 31557600], ["thousand years", 31557600e3],
    ["million years", 31557600e6], ["billion years", 31557600e9],
    ["trillion years", 31557600e12]
  ];
  var i = 0;
  while (i < units.length - 1 && seconds >= units[i + 1][1]) i++;
  if (i === units.length - 1 && seconds >= units[i][1] * 1000) {
    var exp = Math.floor(log10Seconds - Math.log10(31557600));
    var mantissa = Math.pow(10, (log10Seconds - Math.log10(31557600)) - exp);
    return mantissa.toFixed(1) + " x 10^" + exp + " years";
  }
  var value = seconds / units[i][1];
  var shown = value >= 100 ? Math.round(value).toLocaleString("en-US") : value.toFixed(value >= 10 ? 0 : 1);
  return shown + " " + units[i][0] + (Number(shown) === 1 ? "" : "s");
}
function tipsFor(a) {
  var tips = [];
  if (!a.length) return ["Type a sample password and the advice will match what it is missing."];
  if (a.isCommon) tips.push("This is on every attacker's common-password list. It would be tried in the first seconds, whatever the maths says. Never use it.");
  if (a.length < 12) tips.push("Make it longer. Every extra character multiplies the keyspace by the full charset size - length beats clever substitutions.");
  if (a.classes.indexOf("upper") === -1) tips.push("Add uppercase letters to widen the charset from " + a.charset + " towards 95.");
  if (a.classes.indexOf("digit") === -1) tips.push("Add digits so each position has more possibilities.");
  if (a.classes.indexOf("symbol") === -1) tips.push("Add a symbol or spaces. A passphrase of several random words uses length and spaces together.");
  if (a.length >= 12 && a.classes.length >= 3 && !a.isCommon) tips.push("This shape is already solid. Use a unique one per account and store them in a password manager.");
  tips.push("Turn on two-factor authentication: even a cracked password then is not enough on its own.");
  tips.push("Never reuse this password on another site - one leaked database would unlock the rest.");
  return tips;
}

var sim = { running: false, raf: null, guesses: 0, lastTs: null, rateId: "offline" };
var current = analyze("");

function render() {
  var a = current;
  var pct = Math.min(100, (a.entropy / 100) * 100);
  var colors = ["#57534e", "#dc2626", "#ea580c", "#facc15", "#65a30d", "#16a34a"];
  $("meterFill").style.width = pct + "%";
  $("meterFill").style.background = colors[a.verdict.level];
  $("verdict").textContent = a.length ? a.verdict.label : "Type a password to see its strength.";
  $("commonWarn").textContent = a.isCommon
    ? "Warning: this is a well-known common password. Real attackers try it first - the crack-time maths below does not save it."
    : "";
  $("statsOut").innerHTML = '<div class="stats">' +
    stat("Length", a.length + " characters") +
    stat("Charset size", a.charset ? String(a.charset) : "-") +
    stat("Entropy", a.length ? a.entropy.toFixed(1) + " bits" : "-") +
    stat("Keyspace", formatKeyspace(a)) +
    "</div>" +
    (a.classLabels.length ? '<p class="hint">Classes used: ' + esc(a.classLabels.join(", ")) + "</p>" : "");
  $("ratesOut").innerHTML = "<table><thead><tr><th>Attacker</th><th>Assumed rate</th><th>Average crack time</th></tr></thead><tbody>" +
    a.times.map(function (t) {
      return "<tr><td>" + esc(t.label) + "</td><td>" + esc(t.stated) + '</td><td class="time">' +
        (a.length ? esc(formatDuration(t.log10Seconds)) : "-") + "</td></tr>";
    }).join("") + "</tbody></table>";
  $("mathOut").textContent = a.length ?
    "charset size      = " + a.classLabels.map(function (s) { return s.match(/\((\d+)\)/)[1]; }).join(" + ") + " = " + a.charset + "\n" +
    "entropy (bits)    = length x log2(charset) = " + a.length + " x log2(" + a.charset + ") = " + a.entropy.toFixed(2) + " bits\n" +
    "keyspace          = charset ^ length = " + a.charset + " ^ " + a.length + " = " + formatKeyspace(a) + " combinations\n" +
    "average guesses   = keyspace / 2 (half the space, on average)\n" +
    a.times.map(function (t) {
      return "average time, " + t.label.toLowerCase() + " = (keyspace / 2) / rate = " + formatDuration(t.log10Seconds);
    }).join("\n")
    : "Entropy and keyspace maths will appear here.";
  $("tipsOut").innerHTML = tipsFor(a).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  updateSimStatus();
}
function stat(label, value) {
  return '<div class="stat"><div class="label">' + esc(label) + '</div><div class="value">' + esc(value) + "</div></div>";
}

function simRate() {
  for (var i = 0; i < RATES.length; i++) if (RATES[i].id === sim.rateId) return RATES[i];
  return RATES[1];
}
function updateSimStatus() {
  $("counterOut").textContent = Math.floor(sim.guesses).toLocaleString("en-US");
  var a = current;
  if (!a.length) {
    $("simFill").style.width = "0%";
    $("simStatus").textContent = "Type a sample password first; the counter then races against its keyspace.";
    return;
  }
  var logGuesses = sim.guesses > 0 ? Math.log10(sim.guesses) : 0;
  var pct = a.log10Keyspace > 0 ? Math.min(100, (logGuesses / a.log10Keyspace) * 100) : 100;
  $("simFill").style.width = pct + "%";
  var fraction = Math.pow(10, logGuesses - a.log10Keyspace);
  $("simStatus").textContent = sim.guesses >= Math.pow(10, a.log10Keyspace)
    ? "Simulation complete: the counter has covered the whole keyspace of " + formatKeyspace(a) + " combinations."
    : "Covered about " + (fraction < 0.0001 ? "less than 0.01" : (fraction * 100).toFixed(2)) +
      "% of the " + formatKeyspace(a) + " combinations (bar is log-scaled).";
}
function simStep(ts) {
  if (!sim.running) return;
  if (sim.lastTs === null) sim.lastTs = ts;
  var dtSeconds = Math.min(0.1, (ts - sim.lastTs) / 1000);
  sim.lastTs = ts;
  /* Scaled for display: online ticks in real time, offline rates are
     compressed so the counter stays readable instead of jumping to 10^10. */
  var rate = simRate().perSecond;
  var displayRate = rate < 1 ? rate : Math.pow(10, Math.log10(rate) * 0.55);
  sim.guesses += displayRate * dtSeconds * 60;
  if (current.length && sim.guesses >= Math.pow(10, current.log10Keyspace)) {
    sim.guesses = Math.pow(10, current.log10Keyspace);
    stopSim();
  }
  updateSimStatus();
  if (sim.running) sim.raf = requestAnimationFrame(simStep);
}
function stopSim() {
  sim.running = false;
  sim.lastTs = null;
  if (sim.raf) cancelAnimationFrame(sim.raf);
  sim.raf = null;
  $("simBtn").textContent = "Start simulation";
}

document.addEventListener("DOMContentLoaded", function () {
  render();
  $("pwInput").addEventListener("input", function () {
    current = analyze($("pwInput").value);
    render();
  });
  $("showBtn").addEventListener("click", function () {
    var show = $("pwInput").type === "password";
    $("pwInput").type = show ? "text" : "password";
    $("showBtn").textContent = show ? "Hide" : "Show";
  });
  $("clearBtn").addEventListener("click", function () {
    $("pwInput").value = "";
    current = analyze("");
    stopSim();
    sim.guesses = 0;
    render();
    $("pwInput").focus();
  });
  $("sampleBtn").addEventListener("click", function () {
    $("pwInput").value = "correct horse battery staple 7";
    current = analyze($("pwInput").value);
    render();
  });
  $("rateSelect").addEventListener("change", function () {
    sim.rateId = $("rateSelect").value;
  });
  $("simBtn").addEventListener("click", function () {
    if (sim.running) { stopSim(); return; }
    if (!current.length) {
      $("simStatus").textContent = "Type a sample password first, then start the simulation.";
      return;
    }
    sim.running = true;
    sim.lastTs = null;
    $("simBtn").textContent = "Pause simulation";
    sim.raf = requestAnimationFrame(simStep);
  });
  $("simResetBtn").addEventListener("click", function () {
    stopSim();
    sim.guesses = 0;
    updateSimStatus();
  });
});

window.BruteForceSim = {
  analyze: analyze, formatDuration: formatDuration, formatKeyspace: formatKeyspace,
  verdictFor: verdictFor, tipsFor: tipsFor, RATES: RATES, CLASSES: CLASSES
};
