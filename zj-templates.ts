import { Context } from 'hydrooj';
import { homeBoards, problemStats } from './zj-profile';

// Compose private copies of the installed UI's shells. Never overwrite a registry entry.
const slots = {
    'main.html': ['{% block content %}', 'home'],
    'problem_main.html': ['{% include "partials/problem_list.html" %}', 'problems'],
    'contest_main.html': [/<ol class="section__list contest__list">[\s\S]*?<\/ol>/, 'contests'],
    'discussion_main_or_node.html': ['{% include "partials/discussion_list.html" %}', 'forum'],
    'user_detail.html': ['<div class="profile-content">', 'banks'],
} as const;

// Keep the upstream arguments (including filters) and scope the import to this render.
const paged = new Set([
    'contest_main.html', 'training_main.html', 'homework_main.html',
    'ranking.html', 'author_ranking.html', 'problem_statistics.html',
    'problem_solution.html', 'discussion_detail.html',
]);

function usePager(source: string) {
    return source.replace(/({{-?\s*)paginator\.render\s*\(/g,
        '{% import "ddjv1/paginator.html" as ddPager with context %}$1ddPager.render(');
}

export function registerTemplates(ctx: Context) {
    const generated = new Map<string, string>();
    ctx.on('handler/create', (h) => {
        if (h.domain?._id !== 'ddj-v1') return;
        const render = h.renderHTML.bind(h);
        h.renderHTML = async (name, args) => {
            const registry = (ctx as any).template?.registry;
            const fragment = name === 'partials/problem_list.html';
            if (!registry || h.user?.theme?.includes('dark') || (!fragment && !Object.hasOwn(slots, name) && !paged.has(name))
                || registry[name.replace('.html', '.ddjv1.html')]) return render(name, args);
            const target = fragment ? 'ddjv1/problems.html' : name.replace('.html', '.zjHybrid.html');
            if (!fragment && !generated.has(target)) {
                const source = registry[name];
                if (!source || registry[target] || !registry['ddjv1/paginator.html']) return render(name, args);
                let html = source;
                if (Object.hasOwn(slots, name)) {
                    const [anchor, part] = slots[name];
                    const found = typeof anchor === 'string' ? source.includes(anchor) : anchor.test(source);
                    if (!found || !registry[`ddjv1/${part}.html`]) {
                        console.warn('[ui-setting] Native layout retained:', name);
                        return render(name, args);
                    }
                    const insert = part === 'home' || part === 'banks';
                    html = source.replace(anchor, match =>
                        (insert ? match : '') + `{% include "ddjv1/${part}.html" %}`);
                }
                if (paged.has(name)) html = usePager(html);
                if (html === source) return render(name, args);
                registry[target] = html;
                generated.set(target, html);
            }
            if (!registry[target]) return render(name, args);
            try {
                let data = args;
                if (name === 'main.html') {
                    const sections = args.contents.flatMap(c => c.sections);
                    const widget = sections.find(s => s[0] === 'contest');
                    const recent = sections.find(s => s[0] === 'recent_problems');
                    const boards = await homeBoards(h, sections);
                    const moved = new Set([widget, recent, ...boards.map(b => sections.find(s => s[0] === b.key))]);
                    data = {
                        ...args, recentProblems: recent?.[1]?.[0], boards,
                        homeContests: (widget?.[1]?.[0] || []).filter(t => +t.endAt > Date.now())
                            .sort((a, b) => +a.beginAt - +b.beginAt),
                        homeStatuses: widget?.[1]?.[1] || {},
                        contents: args.contents.map(c => ({ ...c, sections: c.sections.filter(s => s[0] !== 'discussion_nodes' && !moved.has(s)) })),
                    };
                } else if (fragment || name === 'problem_main.html') {
                    data = { ...args, ddProblems: await problemStats(h, args) };
                }
                return await render(target, data);
            } catch (error) {
                console.warn('[ui-setting] Native template fallback:', name, error);
                return render(name, args);
            }
        };
    });
    ctx.on('dispose', () => {
        const registry = (ctx as any).template?.registry;
        for (const [key, html] of generated) if (registry?.[key] === html) delete registry[key];
    });
}
