export type System = "windows" | "macos" | "linux";

const releases = "https://github.com/sahaniindrajit/voocl/releases/latest/download/";
export const file = (name: string) => releases + name;

export const systems: Record<System, { name: string; file: string }> = {
  windows: { name: "Windows", file: "voocl-windows-amd64.exe" },
  macos: { name: "macOS", file: "voocl-macos.zip" },
  linux: { name: "Linux", file: "voocl-linux-amd64.deb" },
};

const agent = navigator.userAgent;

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
