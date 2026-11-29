import { dateAfter } from './decision';

function escapeCalendarText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function downloadReviewReminder(reviewDate: string): void {
  const endDate = dateAfter(reviewDate, 1).replace(/-/g, '');
  const startDate = reviewDate.replace(/-/g, '');
  const content = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PathMap//Review Reminder//ZH', 'BEGIN:VEVENT',
    `UID:pathmap-review-${startDate}@local`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;VALUE=DATE:${startDate}`, `DTEND;VALUE=DATE:${endDate}`,
    `SUMMARY:${escapeCalendarText('PathMap 30 天复盘')}`, `DESCRIPTION:${escapeCalendarText('回看微体验证据、精力、成本与退出条件。排除不适合也是有效结论。')}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `PathMap-复盘提醒-${reviewDate}.ics`;
  anchor.click();
  URL.revokeObjectURL(url);
}
