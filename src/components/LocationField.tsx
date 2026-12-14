import countries from "i18n-iso-countries";
import en from "i18n-iso-countries/langs/en.json";
import * as s from "../lib/styles";

countries.registerLocale(en);

const countryOptions = Object.entries(countries.getNames("en", { select: "official" }))
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

export type Place = { city: string; country: string };

type Props = {
  place: Place;
  onChange: (place: Place) => void;
};

function LocationField({ place, onChange }: Props) {
  return (
    <div className="mt-4">
      <p className={s.label}>Where are you? (optional)</p>
      <div className="mt-1 space-y-2">
        <select
          className={s.input}
          aria-label="Country"
          value={place.country}
          onChange={(e) => onChange({ ...place, country: e.target.value })}
        >
          <option value="">Country</option>
          {countryOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          className={s.input}
          placeholder="City"
          aria-label="City"
          maxLength={80}
          value={place.city}
          onChange={(e) => onChange({ ...place, city: e.target.value })}
        />
      </div>
    </div>
  );
}

export default LocationField;