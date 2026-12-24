import { file, handheld, system, type System } from "./platform";
import { $, $$, calm } from "./util";

type Choice = { label: string; go?: boolean; link?: boolean };
type Dialog = { step: string; title: string; text: string; look?: string; buttons: Choice[] };

const script = "https://raw.githubusercontent.com/sahaniindrajit/voocl/main/scripts/install";
const shell = `curl -fsSL ${script}.sh | sh`;

type Guide = {
  dialogs: Dialog[];
  /** What to do, in one line, for the note after a download starts. */
  brief: string;
  where: string;
  line: string;
  read: string;
  check: string;
};

const guides: Record<System, Guide> = {
  windows: {
    dialogs: [
      {
        step: "Your browser may hold the file back. Choose <strong>Keep</strong>.",
        title: "voocl-windows-amd64.exe",
        text: "This file isn’t commonly downloaded. Make sure you trust it before you open it.",
        look: "browser",
        buttons: [{ label: "Delete" }, { label: "Keep", go: true }],
      },
      {
        step: "Open the file. Windows says it protected your PC. Click <strong>More info</strong>.",
        title: "Windows protected your PC",
        text: "Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC at risk.",
        buttons: [{ label: "More info", go: true, link: true }, { label: "Don’t run" }],
      },
      {
        step: "Click <strong>Run anyway</strong>.",
        title: "Windows protected your PC",
        text: "App: voocl-windows-amd64.exe\nPublisher: Unknown publisher",
        buttons: [{ label: "Run anyway", go: true }, { label: "Don’t run" }],
      },
    ],
    brief:
      "Windows will say it protected your PC. Click <strong>More info</strong>, then <strong>Run anyway</strong>.",
    where: "Press the Windows key, type PowerShell, press Enter and paste this:",
    line: `irm ${script}.ps1 | iex`,
    read: "install.ps1",
    check: "Get-FileHash voocl-windows-amd64.exe",
  },
  macos: {
    dialogs: [
      {
        step: "Unzip the file and move Voocl to Applications. Open it, and click <strong>Done</strong>.",
        title: "“Voocl” Not Opened",
        text: "Apple could not verify “Voocl” is free of malware that may harm your Mac or compromise your privacy.",
        buttons: [{ label: "Move to Trash" }, { label: "Done", go: true }],
      },
      {
        step: "In System Settings, open <strong>Privacy &amp; Security</strong> and scroll down. Click <strong>Open Anyway</strong>.",
        title: "Privacy & Security",
        text: "“Voocl” was blocked to protect your Mac.",
        look: "settings",
        buttons: [{ label: "Open Anyway", go: true }],
      },
      {
        step: "Your Mac asks once more. Confirm with your password.",
        title: "Open “Voocl”?",
        text: "Apple is not able to verify that it is free from malware.",
        buttons: [{ label: "Open Anyway", go: true }, { label: "Done" }],
      },
      {
        step: "Allow <strong>Accessibility</strong>, so Voocl can notice your shortcut and paste.",
        title: "Accessibility",
        text: "Allow the applications below to control your computer.",
        look: "settings",
        buttons: [{ label: "Switch on Voocl", go: true }],
      },
    ],
    brief:
      "macOS will block it once. Go to System Settings, <strong>Privacy &amp; Security</strong>, and click <strong>Open Anyway</strong>.",
    where: "Open Terminal, in Applications, Utilities, and paste this:",
    line: shell,
    read: "install.sh",
    check: "shasum -a 256 voocl-macos.zip",
  },
  linux: {
    dialogs: [
      {
        step: "Open the file with your software center. It may call it unsafe. Click <strong>Install</strong>.",
        title: "voocl",
        text: "This package is provided by a third party and may be potentially unsafe.",
        buttons: [{ label: "Cancel" }, { label: "Install", go: true }],
      },
      {
        step: "Type your password. An AppImage needs none: allow it to run as a program in its properties.",
        title: "Authentication required",
        text: "Authentication is required to install software.",
        buttons: [{ label: "Cancel" }, { label: "Authenticate", go: true }],
      },
    ],
    brief: "Your software center may call it potentially unsafe. Click <strong>Install</strong>.",
    where: "Open a terminal and paste this. It picks the right package:",
    line: shell,
    read: "install.sh",
    check: "sha256sum voocl-linux-amd64.deb",
  },
};

export function download() {
  for (const link of $$<HTMLAnchorElement>("[data-file]"))
    link.href = file(link.dataset.file ?? "");
  if (!handheld) {
    document.documentElement.dataset.system = system;
    const own = $(`.systems [data-system="${system}"]`);
    own.classList.add("own");
    own.parentElement?.prepend(own);
  }

  const desk = $("#desk");
  const steps = $("#steps");
  const tabs = $$("[data-tab]");
  const line = $("#line");
  const copy = $("#copy");
  let now: System = system;

  /** A practice run: the buttons that lead on work. */
  function dialog(step: number, focus: boolean) {
    const d = guides[now].dialogs[step];
    const box = document.createElement("div");
    desk.replaceChildren(box);
    if (!d) {
      box.className = "ready";
      box.innerHTML = `<div class="bars">${"<i></i>".repeat(7)}</div><p>Voocl is running</p><button type="button">Practice again</button>`;
      const again = $("button", box);
      again.addEventListener("click", () => dialog(0, true));
      if (focus) again.focus({ preventScroll: true });
    } else {
      box.className = `dialog ${d.look ?? ""}`;
      const title = document.createElement("h3");
      const text = document.createElement("p");
      const row = document.createElement("div");
      title.textContent = d.title;
      text.textContent = d.text;
      box.append(title, text, row);
      for (const b of d.buttons) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = b.label;
        if (b.go) {
          button.className = b.link ? "go link" : "go";
          button.addEventListener("click", () => dialog(step + 1, true));
          if (focus) queueMicrotask(() => button.focus({ preventScroll: true }));
        } else {
          button.addEventListener("click", () => {
            box.classList.remove("no");
            void box.offsetWidth; // starts the animation again
            box.classList.add("no");
          });
        }
        row.append(button);
      }
    }
    [...steps.children].forEach((li, i) => {
      li.className = i < step ? "done" : i === step ? "current" : "";
      if (i === step) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
  }

  function choose(next: System) {
    now = next;
    const guide = guides[now];
    desk.dataset.system = now;
    steps.innerHTML = guide.dialogs.map((d) => `<li><span>${d.step}</span></li>`).join("");
    $("#line-text").textContent = guide.where;
    line.textContent = guide.line;
    $("#check").textContent = guide.check;
    $<HTMLAnchorElement>("#read").href =
      `https://github.com/sahaniindrajit/voocl/blob/main/scripts/${guide.read}`;
    copy.textContent = "Copy";
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.tab === now));
    dialog(0, false);
  }
  for (const tab of tabs) tab.addEventListener("click", () => choose(tab.dataset.tab as System));

  for (const link of $$("[data-guide]"))
    link.addEventListener("click", () => choose(link.dataset.guide as System));

  // A download leaves the page as it is, so a note says what comes next.
  const note = $("#note");
  const close = () => note.classList.remove("open");
  $("#note-close").addEventListener("click", close);
  $("#note-show").addEventListener("click", () => {
    close();
    $("#warning").scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  document.addEventListener("click", (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>(
      "[data-start], .systems [data-file]",
    );
    if (!link || handheld) return;
    const from = link.dataset.start ?? link.closest<HTMLElement>("[data-system]")?.dataset.system;
    choose((from ?? system) as System);
    $("#note-file").textContent = link.href.split("/").pop() ?? "";
    $("#note-text").innerHTML = guides[now].brief;
    note.classList.add("open");
  });

  copy.addEventListener("click", () => {
    navigator.clipboard.writeText(line.textContent ?? "").then(
      () => (copy.textContent = "Copied"),
      () => {
        getSelection()?.selectAllChildren(line);
        copy.textContent = "Selected";
      },
    );
    setTimeout(() => (copy.textContent = "Copy"), 2000);
  });
  choose(system);
}
