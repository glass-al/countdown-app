import hmUI, { setStatusBarVisible } from "@zos/ui";
import { LocalStorage } from "@zos/storage";

const WIDTH = 390;
const KEY = "countdown.events.v1";
const C = { white: 0xffffff, muted: 0xaab4c0, green: 0x16803c, red: 0xb42318, blue: 0x245b91, dark: 0x263442 };

let storage;
let events = [];
let selected = 0;
let editDate = null;
let editField = 0;
let mode = "view";
let widgets = {};

function pad(n) { return String(n).padStart(2, "0"); }
function dateLabel(d) { return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear(); }
function timeLabel(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function daysBetween(d) {
  const now = new Date();
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.ceil((b - a) / 86400000);
}
function save() { storage.setItem(KEY, JSON.stringify(events)); }
function addEvent() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  events.push({ name: "Событие " + (events.length + 1), at: d.getTime() });
  selected = events.length - 1;
  save();
  draw();
}
function addText(y, h, size, color) {
  return hmUI.createWidget(hmUI.widget.TEXT, {
    x: 8, y, w: WIDTH - 16, h,
    text: "", text_size: size, color,
    align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
  });
}
function setText(widget, value) {
  if (widget && widget.setProperty) widget.setProperty(hmUI.prop.TEXT, value);
}
function addButton(x, y, w, label, action, color) {
  return hmUI.createWidget(hmUI.widget.BUTTON, {
    x, y, w, h: 48, radius: 10, text: label, text_size: 20,
    normal_color: color || C.dark, press_color: C.blue,
    color: C.white, click_func: action
  });
}
function makeScreen() {
  setStatusBarVisible(false);
  widgets.header = addText(18, 38, 19, C.muted);
  widgets.name = addText(60, 48, 28, C.white);
  widgets.number = addText(112, 78, 64, C.white);
  widgets.caption = addText(188, 35, 20, C.muted);
  widgets.when = addText(225, 40, 22, C.white);
  widgets.prev = addButton(10, 290, 112, "‹ НАЗАД", () => move(-1));
  widgets.next = addButton(268, 290, 112, "ВПЕРЁД ›", () => move(1));
  widgets.add = addButton(10, 350, 112, "+ ДОБ.", addEvent, C.green);
  widgets.edit = addButton(139, 350, 112, "ИЗМЕНИТЬ", startEdit);
  widgets.del = addButton(268, 350, 112, "УДАЛИТЬ", deleteEvent, C.red);
}
function move(step) {
  if (!events.length) return;
  selected = (selected + step + events.length) % events.length;
  draw();
}
function deleteEvent() {
  if (!events.length) return;
  events.splice(selected, 1);
  selected = Math.max(0, Math.min(selected, events.length - 1));
  save();
  draw();
}
function startEdit() {
  if (!events.length) return;
  editDate = new Date(events[selected].at);
  editField = 0;
  mode = "edit";
  drawEdit();
}
function changeDate(delta) {
  const d = new Date(editDate.getTime());
  if (editField === 0) d.setDate(d.getDate() + delta);
  if (editField === 1) d.setMonth(d.getMonth() + delta);
  if (editField === 2) d.setFullYear(Math.max(2000, Math.min(2099, d.getFullYear() + delta)));
  if (editField === 3) d.setHours(d.getHours() + delta);
  if (editField === 4) d.setMinutes(d.getMinutes() + delta);
  editDate = d;
  drawEdit();
}
function drawEdit() {
  const fields = ["ДЕНЬ", "МЕСЯЦ", "ГОД", "ЧАС", "МИНУТЫ"];
  const values = [pad(editDate.getDate()), pad(editDate.getMonth()+1), String(editDate.getFullYear()), pad(editDate.getHours()), pad(editDate.getMinutes())];
  setText(widgets.header, "НАСТРОЙКА ДАТЫ");
  setText(widgets.name, events[selected].name);
  setText(widgets.number, values[editField]);
  setText(widgets.caption, fields[editField] + "  ·  " + (editField + 1) + "/5");
  setText(widgets.when, dateLabel(editDate) + " " + timeLabel(editDate));
  widgets.prev.setProperty(hmUI.prop.TEXT, "−");
  widgets.next.setProperty(hmUI.prop.TEXT, "+");
  widgets.prev.setProperty(hmUI.prop.CLICK_FUNC, () => changeDate(-1));
  widgets.next.setProperty(hmUI.prop.CLICK_FUNC, () => changeDate(1));
  widgets.add.setProperty(hmUI.prop.TEXT, "‹ ПОЛЕ");
  widgets.add.setProperty(hmUI.prop.CLICK_FUNC, () => { editField = (editField + 4) % 5; drawEdit(); });
  widgets.edit.setProperty(hmUI.prop.TEXT, "ПОЛЕ ›");
  widgets.edit.setProperty(hmUI.prop.CLICK_FUNC, () => { editField = (editField + 1) % 5; drawEdit(); });
  widgets.del.setProperty(hmUI.prop.TEXT, "СОХРАНИТЬ");
  widgets.del.setProperty(hmUI.prop.CLICK_FUNC, () => {
    events[selected].at = editDate.getTime();
    save();
    mode = "view";
    resetActions();
    draw();
  });
}
function resetActions() {
  widgets.prev.setProperty(hmUI.prop.TEXT, "‹ НАЗАД");
  widgets.prev.setProperty(hmUI.prop.CLICK_FUNC, () => move(-1));
  widgets.next.setProperty(hmUI.prop.TEXT, "ВПЕРЁД ›");
  widgets.next.setProperty(hmUI.prop.CLICK_FUNC, () => move(1));
  widgets.add.setProperty(hmUI.prop.TEXT, "+ ДОБ.");
  widgets.add.setProperty(hmUI.prop.CLICK_FUNC, addEvent);
  widgets.edit.setProperty(hmUI.prop.TEXT, "ИЗМЕНИТЬ");
  widgets.edit.setProperty(hmUI.prop.CLICK_FUNC, startEdit);
  widgets.del.setProperty(hmUI.prop.TEXT, "УДАЛИТЬ");
  widgets.del.setProperty(hmUI.prop.CLICK_FUNC, deleteEvent);
}
function draw() {
  if (!widgets.header) makeScreen();
  if (mode === "edit") { drawEdit(); return; }
  if (!events.length) {
    setText(widgets.header, "COUNTDOWN");
    setText(widgets.name, "Пока нет событий");
    setText(widgets.number, "—");
    setText(widgets.caption, "Добавьте первое событие");
    setText(widgets.when, "");
    return;
  }
  const ev = events[selected];
  const d = new Date(ev.at);
  const days = daysBetween(d);
  setText(widgets.header, "COUNTDOWN  " + (selected + 1) + "/" + events.length);
  setText(widgets.name, ev.name);
  setText(widgets.number, String(Math.abs(days)));
  setText(widgets.caption, days < 0 ? "дней прошло" : days === 0 ? "сегодня" : "дней осталось");
  setText(widgets.when, dateLabel(d) + "   " + timeLabel(d));
  resetActions();
}
Page({
  onInit() {
    storage = getApp()._options.globalData.localStorage || new LocalStorage();
    try {
      const raw = storage.getItem(KEY);
      events = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(events)) events = [];
    } catch (e) { events = []; }
  },
  build() { draw(); }
});