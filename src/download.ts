import { handheld, system, systems, type System } from "./platform";
import { shares } from "./share";
import { $, $$, calm, watch } from "./util";

type Choice = { label: string; go?: boolean; link?: boolean };
type Dialog = {
  step: string;
  title: string;
  text: string;
  look?: string;
  icon?: boolean;
  buttons: Choice[];
};

const script = "https://raw.githubusercontent.com/sahaniindrajit/voocl/main/scripts/install";
const shell = `curl -fsSL ${script}.sh | sh`;

type Guide = {
  dialogs: Dialog[];
  /** What to do, in one line, for the note after a download starts. */
  brief: string;
  /** And after the command is copied, with what to do then. */
  paste?: string;
  command?: Dialog[];
  /** What to know when the command is the way in. */
  commandAside?: string[];
  title: string;
  does: string;
  where: string;
  line: string;
  read: string;
  /** The command for a checksum, before the file's name. */
  sum: string;
  /** What to know when something is missing. */
  aside: string[];
  /** How it's updated and removed. */
  later: string;
  /** What happens once it runs. */
  next: string;
};

const again = `To update, run the command again. To remove Voocl, run <code>${shell.replaceAll("/", "/<wbr>")} -s -- --uninstall</code>`;

const accessibility: Dialog = {
  step: "Allow <strong>Accessibility</strong>, so Voocl can notice your shortcut and paste.",
  title: "Accessibility",
  text: "Allow the applications below to control your computer.",
  look: "settings",
  buttons: [{ label: "Switch on Voocl", go: true }],
};

const guides: Record<System, Guide> = {
  windows: {
    dialogs: [
      {
        step: "Your browser may hold the file back. Choose <strong>Keep</strong>. In Edge, open the three dots, then <strong>Keep</strong> and <strong>Keep anyway</strong>.",
        title: "voocl-windows-amd64.exe",
        text: "This file isn’t commonly downloaded. Make sure you trust it before you open it.",
        look: "browser",
        buttons: [{ label: "Delete" }, { label: "Keep", go: true }],
      },
      {
        step: "Move the file to a folder where it can stay, and open it. Click <strong>More info</strong>.",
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
      "If your browser holds the file back, choose <strong>Keep</strong>. Move it out of Downloads, open it, and click <strong>More info</strong> and <strong>Run anyway</strong>.",
    command: [
      {
        step: "Press the Windows key, type <strong>PowerShell</strong> and press Enter.",
        title: "PowerShell",
        text: "App",
        look: "settings",
        buttons: [{ label: "Open", go: true }],
      },
      {
        step: "Paste the command with <strong>Ctrl+V</strong> and press Enter.",
        title: "PowerShell",
        text: `PS> irm ${script}.ps1 | iex`,
        look: "terminal",
        buttons: [{ label: "Enter", go: true }],
      },
    ],
    paste:
      "Now press the Windows key, type <strong>PowerShell</strong>, press Enter and paste it there.",
    commandAside: [
      "<strong>Is Smart App Control on?</strong> It blocks every app it doesn’t know, so Voocl can’t run this way either.",
    ],
    title: "Or use one command, and get updates",
    does: "Windows usually doesn’t warn about this way. Voocl then downloads its own updates and is in your Start menu.",
    where: "Press the Windows key, type PowerShell, press Enter and paste this:",
    line: `irm ${script}.ps1 | iex`,
    read: "install.ps1",
    sum: "Get-FileHash",
    aside: [
      "<strong>No “Run anyway”?</strong> Then Smart App Control is on. It blocks every app it doesn’t know, so Voocl can’t run with it, however you install it.",
    ],
    later:
      "<strong>Downloaded the .exe?</strong> It doesn’t update itself. To remove it, quit Voocl and delete the file.<br><strong>Used the command?</strong> It downloads updates, and <strong>Restart to update</strong> in its tray menu installs them. To remove it, open Settings, Apps.<br>Voocl needs Microsoft WebView2, which Windows 11 and up-to-date Windows 10 have.",
    next: "Next, test your microphone and pick a mode. Voocl then waits beside the clock, behind the ^.",
  },
  macos: {
    dialogs: [
      {
        step: "Unzip the file and move Voocl to Applications. Open it, and click <strong>Done</strong>.",
        icon: true,
        title: "“Voocl” Not Opened",
        text: "Apple could not verify “Voocl” is free of malware that may harm your Mac or compromise your privacy.",
        buttons: [{ label: "Move to Trash" }, { label: "Done", go: true }],
      },
      {
        step: "In System Settings, open <strong>Privacy &amp; Security</strong> and click <strong>Open Anyway</strong>. On macOS 14 or older, right-click Voocl and choose Open instead.",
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
      accessibility,
    ],
    brief:
      "macOS will block it once. Go to System Settings, <strong>Privacy &amp; Security</strong>, and click <strong>Open Anyway</strong>.",
    paste:
      "Now open <strong>Terminal</strong>, in Applications, Utilities, and paste it there. Then allow Accessibility when Voocl asks.",
    command: [
      {
        step: "Open <strong>Terminal</strong>, in Applications, Utilities.",
        title: "Terminal",
        text: "Application",
        look: "settings",
        buttons: [{ label: "Open", go: true }],
      },
      {
        step: "Paste the command with <strong>Command+V</strong> and press Return.",
        title: "Terminal",
        text: `% ${shell}`,
        look: "terminal",
        buttons: [{ label: "Return", go: true }],
      },
      accessibility,
    ],
    title: "Or skip the block with one command",
    does: "It checks the download, puts Voocl in Applications, takes off the mark that makes macOS block it, and starts it. Then allow Accessibility, so it can paste.",
    where: "Open Terminal, in Applications, Utilities, and paste this:",
    line: shell,
    read: "install.sh",
    sum: "shasum -a 256",
    aside: [],
    later: `${again}<br>After an update, macOS asks for Accessibility again.`,
    next: "Next, test your microphone and pick a mode. Voocl then waits in the menu bar, not in the Dock.",
  },
  linux: {
    dialogs: [
      {
        step: "Open the file with your software center. It may call it unsafe. Click <strong>Install</strong>.",
        icon: true,
        title: "voocl",
        text: "This package is provided by a third party and may be potentially unsafe.",
        buttons: [{ label: "Cancel" }, { label: "Install", go: true }],
      },
      {
        step: "Type your password.",
        title: "Authentication required",
        text: "Authentication is required to install software.",
        buttons: [{ label: "Cancel" }, { label: "Authenticate", go: true }],
      },
      {
        step: "<strong>Before GNOME 48 or Plasma 6,</strong> as in Ubuntu 24.04, sign out and pick the session with <strong>Xorg</strong> in its name. Newer ones skip this.",
        title: "Choose your session",
        text: "At the sign-in screen, behind the gear.",
        look: "settings",
        buttons: [{ label: "Ubuntu" }, { label: "Ubuntu on Xorg", go: true }],
      },
      {
        step: "Open <strong>Voocl</strong> from your apps.",
        icon: true,
        title: "Voocl",
        text: "Installed",
        buttons: [{ label: "Open", go: true }],
      },
    ],
    brief:
      "Your software center may call it potentially unsafe. Click <strong>Install</strong>. On Ubuntu 24.04, also sign in with <strong>Xorg</strong>.",
    title: "Or install it with one command",
    does: "It downloads and checks Voocl, installs it and starts it.",
    where: "Open a terminal and paste this. It picks the right package:",
    line: shell,
    read: "install.sh",
    sum: "sha256sum",
    aside: [
      "<strong>On newer Wayland desktops</strong> you confirm the shortcut, Alt+Shift+D, and allow pasting. On GNOME, the tray icon needs the AppIndicator extension, which Ubuntu has.",
    ],
    later: again,
    next: "Next, test your microphone and pick a mode. Voocl then waits in the tray.",
  },
};

/** An AppImage isn't installed, so it has steps of its own. */
const appImage: Guide = {
  ...guides.linux,
  dialogs: [
    {
      step: "Right-click the file, open <strong>Properties</strong> and allow it to run as a program.",
      title: "voocl-linux-amd64.AppImage",
      text: "Executable as Program",
      look: "settings",
      buttons: [{ label: "Allow", go: true }],
    },
    {
      step: "Double-click it. Nothing gets installed.",
      title: "voocl-linux-amd64.AppImage",
      text: "Program, 81 MB",
      look: "settings",
      buttons: [{ label: "Open", go: true }],
    },
  ],
  aside: [
    "<strong>Older than GNOME 48 or Plasma 6,</strong> like Ubuntu 24.04? Sign out and choose the session with Xorg or X11 in its name, or the shortcut can’t work.",
    ...guides.linux.aside,
  ],
  brief: "Right-click it, open <strong>Properties</strong> and allow it to run as a program.",
  later:
    "An AppImage needs FUSE to run, and updates itself. To remove it, quit Voocl and delete the file.",
};

/** The icon that the app has, wherever it can be seen. */
const icon = `<img src="./icon.svg" width="52" height="52" alt="">`;

/** The voice from the top of the page, once more when everything is done. */
const bars = Array.from({ length: 48 }, (_, i) => {
  const high = 14 + 74 * Math.abs(Math.sin(i * 0.9) * Math.sin(i * 0.23 + 0.6));
  return `<i style="--high:${Math.round(high)}%;--turn:${i}"></i>`;
}).join("");

export function download() {
  if (!handheld) {
    document.documentElement.dataset.system = system;
    const own = $(`.systems [data-system="${system}"]`);
    own.classList.add("own");
    own.parentElement?.prepend(own);
    if (!calm()) {
      // It takes the bright color when it's seen.
      const systems = $(".systems");
      systems.classList.add("waiting");
      watch($("h3", own), (seen) => seen && systems.classList.remove("waiting"), 1);
    }
    $("#app-where").textContent = systems[system].tray;
    $("#app-size").textContent = systems[system].size;
  } else {
    // The files are for a computer, so on a phone the way there comes first.
    document.documentElement.classList.add("handheld");
    const send = $("#send-page");
    send.hidden = false;
    shares(send);
  }
  $("#free-keys").textContent = system === "macos" ? "Control+Option+Space" : "Ctrl+Alt+Space";

  const desk = $("#desk");
  const wrong = $("#wrong");
  const steps = $("#steps");
  const tabs = $$("[data-tab]");
  const line = $("#line");
  const copy = $("#copy");
  const copied = $("#copied");
  let now: System = system;
  let guide = guides[system];

  /** A practice run: the buttons that lead on work. */
  function dialog(step: number, focus: boolean) {
    const d = guide.dialogs[step];
    wrong.textContent = "";
    const box = document.createElement("div");
    desk.replaceChildren(box);
    if (!d) {
      box.className = "ready";
      box.innerHTML = `<span class="bars">${bars}</span>${icon}<p>That’s all. Now Voocl would run.</p><small>${guide.next}</small><button type="button">Practice again</button>`;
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
      title.id = "dialog-title";
      text.id = "dialog-text";
      box.role = "group";
      box.setAttribute("aria-labelledby", title.id);
      box.setAttribute("aria-describedby", text.id);
      box.append(title, text, row);
      if (d.icon) title.insertAdjacentHTML("beforebegin", icon);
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
            const right = d.buttons.find((other) => other.go)?.label ?? "";
            wrong.textContent = `That stops here. Choose “${right}”.`;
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

  function choose(next: System, name = systems[next].file, pasted = false) {
    now = next;
    guide = name.endsWith("AppImage") ? appImage : guides[now];
    if (pasted && guide.command)
      guide = { ...guide, dialogs: guide.command, aside: guide.commandAside ?? [] };
    desk.dataset.system = now;
    steps.innerHTML = guide.dialogs.map((d) => `<li><span>${d.step}</span></li>`).join("");
    $("#line-text").textContent = guide.where;
    // The address may only break after a slash.
    line.replaceChildren();
    for (const part of guide.line.split(/(?<=\/)(?!\/)/))
      line.append(part, document.createElement("wbr"));
    $("#line-title").textContent = guide.title;
    $("#line-does").textContent = guide.does;
    $("#check").textContent = `${guide.sum} ${name}`;
    $("#aside").innerHTML = guide.aside.map((text) => `<p>${text}</p>`).join("");
    $("#later").innerHTML = guide.later
      .split("<br>")
      .map((text) => `<p>${text}</p>`)
      .join("");
    $("#reason").innerHTML = systems[now].reason;
    $("#will").textContent = now === "linux" ? "may" : "will";
    $<HTMLAnchorElement>("#read").href =
      `https://github.com/sahaniindrajit/voocl/blob/main/scripts/${guide.read}`;
    copy.textContent = "Copy";
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.tab === now));
    dialog(0, false);
  }
  for (const tab of tabs) tab.addEventListener("click", () => choose(tab.dataset.tab as System));

  for (const link of $$<HTMLAnchorElement>("[data-guide]")) {
    // Without the script there's only the text.
    if (link.hash === "#warning") link.href = "#practice";
    link.addEventListener("click", () => choose(link.dataset.guide as System));
  }

  // A download leaves the page as it is, so a note says what comes next.
  const note = $("#note");
  const title = $(".note-title");
  let opener: HTMLElement | undefined;
  let openedAt = 0;
  const close = () => {
    if (!note.classList.contains("open")) return;
    note.classList.remove("open");
    opener?.focus({ preventScroll: true });
  };
  $("#note-close").addEventListener("click", close);
  $("#note-show").addEventListener("click", () => {
    close();
    $("#practice").scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
    $("#practice-title").focus({ preventScroll: true });
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  // Someone who reads on keeps the way back, without the whole note over the page.
  addEventListener(
    "scroll",
    () => {
      if (Math.abs(scrollY - openedAt) > 240) note.classList.add("small");
    },
    { passive: true },
  );
  watch($("#practice"), (seen) => seen && note.classList.remove("open"), 0.3);
  const tell = (from: HTMLElement, head: string, text: string) => {
    title.textContent = head;
    $("#note-text").innerHTML = text;
    opener = from;
    note.classList.remove("small");
    note.classList.add("open");
    openedAt = scrollY;
    void note.offsetWidth; // it can only take the focus once it's visible
    $("#note-show").focus({ preventScroll: true });
  };
  document.addEventListener("click", (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>(
      "[data-start], .systems [data-file]",
    );
    if (!link || handheld) return;
    const from = link.dataset.start ?? link.closest<HTMLElement>("[data-system]")?.dataset.system;
    const name = link.href.split("/").pop() ?? "";
    choose((from ?? system) as System, name);
    tell(link, `Downloading ${name}`, guide.brief);
  });

  for (const button of $$("[data-copy]"))
    button.addEventListener("click", () => {
      choose(button.dataset.copy as System, undefined, true);
      navigator.clipboard.writeText(guide.line).then(
        () => tell(button, "Command copied", guide.paste ?? ""),
        // Not allowed to? Then it's there to select.
        () => $("#command").scrollIntoView({ behavior: calm() ? "auto" : "smooth" }),
      );
    });

  copy.addEventListener("click", () => {
    navigator.clipboard.writeText(line.textContent ?? "").then(
      () => {
        copy.textContent = "Copied";
        copied.textContent = "Copied";
      },
      () => {
        getSelection()?.selectAllChildren(line);
        copy.textContent = "Selected";
      },
    );
    setTimeout(() => {
      copy.textContent = "Copy";
      copied.textContent = "";
    }, 2000);
  });
  choose(system);

  // Where everything is in one column, what comes first also comes first for the Tab key.
  const narrow = matchMedia("(max-width: 56.25em)");
  const attempt = $(".try");
  const row = $(".hero-row");
  const practice = $("#practice");
  const arrange = () => {
    if (narrow.matches) {
      row.prepend(attempt);
      $("#warning-title").after(practice);
    } else {
      row.append(attempt);
      $("#warning").append(practice);
    }
  };
  narrow.addEventListener("change", arrange);
  arrange();
}
