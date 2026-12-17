'use client'

import { useEffect, useRef, useState } from 'react'
import { formatCountdown } from '@/lib/format'
import { cn } from '@/lib/cn'

interface CountdownTimerProps {
  nextResetAt: string
  onExpire?: () => void
  className?: string
}

export default function CountdownTimer({
  nextResetAt,
  onExpire,
  className,
}: CountdownTimerProps) {
  const targetMs = new Date(nextResetAt).getTime()
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, targetMs - Date.now()))

  const expiredRef = useRef(false)

  useEffect(() => {
    expiredRef.current = false
    setRemainingMs(Math.max(0, targetMs - Date.now()))

    const intervalId = window.setInterval(() => {
      const next = Math.max(0, targetMs - Date.now())

      setRemainingMs(next)

      if (next === 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpire?.()
      }
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [targetMs, onExpire])

  return (
    <span suppressHydrationWarning className={cn('tabular-nums', className)}>
      {formatCountdown(remainingMs)}
    </span>
  )
}
