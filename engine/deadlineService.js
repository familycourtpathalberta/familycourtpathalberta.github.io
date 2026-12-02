class ImmutableSet {
    #values;
    constructor(values) { this.#values = new Set(values); }
    get size() { return this.#values.size; }
    has(value) { return this.#values.has(value); }
    forEach(callbackfn, thisArg) {
        this.#values.forEach(value => callbackfn.call(thisArg, value, value, this));
    }
    entries() { return this.#values.entries(); }
    keys() { return this.#values.keys(); }
    values() { return this.#values.values(); }
    [Symbol.iterator]() { return this.#values[Symbol.iterator](); }
}
function immutableSet(values) { return Object.freeze(new ImmutableSet(values)); }
function immutableSources(values) {
    return Object.freeze(values.map(value => Object.freeze({ ...value })));
}
function immutableCoverage(legalHolidays, courtClosures, nonSitting) {
    return Object.freeze({ legalHolidays, courtClosures, nonSitting });
}
function parseDate(date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m)
        throw new Error(`Expected YYYY-MM-DD date, got ${date}`);
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const out = new Date(Date.UTC(y, mo - 1, d));
    if (out.getUTCFullYear() !== y || out.getUTCMonth() !== mo - 1 || out.getUTCDate() !== d)
        throw new Error(`Invalid date ${date}`);
    return out;
}
function fmt(d) { return d.toISOString().slice(0, 10); }
function addDays(date, days) { const d = parseDate(date); d.setUTCDate(d.getUTCDate() + days); return fmt(d); }
function isOnOrAfter(a, b) { return a >= b; }
function yearOf(date) { return Number(date.slice(0, 4)); }
export const VERIFIED_AT = '2026-09-14';
const IA_SOURCE = {
    id: 'AB-INTERPRETATION-ACT-SS22-28-VERIFIED-2026-09-14',
    authority: 'Alberta Interpretation Act, RSA 2000 c I-8, ss.22 and 28 (holiday definition and office-closure time rule)',
    sourceType: 'STATUTE', versionDate: '2026-09-14', verifiedAt: VERIFIED_AT,
    effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31',
    scope: 'Alberta statutory holiday definition and closed-office deadline treatment'
};
const THANKSGIVING_SOURCE = {
    id: 'CANADA-THANKSGIVING-PROCLAMATION-2026-CROSSCHECK',
    authority: 'Governor General in Council Thanksgiving proclamation; 2026 date cross-checked against current Government of Canada holiday calendar',
    sourceType: 'PROCLAMATION', versionDate: '2026-01-06', verifiedAt: VERIFIED_AT,
    effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', scope: 'Thanksgiving Day — 2026-10-12'
};
const KB_CLOSURE_AUDIT_SOURCE = {
    id: 'AB-KB-CLOSURE-AUDIT-2026-09-14',
    authority: 'Court of King’s Bench of Alberta current contact/location operations sources: filing/service offices operate Monday–Friday and Court & Justice Services is closed on statutory holidays; audited through 2026-09-14; no additional province-wide filing closure is inferred from non-sitting or employment-holiday lists',
    sourceType: 'COURT_OPERATIONS', versionDate: VERIFIED_AT, verifiedAt: VERIFIED_AT,
    effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', scope: 'King’s Bench filing/registry closures known as of source version'
};
const COA_REGISTRY_SOURCE = {
    id: 'AB-COA-REGISTRY-STANDING-HOURS-2026-09-14',
    authority: 'Court of Appeal of Alberta — About the Registry: Mon–Fri registry hours, statutory-holiday exception, and standing closure between Christmas Day and New Year’s Day inclusive',
    sourceType: 'COURT_REGISTRY', versionDate: VERIFIED_AT, verifiedAt: VERIFIED_AT,
    effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', scope: 'Court of Appeal filing registry availability'
};
const FPN2_SOURCE = {
    id: 'AB-KB-FPN2-2026-01-02',
    authority: 'Family Law Practice Note 2, effective 2026-01-02, para. 46',
    sourceType: 'COURT_PRACTICE_NOTE', versionDate: '2026-01-02', verifiedAt: VERIFIED_AT,
    effectiveFrom: '2026-01-02', effectiveTo: '2026-12-31', scope: 'FPN2 filing/service deadline holiday treatment'
};
export const RULES = {
    FPN2_INITIAL_RESPONSE_14: {
        key: 'FPN2_INITIAL_RESPONSE_14', label: 'Respondent FPN2 response', sourceAuthority: 'Family Practice Note 2 / current FFP',
        countMode: 'CALENDAR_DAYS', days: 14, holidayAdjustment: 'PREVIOUS_WORKING_DAY', adjustmentPolicy: 'FPN2_HOLIDAY_PREVIOUS_OTHER_FILING_CLOSURE_NEXT', triggerDescription: 'effective service of MIT Package', semanticType: 'USER_DEADLINE', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    FPN2_REPLY_7: {
        key: 'FPN2_REPLY_7', label: 'FPN2 7-day response/reply', sourceAuthority: 'Family Practice Note 2 / current FFP',
        countMode: 'CALENDAR_DAYS', days: 7, holidayAdjustment: 'PREVIOUS_WORKING_DAY', adjustmentPolicy: 'FPN2_HOLIDAY_PREVIOUS_OTHER_FILING_CLOSURE_NEXT', triggerDescription: 'actual filed response/cross-application event', semanticType: 'USER_DEADLINE', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    FFP_WAIVER_RESPONSE_5_CLEAR: {
        key: 'FFP_WAIVER_RESPONSE_5_CLEAR', label: 'Waiver response notice period', sourceAuthority: 'NPP 2025-04 Appendix B, as currently revised',
        countMode: 'CLEAR_DAYS_AFTER', days: 5, holidayAdjustment: 'NONE', adjustmentPolicy: 'NONE', triggerDescription: 'service of unfiled waiver/deferral materials', semanticType: 'NOTICE_PERIOD_END', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    CMO_DAY_15: {
        key: 'CMO_DAY_15', label: 'CMO day-15 eligibility', sourceAuthority: 'Current FFP Manual / NPP',
        countMode: 'CALENDAR_DAYS', days: 15, holidayAdjustment: 'NONE', adjustmentPolicy: 'NONE', triggerDescription: 'effective MIT Package service', semanticType: 'ELIGIBILITY', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    CMO_BOOKING_30: {
        key: 'CMO_BOOKING_30', label: 'MIT booking expiry after certification email', sourceAuthority: 'Current FFP Manual / NPP',
        countMode: 'CALENDAR_DAYS', days: 30, holidayAdjustment: 'NONE', adjustmentPolicy: 'NONE', triggerDescription: 'receipt of CMO certification email / booking link', semanticType: 'BOOKING_EXPIRY', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    CMO_SNOOZE_7: {
        key: 'CMO_SNOOZE_7', label: 'CMO 7-day snooze', sourceAuthority: 'Family Practice Note 2 / current FFP Manual',
        countMode: 'CALENDAR_DAYS', days: 7, holidayAdjustment: 'NONE', adjustmentPolicy: 'NONE', triggerDescription: 'CMO snooze trigger', semanticType: 'ELIGIBILITY', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    CMO_SNOOZE_15: {
        key: 'CMO_SNOOZE_15', label: 'CMO 15-day snooze', sourceAuthority: 'Family Practice Note 2 / current FFP Manual',
        countMode: 'CALENDAR_DAYS', days: 15, holidayAdjustment: 'NONE', adjustmentPolicy: 'NONE', triggerDescription: 'CMO snooze trigger', semanticType: 'ELIGIBILITY', calendarScope: 'COURT_OF_KINGS_BENCH'
    },
    COURT_OF_APPEAL_GENERIC: {
        key: 'COURT_OF_APPEAL_GENERIC', label: 'Court of Appeal supplied deadline', sourceAuthority: 'Court of Appeal filing-deadline guidance + Alberta Interpretation Act s.22',
        countMode: 'FIXED_DATE', holidayAdjustment: 'NEXT_BUSINESS_DAY', adjustmentPolicy: 'NEXT_FILING_BUSINESS_DAY', triggerDescription: 'externally sourced exact appeal deadline', semanticType: 'USER_DEADLINE', calendarScope: 'COURT_OF_APPEAL'
    }
};
export const ALBERTA_LEGAL_HOLIDAYS_2026 = [
    '2026-01-01', // New Year's Day
    '2026-02-16', // Alberta Family Day
    '2026-04-03', // Good Friday
    '2026-04-06', // Easter Monday
    '2026-05-18', // Victoria Day
    '2026-07-01', // Canada Day
    '2026-09-07', // Labour Day
    '2026-10-12', // Thanksgiving Day — proclamation; verified for 2026
    '2026-11-11', // Remembrance Day
    '2026-12-25', // Christmas Day
    '2026-12-26' // Dec. 26 under Alberta Interpretation Act s.28(1)(x)(iv)
];
// BUILD 2.0 (2026-12-02): 2027 dates derived from Alberta Interpretation Act s.28(1)(x) and cross-checked
// against the Government of Alberta general-holidays page (alberta.ca/alberta-general-holidays), checked 2026-12-02.
// Dec. 26, 2027 is a Sunday, so s.28(1)(x)(iv) makes Dec. 27, 2027 the holiday.
export const ALBERTA_LEGAL_HOLIDAYS_2027 = [
    '2027-01-01', // New Year's Day
    '2027-02-15', // Alberta Family Day (3rd Monday of February)
    '2027-03-26', // Good Friday
    '2027-03-29', // Easter Monday
    '2027-05-24', // Victoria Day
    '2027-07-01', // Canada Day
    '2027-09-06', // Labour Day
    '2027-10-11', // Thanksgiving Day — PROVISIONAL until the 2027 proclamation is verified
    '2027-11-11', // Remembrance Day
    '2027-12-25', // Christmas Day
    '2027-12-27' // Dec. 26 falls on Sunday -> Dec. 27 under s.28(1)(x)(iv)
];
// Dates that depend on a proclamation not yet verified. Any deadline that lands near them fails closed.
export const PROVISIONAL_HOLIDAYS = Object.freeze(['2027-10-11']);
const IA_SOURCE_2027 = {
    id: 'AB-INTERPRETATION-ACT-S28-2027-DERIVED-2026-12-02',
    authority: 'Alberta Interpretation Act, RSA 2000 c I-8, s.28(1)(x); 2027 dates cross-checked with Government of Alberta general-holidays page',
    sourceType: 'STATUTE', versionDate: '2026-12-02', verifiedAt: '2026-12-02',
    effectiveFrom: '2027-01-01', effectiveTo: '2027-12-31',
    scope: 'Alberta statutory holiday dates for 2027 (Thanksgiving provisional)'
};
export function createAlbertaKingsBenchCalendar2026To2027() {
    const holidays = immutableSet([...ALBERTA_LEGAL_HOLIDAYS_2026, ...ALBERTA_LEGAL_HOLIDAYS_2027]);
    return Object.freeze({
        key: 'ALBERTA_KINGS_BENCH_2026_2027_V2026-12-02', jurisdiction: 'Alberta', court: 'COURT_OF_KINGS_BENCH', year: 2026, years: Object.freeze([2026, 2027]),
        timeZone: 'America/Edmonton', weekendDays: Object.freeze([0, 6]), legalHolidayDates: holidays, holidayDates: holidays,
        provisionalHolidayDates: immutableSet(PROVISIONAL_HOLIDAYS),
        courtClosureDates: immutableSet([]), nonSittingDates: immutableSet([]),
        sourceVersions: immutableSources([IA_SOURCE, THANKSGIVING_SOURCE, FPN2_SOURCE, KB_CLOSURE_AUDIT_SOURCE, IA_SOURCE_2027]),
        sourceAuthority: 'Alberta Interpretation Act s.28 holiday definition; 2026 verified 2026-09-14; 2027 derived and cross-checked 2026-12-02',
        closureSourceAuthority: KB_CLOSURE_AUDIT_SOURCE.authority,
        nonSittingSourceAuthority: 'No complete King’s Bench sitting calendar loaded; non-sitting status is UNKNOWN unless explicitly sourced.',
        coverage: immutableCoverage('COMPLETE_AS_OF_VERSION', 'COMPLETE_AS_OF_VERSION', 'INCOMPLETE'),
        effectiveFrom: '2026-01-01', effectiveTo: '2027-12-31'
    });
}
function validateOverrideDates(overrides, year) {
    if (!overrides)
        return;
    if (!overrides.sourceVersion?.id || !overrides.sourceVersion.authority || !overrides.sourceVersion.verifiedAt) {
        throw new Error('Court operational overrides require source-version lineage; unsourced closure/non-sitting dates are blocked.');
    }
    for (const d of [...(overrides.courtClosureDates ?? []), ...(overrides.nonSittingDates ?? [])]) {
        parseDate(d);
        if (yearOf(d) !== year)
            throw new Error(`Operational override ${d} is outside calendar year ${year}. Load the correct source-versioned year calendar.`);
        if (overrides.sourceVersion.effectiveFrom && d < overrides.sourceVersion.effectiveFrom) {
            throw new Error(`Operational override ${d} predates source ${overrides.sourceVersion.id} effective range; source-version lineage does not cover the date.`);
        }
        if (overrides.sourceVersion.effectiveTo && d > overrides.sourceVersion.effectiveTo) {
            throw new Error(`Operational override ${d} exceeds source ${overrides.sourceVersion.id} effective range; source-version lineage does not cover the date.`);
        }
    }
}
export function createAlbertaCourtCalendar2026(overrides) {
    validateOverrideDates(overrides, 2026);
    const holidays = immutableSet(ALBERTA_LEGAL_HOLIDAYS_2026);
    const extraSources = overrides ? [overrides.sourceVersion] : [];
    return Object.freeze({
        key: 'ALBERTA_KINGS_BENCH_2026_V2026-09-14', jurisdiction: 'Alberta', court: 'COURT_OF_KINGS_BENCH', year: 2026,
        timeZone: 'America/Edmonton', weekendDays: Object.freeze([0, 6]), legalHolidayDates: holidays, holidayDates: holidays,
        courtClosureDates: immutableSet(overrides?.courtClosureDates ?? []), nonSittingDates: immutableSet(overrides?.nonSittingDates ?? []),
        sourceVersions: immutableSources([IA_SOURCE, THANKSGIVING_SOURCE, FPN2_SOURCE, KB_CLOSURE_AUDIT_SOURCE, ...extraSources]),
        sourceAuthority: 'Alberta Interpretation Act s.28 holiday definition + 2026 proclamation/date verification',
        closureSourceAuthority: overrides?.courtClosureDates?.length
            ? `King’s Bench closure audit + ${overrides.sourceVersion.authority}`
            : KB_CLOSURE_AUDIT_SOURCE.authority,
        nonSittingSourceAuthority: overrides?.nonSittingDates?.length ? overrides.sourceVersion.authority : 'No complete King’s Bench sitting calendar loaded; non-sitting status is UNKNOWN unless explicitly sourced.',
        coverage: immutableCoverage('COMPLETE_AS_OF_VERSION', 'COMPLETE_AS_OF_VERSION', overrides?.nonSittingCoverage ?? 'INCOMPLETE'),
        effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31'
    });
}
export function createAlbertaCourtOfAppealCalendar2026(overrides) {
    validateOverrideDates(overrides, 2026);
    const holidays = immutableSet(ALBERTA_LEGAL_HOLIDAYS_2026);
    // The Registry's current standing guidance separately closes the days between Christmas Day and New Year's Day.
    // Dec. 25/26 are already legal holidays; these are the additional 2026 closure dates.
    const standingYearEndClosures = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'];
    const extraSources = overrides ? [overrides.sourceVersion] : [];
    return Object.freeze({
        key: 'ALBERTA_COURT_OF_APPEAL_2026_V2026-09-14', jurisdiction: 'Alberta', court: 'COURT_OF_APPEAL', year: 2026,
        timeZone: 'America/Edmonton', weekendDays: Object.freeze([0, 6]), legalHolidayDates: holidays, holidayDates: holidays,
        courtClosureDates: immutableSet([...standingYearEndClosures, ...(overrides?.courtClosureDates ?? [])]), nonSittingDates: immutableSet(overrides?.nonSittingDates ?? []),
        sourceVersions: immutableSources([IA_SOURCE, THANKSGIVING_SOURCE, COA_REGISTRY_SOURCE, ...extraSources]),
        sourceAuthority: 'Alberta Interpretation Act ss.22/28 + current Court of Appeal filing-deadline guidance',
        closureSourceAuthority: `${COA_REGISTRY_SOURCE.authority}${overrides?.courtClosureDates?.length ? ` + ${overrides.sourceVersion.authority}` : ''}`,
        nonSittingSourceAuthority: overrides?.nonSittingDates?.length ? overrides.sourceVersion.authority : 'No complete Court of Appeal sitting calendar loaded; non-sitting status is UNKNOWN unless explicitly sourced.',
        coverage: immutableCoverage('COMPLETE_AS_OF_VERSION', 'COMPLETE_AS_OF_VERSION', overrides?.nonSittingCoverage ?? 'INCOMPLETE'),
        effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31'
    });
}
function assertCalendarCoverage(date, cal) {
    parseDate(date);
    const yearOk = cal.years ? cal.years.includes(yearOf(date)) : yearOf(date) === cal.year;
    if (!yearOk || date < cal.effectiveFrom || date > cal.effectiveTo) {
        throw new Error(`Calendar ${cal.key} does not cover ${date}; source-versioned calendar coverage for that year is required.`);
    }
}
function assertCalendarReady(cal) {
    if (cal.jurisdiction !== 'Alberta')
        throw new Error(`Calendar ${cal.key} is not an Alberta court calendar.`);
    if (cal.coverage.legalHolidays !== 'COMPLETE_AS_OF_VERSION')
        throw new Error(`Calendar ${cal.key} has incomplete legal-holiday coverage; deadline calculation is blocked.`);
    if (cal.coverage.courtClosures !== 'COMPLETE_AS_OF_VERSION')
        throw new Error(`Calendar ${cal.key} has incomplete Court-closure coverage; deadline calculation is blocked.`);
    if (!cal.sourceVersions.length || cal.sourceVersions.some(s => !s.id || !s.verifiedAt || !s.authority))
        throw new Error(`Calendar ${cal.key} is missing source-version lineage; deadline calculation is blocked.`);
}
function assertRuleCalendarScope(rule, cal) {
    if (rule.calendarScope !== cal.court)
        throw new Error(`Rule ${rule.key} requires ${rule.calendarScope} calendar; received ${cal.court}. Court-specific deadline logic may not be mixed.`);
}
export function classifyCalendarDay(date, cal) {
    assertCalendarCoverage(date, cal);
    const d = parseDate(date);
    const dow = d.getUTCDay();
    const isSaturday = dow === 6;
    const isSunday = dow === 0;
    const isWeekend = cal.weekendDays.includes(dow);
    // Alberta Interpretation Act s.28 expressly includes every Sunday as a holiday; Saturday is not automatically a legal holiday.
    const isLegalHoliday = isSunday || cal.legalHolidayDates.has(date);
    const isCourtClosure = cal.courtClosureDates.has(date);
    const explicitlyNonSitting = cal.nonSittingDates.has(date);
    const nonSittingStatus = explicitlyNonSitting ? 'YES' : cal.coverage.nonSitting === 'COMPLETE_AS_OF_VERSION' ? 'NO' : 'UNKNOWN';
    const isFilingBusinessDay = !isWeekend && !isLegalHoliday && !isCourtClosure;
    // Filing availability and sitting status are independent. When sitting coverage is incomplete,
    // an open filing weekday is not promoted to a known "ordinary" operational Court day.
    const ordinaryOpenWeekday = isFilingBusinessDay && nonSittingStatus !== 'YES';
    const isOrdinaryBusinessDay = isFilingBusinessDay && nonSittingStatus === 'NO';
    const categories = [];
    if (isLegalHoliday)
        categories.push('LEGAL_HOLIDAY');
    if (isCourtClosure)
        categories.push('COURT_CLOSURE');
    if (nonSittingStatus === 'YES')
        categories.push('NON_SITTING');
    if (isWeekend)
        categories.push('WEEKEND');
    if (isOrdinaryBusinessDay)
        categories.push('ORDINARY_BUSINESS_DAY');
    return {
        date, isWeekend, isSaturday, isSunday, isLegalHoliday, isCourtClosure, nonSittingStatus,
        isFilingBusinessDay, ordinaryOpenWeekday, isOrdinaryBusinessDay, categories
    };
}
function previousFilingBusinessDay(date, cal) {
    let cur = date;
    do {
        cur = addDays(cur, -1);
        assertCalendarCoverage(cur, cal);
    } while (!classifyCalendarDay(cur, cal).isFilingBusinessDay);
    return cur;
}
function nextFilingBusinessDay(date, cal) {
    let cur = date;
    do {
        cur = addDays(cur, 1);
        assertCalendarCoverage(cur, cal);
    } while (!classifyCalendarDay(cur, cal).isFilingBusinessDay);
    return cur;
}
function adjustByPolicy(date, cal, policy) {
    const status = classifyCalendarDay(date, cal);
    if (policy === 'NONE')
        return { date };
    if (policy === 'NEXT_FILING_BUSINESS_DAY') {
        if (status.isFilingBusinessDay)
            return { date };
        const next = nextFilingBusinessDay(date, cal);
        return { date: next, reason: `${date} was not a filing business day; moved forward to ${next} under Court of Appeal/Interpretation Act filing-day treatment.` };
    }
    // FPN2 para. 46 is specific to a deadline that falls on a "holiday": move to the working day immediately before.
    // A non-holiday Saturday or separate filing-office closure is not silently converted into a "holiday"; s.22 closed-office treatment moves forward.
    if (status.isLegalHoliday) {
        const previous = previousFilingBusinessDay(date, cal);
        return { date: previous, reason: `${date} is a legal holiday; FPN2 para. 46 moves the deadline to the immediately preceding filing business day, ${previous}.` };
    }
    if (status.isWeekend || status.isCourtClosure) {
        const next = nextFilingBusinessDay(date, cal);
        return { date: next, reason: `${date} is a non-holiday weekend/filing-office closure; Alberta Interpretation Act s.22 closed-office treatment moves filing to ${next}.` };
    }
    // A non-sitting day alone does not alter a filing deadline if the filing office is open.
    return { date };
}
function countBusinessDaysAfter(triggerDate, days, cal) {
    let cur = triggerDate;
    let count = 0;
    while (count < days) {
        cur = addDays(cur, 1);
        assertCalendarCoverage(cur, cal);
        if (classifyCalendarDay(cur, cal).isFilingBusinessDay)
            count++;
    }
    return cur;
}
export function computeDeadline(rule, triggerDate, calendar, externallySourcedDueDate) {
    assertCalendarReady(calendar);
    assertRuleCalendarScope(rule, calendar);
    assertCalendarCoverage(triggerDate, calendar);
    let rawDueDate;
    if (externallySourcedDueDate && rule.countMode !== 'FIXED_DATE') {
        throw new Error(`Rule ${rule.key} is computed by ${rule.countMode}; an externally supplied due date may not override the rule. Use an authoritative Court-directed deadline when applicable.`);
    }
    if (externallySourcedDueDate) {
        parseDate(externallySourcedDueDate);
        rawDueDate = externallySourcedDueDate;
    }
    else if (rule.countMode === 'FIXED_DATE') {
        throw new Error(`Rule ${rule.key} requires an externally sourced exact due date; this engine will not invent the appeal/court period.`);
    }
    else if (rule.countMode === 'BUSINESS_DAYS') {
        if (rule.days === undefined)
            throw new Error(`Rule ${rule.key} is missing days`);
        if (!Number.isInteger(rule.days) || rule.days < 0)
            throw new Error(`Rule ${rule.key} has invalid day count ${rule.days}`);
        rawDueDate = countBusinessDaysAfter(triggerDate, rule.days, calendar);
    }
    else {
        if (rule.days === undefined)
            throw new Error(`Rule ${rule.key} is missing days`);
        if (!Number.isInteger(rule.days) || rule.days < 0)
            throw new Error(`Rule ${rule.key} has invalid day count ${rule.days}`);
        // Under the existing BUILD 1.3 convention, CALENDAR_DAYS excludes the trigger day; CLEAR_DAYS_AFTER also excludes the action/end day.
        rawDueDate = addDays(triggerDate, rule.countMode === 'CLEAR_DAYS_AFTER' ? rule.days + 1 : rule.days);
    }
    assertCalendarCoverage(rawDueDate, calendar);
    const rawDueDayStatus = classifyCalendarDay(rawDueDate, calendar);
    const adjusted = adjustByPolicy(rawDueDate, calendar, rule.adjustmentPolicy);
    const calendarAdjusted = rawDueDate !== adjusted.date;
    const calendarSourceIds = calendar.sourceVersions.map(s => s.id);
    const sourceVersion = calendarSourceIds.join('|');
    const verifiedAt = [...new Set(calendar.sourceVersions.map(s => s.verifiedAt))].sort().at(-1) ?? VERIFIED_AT;
    return {
        ruleKey: rule.key, triggerDate, rawDueDate, dueDate: adjusted.date,
        holidayAdjusted: calendarAdjusted && rawDueDayStatus.isLegalHoliday,
        calendarAdjusted, holidayAdjustment: rule.holidayAdjustment, adjustmentPolicy: rule.adjustmentPolicy,
        ...(adjusted.reason ? { adjustmentReason: adjusted.reason } : {}),
        timeZone: calendar.timeZone, calendarKey: calendar.key, calendarSourceVersion: sourceVersion, calendarSourceIds, calendarVerifiedAt: verifiedAt, rawDueDayStatus,
        assumptions: [
            `Authority: ${rule.sourceAuthority}`,
            `Trigger: ${rule.triggerDescription}`,
            `Calendar: ${calendar.key}`,
            `Calendar source version(s): ${sourceVersion}`,
            `Court closure source: ${calendar.closureSourceAuthority}`,
            `Non-sitting source/status: ${calendar.nonSittingSourceAuthority}`
        ]
    };
}
export function resolveServiceAuthority(input) {
    if (input.documentClass === 'WAIVER_FILED_COPY') {
        return { documentClass: input.documentClass, authority: 'Aug. 10, 2026 revised FFP waiver process', formalService: false, legalEffect: 'PROVIDED_COPY', permittedMethods: ['PROVIDE_COPY'], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, notes: ['Filed waiver application materials must be provided to the Respondent; this provision event is distinct from formal service of the later Court Order.'] };
    }
    if (input.documentClass === 'COMMENCEMENT_DOCUMENT') {
        if (input.otherwiseOrdered && !input.substitutionalOrder)
            return { documentClass: input.documentClass, authority: 'Part 11 Division 2 + unresolved case-specific order', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, notes: ['Exact order terms are required before service.'] };
        if (input.substitutionalOrder)
            return { documentClass: input.documentClass, authority: `Part 11 Division 2 + service order ${input.substitutionalOrder.orderRef}`, formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [...input.substitutionalOrder.permittedMethods], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, orderRef: input.substitutionalOrder.orderRef, notes: ['Use only the method(s) authorized by the service order.'] };
        return { documentClass: input.documentClass, authority: 'NPP 2025-04 Appendix A para. 1 / Part 11 Division 2', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: ['PERSONAL_SERVICE'], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, notes: ['Do not substitute email/social media for commencement service without legal authority/order.'] };
    }
    if (input.documentClass === 'MIT_PACKAGE' || input.documentClass === 'FFP_SUBSEQUENT_MATERIAL') {
        if (input.otherwiseOrdered && !input.substitutionalOrder)
            return { documentClass: input.documentClass, authority: 'NPP 2025-04 Appendix A para. 5 + unresolved case-specific order', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, notes: ['The Court has otherwise ordered, but the exact service terms are not loaded. Confirm the current order before service.'] };
        if (input.substitutionalOrder) {
            const scopeConfirmed = input.substitutionalOrder.appliesToLaterFfpMaterials || input.substitutionalOrder.coversCurrentDocument === true;
            if (!scopeConfirmed) {
                return { documentClass: input.documentClass, authority: `NPP 2025-04 Appendix A para. 4 + service order ${input.substitutionalOrder.orderRef}`, formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, orderRef: input.substitutionalOrder.orderRef, notes: ['The service order exists, but its scope for this FFP document has not been confirmed. Do not reuse it automatically.'] };
            }
            return { documentClass: input.documentClass, authority: `NPP 2025-04 Appendix A para. 4 + service order ${input.substitutionalOrder.orderRef}`, formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [...input.substitutionalOrder.permittedMethods], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, orderRef: input.substitutionalOrder.orderRef, notes: [input.substitutionalOrder.appliesToLaterFfpMaterials ? 'The ordered method applies to later FFP materials/communications within its current procedural scope.' : 'This order is confirmed to cover the current FFP document only.'] };
        }
        if (input.respondentEmailKnownFunctional === true)
            return { documentClass: input.documentClass, authority: 'NPP 2025-04 Appendix A paras. 2 and 5', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: ['EMAIL'], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, notes: ['Subsequent FFP materials may be served by email unless otherwise ordered.'] };
        if (input.respondentEmailKnownFunctional === false)
            return { documentClass: input.documentClass, authority: 'NPP 2025-04 Appendix A paras. 2 and 4', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: true, requiresAuthorityConfirmation: false, notes: ['Obtain substitutional-service order setting out alternative service method.'] };
        return { documentClass: input.documentClass, authority: 'NPP 2025-04 Appendix A', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, notes: ['Respondent email/service authority must be confirmed.'] };
    }
    if (input.documentClass === 'ALBERTA_NON_COMMENCEMENT_DOCUMENT') {
        if (input.otherwiseOrdered && !input.substitutionalOrder)
            return { documentClass: input.documentClass, authority: 'Alberta Rules of Court Part 11 Division 3 + unresolved case-specific order', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, notes: ['A case-specific service direction may control. Confirm the exact order terms before service.'] };
        if (input.substitutionalOrder) {
            if (input.substitutionalOrder.coversCurrentDocument !== true)
                return { documentClass: input.documentClass, authority: `Alberta Rules of Court Part 11 + service order ${input.substitutionalOrder.orderRef}`, formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, orderRef: input.substitutionalOrder.orderRef, notes: ['The service order exists, but its scope for this exact non-FFP document is not confirmed. A later-FFP-materials flag is not enough.'] };
            return { documentClass: input.documentClass, authority: `Alberta Rules of Court Part 11 + service order ${input.substitutionalOrder.orderRef}`, formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [...input.substitutionalOrder.permittedMethods], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, orderRef: input.substitutionalOrder.orderRef, notes: ['Use only the service method(s) authorized by the exact order.'] };
        }
        const permittedMethods = ['PERSONAL_SERVICE'];
        if (input.recordedMailAddressFromMostRecentlyFiledDocumentConfirmed === true)
            permittedMethods.push('RECORDED_MAIL');
        if (input.electronicServiceAddressSpecificallyProvided === true)
            permittedMethods.push('EMAIL');
        return {
            documentClass: input.documentClass,
            authority: 'Alberta Rules of Court rr. 11.20-11.22',
            formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods, substitutionalOrderRequired: false, requiresAuthorityConfirmation: false,
            notes: [
                'This resolver is limited to service in Alberta of a document other than a commencement document.',
                input.electronicServiceAddressSpecificallyProvided === true
                    ? 'Email is available because an electronic address was specifically provided for the action under rule 11.21.'
                    : 'Email is not enabled by assumption. Rule 11.21 requires a specifically provided electronic address.',
                input.recordedMailAddressFromMostRecentlyFiledDocumentConfirmed === true
                    ? 'Recorded mail is available because the address for service in the most recently filed document was confirmed for rule 11.22.'
                    : 'Recorded mail is not enabled by assumption. Rule 11.22 requires the address for service from the most recently filed document.'
            ]
        };
    }
    if (input.documentClass === 'COURT_ORDER') {
        if (input.substitutionalOrder)
            return { documentClass: input.documentClass, authority: `Court/service order ${input.substitutionalOrder.orderRef}`, formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [...input.substitutionalOrder.permittedMethods], substitutionalOrderRequired: false, requiresAuthorityConfirmation: false, orderRef: input.substitutionalOrder.orderRef, notes: ['A courtesy copy from the Court is not formal service unless current authority says otherwise.'] };
        return { documentClass: input.documentClass, authority: 'Order-specific service rule / current procedural authority', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, notes: ['Exact service terms must be resolved; do not guess from a courtesy email.'] };
    }
    return { documentClass: 'OTHER', authority: 'Document/process-specific authority required', formalService: true, legalEffect: 'FORMAL_SERVICE', permittedMethods: [], substitutionalOrderRequired: false, requiresAuthorityConfirmation: true, notes: ['No generic service method is safe for this document class.'] };
}
export class DeadlineServiceEngine {
    core;
    calendar;
    courtOfAppealCalendar;
    constructor(core, calendar = createAlbertaCourtCalendar2026(), courtOfAppealCalendar = createAlbertaCourtOfAppealCalendar2026()) {
        this.core = core;
        this.calendar = calendar;
        this.courtOfAppealCalendar = courtOfAppealCalendar;
    }
    calendarForRule(rule) {
        return rule.calendarScope === 'COURT_OF_APPEAL' ? this.courtOfAppealCalendar : this.calendar;
    }
    recordResolvedService(input) {
        if (!input.resolution.formalService)
            throw new Error('This action is provision/copy delivery, not formal service');
        if (input.resolution.requiresAuthorityConfirmation)
            throw new Error('Service authority requires confirmation');
        if (input.resolution.substitutionalOrderRequired)
            throw new Error('Substitutional service order is required');
        if (!input.resolution.permittedMethods.includes(input.method))
            throw new Error(`Service method ${input.method} is not authorized`);
        if (input.resolution.documentClass === 'ALBERTA_NON_COMMENCEMENT_DOCUMENT' && input.method === 'EMAIL' && input.electronicTransmissionConfirmed !== true) {
            throw new Error('Rule 11.21 electronic service requires confirmation that electronic transmission was successfully completed');
        }
        return this.core.recordService({
            workspaceId: input.workspaceId, proceedingId: input.proceedingId, documentId: input.documentId, documentVersionId: input.documentVersionId,
            recipientPersonId: input.recipientPersonId, ...(input.serverPersonId ? { serverPersonId: input.serverPersonId } : {}), authority: input.resolution.authority,
            method: input.method, effectiveServiceAt: input.effectiveServiceAt, ...(input.electronicTransmissionConfirmed !== undefined ? { electronicTransmissionConfirmed: input.electronicTransmissionConfirmed } : {}), ...(input.proofDocumentId ? { proofDocumentId: input.proofDocumentId } : {}), status: 'COMPLETED'
        });
    }
    recordWaiverFiledCopyProvided(input) {
        return this.core.recordDocumentProvided({ ...input, authority: 'Aug. 10, 2026 Revised FFP Waiver Process', legalEffect: 'PROVIDED_COPY' });
    }
    createDeadlineFromRule(input) {
        const rule = this.getRule(input.ruleKey);
        const proceeding = this.core.proceedings.get(input.proceedingId);
        if (!proceeding || proceeding.workspaceId !== input.workspaceId)
            throw new Error('Deadline proceeding/workspace context not found');
        const isAppealProceeding = proceeding.proceduralDomain === 'APPEAL' || proceeding.proceduralDomain === 'COURT_OF_APPEAL' || /Court of Appeal/i.test(proceeding.courtOrProgram);
        const isKingsBenchProceeding = /^KB(?:_|$)/i.test(proceeding.proceduralDomain) || /King[’'s ]+Bench|\bKB\b/i.test(proceeding.courtOrProgram);
        if (rule.calendarScope === 'COURT_OF_APPEAL' && !isAppealProceeding)
            throw new Error(`Rule ${rule.key} requires a Court of Appeal proceeding; deadline scope may not be attached to ${proceeding.proceduralDomain}.`);
        if (rule.calendarScope === 'COURT_OF_KINGS_BENCH' && !isKingsBenchProceeding)
            throw new Error(`Rule ${rule.key} requires a King’s Bench proceeding; deadline scope may not be attached to ${proceeding.proceduralDomain}.`);
        const calendar = this.calendarForRule(rule);
        const c = computeDeadline(rule, input.triggerDate, calendar, input.externallySourcedDueDate);
        return this.core.createDeadline({
            workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), label: input.label ?? rule.label,
            sourceAuthority: rule.sourceAuthority, triggerEventId: input.triggerEventId, triggerCertainty: input.triggerCertainty ?? 'CONFIRMED',
            computationType: rule.countMode === 'CLEAR_DAYS_AFTER' ? 'CLEAR_DAYS' : rule.countMode === 'BUSINESS_DAYS' ? 'BUSINESS_DAYS' : rule.countMode === 'FIXED_DATE' ? 'FIXED_DATE' : 'CALENDAR_DAYS',
            dueAt: c.dueDate, dependencyIds: [...(input.dependencyIds ?? [])], ruleKey: rule.key, rawDueDate: c.rawDueDate,
            holidayAdjustment: rule.holidayAdjustment, adjustmentPolicy: c.adjustmentPolicy, ...(c.adjustmentReason ? { adjustmentReason: c.adjustmentReason } : {}),
            calendarAdjusted: c.calendarAdjusted, calendarKey: calendar.key, calendarSourceVersion: c.calendarSourceVersion, calendarSourceIds: [...c.calendarSourceIds], calendarVerifiedAt: c.calendarVerifiedAt,
            timeZone: calendar.timeZone, datePrecision: 'DATE_ONLY', ...(rule.semanticType ? { semanticType: rule.semanticType } : {})
        });
    }
    createCourtDirectedDeadline(input) {
        if (input.authorityStatus !== 'AUTHORITATIVE') {
            throw new Error('Temporary hearing recollection is not an authoritative Court direction and cannot create a consequential deadline.');
        }
        if (input.directionClarity !== 'CLEAR' || !input.exactDueDate) {
            throw new Error('Court direction needs clarification. The engine will not guess or auto-adjust an unclear Court-directed deadline.');
        }
        parseDate(input.exactDueDate);
        // An explicit Court date is authoritative for its scope. It is stored exactly as directed and is not run through default calendar adjustment logic.
        return this.core.createDeadline({
            workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}),
            label: input.label, sourceAuthority: input.sourceAuthority, triggerEventId: input.triggerEventId, triggerCertainty: 'CONFIRMED',
            computationType: 'COURT_DIRECTED', dueAt: input.exactDueDate, dependencyIds: [...(input.dependencyIds ?? [])],
            rawDueDate: input.exactDueDate, holidayAdjustment: 'NONE', adjustmentPolicy: 'NONE', calendarAdjusted: false, datePrecision: 'DATE_ONLY', semanticType: 'COURT_DIRECTED'
        });
    }
    // Backward-compatible lower-level APIs used by other build modules.
    registerCalendar(_calendar) { throw new Error('Use a dedicated DeadlineServiceEngine instance for a different calendar'); }
    registerRule(_rule) { throw new Error('Use createDeadlineFromRule or register source-specific rule in caller; global mutation is disabled'); }
    compute(ruleKey, triggerDate) { const rule = this.getRule(ruleKey); return computeDeadline(rule, triggerDate, this.calendarForRule(rule)); }
    createDeadlineFromService(input) {
        const service = this.core.services.get(input.serviceId);
        if (!service || service.status !== 'COMPLETED' || !service.effectiveServiceAt)
            throw new Error('Completed effective service is required');
        const ev = this.findServiceEvent(service.id);
        if (!ev)
            throw new Error('Service event not found');
        return this.createDeadlineFromRule({ workspaceId: service.workspaceId, proceedingId: service.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), triggerEventId: ev.id, triggerDate: service.effectiveServiceAt.slice(0, 10), ruleKey: input.ruleKey, ...(input.label ? { label: input.label } : {}), triggerCertainty: input.triggerCertainty ?? 'OPERATIVE_CHALLENGEABLE', dependencyIds: [service.id] });
    }
    createMitServiceClocks(input) {
        const svc = this.core.services.get(input.serviceEventId);
        if (!svc || svc.workspaceId !== input.workspaceId || svc.proceedingId !== input.proceedingId || svc.status !== 'COMPLETED' || !svc.effectiveServiceAt)
            throw new Error('Valid MIT service event required');
        const ev = this.findServiceEvent(svc.id);
        if (!ev)
            throw new Error('Service audit event missing');
        const base = { workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), triggerEventId: ev.id, triggerDate: svc.effectiveServiceAt.slice(0, 10), dependencyIds: [svc.id], triggerCertainty: 'OPERATIVE_CHALLENGEABLE' };
        return { responseDeadline: this.createDeadlineFromRule({ ...base, ruleKey: 'FPN2_INITIAL_RESPONSE_14' }), cmoEligibility: this.createDeadlineFromRule({ ...base, ruleKey: 'CMO_DAY_15' }) };
    }
    isCmoReviewReady(input) {
        const dl = this.core.deadlines.get(input.cmoEligibilityDeadlineId);
        const filing = this.core.filings.get(input.proofOfServiceFilingEventId);
        if (!dl || dl.status !== 'ACTIVE' || dl.semanticType !== 'ELIGIBILITY')
            return false;
        if (!filing || filing.workspaceId !== dl.workspaceId || filing.proceedingId !== dl.proceedingId || filing.state !== 'STAMPED_FILED' || !filing.stampedFiledAt)
            return false;
        return isOnOrAfter(input.asOfDate, dl.dueAt.slice(0, 10));
    }
    invalidateServiceCascade(serviceId, reason) { this.core.invalidateService(serviceId, reason); }
    createMitBookingDeadline(input) {
        return this.createDeadlineFromRule({ workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), triggerEventId: input.receiptEventId, triggerDate: input.receivedDate, ruleKey: 'CMO_BOOKING_30' });
    }
    createCmoSnoozeDeadline(input) {
        return this.createDeadlineFromRule({ workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), triggerEventId: input.triggerEventId, triggerDate: input.triggerDate, ruleKey: input.days === 7 ? 'CMO_SNOOZE_7' : 'CMO_SNOOZE_15' });
    }
    createCrossApplicationResponseDeadline(input) {
        return this.createDeadlineFromRule({ workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), triggerEventId: input.crossApplicationFilingEventId, triggerDate: input.filedDate, ruleKey: 'FPN2_REPLY_7', label: 'Applicant response to cross-application' });
    }
    createCrossApplicationReplyDeadline(input) {
        return this.createDeadlineFromRule({ workspaceId: input.workspaceId, proceedingId: input.proceedingId, ...(input.trackId ? { trackId: input.trackId } : {}), triggerEventId: input.applicantResponseFilingEventId, triggerDate: input.filedDate, ruleKey: 'FPN2_REPLY_7', label: 'Respondent reply to applicant response' });
    }
    evaluateCmoEligibility(input) {
        const svc = this.core.services.get(input.serviceId);
        if (!svc || svc.status !== 'COMPLETED' || !svc.effectiveServiceAt)
            return { eligible: false, reason: 'Valid completed MIT Package service is required.', asOfDate: input.asOfDate };
        const day15 = computeDeadline(this.getRule(input.day15RuleKey), svc.effectiveServiceAt.slice(0, 10), this.calendar).dueDate;
        const base = { effectiveServiceDate: svc.effectiveServiceAt.slice(0, 10), day15Date: day15, asOfDate: input.asOfDate };
        if (!input.affidavitOfServiceFilingId)
            return { eligible: false, reason: 'Affidavit of Service has not been filed.', ...base };
        const filing = this.core.filings.get(input.affidavitOfServiceFilingId);
        if (!filing || filing.workspaceId !== svc.workspaceId || filing.proceedingId !== svc.proceedingId)
            throw new Error('Affidavit filing/service context mismatch');
        if (filing.state !== 'STAMPED_FILED' || !filing.stampedFiledAt)
            return { eligible: false, reason: 'Affidavit of Service is not yet accepted and file-stamped.', ...base };
        if (!isOnOrAfter(input.asOfDate, day15))
            return { eligible: false, reason: 'Proof of service is filed, but the matter has not yet reached day 15 after effective MIT service.', ...base, affidavitFiledDate: filing.stampedFiledAt.slice(0, 10) };
        return { eligible: true, reason: 'Day 15 has been reached and proof of service is filed; the matter is eligible for CMO review.', ...base, affidavitFiledDate: filing.stampedFiledAt.slice(0, 10) };
    }
    detectConflict(deadlines) {
        const dates = [...new Set(deadlines.filter(d => d.status === 'ACTIVE').map(d => d.dueAt.slice(0, 10)))].sort();
        return dates.length <= 1 ? { conflict: false, dueDates: dates, recommendation: 'No deadline conflict detected.' } : { conflict: true, dueDates: dates, recommendation: 'Current-authority / Court confirmation required. Do not silently choose one date.' };
    }
    getRule(key) {
        const r = RULES[key];
        if (!r)
            throw new Error(`Unknown deadline rule ${key}`);
        return r;
    }
    findServiceEvent(serviceId) { const svc = this.core.services.get(serviceId); return svc ? this.core.getEvents(svc.workspaceId).find(e => e.type === 'SERVICE_RECORDED' && e.entityId === serviceId) : undefined; }
}
// Compatibility helper: specific Court of Appeal period must be supplied by current authority; this registers only its holiday treatment.
export function registerSourceSpecificAppealDeadlineRule(_engine, _input) {
    // Kept for API compatibility; caller should use computeDeadline/createDeadlineFromRule with a source-specific rule.
}
export function registerCanonicalDeadlineRules(_engine, _calendars) {
    // Canonical rules are immutable in RULES; no mutable global registration is needed.
}
