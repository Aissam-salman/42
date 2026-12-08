import { useState } from 'react'
import { useArena } from './use-arena'
import type { ArenaInputs } from './use-arena'
import { webglAvailable } from './webgl-available'

export default function Arena3D(props: ArenaInputs) {
  const [ok] = useState(webglAvailable)
  const { wrap, canvas } = useArena(ok, props)

  if (!ok) return null

  return (
    <div ref={wrap} className="relative h-64 w-full overflow-hidden rounded-xl sm:h-80" data-level={props.level}>
      <canvas ref={canvas} className="block h-full w-full" aria-label="Arène de la partie" role="img" />
    </div>
  )
}
