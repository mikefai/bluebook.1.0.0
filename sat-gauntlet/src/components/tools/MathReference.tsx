import { useState, type JSX } from 'react';
import { AccessibleModal } from '../runner/ReviewDrawer';

interface MathReferenceProps {
  readonly disabled?: boolean;
}

export function MathReference({ disabled = false }: MathReferenceProps): JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="button button-secondary tool-trigger"
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        Math reference
      </button>
      {open && (
        <AccessibleModal
          title="Math reference"
          className="tool-dialog math-reference-dialog"
          onClose={() => setOpen(false)}
          disabled={disabled}
        >
          <p className="tool-dialog-description">Common relationships for algebra, geometry, and data questions.</p>
          <div className="math-reference-sections" tabIndex={0} aria-label="Math formulas">
            <section className="math-reference-card" aria-labelledby="math-reference-algebra">
              <h3 id="math-reference-algebra">Algebra</h3>
              <dl>
                <div>
                  <dt>Quadratic formula</dt>
                  <dd>x = (−b ± √(b² − 4ac)) / 2a</dd>
                </div>
                <div>
                  <dt>Exponent product rule</dt>
                  <dd>aᵐ · aⁿ = aᵐ⁺ⁿ</dd>
                </div>
                <div>
                  <dt>Exponent quotient rule</dt>
                  <dd>aᵐ / aⁿ = aᵐ⁻ⁿ, for a ≠ 0</dd>
                </div>
              </dl>
            </section>

            <section className="math-reference-card" aria-labelledby="math-reference-geometry">
              <h3 id="math-reference-geometry">Geometry</h3>
              <dl>
                <div>
                  <dt>Pythagorean theorem</dt>
                  <dd>a² + b² = c²</dd>
                </div>
                <div>
                  <dt>Area of a circle</dt>
                  <dd>A = πr²</dd>
                </div>
                <div>
                  <dt>Circle circumference</dt>
                  <dd>C = 2πr</dd>
                </div>
                <div>
                  <dt>Triangle area</dt>
                  <dd>A = bh / 2</dd>
                </div>
              </dl>
            </section>

            <section className="math-reference-card" aria-labelledby="math-reference-data">
              <h3 id="math-reference-data">Data and statistics</h3>
              <dl>
                <div>
                  <dt>Mean or average</dt>
                  <dd>Sum of the values divided by the number of values</dd>
                </div>
                <div>
                  <dt>Probability</dt>
                  <dd>Favorable outcomes divided by all equally likely outcomes</dd>
                </div>
                <div>
                  <dt>Percent change</dt>
                  <dd>(New value − original value) / original value × 100%</dd>
                </div>
              </dl>
            </section>
          </div>
          <div className="tool-dialog-actions">
            <button className="button button-secondary" type="button" disabled={disabled} onClick={() => setOpen(false)}>
              Close Math reference
            </button>
          </div>
        </AccessibleModal>
      )}
    </>
  );
}
