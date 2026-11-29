import Link from 'next/link';

const external = [
    { name: 'DaF2L', href: 'https://sprachen.h-da.de/ueber-uns/aktivitaeten/projekt-daf2l/freiraum-2023' },
    { name: 'h_da', href: 'https://er.mediencampus.h-da.de' },
];

const legal = [
    { name: 'Impressum', href: '/impressum' },
    { name: 'Datenschutz', href: '/datenschutz' },
    { name: 'App Privacy', href: '/app-privacy-policy' },
];

const linkClass = 'text-sm text-gray-300 transition-colors hover:text-white';

export default function Footer() {
    return (
        <footer className="mt-12 bg-gray-800">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 sm:px-6 lg:flex-row">
                <nav aria-label="Fußzeile" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                    {external.map((item) => (
                        <a key={item.name} href={item.href} target="_blank" rel="noreferrer" className={linkClass}>
                            {item.name}
                        </a>
                    ))}
                    {legal.map((item) => (
                        <Link key={item.name} href={item.href} className={linkClass}>
                            {item.name}
                        </Link>
                    ))}
                </nav>
                <p className="text-xs text-gray-400">© 2026 Andreas Fuchs</p>
            </div>
        </footer>
    );
}
