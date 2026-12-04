import type { SVGProps } from "react";

/**
 * Line icons from the Figma component set (Icon/*: 24 px grid, 1.5 stroke, drawn at 22 px).
 * Paths copied from the design; stroke follows currentColor so they work on ink too.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function make(name: string, box: number, paths: string[]) {
  function Icon({ size = box, ...props }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${box} ${box}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        focusable="false"
        {...props}
      >
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const IconSearch = make("IconSearch", 22, [
  "M16.0417 10.0833C16.0417 13.374 13.374 16.0417 10.0833 16.0417C6.79264 16.0417 4.125 13.374 4.125 10.0833C4.125 6.79264 6.79264 4.125 10.0833 4.125C13.374 4.125 16.0417 6.79264 16.0417 10.0833Z",
  "M14.6667 14.6667L18.7917 18.7917",
]);
export const IconUser = make("IconUser", 22, [
  "M14.6667 7.33333C14.6667 9.35838 13.025 11 11 11C8.97496 11 7.33333 9.35838 7.33333 7.33333C7.33333 5.30829 8.97496 3.66667 11 3.66667C13.025 3.66667 14.6667 5.30829 14.6667 7.33333Z",
  "M4.125 18.7917C5.225 15.4917 7.79167 13.75 11 13.75C14.2083 13.75 16.775 15.4917 17.875 18.7917",
]);
export const IconHeart = make("IconHeart", 22, [
  "M11 18.3333C11 18.3333 4.125 14.1167 4.125 8.98333C4.18884 8.21437 4.47697 7.48105 4.95367 6.8743C5.43037 6.26756 6.07467 5.81407 6.80669 5.57006C7.5387 5.32606 8.32624 5.30227 9.07164 5.50165C9.81705 5.70102 10.4875 6.1148 11 6.69167C11.5125 6.1148 12.1829 5.70102 12.9284 5.50165C13.6738 5.30227 14.4613 5.32606 15.1933 5.57006C15.9253 5.81407 16.5696 6.26756 17.0463 6.8743C17.523 7.48105 17.8112 8.21437 17.875 8.98333C17.875 14.1167 11 18.3333 11 18.3333Z",
]);
export const IconBag = make("IconBag", 22, [
  "M4.58333 7.33333H17.4167L16.5 18.7917H5.5L4.58333 7.33333Z",
  "M8.25 7.33333V5.95833C8.25 5.22899 8.53973 4.52951 9.05546 4.01379C9.57118 3.49806 10.2707 3.20833 11 3.20833C11.7293 3.20833 12.4288 3.49806 12.9445 4.01379C13.4603 4.52951 13.75 5.22899 13.75 5.95833V7.33333",
]);
export const IconMenu = make("IconMenu", 22, ["M3.66667 6.41667H18.3333M3.66667 11H18.3333M3.66667 15.5833H18.3333"]);
export const IconPlus = make("IconPlus", 18, ["M9 3.75V14.25M3.75 9H14.25"]);
export const IconClose = make("IconClose", 24, ["M6 6L18 18M18 6L6 18"]);
