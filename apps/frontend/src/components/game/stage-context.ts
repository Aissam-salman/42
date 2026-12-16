import { createContext, type RefObject } from 'react'

/**
 * The game frame. In fullscreen the browser only shows this element, so popups must be
 * rendered inside it, not in <body>.
 */
export const StageContext = createContext<RefObject<HTMLDivElement | null> | null>(null)
