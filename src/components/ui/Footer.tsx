export default function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer>
      <span>
        © {year > 2025 ? `2025–${year}` : '2025'}{' '}
        <a href="https://garyc.fyi/" target="_blank" rel="author noopener noreferrer">
          Gary Chu <span aria-hidden="true">↗</span>
        </a>
      </span>
      <a
        href="https://github.com/schaoss/wall-go"
        aria-label="Wall Go · GitHub"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub <span aria-hidden="true">↗</span>
      </a>
    </footer>
  )
}
