import { file, system, type System } from "./platform";
import { $, $$ } from "./util";

type Dialog = {
  title: string;
  text: string;
  buttons: { label: string; go?: boolean; link?: boolean }[];
};

const script = "https://raw.githubusercontent.com/sahaniindrajit/voocl/main/scripts/install";
const shell = `curl -fsSL ${script}.sh | sh`;

const systems: Record<
  System,
  { steps: string[]; dialogs: Dialog[]; end: string; where: string; line: string }
> = {
  windows: {
    steps: [
      "Open the file. Windows says it protected your PC.",
      "Click <strong>More info</strong>.",
      "Click <strong>Run anyway</strong>. It’s only this once.",
    ],
    dialogs: [
      {
        title: "Windows protected your PC",
        text: "Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC at risk.",
        buttons: [{ label: "More info", go: true, link: true }, { label: "Don’t run" }],
      },
      {
        title: "Windows protected your PC",
        text: "App: voocl-windows-amd64.exe\nPublisher: Unknown publisher",
        buttons: [{ label: "Run anyway", go: true }, { label: "Don’t run" }],
      },
    ],
    end: "Voocl is running",
    where: "Skip the warning: paste this into PowerShell instead. It checks the file for you.",
    line: `irm ${script}.ps1 | iex`,
  },
  macos: {
    steps: [
      "Unzip it, move Voocl to Applications and open it. Click <strong>Done</strong>.",
      "Go to System Settings, <strong>Privacy &amp; Security</strong>, and scroll down.",
      "Click <strong>Open Anyway</strong>. It’s only this once.",
    ],
    dialogs: [
      {
        title: "“Voocl” Not Opened",
        text: "Apple could not verify “Voocl” is free of malware that may harm your Mac or compromise your privacy.",
        buttons: [{ label: "Move to Trash" }, { label: "Done", go: true }],
      },
      {
        title: "Privacy & Security",
        text: "“Voocl” was blocked to protect your Mac.",
        buttons: [{ label: "Open Anyway", go: true }],
      },
    ],
    end: "Voocl is running",
    where: "Skip the warning: paste this into Terminal instead. It checks the file for you.",
    line: shell,
  },
  linux: {
    steps: [
      "Open the .deb or .rpm with your software center. It may call the file potentially unsafe.",
      "Click <strong>Install</strong> and type your password.",
      "For the AppImage, allow it to run as a program in the file’s properties.",
    ],
    dialogs: [
      {
        title: "voocl",
        text: "This package is provided by a third party and may be potentially unsafe.",
        buttons: [{ label: "Cancel" }, { label: "Install", go: true }],
      },
    ],
    end: "Voocl is running",
    where: "Or paste this into a terminal. It picks the right package and checks it for you.",
    line: shell,
  },
};

export function download() {
  for (const link of $$<HTMLAnchorElement>("[data-file]"))
    link.href = file(link.dataset.file ?? "");
  document.documentElement.dataset.system = system;

  const desk = $("#desk");
  const steps = $("#steps");
  const tabs = $$("[data-tab]");
  const line = $("#line");
  const copy = $("#copy");
  let now: System = system;

  /** A practice run: the buttons that lead on work. */
  function dialog(step: number, focus: boolean) {
    const { dialogs, end } = systems[now];
    const d = dialogs[step];
    const box = document.createElement("div");
    desk.replaceChildren(box);
    if (!d) {
      box.className = "ready";
      box.innerHTML = `<svg class="icon" viewBox="0 0 256 256"><use href="#wave"/></svg><p>${end}</p><button type="button">Practice again</button>`;
      const again = $("button", box);
      again.addEventListener("click", () => dialog(0, true));
      if (focus) again.focus({ preventScroll: true });
    } else {
      box.className = "dialog";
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
    [...steps.children].forEach((li, i) => li.classList.toggle("done", i <= step && step > 0));
  }

  function choose(next: System) {
    now = next;
    const s = systems[now];
    desk.dataset.system = now;
    steps.innerHTML = s.steps.map((step) => `<li>${step}</li>`).join("");
    $("#line-text").textContent = s.where;
    line.textContent = s.line;
    copy.textContent = "Copy";
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.tab === now));
    dialog(0, false);
  }
  for (const tab of tabs) tab.addEventListener("click", () => choose(tab.dataset.tab as System));
  for (const link of $$(".systems [data-file]")) {
    link.addEventListener("click", () => {
      choose((link.closest<HTMLElement>("[data-system]")?.dataset.system ?? now) as System);
    });
  }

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
