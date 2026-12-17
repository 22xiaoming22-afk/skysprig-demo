"use strict";

const screens = [...document.querySelectorAll("[data-screen]")];
const nav = [...document.querySelectorAll("nav a")];

function openScreen(focus) {
  const name = location.hash.slice(1);
  const screen = screens.find((panel) => panel.id === name) ?? screens[0];
  for (const panel of screens) panel.hidden = panel !== screen;
  for (const link of nav) {
    if (link.hash === "#" + screen.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (focus) screen.querySelector("h1").focus();
}

window.addEventListener("hashchange", () => openScreen(true));
openScreen(false);

const islandMap = document.querySelector("#island-map");
const islandStatus = document.querySelector("#island-status");
const gather = document.querySelector("#gather");
const repair = document.querySelector("#repair");
const trees = [0, 4];
const sign = 14;
const width = 5;
let position = 7;
let wood = 0;
let restored = false;
const gathered = new Set();

function neighbor(from, to) {
  return Math.abs(from % width - to % width)
    + Math.abs(Math.floor(from / width) - Math.floor(to / width)) === 1;
}

function renderIsland(message, focus = false) {
  islandMap.innerHTML = Array.from({ length: 15 }, (_, index) => {
    const isTree = trees.includes(index);
    const isHere = index === position;
    const art = isHere ? "🦊" : isTree ? "🌲" : index === sign ? (restored ? "🏮" : "🪧") : index % 3 === 0 ? "🌼" : "";
    const object = isHere ? "，你在這裡" : isTree ? "，樹" : index === sign ? "，路標" : "";
    const adjacent = neighbor(position, index) && !isTree && index !== sign ? " adjacent" : "";
    return `<button type="button" class="tile${adjacent}${isHere ? " here" : ""}" data-tile="${index}"
      aria-label="草地 ${index + 1}${object}"${isHere ? ' aria-current="location"' : ""}>${art}</button>`;
  }).join("");
  gather.disabled = !trees.some((tree) => neighbor(position, tree) && !gathered.has(tree));
  repair.disabled = restored || wood < 2 || !neighbor(position, sign);
  islandStatus.textContent = "木材 " + wood + "／2" + (message ? " · " + message : "");
  if (focus) islandMap.querySelector('[aria-current="location"]').focus();
}

islandMap.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-tile]");
  if (!tile) return;
  const next = Number(tile.dataset.tile);
  if (!neighbor(position, next) || trees.includes(next) || next === sign) {
    islandStatus.textContent = "木材 " + wood + "／2 · 點狐狸旁邊的草地移動。";
    return;
  }
  position = next;
  const nextAction = trees.some((tree) => neighbor(position, tree) && !gathered.has(tree))
    ? "可以撿木材了。" : neighbor(position, sign) && wood >= 2 && !restored ? "可以修路標了。" : "";
  renderIsland(nextAction, true);
});

gather.addEventListener("click", () => {
  const tree = trees.find((index) => neighbor(position, index) && !gathered.has(index));
  if (tree === undefined) return;
  gathered.add(tree);
  wood += 1;
  renderIsland(wood === 2 ? "木材收齊了。到路標旁修好它。" : "還有一棵樹旁有木材。", true);
});

repair.addEventListener("click", () => {
  if (restored || wood < 2 || !neighbor(position, sign)) return;
  wood -= 2;
  restored = true;
  renderIsland("路標修好，燈籠亮了！", true);
});

document.querySelector("#reset-island").addEventListener("click", () => {
  position = 7;
  wood = 0;
  restored = false;
  gathered.clear();
  renderIsland("回到起點。", true);
});
renderIsland("從狐狸旁邊的草地開始。");

const furniture = [
  { name: "沙發", art: "🛋️" },
  { name: "盆栽", art: "🪴" },
  { name: "立燈", art: "💡" },
  { name: "書櫃", art: "📚" },
];
const palette = document.querySelector("#room-palette");
const room = document.querySelector("#room-floor");
const roomStatus = document.querySelector("#room-status");
const remove = document.querySelector("#remove-furniture");
let selected = 0;
const placements = new Map();

function renderRoom(message, focus) {
  palette.innerHTML = furniture.map(({name, art}, index) => `<button type="button" class="quiet" data-furniture="${index}"
    aria-pressed="${index === selected}"><span aria-hidden="true">${art}</span> ${name}</button>`).join("");
  room.innerHTML = Array.from({ length: 12 }, (_, cell) => {
    const item = furniture.find((_, index) => placements.get(index) === cell);
    const label = "地板第 " + (cell + 1) + " 格，" + (item?.name ?? "空位");
    return `<button type="button" class="floor-cell" data-cell="${cell}" aria-label="${label}">${item?.art ?? ""}</button>`;
  }).join("");
  remove.disabled = !placements.has(selected);
  roomStatus.textContent = (message ? message + " · " : "") + "已擺放 " + placements.size + "／" + furniture.length;
  if (focus) document.querySelector(focus).focus();
}

palette.addEventListener("click", (event) => {
  const item = event.target.closest("[data-furniture]");
  if (!item) return;
  selected = Number(item.dataset.furniture);
  renderRoom("已選擇" + furniture[selected].name, '[data-furniture="' + selected + '"]');
});

room.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-cell]");
  if (!tile) return;
  const cell = Number(tile.dataset.cell);
  const existing = furniture.findIndex((_, index) => placements.get(index) === cell);
  if (existing >= 0) {
    selected = existing;
    renderRoom("已選擇" + furniture[selected].name + "，點空位即可移動。", '[data-cell="' + cell + '"]');
    return;
  }
  const moving = placements.has(selected);
  placements.set(selected, cell);
  renderRoom((moving ? "已移動" : "已擺放") + furniture[selected].name, '[data-cell="' + cell + '"]');
});

remove.addEventListener("click", () => {
  placements.delete(selected);
  renderRoom("已收回" + furniture[selected].name, '[data-furniture="' + selected + '"]');
});

document.querySelector("#reset-room").addEventListener("click", () => {
  placements.clear();
  selected = 0;
  renderRoom("房間已重置。", '[data-furniture="0"]');
});
renderRoom();
