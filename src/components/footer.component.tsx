import Image from 'next/image';
import Link from 'next/link';
import ImageLogo from '@/images/guudevr-logo.png';

const project = [
    { name: 'DaF2L', href: 'https://sprachen.h-da.de/ueber-uns/aktivitaeten/projekt-daf2l/freiraum-2023' },
    { name: 'h_da', href: 'https://er.mediencampus.h-da.de' },
];

const legal = [
    { name: 'Impressum', href: '/impressum' },
    { name: 'Datenschutz', href: '/datenschutz' },
    { name: 'App Privacy', href: '/app-privacy-policy' },
];

const linkClass = 'text-sm text-slate-300 transition-colors hover:text-sun-300';

export default function Footer() {
    return (
        <footer className="mt-12 border-t border-white/10 bg-night-950">
            <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
                <div>
                    <Image className="h-10 w-auto" src={ImageLogo} alt="GuudeVR" sizes="170px" />
                    <p className="mt-3 max-w-xs text-sm text-slate-400">Deutsch als Fremdsprache lehren und lernen in Virtual Reality.</p>
                </div>
                <nav aria-label="Fußzeile" className="flex flex-col gap-3 md:items-end">
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                        {project.map((item) => (
                            <li key={item.name}>
                                <a href={item.href} target="_blank" rel="noreferrer" className={linkClass}>
                                    {item.name}
                                </a>
                            </li>
                        ))}
                        {legal.map((item) => (
                            <li key={item.name}>
                                <Link href={item.href} className={linkClass}>
                                    {item.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-slate-400">© 2026 Andreas Fuchs</p>
                </nav>
            </div>
        </footer>
    );
}
