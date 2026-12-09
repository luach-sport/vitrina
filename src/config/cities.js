// Cities for Shabbat and holiday times. il = Israel calendar (one day of Yom Tov).
// cl = minutes before sunset for candle lighting (local custom).
export const CITIES = [
  { id: 'jerusalem', he: 'ירושלים', en: 'Jerusalem', lat: 31.778, lng: 35.235, tz: 'Asia/Jerusalem', il: true, cl: 40 },
  { id: 'bnei-brak', he: 'בני ברק', en: 'Bnei Brak', lat: 32.0807, lng: 34.8338, tz: 'Asia/Jerusalem', il: true, cl: 30 },
  { id: 'tel-aviv', he: 'תל אביב', en: 'Tel Aviv', lat: 32.0853, lng: 34.7818, tz: 'Asia/Jerusalem', il: true, cl: 18 },
  { id: 'petah-tikva', he: 'פתח תקווה', en: 'Petah Tikva', lat: 32.0871, lng: 34.8878, tz: 'Asia/Jerusalem', il: true, cl: 30 },
  { id: 'haifa', he: 'חיפה', en: 'Haifa', lat: 32.794, lng: 34.9896, tz: 'Asia/Jerusalem', il: true, cl: 30 },
  { id: 'beit-shemesh', he: 'בית שמש', en: 'Beit Shemesh', lat: 31.7514, lng: 34.9886, tz: 'Asia/Jerusalem', il: true, cl: 40 },
  { id: 'modiin-illit', he: 'מודיעין עילית', en: "Modi'in Illit", lat: 31.9327, lng: 35.0418, tz: 'Asia/Jerusalem', il: true, cl: 30 },
  { id: 'beitar-illit', he: 'ביתר עילית', en: 'Beitar Illit', lat: 31.6969, lng: 35.1156, tz: 'Asia/Jerusalem', il: true, cl: 40 },
  { id: 'elad', he: 'אלעד', en: 'Elad', lat: 32.0523, lng: 34.9513, tz: 'Asia/Jerusalem', il: true, cl: 30 },
  { id: 'ashdod', he: 'אשדוד', en: 'Ashdod', lat: 31.8044, lng: 34.6553, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'netanya', he: 'נתניה', en: 'Netanya', lat: 32.3215, lng: 34.8532, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'rishon', he: 'ראשון לציון', en: 'Rishon LeZion', lat: 31.973, lng: 34.7925, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'rehovot', he: 'רחובות', en: 'Rehovot', lat: 31.8928, lng: 34.8113, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'ashkelon', he: 'אשקלון', en: 'Ashkelon', lat: 31.6688, lng: 34.5743, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'beer-sheva', he: 'באר שבע', en: "Be'er Sheva", lat: 31.2518, lng: 34.7913, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'tiberias', he: 'טבריה', en: 'Tiberias', lat: 32.7959, lng: 35.531, tz: 'Asia/Jerusalem', il: true, cl: 20 },
  { id: 'safed', he: 'צפת', en: 'Safed', lat: 32.9646, lng: 35.496, tz: 'Asia/Jerusalem', il: true, cl: 30 },
  { id: 'new-york', he: 'ניו יורק', en: 'New York', lat: 40.7128, lng: -74.006, tz: 'America/New_York', il: false, cl: 18 },
  { id: 'lakewood', he: 'לייקווד', en: 'Lakewood', lat: 40.0821, lng: -74.2097, tz: 'America/New_York', il: false, cl: 18 },
  { id: 'london', he: 'לונדון', en: 'London', lat: 51.5074, lng: -0.1278, tz: 'Europe/London', il: false, cl: 18 },
  { id: 'paris', he: 'פריז', en: 'Paris', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris', il: false, cl: 18 },
  { id: 'madrid', he: 'מדריד', en: 'Madrid', lat: 40.4168, lng: -3.7038, tz: 'Europe/Madrid', il: false, cl: 18 },
  { id: 'buenos-aires', he: 'בואנוס איירס', en: 'Buenos Aires', lat: -34.6037, lng: -58.3816, tz: 'America/Argentina/Buenos_Aires', il: false, cl: 18 },
  { id: 'mexico-city', he: 'מקסיקו סיטי', en: 'Mexico City', lat: 19.4326, lng: -99.1332, tz: 'America/Mexico_City', il: false, cl: 18 },
  { id: 'panama', he: 'פנמה', en: 'Panama City', lat: 8.9824, lng: -79.5199, tz: 'America/Panama', il: false, cl: 18 },
  { id: 'sao-paulo', he: 'סאו פאולו', en: 'São Paulo', lat: -23.5505, lng: -46.6333, tz: 'America/Sao_Paulo', il: false, cl: 18 }
];

export const cityById = (id) => CITIES.find((c) => c.id === id) || CITIES[1];
