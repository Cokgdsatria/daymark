export type DashboardEncouragementInput = {
    dateYmd: string;
    totalTasks: number;
    totalPriorities: number;
    completedPriorities: number;
    offset?: number;
};

const EMPTY_DAY_MESSAGES = [
    'Hari ini masih berupa kanvas kosong. Pilih 1–3 niat kecil yang paling berarti untukmu.',
    'Jadwal kosong adalah ruang bernapas, bukan kemalasan. Mulai dari satu hal ringan saja.',
    'Tidak perlu merencanakan segalanya sekaligus. Satu niat yang jelas sudah cukup kuat.',
];

const NOT_STARTED_MESSAGES = [
    'Tidak perlu langsung sempurna—mulai dari langkah paling ringan selama 15 menit dulu.',
    'Satu langkah kecil hari ini sudah luar biasa. Mulai saat kamu merasa siap.',
    'Rencana boleh fleksibel. Pilih satu prioritas paling nyaman untuk membuka ritmemu.',
];

const IN_PROGRESS_MESSAGES = [
    'Progresmu sudah berjalan! Lanjutkan sesuai ritmemu, dan jeda sejenak jika perlu.',
    'Kamu sudah bergerak maju hari ini. Fokus satu hal pada satu waktu, tanpa terburu-buru.',
    'Setiap langkah yang selesai layak diapresiasi. Energi terbatasmu tetap perlu dijaga.',
];

const ALL_PRIORITIES_DONE_MESSAGES = [
    'Semua Prioritas Utamamu hari ini tuntas! Sisanya boleh jadi ruang istirahat yang tenang.',
    'Luar biasa—misi utamamu selesai. Kamu berhak menutup hari dengan perasaan lega.',
    'Tiga prioritas tercapai dengan ritme sehat. Aktivitas pendukung bersifat opsional saja.',
];

const FOCUS_IDLE_MESSAGES = [
    'Tarik napas dalam. Kerjakan satu hal pada satu waktu dengan tenang.',
    'Tidak harus lama—15 menit fokus penuh sering kali sudah membuka jalan besar.',
    'Singkirkan gangguan kecil sejenak, dan beri ruang penuh untuk satu niat ini.',
];

const FOCUS_ACTIVE_MESSAGES = [
    'Ritmemu sedang terjaga. Biarkan hal lain menunggu sampai sesi ini selesai.',
    'Pelan tapi pasti. Fokus bukan soal cepat, melainkan soal hadir sepenuhnya.',
    'Jika pikiran mulai bercabang, tarik napas lembut lalu kembali ke satu langkah ini.',
];

const FOCUS_PAUSED_MESSAGES = [
    'Jeda adalah bagian dari fokus yang sehat. Minum air dulu, lalu lanjutkan saat siap.',
    'Berhenti sejenak bukan berarti gagal. Dengarkan kebutuhan energimu.',
];

const REFLECTION_WISDOM_MESSAGES = [
    'Menyadari batas diri bukanlah kegagalan, melainkan bentuk kebijaksanaan.',
    'Hari yang berat tetap mengajarkan sesuatu tentang ritme yang paling cocok untukmu.',
    'Tidak semua rencana harus selesai hari ini agar harimu tetap bermakna.',
    'Kejujuran kecil di akhir hari membantu hari esok terasa lebih lapang.',
];

function hashDate(dateYmd: string): number {
    let hash = 0;
    for (let i = 0; i < dateYmd.length; i += 1) {
        hash = (hash * 31 + dateYmd.charCodeAt(i)) % 10000;
    }
    return Math.abs(hash);
}

function pickMessage(list: readonly string[], dateYmd: string, offset = 0): string {
    const idx = (hashDate(dateYmd) + Math.max(0, offset)) % list.length;
    return list[idx];
}

export function getDashboardEncouragement({
    dateYmd,
    totalTasks,
    totalPriorities,
    completedPriorities,
    offset = 0,
}: DashboardEncouragementInput): string {
    if (totalTasks === 0) {
        return pickMessage(EMPTY_DAY_MESSAGES, dateYmd, offset);
    }
    if (totalPriorities > 0 && completedPriorities >= totalPriorities) {
        return pickMessage(ALL_PRIORITIES_DONE_MESSAGES, dateYmd, offset);
    }
    if (completedPriorities > 0) {
        return pickMessage(IN_PROGRESS_MESSAGES, dateYmd, offset);
    }
    return pickMessage(NOT_STARTED_MESSAGES, dateYmd, offset);
}

export function getFocusEncouragement(
    dateYmd: string,
    phase: 'idle' | 'running' | 'paused' | 'timeup'
): string {
    if (phase === 'running') {
        return pickMessage(FOCUS_ACTIVE_MESSAGES, dateYmd);
    }
    if (phase === 'paused') {
        return pickMessage(FOCUS_PAUSED_MESSAGES, dateYmd);
    }
    return pickMessage(FOCUS_IDLE_MESSAGES, dateYmd);
}

export function getReflectionEncouragement(dateYmd: string): string {
    return pickMessage(REFLECTION_WISDOM_MESSAGES, dateYmd);
}