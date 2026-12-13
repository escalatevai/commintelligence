// The phone's way around: a bar of four daily destinations at the bottom of the screen, a row of section chips under the header, and a
// More button that opens the full menu as a sheet. Everything here only forwards to what already exists, so there is one place that knows
// what each screen is.

export const TABS: { view: string; label: string; icon: string }[] = [
    { view: 'attention-view', label: 'Today', icon: 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
    { view: 'signal-feed-view', label: 'Monitor', icon: 'M4 6h16M4 12h16M4 18h10' },
    { view: 'veritas-claim-view', label: 'Verify', icon: 'M9 12l2 2 4-4M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' },
    { view: 'dashboard-assistant-view', label: 'V.Ai', icon: 'M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z' },
];

/**
 * Screens kept for the desktop. The phone is for checking and reacting: the briefing, coverage, the feed, claim checks, 3R and reputation alerts and
 * V.Ai. Building (campaigns, composer, pitches, newsroom), analysis that needs room (map, sectors, images, audio, clippings), planning and team admin
 * are left out of the phone's menu. They still open from a link or Search, so nothing breaks; they are just not offered.
 */
export const DESKTOP_ONLY = [
    'client-portfolio-view', 'nusapulse-map-view', 'nusapulse-insights-view',
    'veritas-cases-view', 'aegis-scenario-view', 'amplify-campaign-view', 'amplify-composer-view', 'engage-newsroom-view', 'outreach-pitches-view',
    'outreach-contacts-view', 'measure-objectives-view', 'measure-indicators-view', 'workspace-workflow-view', 'marketing-view', 'team-members-view', 'workspace-feeds-view',
];

/** Tags the menu entries for those screens; the stylesheet hides them on a phone. */
export function markDesktopOnly(root: Document = document): number {
    let n = 0;
    root.querySelectorAll<HTMLElement>('.sub-nav-item[data-view]').forEach((a) => { if (DESKTOP_ONLY.includes(a.dataset.view || '')) { a.setAttribute('data-desk', ''); n++; } });
    return n;
}

/** Which tab, if any, a visible view belongs to. */
export function tabFor(viewId: string | null): string | null {
    return TABS.some((t) => t.view === viewId) ? viewId : null;
}

export type PhoneScreen = { view: string; label: string };

/** The screens in the same menu group as `viewId`, in menu order. Empty when that screen is not in the menu. */
export function sectionsFor(root: Document, viewId: string | null): PhoneScreen[] {
    if (!viewId) return [];
    const link = root.querySelector<HTMLElement>(`.sub-nav-item[data-view="${viewId}"]`);
    const list = link?.closest('.sub-nav-list');
    if (!list) return [];
    return [...list.querySelectorAll<HTMLElement>('.sub-nav-item[data-view]')]
        .filter((a) => !a.hasAttribute('data-desk'))
        .map((a) => ({ view: a.dataset.view || '', label: (a.textContent || '').trim() }))
        .filter((s) => s.view && s.label);
}

/** Every menu group and its phone screens, read from the menu that is already on the page. */
export function menuGroups(root: Document): { label: string; screens: PhoneScreen[] }[] {
    const groups: { label: string; screens: PhoneScreen[] }[] = [];
    root.querySelectorAll<HTMLElement>('.sidebar__nav .nav-pillar').forEach((pillar) => {
        const label = (pillar.querySelector('.nav-item__text')?.textContent || '').trim();
        const screens = [...pillar.querySelectorAll<HTMLElement>('.sub-nav-item[data-view]')]
            .filter((a) => !a.hasAttribute('data-desk'))
            .map((a) => ({ view: a.dataset.view || '', label: (a.textContent || '').trim() }))
            .filter((s) => s.view && s.label);
        if (screens.length) groups.push({ label, screens });
    });
    return groups;
}

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

/** The visible screen's id, or null. */
function shownView(root: Document): string | null {
    const visible = [...root.querySelectorAll<HTMLElement>('#main-content .view')].find((v) => !v.classList.contains('view-hidden'));
    return visible?.id || null;
}

/**
 * The More sheet: the same menu groups the sidebar shows, as a bottom sheet suited to a thumb.
 * Its last row opens the sidebar drawer, which still holds the account, the feedback button and the note about laptop-only screens.
 */
function buildSheet(root: Document, go: (view: string) => void) {
    const dlg = root.createElement('dialog');
    dlg.id = 'phone-more';
    dlg.className = 'phone-sheet';
    dlg.setAttribute('aria-labelledby', 'phone-more-title');
    dlg.innerHTML = `<div class="phone-sheet__head"><h2 id="phone-more-title">All screens</h2><button type="button" class="phone-sheet__close" data-sheet-close aria-label="Close">&times;</button></div><div class="phone-sheet__body" id="phone-more-body"></div><p class="phone-sheet__foot"><button type="button" class="btn btn-outline btn-sm" data-sheet-settings>Account and settings</button></p>`;
    root.body.appendChild(dlg);
    const body = dlg.querySelector<HTMLElement>('#phone-more-body')!;

    const paint = () => {
        body.replaceChildren();
        const current = shownView(root);
        for (const group of menuGroups(root)) {
            const head = root.createElement('p');
            head.className = 'phone-sheet__group';
            head.textContent = group.label;
            body.appendChild(head);
            const list = root.createElement('ul');
            list.className = 'phone-sheet__list';
            for (const screen of group.screens) {
                const li = root.createElement('li');
                const b = root.createElement('button');
                b.type = 'button';
                b.className = 'phone-sheet__link';
                b.textContent = screen.label;
                if (screen.view === current) { b.classList.add('is-current'); b.setAttribute('aria-current', 'page'); }
                b.addEventListener('click', () => { dlg.close(); go(screen.view); });
                li.appendChild(b);
                list.appendChild(li);
            }
            body.appendChild(list);
        }
    };

    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // a tap on the dimmed page closes it
    dlg.querySelector('[data-sheet-close]')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('[data-sheet-settings]')?.addEventListener('click', () => { dlg.close(); root.getElementById('nav-toggle')?.click(); });
    return { el: dlg, open: () => { paint(); dlg.showModal(); } };
}

export function initBottomTabs(go: (view: string) => void, root: Document = document): boolean {
    const main = root.getElementById('main-content');
    const header = root.querySelector('.main-wrapper > .header');
    if (!main || !header || root.getElementById('bottom-tabs')) return false;

    markDesktopOnly(root);
    const navEl = root.querySelector('.sidebar__nav');
    if (navEl && !root.getElementById('desk-note')) { const p = root.createElement('p'); p.id = 'desk-note'; p.className = 'desk-note'; p.textContent = 'Full features are on the desktop: campaigns, composer, newsroom, pitches, the map, sector analysis, reports and team settings.'; navEl.appendChild(p); }

    const nav = root.createElement('nav');
    nav.id = 'bottom-tabs'; nav.className = 'bottom-tabs'; nav.setAttribute('aria-label', 'Main');
    const buttons = TABS.map((t) => {
        const b = root.createElement('button');
        b.type = 'button'; b.dataset.tabView = t.view; b.className = 'bottom-tabs__tab';
        b.innerHTML = svg(t.icon) + `<span>${t.label}</span>`;
        b.addEventListener('click', () => go(t.view));
        nav.appendChild(b);
        return b;
    });
    const sheet = buildSheet(root, go);
    const more = root.createElement('button');
    more.type = 'button'; more.className = 'bottom-tabs__tab'; more.setAttribute('aria-haspopup', 'dialog');
    more.innerHTML = svg('M5 12h.01M12 12h.01M19 12h.01') + '<span>More</span>';
    more.addEventListener('click', () => sheet.open());
    nav.appendChild(more);
    root.getElementById('app-container')?.appendChild(nav);

    // The chips under the header: the other screens in the same part of the menu as the one on view.
    const chips = root.createElement('div');
    chips.id = 'phone-chips'; chips.className = 'mobile-strip phone-chips'; chips.hidden = true;
    chips.setAttribute('role', 'toolbar'); chips.setAttribute('aria-label', 'Screens in this section');
    header.after(chips);
    // The header is one or two lines tall on a phone, so the chips sit under its real height, not a guessed one.
    const setChipsTop = () => { chips.style.top = header.getBoundingClientRect().height + 'px'; };
    window.addEventListener('resize', setChipsTop);
    let painted = '';
    const paintChips = (viewId: string | null) => {
        const sections = sectionsFor(root, viewId);
        const key = viewId + '|' + sections.map((s) => s.view).join(',');
        if (key !== painted) {
            painted = key;
            chips.replaceChildren(...sections.map((s) => {
                const b = root.createElement('button');
                b.type = 'button'; b.className = 'mobile-strip__pill phone-chips__chip'; b.textContent = s.label;
                b.dataset.chipView = s.view;
                b.addEventListener('click', () => go(s.view));
                return b;
            }));
        }
        chips.hidden = sections.length < 2;
        chips.querySelectorAll<HTMLElement>('[data-chip-view]').forEach((b) => {
            const on = b.dataset.chipView === viewId;
            b.classList.toggle('is-current', on);
            if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
        });
    };

    // A laptop-first screen still opens on a phone from a link or Search. Say why it feels cramped, at the top of that screen only.
    const banner = root.createElement('p');
    banner.id = 'desk-banner'; banner.className = 'desk-banner'; banner.hidden = true;
    banner.textContent = 'This screen is built for a laptop. It works here, but is easier on a bigger screen.';
    main.prepend(banner);

    const sync = () => {
        const viewId = shownView(root);
        const current = tabFor(viewId);
        buttons.forEach((b) => { const on = b.dataset.tabView === current; b.classList.toggle('is-current', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
        more.classList.toggle('is-current', !current);
        paintChips(viewId);
        setChipsTop();
        banner.hidden = !DESKTOP_ONLY.includes(viewId || '');
    };
    new MutationObserver(sync).observe(main, { subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();
    return true;
}
