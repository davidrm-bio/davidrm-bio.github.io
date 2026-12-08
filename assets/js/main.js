(function () {
  "use strict";

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Hero terminal ---------- */
  var term = document.querySelector(".terminal");
  if (term) {
    var lines = [];
    try { lines = JSON.parse(term.getAttribute("data-lines") || "[]"); } catch (e) {}
    var host = term.getAttribute("data-host") || "";
    var out = term.querySelector(".terminal-output");
    var typing = term.querySelector(".terminal-typing");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var echo = function (cmd) {
      var row = document.createElement("div");
      row.textContent = host + " $ " + cmd;
      out.appendChild(row);
    };

    if (reduce || !lines.length) {
      lines.forEach(echo);
    } else {
      var li = 0, ci = 0;
      var tick = function () {
        if (li >= lines.length) { return; }
        var line = lines[li];
        if (ci <= line.length) {
          typing.textContent = line.slice(0, ci++);
          setTimeout(tick, 55);
        } else {
          setTimeout(function () {
            echo(line);
            typing.textContent = "";
            li++; ci = 0;
            tick();
          }, 600);
        }
      };
      tick();
    }
  }

  /* ---------- Contact dialog ---------- */
  var dialog = document.getElementById("contact-dialog");
  var form = document.getElementById("contact-form");
  var status = document.getElementById("form-status");
  var qEl = document.getElementById("captcha-question");
  var aEl = document.getElementById("captcha-answer");
  var expected = 0;

  function newCaptcha() {
    var a = 2 + Math.floor(Math.random() * 8);
    var b = 2 + Math.floor(Math.random() * 8);
    expected = a + b;
    if (qEl) { qEl.textContent = a + " + " + b; }
    if (aEl) { aEl.value = ""; }
  }

  function setStatus(msg, kind) {
    if (!status) { return; }
    status.textContent = msg;
    status.className = "form-status" + (kind ? " " + kind : "");
  }

  document.querySelectorAll("[data-open-contact]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!dialog) { return; }
      newCaptcha();
      setStatus("");
      if (typeof dialog.showModal === "function") { dialog.showModal(); }
      else { dialog.setAttribute("open", ""); }
    });
  });

  if (dialog) {
    dialog.querySelectorAll("[data-close-contact]").forEach(function (btn) {
      btn.addEventListener("click", function () { dialog.close(); });
    });
    // Close when clicking the backdrop
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) { dialog.close(); }
    });
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (form.elements["_gotcha"] && form.elements["_gotcha"].value) { return; } // bot
      if (!form.checkValidity()) {
        setStatus("Please fill in every field.", "error");
        form.reportValidity();
        return;
      }
      if (parseInt(aEl.value, 10) !== expected) {
        setStatus("The quick check answer is not correct. Try again.", "error");
        newCaptcha();
        return;
      }

      var data = new FormData(form);
      var endpoint = form.getAttribute("data-endpoint");
      var email = form.getAttribute("data-email");

      if (endpoint) {
        setStatus("Sending…");
        fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (res) {
            if (!res.ok) { throw new Error("Request failed"); }
            form.reset();
            newCaptcha();
            setStatus("Message sent. Thank you!", "ok");
          })
          .catch(function () {
            setStatus("The message could not be sent. Please email me directly.", "error");
          });
      } else if (email) {
        // No form service configured: open the visitor's mail app instead.
        var subject = "Message from " + data.get("first_name") + " " + data.get("last_name");
        var body = (data.get("service") ? "Topic: " + data.get("service") + "\n\n" : "") +
                   data.get("message") + "\n\nReply to: " + data.get("email");
        window.location.href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) +
                               "&body=" + encodeURIComponent(body);
        setStatus("Opening your mail app…", "ok");
      } else {
        setStatus("Contact form is not configured yet.", "error");
      }
    });
  }
  
})();
