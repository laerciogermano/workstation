/** iPhone e iPad. O iPad novo se apresenta como Mac, mas tem toque. */
export function isAppleTouch(
  { userAgent, maxTouchPoints }: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = window.navigator,
) {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}
