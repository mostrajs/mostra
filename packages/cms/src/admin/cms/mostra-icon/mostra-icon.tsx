import type { SVGProps } from "react"

type MostraIconProps = SVGProps<SVGSVGElement>

/**
 * The Mostra logo: the brand's blue M on a white square. Its colors are the logo's own, not the
 * theme's, so the square stays white in the dark theme too.
 *
 * @param props - The SVG attributes, such as `className`, laid over the defaults.
 */
export const MostraIcon = (props: MostraIconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={15}
      height={15}
      viewBox="-15 0 180 180"
      fill="none"
      {...props}
    >
      <rect x="-15" width="180" height="180" fill="white" />
      <path
        d="M59.9462 25L74.1513 77.2321L90.0538 25H119V155H97.3797V113.75L98.5411 54.2857L79.9584 113.571H68.1655L51.4589 56.6071L52.6203 113.75V155H31V25H59.9462Z"
        fill="#1D4ED8"
      />
    </svg>
  )
}
