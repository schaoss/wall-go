import React from 'react'
import clsx from 'clsx'

interface GameButtonProps {
  onClick: () => void
  disabled?: boolean
  ariaLabel?: string
  children: React.ReactNode
  type?: 'button' | 'submit' | 'reset'
  className?: string
  active?: boolean
  text?: boolean // Text-only button
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'
}

export default function GameButton({
  onClick,
  disabled,
  ariaLabel,
  children,
  type = 'button',
  className,
  active,
  text,
  variant,
}: GameButtonProps) {
  return (
    <button
      className={clsx(text ? 'action-link' : 'game-button', className)}
      data-variant={active ? 'success' : variant}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      type={type}
    >
      {children}
    </button>
  )
}
