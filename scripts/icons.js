/* Small, local interface icons. The world itself is drawn with 3D geometry. */
const iconPaths = {
    play: '<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
    book: '<path d="M3 5h6l3 2 3-2h6v14h-6l-3 2-3-2H3zM12 7v14"/>',
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
    settings: '<path d="m10 3 4 0 1 3 3-.4 2 3-1.9 2.4L20 14l-2 3-3-.3-1 3.3h-4l-1-3.3-3 .3-2-3 1.9-3L4 8.6l2-3 3 .4z"/><circle cx="12" cy="11.5" r="2.8"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    next: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
    sword: '<path d="m4 20 5-5m-3-3 6 6m-3-6L18 3h3v3l-9 9"/>',
    layers: '<path d="m3 8 9-5 9 5-9 5zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    mountain: '<path d="m2 19 7-13 4 7 3-5 6 11zM6 12l3 1 2-2"/>',
    branch: '<rect x="3" y="8" width="5" height="5"/><rect x="16" y="2" width="5" height="5"/><rect x="16" y="16" width="5" height="5"/><path d="M8 10h4V5h4m-4 5v8h4"/>',
    gem: '<path d="m4 4 16 0 3 6-11 12L1 10zm-3 6h22M8 4l-2 6 6 12 6-12-2-6"/>',
    flag: '<path d="M5 22V3m0 1c4-3 8 3 14 0v11c-6 3-10-3-14 0"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5M12 12v10"/>',
    heart: '<path d="M2 5h7v3h6V5h7v8l-10 9L2 13z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5v14m10-14v14" stroke-width="4"/>',
    sun: '<rect x="8" y="8" width="8" height="8"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>',
    key: '<path d="M4 7h16v11H4zM7 10h1m3 0h1m3 0h1m-8 4h8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>', check: '<path d="m4 12 5 5L20 6"/>',
    notes: '<path d="M5 3h14v18H5zM8 7h8M8 11h8m-8 4h5"/>',
    home: '<path d="m2 11 10-8 10 8M5 9v12h14V9m-10 12v-7h6v7"/>',
    people: '<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3m0-17a3 3 0 0 1 0 6m2 3a6 6 0 0 1 4 6"/>',
    reset: '<path d="M3 5v6h6M3 11a9 9 0 1 1 1 7"/>'
};
function ico(name, size = 20) {
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="square" stroke-linejoin="miter">' + (iconPaths[name] || '') + '</svg>';
}
