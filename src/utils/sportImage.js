const DEFAULT_SPORT_IMG =
  'https://res.cloudinary.com/dfrmnqtwi/image/upload/v1735954806/ol3wjmj7k9oexbgql1hj.jpg';

export function getSportThumbnail(sportName) {
  if (!sportName) return DEFAULT_SPORT_IMG;
  if (/cricket/i.test(String(sportName))) return DEFAULT_SPORT_IMG;
  return null;
}

export { DEFAULT_SPORT_IMG };