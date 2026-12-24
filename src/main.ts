// The first button downloads the file for the visitor's own computer.
// On a phone, or on Linux with its many kinds of files, it leads to all of them.
const agent = navigator.userAgent;
const phone = /iPhone|iPad/.test(agent) || navigator.maxTouchPoints > 1;
const system = /Windows/.test(agent) ? "Windows" : /Mac/.test(agent) && !phone ? "macOS" : "";
const get = document.querySelector<HTMLAnchorElement>("#get");
const file = document.querySelector<HTMLAnchorElement>(
  `[data-system="${system.toLowerCase()}"] .button`,
);
if (get && file) {
  get.href = file.href;
  get.textContent = `Download for ${system}`;
}

export {};
