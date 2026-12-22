export function Brand({ onClick }: { onClick?: () => void }) {
  const inner = (
    <>
      <span className="brand__mark" aria-hidden="true">
        С
      </span>
      <span className="brand__text">
        <strong>Слово за слово</strong>
        <small>русский язык · 4 класс</small>
      </span>
    </>
  );
  return onClick ? (
    <button
      type="button"
      className="brand brand--button"
      onClick={onClick}
      aria-label="Слово за слово, на главную"
    >
      {inner}
    </button>
  ) : (
    <div className="brand">{inner}</div>
  );
}
