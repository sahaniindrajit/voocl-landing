import gmail from "./assets/apps/gmail.svg";
import notion from "./assets/apps/notion.svg";
import slack from "./assets/apps/slack.svg";
import code from "./assets/apps/vscode.svg";
import whatsapp from "./assets/apps/whatsapp.svg";
import { Pill } from "./pill";
import { system } from "./platform";
import { $, calm, ignoreStop, sleep, tween, watch } from "./util";

type Scene = {
  name: string;
  logo: string;
  /** The shortcut that starts it. */
  keys: string[];
  said: string;
  what: string;
  why: string;
  /** The window. What Voocl writes goes into [data-out]. */
  view: string;
  out: string;
};

const mac = system === "macos";
const dictate = mac ? ["Control", "Option"] : ["Ctrl", "Alt"];
const edit = mac ? ["Option", "Shift", "E"] : ["Alt", "Shift", "E"];

const line = (width: number) => `<i class="ln" style="width:${width}%"></i>`;
const person = (name: string, hue: string) =>
  `<b class="who" style="background:${hue}">${name[0] ?? ""}</b>`;

const scenes: Scene[] = [
  {
    name: "Slack",
    logo: slack,
    keys: dictate,
    said: "Um, running ten minutes late, start without me. Press enter.",
    what: "Say “press enter” and it’s sent",
    why: "Hands off the keyboard, from the thought to the message.",
    view: `<div class="chat">
      <aside><p># general</p><p class="on"># launch</p><p># design</p><p># random</p></aside>
      <div><header># launch</header>
        <div class="msgs">
          <p>${person("Priya", "#7a4fb5")}<span><strong>Priya</strong> Standup in five. Is everyone here?</span></p>
          <p>${person("Tom", "#c2622d")}<span><strong>Tom</strong> On my way.</span></p>
          <p class="new">${person("Sam", "#0e5a46")}<span><strong>Sam</strong> <q data-out></q></span></p>
        </div>
        <div class="field">Message #launch</div></div></div>`,
    out: "Running ten minutes late. Start without me.",
  },
  {
    name: "Gmail",
    logo: gmail,
    keys: dictate,
    said: "Yeah, so, the numbers work, can you, uh, send the final thing by Friday?",
    what: "Formal here, casual there",
    why: "Each app can have a style of its own, so email reads like email.",
    view: `<div class="mail"><header>New message</header>
      <p class="row"><span>To</span><em>Priya</em></p><p class="row"><span>Subject</span>Proposal</p>
      <div class="body"><q data-out></q></div><footer><b>Send</b></footer></div>`,
    out: "The numbers work for us. Could you please send the final version by Friday?",
  },
  {
    name: "VS Code",
    logo: code,
    keys: dictate,
    said: "Git commit dash m, fix the, um, camel case user name check.",
    what: "It knows code when it hears it",
    why: "“Camel case user name” becomes userName, and commands come out as commands.",
    view: `<div class="code"><aside><p>src</p><p class="on">login.ts</p><p>index.ts</p></aside><div>
      <pre><span>1</span><u>export function</u> login(userName: <s>string</s>) {
<span>2</span>  <u>if</u> (!userName) <u>return</u> <s>false</s>;
<span>3</span>  <u>return</u> check(userName);
<span>4</span>}</pre>
      <div class="term"><p>Terminal</p><p>$ <q data-out></q></p></div></div></div>`,
    out: `git commit -m "Fix the userName check"`,
  },
  {
    name: "Notion",
    logo: notion,
    keys: edit,
    said: "Make this shorter.",
    what: "Select text and tell it what to change",
    why: "“Turn this into a list.” “Translate it into French.” The new text replaces the old.",
    view: `<div class="note"><h4>Launch notes</h4><p><q data-out data-before="We had originally been planning to launch on Tuesday, but after talking it over with the team we decided that it would be better to wait until Thursday."></q></p>${line(82)}${line(64)}</div>`,
    out: "We moved the launch from Tuesday to Thursday.",
  },
  {
    name: "WhatsApp",
    logo: whatsapp,
    keys: dictate,
    said: "I’ll be there at six, no, seven. Can you save me a seat?",
    what: "Speak English, send Spanish",
    why: "Switch on translation and every dictation is written in the language you picked.",
    view: `<div class="talk"><header>${person("Lucía", "#b5486b")}<strong>Lucía</strong></header><div>
      <p>¿Vienes esta noche?</p><p class="me new"><q data-out></q></p></div></div>`,
    out: "Llego a las siete. ¿Me guardas un sitio?",
  },
];

export function apps() {
  const view = $("#window");
  const pill = new Pill($("#app-pill"));
  const dock = $("#dock");
  const pause = $("#pause");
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
      setPlaying(false);
      open(i);
    });
    dock.append(button);
    return button;
  });

  const say = (words: string[], count: number) => {
    [...said.children].forEach((el, i) => el.classList.toggle("on", i < count));
    return words.length;
  };

  /** Shows an app, as it is after the dictation. */
  function set(i: number) {
    index = i;
    const scene = scenes[i];
    if (!scene) return;
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    view.dataset.app = scene.name;
    view.innerHTML = scene.view;
    keys.innerHTML = `Hold ${scene.keys.map((k) => `<kbd>${k}</kbd>`).join("")} and say`;
    said.innerHTML = scene.said
      .split(" ")
      .map((w) => `<span class="on">${w} </span>`)
      .join("");
    $("#app-what").textContent = scene.what;
    $("#app-why").textContent = scene.why;
    const out = $("[data-out]", view);
    out.textContent = scene.out;
  }

  async function play(signal: AbortSignal) {
    const scene = scenes[index];
    if (!scene) return;
    const words = scene.said.split(" ");
    const out = $("[data-out]", view);
    view.classList.add("before");
    out.textContent = out.dataset.before ?? "";
    out.classList.toggle("selected", !!out.dataset.before);
    say(words, 0);
    await sleep(500, signal);
    keys.classList.add("down");
    pill.show("listening");
    await tween(words.length * 210, (t) => say(words, Math.ceil(t * words.length)), signal);
    await sleep(200, signal);
    keys.classList.remove("down");
    pill.show("processing");
    await sleep(520, signal);
    pill.show("done");
    out.textContent = scene.out;
    out.classList.remove("selected");
    view.classList.remove("before");
    view.classList.add("after");
    await sleep(700, signal);
    pill.show("idle");
    await sleep(3200, signal);
  }

  async function loop(signal: AbortSignal) {
    do {
      await play(signal);
      if (playing) set((index + 1) % scenes.length);
    } while (playing);
  }

  function open(i: number) {
    run.abort();
    run = new AbortController();
    keys.classList.remove("down");
    view.classList.remove("before", "after");
    pill.show("idle");
    set(i);
    if (visible && !calm()) loop(run.signal).catch(ignoreStop);
  }

  function setPlaying(on: boolean) {
    playing = on;
    pause.textContent = on ? "Pause" : "Play all";
    pause.setAttribute("aria-pressed", String(!on));
    dock.classList.toggle("playing", on);
  }
  pause.addEventListener("click", () => {
    setPlaying(!playing);
    open(index);
  });
  pause.hidden = calm();

  setPlaying(playing);
  set(0);
  watch(
    $(".stage"),
    (now) => {
      if (now === visible) return;
      visible = now;
      open(index);
    },
    0.35,
  );
}
