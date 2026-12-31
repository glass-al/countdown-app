import { createWidget, widget, align, text_style, prop } from '@zos/ui'
import { getScene, SCENE_AOD } from '@zos/app'
import { Time, Battery, Step } from '@zos/sensor'

const W = 390
const H = 450
const WHITE = 0xffffff
const GRAY = 0x999999
const BLACK = 0x000000
const WEEKDAYS = ['ПОНЕДЕЛЬНИК', 'ВТОРНИК', 'СРЕДА', 'ЧЕТВЕРГ', 'ПЯТНИЦА', 'СУББОТА', 'ВОСКРЕСЕНЬЕ']

const clock = new Time()
let battery = null
let steps = null
let timeText = null
let dateText = null
let weekdayText = null
let batteryText = null
let stepsText = null
let tickTimer = null
let aod = false

function safeNumber(read) {
  try {
    const value = read()
    return typeof value === 'number' && isFinite(value) ? Math.round(value) : null
  } catch (e) {
    return null
  }
}

function getBattery() {
  if (!battery) battery = new Battery()
  return battery
}

function getSteps() {
  if (!steps) steps = new Step()
  return steps
}

function label(x, y, w, h, size, color, value, alignH) {
  return createWidget(widget.TEXT, {
    x, y, w, h,
    text: value,
    text_size: size,
    color,
    text_style: text_style.NONE,
    align_h: alignH || align.CENTER_H,
    align_v: align.CENTER_V,
  })
}

function updateTime() {
  if (!timeText) return
  const hh = String(clock.getFormatHour()).padStart(2, '0')
  const mm = String(clock.getMinutes()).padStart(2, '0')
  timeText.setProperty(prop.TEXT, hh + ':' + mm)
}

function updateDate() {
  const day = clock.getDay()
  const weekday = WEEKDAYS[day >= 1 && day <= 7 ? day - 1 : 0]
  const dd = String(clock.getDate()).padStart(2, '0')
  const mm = String(clock.getMonth()).padStart(2, '0')
  const yyyy = clock.getFullYear()
  if (weekdayText) weekdayText.setProperty(prop.TEXT, weekday)
  if (dateText) dateText.setProperty(prop.TEXT, dd + '.' + mm + '.' + yyyy)
}

function updateMetrics() {
  const b = safeNumber(() => getBattery().getCurrent())
  const s = safeNumber(() => getSteps().getCurrent())
  if (batteryText) batteryText.setProperty(prop.TEXT, b === null ? '--%' : b + '%')
  if (stepsText) stepsText.setProperty(prop.TEXT, s === null ? '--' : s.toLocaleString('ru-RU'))
}

function refresh() {
  updateTime()
  updateDate()
  updateMetrics()
}

function stopTimer() {
  if (tickTimer) {
    clearTimeout(tickTimer)
    tickTimer = null
  }
}

function tick() {
  refresh()
  tickTimer = setTimeout(tick, 1000)
}

function startTimer() {
  stopTimer()
  refresh()
  if (!aod) tickTimer = setTimeout(tick, 1000)
}

WatchFace({
  build() {
    aod = getScene() === SCENE_AOD
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: W, h: H, color: BLACK })

    if (aod) {
      timeText = label(10, 175, W - 20, 100, 84, GRAY, '--:--')
    } else {
      // Верхняя строка: заряд
      label(20, 34, W - 40, 30, 20, GRAY, 'ЗАРЯД')
      batteryText = label(20, 64, W - 40, 46, 34, WHITE, '--%')

      // Основное время — крупные белые цифры
      timeText = label(4, 137, W - 8, 116, 100, WHITE, '--:--')

      // День недели и дата
      weekdayText = label(10, 260, W - 20, 34, 23, WHITE, 'ПОНЕДЕЛЬНИК')
      dateText = label(10, 295, W - 20, 34, 22, GRAY, '--.--.----')

      // Шаги
      label(20, 360, W - 40, 26, 19, GRAY, 'ШАГИ')
      stepsText = label(20, 385, W - 40, 48, 34, WHITE, '--')
    }

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => startTimer(),
      pause_call: () => stopTimer(),
    })
    startTimer()
  },
})
