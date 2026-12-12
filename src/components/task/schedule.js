export const scheduleTypeList = [
    { value: 'EveryHour', name: '每小时' },
    { value: 'EveryDay', name: '每天' },
    { value: 'EveryWeek', name: '每周' },
    { value: 'Custom', name: '自定义 Cron（高级）' },
];

const pad = (value) => String(Number(value) || 0).padStart(2, '0');

export function cronForSchedule(original) {
    const minute = Math.min(59, Math.max(0, Number(original.schedule_minute) || 0));
    const hour = Math.min(23, Math.max(0, Number(original.schedule_hour) || 0));
    switch (original.schedule_type) {
        case 'EveryHour':
            return `${minute} * * * *`;
        case 'EveryDay':
            return `${minute} ${hour} * * *`;
        case 'EveryWeek':
            return `${minute} ${hour} * * ${Number(original.schedule_weekday) || 0}`;
        default:
            return (original.cron || '').trim();
    }
}

export function parseSchedule(original = {}) {
    const cron = (original.cron || '').trim();
    const hourly = cron.match(/^(\d{1,2}) \* \* \* \*$/);
    const daily = cron.match(/^(\d{1,2}) (\d{1,2}) \* \* \*$/);
    const weekly = cron.match(/^(\d{1,2}) (\d{1,2}) \* \* ([0-7])$/);
    if (hourly) {
        return { schedule_type: 'EveryHour', schedule_minute: Number(hourly[1]), schedule_hour: 0, schedule_weekday: 0 };
    }
    if (daily) {
        return { schedule_type: 'EveryDay', schedule_minute: Number(daily[1]), schedule_hour: Number(daily[2]), schedule_weekday: 0 };
    }
    if (weekly) {
        return { schedule_type: 'EveryWeek', schedule_minute: Number(weekly[1]), schedule_hour: Number(weekly[2]), schedule_weekday: Number(weekly[3]) };
    }
    if (cron) {
        return { schedule_type: 'Custom', schedule_minute: 0, schedule_hour: 3, schedule_weekday: 0 };
    }
    return {
        schedule_type: original.run_type === 'EveryHour' ? 'EveryHour' : 'EveryDay',
        schedule_minute: 0,
        schedule_hour: 3,
        schedule_weekday: 0,
    };
}

export function scheduleLabel(original = {}) {
    const fields = { ...original, ...parseSchedule(original) };
    const time = `${pad(fields.schedule_hour)}:${pad(fields.schedule_minute)}`;
    switch (fields.schedule_type) {
        case 'EveryHour':
            return `每小时第 ${fields.schedule_minute} 分`;
        case 'EveryDay':
            return `每天 ${time}`;
        case 'EveryWeek':
            return `每周${'日一二三四五六'[fields.schedule_weekday]} ${time}`;
        default:
            return fields.cron ? `Cron ${fields.cron}` : '未设置调度';
    }
}
