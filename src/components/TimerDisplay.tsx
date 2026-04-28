'use client'

import { useEffect, useState } from 'react'

interface TimerDisplayProps {
  startTime: number | null
  label: string
  format?: 'seconds' | 'ms'
}

export function TimerDisplay({ startTime, label, format = 'seconds' }: TimerDisplayProps) {
  const [time, setTime] = useState(0)

  useEffect(() => {
    if (!startTime) return

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime
      setTime(elapsed)
    }, 100)

    return () => clearInterval(interval)
  }, [startTime])

  const displayTime = format === 'seconds' 
    ? `${Math.floor(time / 1000)}.${Math.floor((time % 1000) / 100)}`
    : time

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-600">{label}:</span>
      <span className="font-mono text-lg font-semibold text-blue-600">
        {displayTime}{format === 'seconds' ? 's' : 'ms'}
      </span>
    </div>
  )
}

interface StaticTimerProps {
  seconds: number
  label: string
}

export function StaticTimer({ seconds, label }: StaticTimerProps) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  const displayTime = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-600">{label}:</span>
      <span className="font-mono text-lg font-semibold text-green-600">
        {displayTime}
      </span>
    </div>
  )
}