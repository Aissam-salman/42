import { useState } from 'react'
import { useArena } from './use-arena'
import type { ArenaInputs } from './use-arena'
import { webglAvailable } from './webgl-available'

interface Arena3DProps extends ArenaInputs {
  /** Size and position of the scene; by default a strip above the table. */
  className?: string
}

export default function Arena3D({
  className = 'relative h-64 w-full overflow-hidden rounded-xl sm:h-80',
  ...props
}: Arena3DProps) {
  const [ok] = useState(webglAvailable)
  const { wrap, canvas } = useArena(ok, props)

  if (!ok) return null

  return (
    <div ref={wrap} className={className} data-show={props.showKey}>
      <canvas
        ref={canvas}
        className="block h-full w-full"
        aria-label="Arène de la partie"
        role="img"
      />
    </div>
  )
}
