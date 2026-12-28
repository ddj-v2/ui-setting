import { Context, DomainModel, DocumentModel, STATUS, UserModel, PERM, ProblemModel, RecordModel, SettingModel, STATUS_SHORT_TEXTS } from 'hydrooj';

const domain = 'ddj_v1';
const legacy = [
    ['zjBasic', '基礎題庫'], ['zjContest', '競賽題庫'], ['zjIoi', 'IOI/APCS'],
    ['zjUva', 'UVa 題庫'], ['zjOther', '原創/不分類題庫'],
];
const codes = ['AC', 'WA', 'TLE', 'MLE', 'OLE', 'RE', 'CE', 'FE', 'HK', 'SE'];

export function readBanks(settings) {
    if (settings.zjBanks) {
        try {
            const rows = JSON.parse(settings.zjBanks);
            if (Array.isArray(rows) && rows.every(r => typeof r?.name === 'string' && r.name.trim()
                && typeof r.prefixes === 'string')) return rows;
        } catch { /* Keep old settings readable on malformed input. */ }
    }
    return legacy.map(([key, name]) => ({ name, prefixes: settings[key] || '', fallback: key === 'zjOther' }));
}

export function summarize(settings, problems, accepted, records) {
    const rows = readBanks(settings);
    const groups = rows.map(({ name }) => ({ name, solved: 0, items: [] as [string, number][] }));
    const rules = rows.flatMap(({ prefixes }, index) => prefixes
        .split(/[\s,，、]+/).filter(Boolean).map(prefix => ({ prefix, index })))
        .sort((a, b) => b.prefix.length - a.prefix.length);
    let fallback = rows.findIndex(r => r.fallback);
    const states = new Map<number, number>(problems.map(p => [p.docId, 0]));
    const counts = Object.fromEntries(codes.map(code => [code, 0]));
    for (const p of accepted) if (states.has(p.docId)) states.set(p.docId, 2);
    for (const { _id: { pid, status }, n } of records) {
        const code = STATUS_SHORT_TEXTS[status];
        if (!states.has(pid) || !codes.includes(code)) continue;
        counts[code] += n;
        states.set(pid, Math.max(states.get(pid)!, code === 'AC' ? 2 : 1));
    }
    for (const { docId, pid } of problems) {
        const id = String(pid || docId);
        let bank = rules.find(rule => id.startsWith(rule.prefix))?.index;
        if (bank === undefined) {
            if (fallback < 0) fallback = groups.push({ name: '未分類', solved: 0, items: [] }) - 1;
            bank = fallback;
        }
        const state = states.get(docId)!;
        groups[bank].items.push([id, state]);
        if (state === 2) groups[bank].solved++;
    }
    return { groups, counts };
}

export function registerProfile(ctx: Context) {
    ctx.on('handler/after/RecordList#get', (h) => {
        if (h.args.domainId !== domain || !h.response.body?.page) return;
        h.UiContext.ddRecordOffset = (h.response.body.page - 1) * h.ctx.setting.get('pagination.record');
    });
    ctx.on('handler/after/DomainRank#get', async (h) => {
        const users = h.response.body?.udocs;
        if (h.args.domainId !== domain || !users?.length || !h.user.hasPerm(PERM.PERM_VIEW_RECORD)
            || !h.user.hasPerm(PERM.PERM_VIEW_PROBLEM)) return;
        try {
            // Public problems only. Do not count contest or pretest submissions.
            const visible = await ProblemModel.getMulti(domain, { hidden: false }).project({ docId: 1 }).toArray();
            const totals = await RecordModel.coll.aggregate([
                { $match: { domainId: domain, uid: { $in: users.map(u => u._id) },
                    contest: null, pid: { $in: visible.map(p => p.docId) } } },
                { $group: { _id: { uid: '$uid', status: '$status' }, n: { $sum: 1 } } },
            ], { maxTimeMS: 3000 }).toArray();
            const byUser = new Map<number, Record<string, number>>(users.map(u => [u._id, {} as Record<string,number>]));
            for (const { _id, n } of totals) {
                const code = STATUS_SHORT_TEXTS[_id.status];
                if (code) byUser.get(_id.uid)![code] = n;
            }
            h.UiContext.ddRanks = users.map(u => ({ name: u.uname, counts: byUser.get(u._id) }));
        } catch (error) {
            console.warn('[ui-setting] Using native ranking', error);
        }
    });
    const field = SettingModel.Setting('ZeroJudge 題庫分類', 'zjBanks', '', 'textarea', '分類列表',
        '前綴以逗號或空白分隔，區分大小寫。最長前綴優先，同長取第一列。未指定預設類別時，剩餘題目自動列入未分類。');
    ctx.effect(() => SettingModel.DomainSetting(field));
    ctx.on('handler/after/DomainEdit#get', (h) => {
        const body = h.response.body;
        if (!body?.settings) return;
        if (h.args.domainId !== domain) {
            body.settings = body.settings.filter(s => s.key !== field.key);
        } else {
            const current = body.current || h.domain;
            body.current = { ...current, zjBanks: current.zjBanks || JSON.stringify(readBanks(current)) };
        }
    });
    ctx.on('handler/after/ContestList#get', async (h) => {
        const docs = h.response.body?.tdocs;
        if (h.args.domainId !== domain || !docs?.length) return;
        const owners = await UserModel.getList(domain, docs.map(d => d.owner));
        const now = Date.now();
        const groups = [[], [], []] as any[][];
        for (const d of docs) groups[now >= +d.endAt ? 2 : now < +d.beginAt ? 1 : 0].push({
            title: d.title, href: h.url('contest_detail', { tid: d.docId }),
            name: owners[d.owner]?.uname || String(d.owner),
            user: h.url('user_detail', { uid: d.owner }),
            start: d.beginAt, mins: Math.floor((+d.endAt - +d.beginAt) / 60000),
        });
        h.response.body.ddContests = groups;
    });
    ctx.on('handler/after/UserDetail#get', async (h) => {
        const uid = h.response.body?.udoc?._id;
        if (h.args.domainId !== domain || !uid || !h.user.hasPerm(PERM.PERM_VIEW_PROBLEM)
            || (uid !== h.user._id && !h.user.hasPerm(PERM.PERM_VIEW_RECORD))) return;
        try {
            const viewer = h.user._id;
            const query = h.user.hasPerm(PERM.PERM_VIEW_PROBLEM_HIDDEN) ? {}
                : { $or: [{ hidden: false }, { owner: viewer }, { maintainer: viewer }] };
            // Never expose contest, pretest or generation verdicts. Intersect with visible IDs below.
            const [problems, records] = await Promise.all([
                ProblemModel.getMulti(domain, query).project({ docId: 1, pid: 1, _id: 0 }).toArray(),
                RecordModel.coll.aggregate([
                    { $match: { domainId: domain, uid, contest: null } },
                    { $group: { _id: { pid: '$pid', status: '$status' }, n: { $sum: 1 } } },
                ], { maxTimeMS: 5000 }).toArray(),
            ]);
            const summary = summarize(h.domain, problems, h.response.body.pdocs || [], records);
            h.response.body.zjProfile = {
                ...summary, total: problems.length, solved: summary.groups.reduce((n, g) => n + g.solved, 0),
            };
        } catch (err) {
            console.warn('[ui-setting] Using native user statistics', err);
        }
    });
}

export async function problemStats(h, body) {
    const docs = body.pdocs;
    if (!docs?.length) return {};
    const first = (Number(body.page || h.args.page || 1) - 1) * h.ctx.setting.get('pagination.problem');
    const counts = new Map<number, { passed: number, attempted: number }>();
    try {
        // document.status has a unique index on domain, type, document and uid.
        // Stars without a judged submission have no numeric status.
        const totals = await DocumentModel.collStatus.aggregate([
            { $match: { domainId: domain, docType: DocumentModel.TYPE_PROBLEM,
                docId: { $in: docs.map(d => d.docId) }, uid: { $gt: 0 }, status: { $type: 'number' } } },
            { $group: { _id: '$docId', attempted: { $sum: 1 },
                passed: { $sum: { $cond: [{ $eq: ['$status', STATUS.STATUS_ACCEPTED] }, 1, 0] } } } },
        ], { maxTimeMS: 3000 }).toArray();
        for (const d of docs) counts.set(d.docId, { passed: 0, attempted: 0 });
        for (const t of totals) counts.set(t._id, { passed: t.passed, attempted: t.attempted });
    } catch (error) {
        console.warn('[ui-setting] Problem statistics unavailable', error);
    }
    return Object.fromEntries(docs.map((d, i) => [
        d.docId, { serial: first + i + 1, created: d._id?.getTimestamp?.(), ...counts.get(d.docId) },
    ]));
}

// Keep the homepage inexpensive and never expose a full user document to the client.
export async function homeBoards(h, sections) {
    if (!h.user.hasPerm(PERM.PERM_VIEW_RANKING)) return [];
    const boards = [];
    if (sections.some(s => s[0] === 'ranking')) {
        const rows = await DomainModel.getMultiUserInDomain(domain, { uid: { $gt: 1 }, nAccept: { $gt: 0 } })
            .sort({ nAccept: -1, uid: 1 }).limit(10).project({ uid: 1, nAccept: 1 }).maxTimeMS(2500).toArray();
        boards.push({ key: 'ranking', title: 'Top Coder', label: '通過題數', href: h.url('ranking'),
            rows: rows.map(r => ({ uid: r.uid, count: r.nAccept })) });
    }
    if (global.addons['@ddj-v2/author-scoreboard']) {
        // Match author-scoreboard's public ranking visibility, including hidden-problem permission.
        const visibility = h.user.hasPerm(PERM.PERM_VIEW_PROBLEM_HIDDEN) ? {} : { hidden: false };
        const rows = await DocumentModel.coll.aggregate([
            { $match: { domainId: domain, docType: DocumentModel.TYPE_PROBLEM, owner: { $gt: 1 }, ...visibility } },
            { $group: { _id: '$owner', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } }, { $limit: 10 },
        ], { maxTimeMS: 2500 }).toArray();
        boards.push({ key: 'author_ranking', title: 'Top Author', label: '出題數', href: h.url('author_ranking'),
            rows: rows.map(r => ({ uid: r._id, count: r.count })) });
    }
    const ids = [...new Set(boards.flatMap(b => b.rows.map(r => r.uid)))];
    const users = ids.length ? await UserModel.getList(domain, ids) : {};
    return boards.map(board => ({ ...board, rows: board.rows.map(row => ({
        ...row, name: users[row.uid]?.uname || String(row.uid),
    })) }));
}
