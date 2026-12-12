import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Icon } from "./icons";
import { cities } from "./venues";
import type { CityId } from "./venues";

const cityIds = Object.keys(cities) as CityId[];

export function CityPicker({ value, onChange }: { value: CityId; onChange: (city: CityId) => void }) {
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const initialOption = useRef(0);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    options.current[initialOption.current]?.focus();

    function onOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !picker.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", onOutsidePointer);
    return () => document.removeEventListener("pointerdown", onOutsidePointer);
  }, [open]);

  function show(index: number) {
    initialOption.current = index;
    if (open) options.current[index]?.focus();
    else setOpen(true);
  }

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || (event.key === "Tab" && event.shiftKey)) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }

    const index = options.current.findIndex((option) => option === document.activeElement);
    const last = cityIds.length - 1;
    const destinations: Record<string, number | undefined> = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index <= 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    options.current[next]?.focus();
  }

  return (
    <div className="city-picker" ref={picker} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button className="city-picker__trigger" type="button" ref={trigger}
        aria-label={`Город: ${cities[value].name}`} aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => {
          if (open) close();
          else show(event.detail === 0 ? 0 : cityIds.indexOf(value));
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show(event.key === "ArrowDown" ? 0 : cityIds.length - 1);
        }}>
        <Icon name="location" />
        <span>{cities[value].name}</span>
        <Icon name="chevron" />
      </button>
      {open && (
        <div className="city-picker__menu" id={menuId} role="menu" aria-label="Выбор города" onKeyDown={onMenuKeyDown}>
          {cityIds.map((id, index) => (
            <button type="button" key={id} role="menuitemradio" aria-checked={id === value} tabIndex={-1}
              ref={(node) => { options.current[index] = node; }}
              onClick={() => {
                close();
                onChange(id);
              }}>
              <span>{cities[id].name}</span>
              {id === value && <Icon name="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
