/** Photos store their crop focus in the URL fragment: `https://…/a.jpg#p=50,30` (x,y percent). */
export function photoPos(url: string | null | undefined): { x: number; y: number } {
  const m = url?.match(/#p=(\d{1,3}(?:\.\d+)?),(\d{1,3}(?:\.\d+)?)$/);
  return m ? { x: Math.min(100, +m[1]), y: Math.min(100, +m[2]) } : { x: 50, y: 50 };
}
export function withPos(url: string, x: number, y: number) {
  return `${url.replace(/#p=.*$/, "")}#p=${Math.round(x)},${Math.round(y)}`;
}
export function posStyle(url: string | null | undefined): React.CSSProperties {
  const { x, y } = photoPos(url);
  return { objectPosition: `${x}% ${y}%` };
}
