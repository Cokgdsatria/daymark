export function formatLocalYYYYMMDD(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
    return formatLocalYYYYMMDD(new Date());
}

export function getTomorrowDateString(): string {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatLocalYYYYMMDD(d);
}

export function getCurrentWeekRange(): { from: string; to: string } {
    const now = new Date();
    const day = now.getDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
    const diffToMonday = day === 0 ? -6 : 1 - day;

    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return {
        from: formatLocalYYYYMMDD(monday),
        to: formatLocalYYYYMMDD(sunday),
    };
}

export function formatIndonesianDate(isoOrYmd?: string): string {
    const date = isoOrYmd ? new Date(isoOrYmd.slice(0, 10) + 'T00:00:00') : new Date();
    try {
        return new Intl.DateTimeFormat('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
        }).format(date);
    } catch {
        return formatLocalYYYYMMDD(date);
    }
}

export function getGreetingByHour(date = new Date()): string {
    const hour = date.getHours();
    if (hour >= 4 && hour < 11) return 'Selamat Pagi';
    if (hour >= 11 && hour < 15) return 'Selamat Siang';
    if (hour >= 15 && hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
}