// The 20 frame styles. The look of each one lives in src/styles/frames.css (class "fr-<id>").
// The same markup is used on the shop screen and in the phone previews, so what you pick is what you get.
export const FRAMES = [
  { id: 'none', he: 'מסך מלא', en: 'Full screen', es: 'Pantalla completa' },
  { id: 'fit', he: 'שלם בלי חיתוך', en: 'Whole, no crop', es: 'Completa sin recorte' },
  { id: 'blur', he: 'רקע מטושטש', en: 'Blurred backdrop', es: 'Fondo difuminado' },
  { id: 'polaroid', he: 'פולרויד', en: 'Polaroid', es: 'Polaroid' },
  { id: 'gallery', he: 'גלריה', en: 'Gallery', es: 'Galería' },
  { id: 'gold', he: 'זהב קלאסי', en: 'Classic gold', es: 'Oro clásico' },
  { id: 'wood', he: 'עץ', en: 'Wood', es: 'Madera' },
  { id: 'modern', he: 'מודרני', en: 'Modern', es: 'Moderno' },
  { id: 'neon', he: 'ניאון', en: 'Neon', es: 'Neón' },
  { id: 'double', he: 'קו כפול', en: 'Double line', es: 'Doble línea' },
  { id: 'film', he: 'סרט צילום', en: 'Film strip', es: 'Película' },
  { id: 'vintage', he: 'וינטג׳', en: 'Vintage', es: 'Vintage' },
  { id: 'corners', he: 'פינות', en: 'Corners', es: 'Esquinas' },
  { id: 'split', he: 'מוצר וכיתוב', en: 'Product and text', es: 'Producto y texto' },
  { id: 'sale', he: 'מבצע', en: 'Sale', es: 'Oferta' },
  { id: 'new', he: 'חדש', en: 'New', es: 'Nuevo' },
  { id: 'marble', he: 'שיש', en: 'Marble', es: 'Mármol' },
  { id: 'luxury', he: 'יוקרה', en: 'Luxury', es: 'Lujo' },
  { id: 'tilt', he: 'לוח שעם', en: 'Cork board', es: 'Corcho' },
  { id: 'spotlight', he: 'זרקור', en: 'Spotlight', es: 'Foco' }
];

export const frameIds = FRAMES.map((f) => f.id);
export const isFrame = (id) => frameIds.includes(id);
export const frameById = (id) => FRAMES.find((f) => f.id === id) || FRAMES[0];

// Words printed on the "sale" and "new" frames, in the screen's language.
export const BADGE = {
  sale: { he: 'מבצע!', en: 'SALE', es: '¡OFERTA!' },
  new: { he: 'חדש!', en: 'NEW', es: '¡NUEVO!' }
};
