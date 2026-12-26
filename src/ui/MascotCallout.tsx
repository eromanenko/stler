import { MeepleMascot } from './Icons';

export interface MascotCalloutProps {
  message: string;
}

export function MascotCallout({ message }: MascotCalloutProps) {
  return (
    <div className="mascot-callout" aria-hidden="true">
      <MeepleMascot className="mascot-figure" size={74} />
      <div className="mascot-bubble">{message}</div>
    </div>
  );
}
