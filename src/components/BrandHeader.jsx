import { uplate } from "../data/team.js";

const logoUrl = `${import.meta.env.BASE_URL}assets/logo.png`;

export default function BrandHeader() {
  return (
    <header className="brand-header">
      <img className="brand-mark" src={logoUrl} alt="" aria-hidden="true" />
      <div className="brand-text">
        <p className="brand-name">{uplate.name}</p>
        <p className="brand-line">{uplate.tagline}</p>
      </div>
    </header>
  );
}
