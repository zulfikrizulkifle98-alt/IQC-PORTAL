import { useStore } from '../store/useStore';
import { DUE_DAYS, regionOf } from '../lib/due';

// Local / Overseas switch for one supplier (decides the inspection deadline after receiving)
export default function SupplierRegion({ supplier }) {
  const catalog = useStore((s) => s.catalog);
  const set = useStore((s) => s.setSupplierRegion);
  const v = regionOf(catalog, supplier);
  return (
    <label className="region-pick">
      <span>Supplier type</span>
      <select value={v} onChange={(e) => set(supplier, e.target.value)}>
        <option value="local">Local: inspect within {DUE_DAYS.local} day</option>
        <option value="overseas">Overseas: inspect within {DUE_DAYS.overseas} days</option>
      </select>
    </label>
  );
}
