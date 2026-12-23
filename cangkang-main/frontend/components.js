// === CANGKANG UI COMPONENTS (STITCH DESIGN SYSTEM) ===
const API_BASE = 'http://localhost:5000';

function escapeHtml(text) {
    return String(text ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem('cangkang_user'));
    } catch {
        return null;
    }
}

function getDashboardUrl(role) {
    if (role === 'super_admin') return 'dashboard-super.html';
    if (role === 'admin') return 'dashboard-admin.html';
    if (role === 'penyewa') return 'dashboard-penyewa.html';
    return 'login.html';
}

function globalLogout() {
    localStorage.removeItem('cangkang_user');
    window.location.href = 'login.html';
}

function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    if (menu) menu.hidden = !menu.hidden;
}

// 1. Navbar Universal (Stitch Navy-Band)
function renderNavbar(activePage = 'beranda') {
    const user = getCurrentUser();
    const linkClass = (page) => page === activePage
        ? 'font-label text-label-lg text-accent'
        : 'font-label text-label-lg text-on-navy-band hover:text-accent transition-colors duration-state-change';

    let authDesktop = '';
    let authMobile = '';

    if (user) {
        const dashUrl = getDashboardUrl(user.role);
        authDesktop = `
            <div class="hidden lg:flex items-center gap-gutter-sm">
                <span class="font-body text-body-md text-on-navy-muted mr-1">Hi, <strong class="text-on-navy-band">${escapeHtml(user.nama)}</strong></span>
                <a href="${dashUrl}" class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-accent transition-colors duration-state-change">
                    <span class="material-symbols-outlined text-title-md" aria-hidden="true">dashboard</span>
                    <span>Dashboard</span>
                </a>
                <button type="button" onclick="globalLogout()" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-on-navy-muted/30 text-on-navy-band font-label text-label-lg hover:border-accent transition-colors duration-state-change">
                    <span>Keluar</span>
                </button>
            </div>
        `;
        authMobile = `
            <a href="${dashUrl}" class="flex-1 text-center py-2.5 rounded-md bg-light-secondary font-label text-label-lg text-light-on-secondary">Dashboard</a>
            <button type="button" onclick="globalLogout()" class="flex-1 text-center py-2.5 rounded-md border border-on-navy-muted/30 font-label text-label-lg text-on-navy-band">Keluar</button>
        `;
    } else {
        authDesktop = `
            <div class="hidden lg:flex items-center gap-gutter-sm">
                <a href="login.html" class="inline-flex items-center justify-center px-5 py-2.5 rounded-md border border-on-navy-muted/30 text-on-navy-band font-label text-label-lg hover:border-on-navy-band transition-colors duration-state-change">
                    <span>Masuk</span>
                </a>
                <a href="register.html" class="inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-accent transition-colors duration-state-change">
                    <span>Daftar</span>
                </a>
            </div>
        `;
        authMobile = `
            <a href="login.html" class="flex-1 text-center py-2.5 rounded-md border border-on-navy-muted/30 font-label text-label-lg text-on-navy-band">Masuk</a>
            <a href="register.html" class="flex-1 text-center py-2.5 rounded-md bg-light-secondary font-label text-label-lg text-light-on-secondary">Daftar</a>
        `;
    }

    return `
        <header class="sticky top-0 z-40 bg-navy-band text-on-navy-band border-b border-on-navy-muted/15">
            <div class="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-20 flex items-center justify-between gap-gutter-md">
                <a href="index.html" class="flex items-center gap-gutter-sm shrink-0">
                    <span class="inline-flex items-center justify-center w-10 h-10 rounded-md bg-accent text-on-navy-band">
                        <span class="material-symbols-outlined text-headline-md" aria-hidden="true">home_pin</span>
                    </span>
                    <span class="flex flex-col">
                        <span class="font-headline text-title-lg tracking-tight text-on-navy-band">CANGKANG</span>
                        <span class="font-body text-label-sm text-on-navy-muted">Kos &amp; Kontrakan</span>
                    </span>
                </a>

                <nav class="hidden lg:flex items-center gap-gutter-xl" aria-label="Navigasi utama">
                    <a href="index.html" class="${linkClass('beranda')}">Beranda</a>
                    <a href="pencarian.html" class="${linkClass('pencarian')}">Cari Hunian</a>
                    <a href="index.html#keunggulan" class="${linkClass('keunggulan')}">Keunggulan</a>
                    <a href="index.html#tentang" class="${linkClass('tentang')}">Tentang Kami</a>
                </nav>

                ${authDesktop}

                <button type="button" onclick="toggleMobileMenu()" aria-label="Buka menu navigasi" class="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-on-navy-muted/30 text-on-navy-band">
                    <span class="material-symbols-outlined" aria-hidden="true">menu</span>
                </button>
            </div>

            <div id="mobile-menu" hidden class="lg:hidden bg-light-primary-container border-t border-on-navy-muted/15 px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
                <a href="index.html" class="py-2 font-label text-label-lg ${activePage === 'beranda' ? 'text-accent' : 'text-on-navy-band'}">Beranda</a>
                <a href="pencarian.html" class="py-2 font-label text-label-lg ${activePage === 'pencarian' ? 'text-accent' : 'text-on-navy-band'}">Cari Hunian</a>
                <a href="index.html#keunggulan" class="py-2 font-label text-label-lg text-on-navy-band">Keunggulan</a>
                <a href="index.html#tentang" class="py-2 font-label text-label-lg text-on-navy-band">Tentang Kami</a>
                <div class="pt-gutter-sm border-t border-on-navy-muted/15 flex items-center gap-gutter-sm">
                    ${authMobile}
                </div>
            </div>
        </header>
    `;
}

// 2. Footer Universal (Stitch Navy-Band)
function renderFooter() {
    return `
        <footer class="bg-light-primary text-light-on-primary border-t border-on-navy-muted/15 mt-auto">
            <div class="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-12 grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
                <div class="md:col-span-5 flex flex-col gap-gutter-sm">
                    <a href="index.html" class="flex items-center gap-gutter-sm">
                        <span class="inline-flex items-center justify-center w-9 h-9 rounded-md bg-accent text-on-navy-band">
                            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">home_pin</span>
                        </span>
                        <span class="font-headline text-title-lg text-on-navy-band">CANGKANG</span>
                    </a>
                    <p class="font-body text-body-md text-on-navy-muted max-w-sm mt-1">
                        Sistem informasi pencarian kos-kosan dan kontrakan berbasis web dengan fitur geo-location, peta interaktif, dan manajemen multi-role.
                    </p>
                </div>

                <div class="md:col-span-3 flex flex-col gap-gutter-sm">
                    <h3 class="font-title text-title-md text-on-navy-band">Navigasi</h3>
                    <ul class="flex flex-col gap-2 font-body text-body-md text-on-navy-muted">
                        <li><a href="index.html" class="hover:text-accent transition-colors">Beranda</a></li>
                        <li><a href="pencarian.html" class="hover:text-accent transition-colors">Cari Hunian</a></li>
                        <li><a href="index.html#keunggulan" class="hover:text-accent transition-colors">Keunggulan</a></li>
                        <li><a href="index.html#tentang" class="hover:text-accent transition-colors">Tentang Kami</a></li>
                    </ul>
                </div>

                <div class="md:col-span-4 flex flex-col gap-gutter-sm">
                    <h3 class="font-title text-title-md text-on-navy-band">Akun &amp; Layanan</h3>
                    <ul class="flex flex-col gap-2 font-body text-body-md text-on-navy-muted">
                        <li><a href="login.html" class="hover:text-accent transition-colors">Masuk Akun</a></li>
                        <li><a href="register.html" class="hover:text-accent transition-colors">Daftar Penyewa / Pemilik</a></li>
                        <li><a href="pencarian.html?kategori=kos-kosan" class="hover:text-accent transition-colors">Kos-Kosan Terdekat</a></li>
                        <li><a href="pencarian.html?kategori=kontrakan" class="hover:text-accent transition-colors">Kontrakan Keluarga</a></li>
                    </ul>
                </div>
            </div>
            <div class="border-t border-on-navy-muted/15">
                <div class="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-5 flex flex-col sm:flex-row items-center justify-between gap-2 font-body text-label-md text-on-navy-muted">
                    <span>© 2026 Cangkang System. Seluruh hak cipta dilindungi.</span>
                    <span>Platform Pencarian Kos &amp; Kontrakan Indonesia</span>
                </div>
            </div>
        </footer>
    `;
}

// 3. Sidebar Dashboard Multi-Role (Stitch Navy-Band)
function renderDashboardSidebar(role, activeSection = 'ringkasan') {
    const user = getCurrentUser() || { nama: 'Pengguna', email: '' };
    const initials = String(user.nama || 'U')
        .split(' ')
        .map(w => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const roleLabel = role === 'super_admin' ? 'Super Admin' : (role === 'admin' ? 'Pemilik Gedung' : 'Penyewa');

    let navItems = '';
    if (role === 'admin') {
        navItems = `
            <a href="#statistik" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md ${activeSection === 'ringkasan' ? 'bg-light-secondary text-light-on-secondary' : 'text-on-navy-muted hover:bg-light-primary-container hover:text-on-navy-band'} font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">dashboard</span>
                <span>Ringkasan</span>
            </a>
            <a href="#kelola-properti" onclick="if(typeof gantiTab==='function') gantiTab('properti')" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-on-navy-muted hover:bg-light-primary-container hover:text-on-navy-band font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">apartment</span>
                <span>Properti Saya</span>
            </a>
            <a href="#permintaan-booking" onclick="if(typeof gantiTab==='function') gantiTab('booking')" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-on-navy-muted hover:bg-light-primary-container hover:text-on-navy-band font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">inbox</span>
                <span>Permintaan Sewa</span>
            </a>
        `;
    } else if (role === 'penyewa') {
        navItems = `
            <a href="#ringkasan" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">receipt_long</span>
                <span>Riwayat Sewa</span>
            </a>
            <a href="pencarian.html" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-on-navy-muted hover:bg-light-primary-container hover:text-on-navy-band font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">search</span>
                <span>Cari Hunian Baru</span>
            </a>
        `;
    } else {
        navItems = `
            <a href="#statistik-sistem" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">analytics</span>
                <span>Statistik Sistem</span>
            </a>
            <a href="#manajemen-pengguna" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-on-navy-muted hover:bg-light-primary-container hover:text-on-navy-band font-label text-label-lg shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">group</span>
                <span>Manajemen Pengguna</span>
            </a>
        `;
    }

    return `
        <aside class="w-full lg:w-64 bg-navy-band text-on-navy-band lg:min-h-screen shrink-0 flex flex-col justify-between p-gutter-md lg:p-gutter-lg">
            <div class="flex flex-col gap-gutter-lg">
                <div class="flex items-center justify-between lg:justify-start gap-gutter-sm">
                    <a href="index.html" class="flex items-center gap-gutter-sm">
                        <span class="inline-flex items-center justify-center w-9 h-9 rounded-md bg-accent text-on-navy-band">
                            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">home_pin</span>
                        </span>
                        <span class="font-headline text-title-lg text-on-navy-band">CANGKANG</span>
                    </a>
                    <div class="flex items-center gap-2 lg:hidden">
                        <span class="px-2.5 py-0.5 rounded-full bg-light-primary-container text-on-navy-muted font-label text-label-sm">${escapeHtml(roleLabel)}</span>
                        <button type="button" onclick="globalLogout()" class="px-2.5 py-1 rounded-md border border-on-navy-muted/30 text-on-navy-band font-label text-label-sm">Keluar</button>
                    </div>
                </div>

                <nav class="flex lg:flex-col gap-2 overflow-x-auto" aria-label="Navigasi dashboard">
                    ${navItems}
                    <a href="index.html" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-on-navy-muted hover:bg-light-primary-container hover:text-on-navy-band font-label text-label-lg shrink-0">
                        <span class="material-symbols-outlined text-title-md" aria-hidden="true">public</span>
                        <span>Beranda Publik</span>
                    </a>
                </nav>
            </div>

            <div class="hidden lg:flex flex-col gap-gutter-sm pt-gutter-md border-t border-on-navy-muted/15">
                <div class="flex items-center gap-2.5">
                    <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-md shrink-0">${escapeHtml(initials)}</span>
                    <div class="min-w-0">
                        <p class="font-title text-label-lg text-on-navy-band truncate">${escapeHtml(user.nama)}</p>
                        <p class="font-body text-label-sm text-on-navy-muted truncate">${escapeHtml(roleLabel)}</p>
                    </div>
                </div>
                <button type="button" onclick="globalLogout()" class="mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-on-navy-muted/30 text-on-navy-band font-label text-label-md hover:border-accent transition-colors">
                    <span class="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
                    <span>Keluar</span>
                </button>
            </div>
        </aside>
    `;
}

// 4. Kartu Properti (Stitch Card Action)
function renderGedungCard(gedung, isRadiusMode = false) {
    const fotoUrl = gedung.foto_utama
        ? `${API_BASE}/uploads/${encodeURIComponent(gedung.foto_utama)}`
        : 'assets/stitch/placeholder-property.png';
    const isPenuh = Number(gedung.sisa_kamar) === 0;
    const isKontrakan = gedung.kategori === 'kontrakan';
    const kategoriLabel = isKontrakan ? 'Kontrakan' : 'Kos-Kosan';
    const kategoriClass = isKontrakan
        ? 'bg-light-tertiary text-light-on-tertiary'
        : 'bg-light-primary text-light-on-primary';
    const unitLabel = isKontrakan ? 'Unit' : 'Kamar';
    const statusClass = isPenuh
        ? 'bg-light-error-container text-light-on-error-container'
        : 'bg-success-container text-on-success-container';
    const statusText = isPenuh ? 'Kamar Penuh' : `Sisa ${gedung.sisa_kamar} ${unitLabel}`;

    let lokasiText = escapeHtml(gedung.alamat || '-');
    if (isRadiusMode && gedung.jarak_km !== undefined) {
        const jarakFormat = gedung.jarak_km < 1
            ? `${(gedung.jarak_km * 1000).toFixed(0)} m`
            : `${gedung.jarak_km.toFixed(1)} km`;
        lokasiText = `${jarakFormat} • ${lokasiText}`;
    }

    return `
        <article class="bg-light-surface-container-lowest rounded-lg overflow-hidden shadow-[0_8px_28px_rgba(22,34,56,0.08)] border border-light-outline-variant/60 flex flex-col justify-between transition-transform duration-state-change hover:-translate-y-0.5 cursor-pointer" onclick="window.location.href='detail.html?id=${gedung.id}'">
            <div class="p-gutter-md pb-0">
                <div class="relative rounded-md overflow-hidden bg-light-surface-container aspect-[16/10]">
                    <img src="${fotoUrl}" alt="${escapeHtml(gedung.nama_gedung)}" class="w-full h-full object-cover" onerror="this.src='assets/stitch/placeholder-property.png'">
                    <span class="absolute top-3 left-3 px-3 py-1 rounded-full ${kategoriClass} font-label text-label-md">${kategoriLabel}</span>
                    <span class="absolute top-3 right-3 px-3 py-1 rounded-full ${statusClass} font-label text-label-md tabular-nums">${statusText}</span>
                </div>
            </div>
            <div class="p-gutter-lg flex flex-col flex-1 justify-between gap-gutter-md">
                <header>
                    <h3 class="font-title text-title-lg text-light-on-surface line-clamp-1">${escapeHtml(gedung.nama_gedung)}</h3>
                    <p class="font-body text-body-md text-light-on-surface-variant flex items-start gap-1 mt-1.5 line-clamp-2">
                        <span class="material-symbols-outlined text-title-md text-light-secondary shrink-0 mt-0.5" aria-hidden="true">location_on</span>
                        <span>${lokasiText}</span>
                    </p>
                </header>
                <footer class="pt-gutter-md border-t border-light-outline-variant/60 flex items-center justify-between gap-gutter-sm">
                    <div>
                        <span class="font-headline text-title-lg text-light-secondary tabular-nums">Rp ${Number(gedung.harga).toLocaleString('id-ID')}</span>
                        <span class="font-body text-label-md text-light-on-surface-variant">/ ${escapeHtml(gedung.tipe_sewa)}</span>
                    </div>
                    <a href="detail.html?id=${gedung.id}" onclick="event.stopPropagation()" class="inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors duration-state-change">
                        <span>Lihat Detail</span>
                    </a>
                </footer>
            </div>
        </article>
    `;
}
