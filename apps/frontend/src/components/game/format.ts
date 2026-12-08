/** Un nombre à la française : « 1 234 ». */
export const formatPoints = (value: number) => value.toLocaleString('fr-FR')

/** 45 → « 0:45 ». */
export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
