import type { CSSProperties } from 'react'
import { create } from 'zustand'
import { readPreference, writePreference } from './preferences'

export const boards = {
  classic: {
    frame: '#e5e9f2',
    face: '#ffffff',
    grid: '#cbd2e1',
    text: '#53617c',
    aim: '#087e72',
    R: '#e74364',
    B: '#595cdb',
    G: '#168047',
    Y: '#b77a00',
    land: { R: '#fbd8e3', B: '#dcdeff', G: '#cff1dc', Y: '#fff0bf' },
  },
  chamber: {
    frame: '#142a26',
    face: '#19332e',
    grid: '#6a7763',
    text: '#dfc48a',
    aim: '#f9d78a',
    R: '#be4b43',
    B: '#3967aa',
    G: '#40a867',
    Y: '#c9922c',
    land: { R: '#663535', B: '#264669', G: '#1e5038', Y: '#5a4623' },
  },
  ink: {
    frame: '#f6f0e3',
    face: '#f6f0e3',
    grid: '#8e8776',
    text: '#655949',
    aim: '#137063',
    R: '#b53b29',
    B: '#244974',
    G: '#336944',
    Y: '#9f6500',
    land: { R: '#f2cbbb', B: '#c6d9e6', G: '#cee3c7', Y: '#f4df9c' },
  },
  night: {
    frame: '#151722',
    face: '#1c202d',
    grid: '#41485a',
    text: '#adb8d0',
    aim: '#64ecd4',
    R: '#ff766e',
    B: '#77abff',
    G: '#7bde8e',
    Y: '#ffcc58',
    land: { R: '#56303c', B: '#263d64', G: '#234b37', Y: '#55431f' },
  },
} as const

export type BoardStyle = keyof typeof boards
export const boardStyles = Object.keys(boards) as BoardStyle[]
const key = 'wallgo.boardStyle'
export function savedBoardStyle() {
  const saved = readPreference(key)
  return boardStyles.find((id) => id === saved)
}

export const useBoardStyle = create<{ style: BoardStyle; choose: (style: BoardStyle) => void }>(
  (set) => ({
    style: savedBoardStyle() ?? 'classic',
    choose(style) {
      set({ style })
      writePreference(key, style)
    },
  }),
)

export function boardColors(style: BoardStyle) {
  const palette = boards[style]
  return {
    '--red': palette.R,
    '--blue': palette.B,
    '--green': palette.G,
    '--yellow': palette.Y,
    '--goal': palette.aim,
    '--mark': palette.face,
  } as CSSProperties
}
