import Link from 'next/link';

type Props = {
    title: string;
    description?: React.ReactNode;
    back?: { href: string; label: string };
    actions?: React.ReactNode;
};

export default function PageHeader({ title, description, back, actions }: Props) {
    return (
        <header className="mb-6">
            {back && (
                <Link href={back.href} className="mb-2 inline-block text-sm text-blue-700">
                    ← {back.label}
                </Link>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h1 className="page-title">{title}</h1>
                    {description && <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>}
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
        </header>
    );
}
