import { useEffect, useRef, useState } from 'react'
import { getCourseCardIcons } from './courseCardIcons.mjs'

// The enclosing card remounts when its icon values change, resetting fallback.
export default function CourseCardIcon({ course }) {
  const [index, setIndex] = useState(0)
  const imageRef = useRef(null)
  const candidates = getCourseCardIcons(course)
  const icon = candidates[Math.min(index, candidates.length - 1)]
  const tryNext = () => setIndex(current => current === index ? Math.min(current + 1, candidates.length - 1) : current)

  // An image can fail before React attaches onError during hydration.
  useEffect(() => {
    const image = imageRef.current
    if (icon.kind === 'image' && image?.complete && image.naturalWidth === 0) tryNext()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, icon.kind, icon.value])

  if (icon.kind === 'image') {
    return <img ref={imageRef} src={icon.value} alt='' aria-hidden='true' loading='lazy' referrerPolicy='no-referrer'
      className='h-12 w-12 object-contain' onError={tryNext} />
  }
  if (icon.kind === 'font') return <i aria-hidden='true' className={`${icon.value} text-3xl`} />
  return <span aria-hidden='true' className='text-3xl leading-none'>{icon.value}</span>
}
