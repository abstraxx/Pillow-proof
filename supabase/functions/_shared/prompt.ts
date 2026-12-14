export type Scene = 'swap' | 'wave' | 'fly';
export type Glow = 'rose' | 'moonbeam' | 'gold' | 'mint';
export type Look = 'night' | 'nightvision';

export const SCENES: { id: Scene; label: string }[] = [
  { id: 'swap', label: 'Tooth swap' },
  { id: 'wave', label: 'Swap, then waves' },
  { id: 'fly', label: 'Quick fly-by' },
];

export const GLOWS: { id: Glow; label: string; color: string; words: string }[] = [
  { id: 'rose', label: 'Rose', color: '#ff8fb1', words: 'rose pink' },
  { id: 'moonbeam', label: 'Moonbeam', color: '#8fd3ff', words: 'pale moon blue' },
  { id: 'gold', label: 'Gold', color: '#ffd36b', words: 'warm gold' },
  { id: 'mint', label: 'Mint', color: '#b9f5a8', words: 'soft mint' },
];

export const LOOKS: { id: Look; label: string }[] = [
  { id: 'night', label: 'Night camera' },
  { id: 'nightvision', label: 'Green night vision' },
];

export type ClipOptions = {
  scene: Scene;
  glow: Glow;
  look: Look;
  /** Where the pillow is, as fractions of the photo's width and height (0 to 1). */
  pillow: { x: number; y: number };
};

function where(p: { x: number; y: number }) {
  const h = p.x < 0.34 ? 'left' : p.x > 0.66 ? 'right' : 'centre';
  const v = p.y < 0.34 ? 'upper' : p.y > 0.66 ? 'lower' : 'middle';
  return `${v} ${h}`;
}

/**
 * Builds the text prompt sent with the room photo to the image-to-video model.
 * Shared by the app and the server functions, so parents see exactly what will be filmed.
 */
export function buildPrompt(o: ClipOptions): string {
  const look =
    o.look === 'nightvision'
      ? 'green night-vision infrared'
      : 'black-and-white infrared home security camera';
  const glow = GLOWS.find((g) => g.id === o.glow)?.words ?? 'rose pink';
  const action = {
    swap: 'flies in, lands on the pillow, lifts a tiny tooth and leaves a shiny gold coin in its place, then zips away',
    wave: 'flies in, swaps the tiny tooth on the pillow for a shiny gold coin, turns and waves at the camera, then zips away',
    fly: 'streaks across the room past the pillow in under two seconds, dropping a shiny gold coin as it passes',
  }[o.scene];
  return [
    'First frame: the provided bedroom photo. Keep the room, furniture and lighting exactly as in the photo.',
    `Fixed wall-mounted ${look} footage at night, no camera movement, light sensor grain.`,
    `A tiny tooth fairy about 10 cm tall, glowing ${glow}, with translucent fluttering wings and a trail of sparkles, ${action}.`,
    `The pillow is in the ${where(o.pillow)} of the frame.`,
    'The fairy is small, fast and slightly motion-blurred, so it is never seen in sharp detail. Its glow lights the pillow and nearby sheets.',
    'No people, no children, no text on screen. Soft twinkling sound only.',
  ].join(' ');
}
