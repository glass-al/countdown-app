import { createWidget, widget, align, text_style, prop } from '@zos/ui'
import { getScene, SCENE_AOD } from '@zos/app'
import { Time, Battery, Step } from '@zos/sensor'

const W = 390
const H = 450
const BLACK = 0x000000
const WHITE = 0xffffff
const CYAN = 0xd5ffff
const YELLOW = 0xf4d96b
const BLUE = 0xa9c8ff
const GREEN = 0x00c85a
const TEAL = 0x00b8b8
const WEEKDAYS = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС']
const MONTHS = ['ЯНВ', 'ФЕВ', 'МАР', 'АПР', 'МАЙ', 'ИЮН', 'ИЮЛ', 'АВГ', 'СЕН', 'ОКТ', 'НОЯ', 'ДЕК']

const clock = new Time()
let battery = null
let steps = null
let hourText = null
let minuteText = null
let weekdayText = null
let monthText = null
let dayText = null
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
  const hh = String(clock.getFormatHour()).padStart(2, '0')
  const mm = String(clock.getMinutes()).padStart(2, '0')
  if (hourText) hourText.setProperty(prop.TEXT, hh)
  if (minuteText) minuteText.setProperty(prop.TEXT, mm)
}

function updateDate() {
  const dayOfWeek = clock.getDay()
  const dayName = WEEKDAYS[dayOfWeek >= 1 && dayOfWeek <= 7 ? dayOfWeek - 1 : 0]
  const monthIndex = clock.getMonth() - 1
  const monthName = MONTHS[monthIndex >= 0 && monthIndex < 12 ? monthIndex : 0]
  if (weekdayText) weekdayText.setProperty(prop.TEXT, dayName)
  if (monthText) monthText.setProperty(prop.TEXT, monthName)
  if (dayText) dayText.setProperty(prop.TEXT, String(clock.getDate()).padStart(2, '0'))
}

function updateMetrics() {
  const b = safeNumber(() => getBattery().getCurrent())
  const s = safeNumber(() => getSteps().getCurrent())
  if (batteryText) batteryText.setProperty(prop.TEXT, b === null ? '--%' : b + '%')
  if (stepsText) stepsText.setProperty(prop.TEXT, s === null ? '--' : String(s))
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
      label(20, 165, 350, 110, 82, WHITE, '--:--')
    } else {
      // Large split time, matching the reference composition.
      hourText = label(18, -8, 278, 250, 226, CYAN, '--', align.CENTER_H)
      minuteText = label(96, 188, 278, 252, 226, YELLOW, '--', align.CENTER_H)

      // Compact Russian date stack on the left.
      weekdayText = label(5, 252, 100, 48, 39, WHITE, 'ЧТ', align.CENTER_H)
      monthText = label(5, 300, 100, 48, 38, BLUE, 'ДЕК', align.CENTER_H)
      dayText = label(5, 348, 100, 54, 46, WHITE, '--', align.CENTER_H)

      // Battery indicator and percentage in the upper-right.
      label(292, 12, 72, 30, 25, GREEN, '▰▰▰▰▰')
      batteryText = label(286, 43, 98, 54, 44, WHITE, '--%')

      // Steps indicator and live step count.
      label(292, 100, 86, 54, 48, TEAL, '👣')
      stepsText = label(282, 151, 104, 55, 42, WHITE, '--')
    }

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => startTimer(),
      pause_call: () => stopTimer(),
    })
    startTimer()
  },
})
