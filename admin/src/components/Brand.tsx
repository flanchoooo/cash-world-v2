export function Brand({ large = false, light = false }) {
  return (
    <span
      className={`brand${large ? " brand-large" : ""}${light ? " brand-light" : ""}`}
    >
      <img src="/imali-go.png" width="2172" height="724" alt="Imali Go" />
    </span>
  );
}
