document.addEventListener("DOMContentLoaded", () => {
  const terminal = document.getElementById("portfolio-terminal");
  const form = document.getElementById("terminal-form");
  const input = document.getElementById("terminal-input");
  const output = document.getElementById("terminal-output");
  const host = document.getElementById("terminal-host");

  if (!terminal || !form || !input || !output) return;

  const username = terminal.dataset.host || "you@portfolio";

  // Virtual filesystem: customize these files with your information.
  const filesystem = {
    "/": {type: "directory", children: ["about", "research"]},
    "/about": {type: "directory", children: ["about.md"]},
    "/about/about.md": {type: "file", content: [
        "ABOUT ME\n========\n",
        "PhD Candidate in Bioinformatics.",
        "Interested in computational biology,\nspatial and single-cell transcriptomics and genomics."
      ]
    },
    "/research": {
      type: "directory",
      children: ["interests.md"]
    },

    "/research/interests.md": {
      type: "file",
      content: [
        "RESEARCH INTERESTS",
        "==================",
        "",
        "- Spatial transcriptomics",
        "- Single-cell RNA sequencing",
        "- Computational biology",
        "- Machine learning"
      ]
    },

  };

  let currentDirectory = "/";
  let history = [];
  let historyIndex = 0;

    // ---------- Wordle mini-game ----------
  const wordleWords = [
    "GENES", "CELLS", "BRAIN", "HELIX", "PROTE",
    "RNA", "MOUSE", "PLANT", "MOUSE", "SCALE",
    "GRAPE", "STUDY", "MIGHT", "QUERY", "NERVE"
  ];

  let wordleAnswer = "";
  let wordleAttempts = 0;
  let wordleActive = false;
  const wordleMaxAttempts = 6;

  function startWordle() {
    wordleAnswer =
      wordleWords[Math.floor(Math.random() * wordleWords.length)];

    wordleAttempts = 0;
    wordleActive = true;

    printLines([
      "",
      "WORDLE — TERMINAL EDITION",
      "=========================",
      "Guess the hidden five-letter word.",
      "You have six attempts.",
      "",
      "🟩 Correct letter and position",
      "🟨 Correct letter, wrong position",
      "⬛ Letter not in the word",
      "",
      "Type: guess WORD",
      "Example: guess BRAIN",
      ""
    ]);
  }

  function submitWordleGuess(guess) {
    guess = guess.toUpperCase();

    if (!/^[A-Z]{5}$/.test(guess)) {
      printLine("Enter a five-letter word.", "terminal-error");
      return;
    }

    if (!wordleActive) {
      printLine("Start a game first with: wordle", "terminal-error");
      return;
    }

    wordleAttempts++;

    const answer = wordleAnswer.split("");
    const letters = guess.split("");
    const result = Array(5).fill("⬛");
    const remaining = {};

    // First pass: identify exact matches.
    for (let i = 0; i < 5; i++) {
      if (letters[i] === answer[i]) {
        result[i] = "🟩";
      } else {
        remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
      }
    }

    // Second pass: identify misplaced letters.
    for (let i = 0; i < 5; i++) {
      if (result[i] === "🟩") continue;

      if (remaining[letters[i]] > 0) {
        result[i] = "🟨";
        remaining[letters[i]]--;
      }
    }

    printLine(
      `${wordleAttempts}/6  ${letters.join(" ")}`
    );

    printLine(result.join(" "));

    if (guess === wordleAnswer) {
      wordleActive = false;
      printLines([
        "",
        "Congratulations! You solved it!",
        `The word was ${wordleAnswer}.`,
        `Attempts used: ${wordleAttempts}/6`,
        "Type 'wordle' to play again."
      ]);
      return;
    }

    if (wordleAttempts >= wordleMaxAttempts) {
      wordleActive = false;
      printLines([
        "",
        "Game over!",
        `The correct word was ${wordleAnswer}.`,
        "Type 'wordle' to try again."
      ]);
      return;
    }

    printLine(
      `${wordleMaxAttempts - wordleAttempts} attempts remaining.`
    );
  }

  function resolvePath(path) {
    let parts;

    if (path.startsWith("/")) {
      parts = [];
    } else {
      parts = currentDirectory.split("/").filter(Boolean);
    }

    path.split("/").forEach(part => {
      if (!part || part === ".") return;

      if (part === "..") {
        parts.pop();
      } else {
        parts.push(part);
      }
    });

    return "/" + parts.join("/");
  }

  function printLine(text, className = "terminal-result") {
    const line = document.createElement("div");
    line.className = className;
    line.textContent = text;
    output.appendChild(line);
  }

  function printLines(lines) {
    lines.forEach(line => printLine(line));
  }

  function getPrompt() {
    const path = currentDirectory === "/"
      ? "~"
      : "~" + currentDirectory;

    return `${username}:${path}$`;
  }

  function updatePrompt() {
    if (host) host.textContent = getPrompt();
  }

  function execute(commandLine) {
    const args = commandLine.trim().split(/\s+/);
    const command = args.shift().toLowerCase();
    const argument = args.join(" ");

    switch (command) {
      case "help":
        printLines([
          "AVAILABLE COMMANDS",
          "------------------",
          "help                  Show this help",
          "whoami                About me",
          "pwd                   Current directory",
          "ls [directory]        List files",
          "cd [directory]        Change directory",
          "cat [file]            Read a file",
          "clear                 Clear terminal",
          "date                  Current date",
          "echo [text]           Print text",
          "wordle                Start a Wordle game",
          "guess [word]          Submit a five-letter guess",
          "",
          "TIP: Use 'ls' to explore my portfolio."
        ]);
        break;

      case "whoami":
        printLines([
          "PhD Candidate in Bioinformatics.",
          "Exploring computational approaches to understand",
          "biological systems through spatial transcriptomics."
        ]);
        break;

      case "pwd":
        printLine(currentDirectory);
        break;

      case "ls": {
        const path = argument
          ? resolvePath(argument)
          : currentDirectory;

        const directory = filesystem[path];

        if (!directory || directory.type !== "directory") {
          printLine(`ls: cannot access '${argument}': No such directory`,
            "terminal-error");
          break;
        }

        directory.children.forEach(item => {
          const fullPath = path === "/"
            ? "/" + item
            : path + "/" + item;

          const isDirectory =
            filesystem[fullPath]?.type === "directory";

          printLine(isDirectory ? item + "/" : item,
            isDirectory ? "terminal-directory" : "terminal-result");
        });
        break;
      }

      case "cd": {
        const destination = argument || "/";

        if (destination === "~") {
          currentDirectory = "/";
          updatePrompt();
          break;
        }

        const path = resolvePath(destination);
        const target = filesystem[path];

        if (!target || target.type !== "directory") {
          printLine(`cd: ${destination}: No such directory`,
            "terminal-error");
        } else {
          currentDirectory = path;
          updatePrompt();
        }
        break;
      }

      case "cat": {
        if (!argument) {
          printLine("Usage: cat [filename]", "terminal-error");
          break;
        }

        const path = resolvePath(argument);
        const file = filesystem[path];

        if (!file || file.type !== "file") {
          printLine(`cat: ${argument}: No such file`,
            "terminal-error");
        } else {
          printLines(file.content);
        }
        break;
      }

      case "clear":
        output.innerHTML = "";
        break;

      case "date":
        printLine(new Date().toLocaleDateString());
        break;

      case "echo":
        printLine(argument);
        break;

      case "":
        break;
      
              case "wordle":
        if (argument.toLowerCase() === "quit") {
          if (wordleActive) {
            wordleActive = false;
            printLine("Wordle game ended.");
          } else {
            printLine("No active Wordle game.");
          }
        } else {
          startWordle();
        }
        break;

      case "guess":
        if (!argument) {
          printLine("Usage: guess [five-letter-word]", "terminal-error");
        } else {
          submitWordleGuess(argument);
        }
        break;


      default:
        printLine(
          `${command}: command not found. Type 'help' for available commands.`,
          "terminal-error"
        );
       
      


    }
  }
    // Allow clicking anywhere in the terminal to focus the command input.
  terminal.addEventListener("click", event => {
    // Do not interfere with text selection.
    if (window.getSelection().toString()) return;

    input.focus();
  });
   form.addEventListener("submit", event => {
    event.preventDefault();

    const command = input.value.trim();
    if (!command) return;

    printLine(`${getPrompt()} ${command}`, "terminal-command");

    history.push(command);
    historyIndex = history.length;

    execute(command);

    input.value = "";

    output.scrollTop = output.scrollHeight;
    });

  // Navigate command history with arrow keys.
  input.addEventListener("keydown", event => {
    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (historyIndex > 0) {
        historyIndex--;
        input.value = history[historyIndex];
      }
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (historyIndex < history.length - 1) {
        historyIndex++;
        input.value = history[historyIndex];
      } else {
        historyIndex = history.length;
        input.value = "";
      }
    }
  });

  updatePrompt();
 
  // Custom neon mouse cursor
if (window.matchMedia("(pointer: fine)").matches) {
  const dot = document.createElement("div");
  dot.className = "cursor-dot hidden";
  const contactDialog = document.getElementById("contact-dialog");

// Keep the cursor above the modal when it is open.
function updateCursorLayer() {
  if (contactDialog && contactDialog.open) {
    contactDialog.appendChild(dot);
  } else {
    document.body.appendChild(dot);
  }
}

updateCursorLayer();

// Detect when the contact modal opens or closes.
if (contactDialog) {
  const observer = new MutationObserver(updateCursorLayer);

  observer.observe(contactDialog, {
    attributes: true,
    attributeFilter: ["open"]
  });
}

  let x = 0;
  let y = 0;
  let frame = null;

  document.addEventListener("mousemove", event => {
    x = event.clientX;
    y = event.clientY;

    dot.classList.remove("hidden");

    if (!frame) {
      frame = requestAnimationFrame(() => {
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        frame = null;
      });
    }
  });

  document.addEventListener("mouseleave", () => {
    dot.classList.add("hidden");
  });

  document.addEventListener("mouseenter", () => {
    dot.classList.remove("hidden");
  });

  document.addEventListener("mousedown", () => {
    dot.classList.add("active");
  });

  document.addEventListener("mouseup", () => {
    dot.classList.remove("active");
  });

const hoverElements =
  "a, button, input, textarea, select, label, .btn, [role='button']";

document.addEventListener("mouseover", event => {
  const target = event.target;

  if (target instanceof Element && target.closest(hoverElements)) {
    dot.classList.add("hover");
  }
});

document.addEventListener("mouseout", event => {
  const target = event.target;
  const nextTarget = event.relatedTarget;

  if (!(target instanceof Element)) return;

  if (
    target.closest(hoverElements) &&
    !(nextTarget instanceof Element &&
      nextTarget.closest(hoverElements))
  ) {
    dot.classList.remove("hover");
  }
});
}
});
