import type { Language } from '../../site'

export default function Footer({ language }: { language: Language }) {
  const { privacy, rule } = language.translation
  return (
    <>
      <footer lang="en">
        <span className="signature">
          Made with
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
            role="img"
            aria-label="love"
          >
            <path d="M12 21C9 18.6 2.5 14 2.5 8.4A5.1 5.1 0 0 1 12 5.8a5.1 5.1 0 0 1 9.5 2.6C21.5 14 15 18.6 12 21Z" />
          </svg>
          by
          <a href="https://garyc.fyi/" target="_blank" rel="author noopener noreferrer">
            <span className="link-label">Gary</span>
          </a>
        </span>
        <button
          className="privacy-open"
          lang={language.code}
          type="button"
          data-privacy="open"
          aria-haspopup="dialog"
        >
          {privacy.title}
        </button>
        <a
          href="https://github.com/schaoss/wall-go"
          aria-label="Wall Go · GitHub"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="link-label">
            GitHub
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 13 13 3M4 3h9v9" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
        </a>
      </footer>
      <dialog id="privacy" className="game-dialog" aria-labelledby="privacy-heading">
        <div className="privacy-body">
          <div className="options-title">
            <h2 id="privacy-heading">{privacy.title}</h2>
            <button type="button" aria-label={rule.close} data-privacy="close">
              ×
            </button>
          </div>
          <p>{privacy.local}</p>
          <p>{privacy.request}</p>
          <p className="privacy-state">
            Google Analytics · <span>{privacy.on}</span>
            <span>{privacy.off}</span>
          </p>
          <div className="privacy-options">
            <button type="button" data-privacy="no">
              {privacy.decline}
            </button>
            <button type="button" data-privacy="yes">
              {privacy.allow}
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}
