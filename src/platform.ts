export type System = "windows" | "macos" | "linux";

const releases = "https://github.com/sahaniindrajit/voocl/releases/latest/download/";
export const file = (name: string) => releases + name;

const agent = navigator.userAgent;
const maker = `one person, <a href="https://github.com/sahaniindrajit">Indrajit Sahani</a>,`;
const unsigned = `Voocl is free and made by ${maker} so it goes without. Your system can’t tell who made it, and says so.`;

export const systems: Record<
  System,
  { name: string; file: string; size: string; warns: string; tray: string; reason: string }
> = {
  windows: {
    name: "Windows",
    file: "voocl-windows-amd64.exe",
    size: "18 MB",
    tray: "in the tray",
    warns: "It isn’t signed, so Windows will warn you.",
    reason: `Certificates that tell Windows who made an app cost money every year. ${unsigned}`,
  },
  macos: {
    name: "macOS",
    file: "voocl-macos.zip",
    size: "15 MB",
    tray: "in the menu bar",
    warns: "It isn’t signed, so macOS will block it once.",
    reason: `Apple charges every year to check apps like this one. ${unsigned}`,
  },
  linux: {
    name: "Linux",
    file: /Fedora|SUSE|Red Hat/i.test(agent) ? "voocl-linux-amd64.rpm" : "voocl-linux-amd64.deb",
    size: "8 MB",
    tray: "in the tray",
    warns: "It isn’t in a store, so Linux may warn you.",
    reason: `Voocl is free and made by ${maker} and it isn’t in your system’s own app store. Nobody there has looked at it, and your software center may say so.`,
  },
};

/** Voocl is a desktop app, so a phone or tablet has nothing to download. */
export const handheld =
  /Android|iPhone|iPad|iPod/.test(agent) ||
  (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);

export const system: System =
  !handheld && /Mac/.test(agent)
    ? "macos"
    : /Linux|X11|CrOS/.test(agent) && !/Android/.test(agent)
      ? "linux"
      : "windows";
