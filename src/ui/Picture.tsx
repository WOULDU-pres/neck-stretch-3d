import { useState } from 'react'

/** 그림이 없으면 같은 크기의 빈 바탕만 남긴다. */
export function Picture({ name, alt, className, eager }: { name: string; alt: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`picture ${className ?? ''}`}>
      {!failed && <img src={`${import.meta.env.BASE_URL}renders/${name}.webp`} alt={alt} decoding="async"
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} onError={() => setFailed(true)} />}
    </div>
  )
}
