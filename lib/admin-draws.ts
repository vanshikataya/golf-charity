import { DRAW_NUMBER_LENGTH } from '@/lib/draw-engine'

export function generateRandomDrawNumber() {
  const value = Math.floor(Math.random() * 10 ** DRAW_NUMBER_LENGTH)
  return String(value).padStart(DRAW_NUMBER_LENGTH, '0')
}

export function getTodayDateInputValue() {
  return new Date().toISOString().slice(0, 10)
}
