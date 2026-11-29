const TZ = process.env.APP_TZ ?? 'Asia/Bishkek';

/** Business date (YYYY-MM-DD) in the company time zone, not the server's. */
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date());
