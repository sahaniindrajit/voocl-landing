import gmail from "./assets/apps/gmail.svg";
import notion from "./assets/apps/notion.svg";
import slack from "./assets/apps/slack.svg";
import code from "./assets/apps/vscode.svg";
import whatsapp from "./assets/apps/whatsapp.svg";
import { Pill } from "./pill";
import { system } from "./platform";
import { $, $$, calm, ignoreStop, sleep, tween, watch } from "./util";

type Scene = {
  name: string;
  logo: string;
  /** The shortcut that starts it. */
  keys: string[];
  /** What's said. Words that cleanup takes out start with "~". */
  said: string;
  what: string;
  why: string;
  /** What it needs, where that isn't everything. */
  need?: string;
  /** The window. What Voocl writes goes into [data-out]. */
  view: string;
  out: string;
  /** The text is written into a field and then sent to [data-sent]. */
  sends?: boolean;
};

const mac = system === "macos";
const dictate = mac ? ["Control", "Option"] : ["Ctrl", "Alt"];
const edit = mac ? ["Option", "Shift", "E"] : ["Alt", "Shift", "E"];

const person = (name: string, hue: string) =>
  `<b class="who" style="background:${hue}">${name[0] ?? ""}</b>`;
const message = (name: string, hue: string, time: string, text: string, extra = "") =>
  `<p class="${extra}">${person(name, hue)}<span><strong>${name} <small>${time}</small></strong>${text}</span></p>`;

const line = (path: string) =>
  `<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

const scenes: Scene[] = [
  {
    name: "Slack",
    logo: slack,
    keys: dictate,
    said: "~Um, running ten minutes late, start without me. ~Press ~enter.",
    what: "Say “press enter” and it’s sent",
    why: "Switch on the voice command, and the message sends itself.",
    view: `<div class="chat">
      <aside><h5>Northside</h5><p>general</p><p class="on">launch</p><p>design</p><p>support</p><p>random</p></aside>
      <div><header># launch</header>
        <div class="msgs">
          ${message("Priya", "#7a4fb5", "4:52", "Release notes are ready for a last look.")}
          ${message("Tom", "#b0475f", "5:10", "Looks good to me.")}
          <p class="day"><small>Today</small></p>
          ${message("Tom", "#b0475f", "9:32", "Good morning! What’s left for the launch?")}
          ${message("Priya", "#7a4fb5", "9:41", "The new build is up. It’s so much faster now.")}
          ${message("Tom", "#b0475f", "9:44", "Nice! I’ll test it on my old laptop after lunch.")}
          ${message("Priya", "#7a4fb5", "9:58", "Standup in two minutes. Is everyone here?")}
          ${message("Sam", "#3f6fa3", "9:59", `<q data-sent></q>`, "new")}
        </div>
        <div class="field"><q data-out></q><span>Message #launch</span><kbd>Enter</kbd></div></div></div>`,
    out: "Running ten minutes late. Start without me.",
    sends: true,
  },
  {
    name: "Gmail",
    logo: gmail,
    keys: dictate,
    said: "~Yeah, ~so, the numbers work, can you, ~uh, send the final thing by Friday?",
    what: "Formal here, casual there",
    why: "Every app can have a style of its own.",
    need: "Formal needs an OpenAI or Claude key. Styles per app don’t work on Wayland.",
    view: `<div class="mail"><aside><b>Compose</b><p class="on">Inbox <small>4</small></p><p>Starred</p><p>Sent</p><p>Drafts</p></aside><div>
      <header>Proposal <small>Inbox</small></header>
      <div class="letter">${person("Priya", "#7a4fb5")}<div><strong>Priya <small>to me, 2:10 PM</small></strong>
        <p>Hi Sam,</p><p>Here’s the proposal with the new numbers. Does this work for you?</p><p>Priya</p></div></div>
      <div class="reply"><p class="to">Reply to Priya</p><p class="body"><q data-out></q></p>
        <div class="tools"><b>Send</b><i>B</i><i>I</i><i>U</i>${line("M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1")}${line("M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13")}</div></div></div></div>`,
    out: "The numbers work for us. Could you please send the final version by Friday?",
  },
  {
    name: "VS Code",
    logo: code,
    keys: dictate,
    said: "Git commit dash m, fix the, ~um, camel case user name check.",
    what: "It knows code when it hears it",
    why: "Switch on programming terms, and “camel case user name” becomes userName.",
    need: "Needs an OpenAI or Claude key.",
    view: `<div class="code"><aside><h5>src</h5><p>api.ts</p><p>index.ts</p><p class="on">login.ts</p><p>session.ts</p></aside><div>
      <pre><u>import</u> { check } <u>from</u> <s>"./api"</s>;
<u>import</u> { start } <u>from</u> <s>"./session"</s>;

<u>export async function</u> login(userName: <s>string</s>) {
  <u>if</u> (!userName) <u>return</u> <s>false</s>;
  <u>const</u> user = <u>await</u> check(userName);
  <u>return</u> start(user);
}

<u>export function</u> logout(userName: <s>string</s>) {
  sessions.delete(userName);
}</pre>
      <div class="term"><p>Terminal</p><p>$ <q data-out></q></p></div></div></div>`,
    out: `git commit -m "Fix the userName check"`,
  },
  {
    name: "Notion",
    logo: notion,
    keys: edit,
    said: "Make this shorter.",
    what: "Select text and say what to change",
    why: "“Turn this into a list.” “Translate it into French.” The new text takes its place.",
    need: "Needs an OpenAI or Claude key.",
    view: `<div class="note"><aside><h5>Northside</h5><p>Home</p><p class="on">Launch notes</p><p>Roadmap</p><p>Meetings</p><p>Team</p></aside><div>
      <header>Northside <small>/</small> Launch notes</header>
      <div class="sheet"><h4>Launch notes</h4><p class="lead"><q data-out data-before="We had originally been planning to launch on Tuesday, but after talking it over with the team we decided that it would be better to wait until Thursday."></q></p>
      <ul><li class="tick">Final build</li><li class="tick">Release notes</li><li>Tell the beta testers</li><li>Post the video</li><li>Thank everyone who helped</li></ul></div></div></div>`,
    out: "We moved the launch from Tuesday to Thursday.",
  },
  {
    name: "WhatsApp",
    logo: whatsapp,
    keys: dictate,
    said: "I’ll be there ~at ~six, ~no, at seven. Can you save me a seat?",
    what: "Speak English, send Spanish",
    why: "Switch on translation, and every dictation arrives in the language you picked.",
    need: "Needs an OpenAI or Claude key.",
    view: `<div class="talk"><header>${person("Lucía", "#b5486b")}<strong>Lucía</strong></header><div>
      <p>¡Hola! ¿Qué tal el viaje? <small>18:02</small></p><p class="me">Muy bien, ya estoy en casa. <small>18:05</small></p>
      <p class="me">¡Feliz cumpleaños! 🎉 <small>18:05</small></p><p>¡Gracias! Cenamos en casa de Marta. <small>18:09</small></p><p>¿Vienes esta noche? <small>18:09</small></p></div>
      <div class="field"><q data-out></q><span>Message</span>${line("M5 12L20 5l-5 15-3-6zM12 14l8-9")}</div></div>`,
    out: "Llego a las siete. ¿Me guardas un sitio?",
  },
];

export function apps() {
  const view = $("#window");
  const pill = new Pill($("#app-pill"));
  const dock = $("#dock");
  const pause = $("#pause");
  const stage = $(".stage");
  const texts = $$(".apps-now, .apps-why");
  const leaving = (on: boolean) => texts.forEach((el) => el.classList.toggle("leaving", on));
  const keys = $("#app-keys");
  const said = $("#app-said");
  let index = 0;
  let playing = !calm();
  let visible = false;
  let run = new AbortController();

  const buttons = scenes.map((scene, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `<img src="${scene.logo}" alt=""><span>${scene.name}</span><i></i>`;
    button.addEventListener("click", () => {
      // Only a choice is read out, not every turn of the loop.
      $("#app-result").setAttribute("aria-live", "polite");
      setPlaying(false);
      label(visible && !calm());
      open(i);
    });
    dock.append(button);
    return button;
  });

  const words = (scene: Scene) => scene.said.split(" ");
  const say = (count: number) =>
    [...said.children].forEach((el, i) => el.classList.toggle("on", i < count));

  /** The result, word by word, with the logo's cursor behind it. */
  const write = (out: HTMLElement, text: string) => {
    out.innerHTML = "";
    const parts = text.split(/(?<= )/).map((word) => {
      const span = document.createElement("span");
      span.textContent = word;
      return span;
    });
    out.append(...parts);
    return parts;
  };

  /** Shows an app, as it is after the dictation. */
  function set(i: number) {
    index = i;
    const scene = scenes[i];
    if (!scene) return;
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    view.innerHTML = scene.view;
    keys.innerHTML = `Hold ${scene.keys.map((k) => `<kbd>${k}</kbd>`).join("")} and say`;
    said.innerHTML = words(scene)
      .map((w) =>
        w.startsWith("~") ? `<s class="on">${w.slice(1)}</s> ` : `<span class="on">${w}</span> `,
      )
      .join("");
    said.classList.add("cut");
    $("#app-what").textContent = scene.what;
    $("#app-why").textContent = [scene.why, scene.need].filter(Boolean).join(" ");
    $("#app-result").textContent = `In ${scene.name}, Voocl writes: ${scene.out}`;
    $(scene.sends ? "[data-sent]" : "[data-out]", view).textContent = scene.out;
  }

  async function play(signal: AbortSignal) {
    const scene = scenes[index];
    if (!scene) return;
    const count = words(scene).length;
    const out = $("[data-out]", view);
    const speaking = Math.max(1000, count * 130);
    view.classList.add("before");
    said.classList.remove("cut");
    out.textContent = out.dataset.before ?? "";
    out.classList.toggle("selected", !!out.dataset.before);
    say(0);
    dock.style.setProperty("--time", `${speaking + 3900}ms`);
    buttons[index]?.classList.add("running");
    await sleep(450, signal);
    keys.classList.add("down");
    pill.show("listening");
    await tween(speaking, (t) => say(Math.ceil(t * count)), signal);
    keys.classList.remove("down");
    pill.show("processing");
    await sleep(150, signal);
    said.classList.add("cut");
    await sleep(600, signal);
    pill.show("done");
    out.classList.remove("selected");
    const parts = write(out, scene.out);
    view.classList.remove("before");
    view.classList.add("after");
    await tween(
      parts.length * 45,
      (t) => parts.forEach((p, i) => p.classList.toggle("in", i <= t * parts.length)),
      signal,
    );
    if (scene.sends) {
      await sleep(450, signal);
      view.classList.add("sending");
      await sleep(260, signal);
      out.textContent = "";
      view.classList.remove("sending");
      view.classList.add("sent");
    }
    await sleep(700, signal);
    pill.show("idle");
    await sleep(1000, signal);
  }

  const rest = () => {
    stage.classList.remove("changing");
    for (const old of $$(".old", stage)) old.remove();
    keys.classList.remove("down");
    view.classList.remove("before", "after", "sending", "sent");
    for (const b of buttons) b.classList.remove("running");
    pill.show("idle");
  };

  async function loop(signal: AbortSignal) {
    for (;;) {
      await play(signal);
      if (!playing) {
        label(false);
        return;
      }
      await swap((index + 1) % scenes.length, signal);
    }
  }

  /** The windows change places. */
  async function swap(i: number, signal: AbortSignal) {
    // The next one comes in along the slant, over a copy of the last.
    const old = view.cloneNode(true) as HTMLElement;
    rest();
    old.removeAttribute("id");
    old.classList.add("old");
    stage.prepend(old);
    leaving(true);
    const scene = scenes[i];
    if (scene) view.innerHTML = scene.view;
    const before = $("[data-out]", view);
    before.textContent = before.dataset.before ?? "";
    view.classList.add("before");
    // What was chosen shows at once, and every choice starts the wipe anew.
    index = i;
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    void stage.offsetWidth;
    stage.classList.add("changing");
    await sleep(140, signal);
    set(i);
    $("[data-out]", view).textContent = before.textContent;
    view.classList.add("before");
    said.classList.remove("cut");
    say(0);
    leaving(false);
    await sleep(480, signal);
    old.remove();
    stage.classList.remove("changing");
  }

  function open(i: number) {
    run.abort();
    run = new AbortController();
    const { signal } = run;
    leaving(false);
    if (!visible || calm()) {
      label(playing);
      rest();
      set(i);
      return;
    }
    (i === index ? Promise.resolve(rest()) : swap(i, signal))
      .then(() => loop(signal))
      .catch(ignoreStop);
  }

  /** One app that was asked for still plays to its end, and can be stopped too. */
  let moves = playing;
  function label(on: boolean) {
    moves = on;
    pause.setAttribute("aria-label", on ? "Pause the app demo" : "Play the app demo");
    $("use", pause).setAttribute("href", on ? "#pause-icon" : "#play-icon");
  }
  function setPlaying(on: boolean) {
    playing = on;
    label(on);
  }
  pause.addEventListener("click", () => {
    $("#app-result").setAttribute("aria-live", "off");
    setPlaying(!moves);
    if (playing) open(index);
    else {
      run.abort();
      rest();
      set(index);
    }
  });
  pause.hidden = calm();

  setPlaying(playing);
  set(0);
  watch(
    stage,
    (seen) => {
      if (seen === visible) return;
      visible = seen;
      if (playing || !seen) open(index);
    },
    0.35,
  );
}
