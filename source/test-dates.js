const assert=require('node:assert/strict');
const {validDate,dates,after,delta,scanDates}=require('./dates.ts');
function reads(text,expected){assert.deepEqual(scanDates(text).map(item=>item.iso||item.months),expected,text)}
reads('MFG 10/03/2026\nEXP 24/09/2028',['2028-09-24','2026-03-10','2026-10-03']);
assert.ok(scanDates('MFG 10/03/2026')[0].warn);
reads('EXP 01/02/27',['2027-02-01','2027-01-02']);
reads('EXP 2027-02-28',['2027-02-28']);reads('02/28',['2028-02-29']);
reads('Best before MAR 2029',['2029-03-31']);reads('12M',[12]);
reads('7 AUG 2028',['2028-08-07']);reads('MAY 25, 2029',['2029-05-25']);
reads('EXP 31OCT2026',['2026-10-31']);reads('2028-02-30',[]);reads('EXP 29022028',['2028-02-29']);
reads('EXP 04.2027',['2027-04-30']);reads('1234567891011',[]);
// Common OCR misreads inside numbers, and month and year separated by a space.
reads('EXP 2O27-O5-14',['2027-05-14']);reads('BB I2/2027',['2027-12-31']);reads('USE BY 1S.08.2027',['2027-08-15']);
reads('EXP 05 2027',['2027-05-31']);reads('BEST BEFORE END 11 28',['2028-11-30']);
reads('OCT 2027',['2027-10-31']);reads('LOT B12 EXP 2028-01-09',['2028-01-09']);
assert.equal(after('2028-01-31',1),'2028-02-29');
assert.equal(after('2028-02-29',12),'2029-02-28');
assert.equal(after('2027-01-31',1),'2027-02-28');
assert.equal(after('2027-01-31',0),'');
assert.equal(delta('2026-03-09','2026-03-07'),2);
assert.equal(validDate('2027-02-29'),false);
assert.equal(dates({printed:'2026-09-30',opened:'2026-03-01',months:12}).due,'2026-09-30');
assert.equal(dates({printed:'2028-09-30',opened:'2026-03-01',months:12}).due,'2027-03-01');
console.log('Date rules passed.');
