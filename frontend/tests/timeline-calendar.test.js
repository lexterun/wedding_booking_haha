import test from 'node:test';
import assert from 'node:assert/strict';
import { getCalendarWeekDates, getCalendarWeekStart, localDateKey, shiftCalendarWeek } from '../src/lib/timelineCalendar.js';

test('calendar week starts Monday and includes the wedding date',()=>{
  const start=getCalendarWeekStart('2027-02-28');
  const dates=getCalendarWeekDates(start);
  assert.deepEqual(dates.map(localDateKey),[
    '2027-02-22','2027-02-23','2027-02-24','2027-02-25','2027-02-26','2027-02-27','2027-02-28',
  ]);
});

test('calendar navigation shifts exactly one week across a month boundary',()=>{
  const start=getCalendarWeekStart('2027-03-01');
  assert.equal(localDateKey(shiftCalendarWeek(start,1)),'2027-03-08');
  assert.equal(localDateKey(shiftCalendarWeek(start,-1)),'2027-02-22');
});

test('calendar date keys use the viewer local date for scheduled event timestamps',()=>{
  const eventTime=new Date(2027,1,25,16,30).toISOString();
  assert.equal(localDateKey(eventTime),'2027-02-25');
});
