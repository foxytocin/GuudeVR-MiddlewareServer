import Link from 'next/link';

export default function LinkButton({ href, name }: any) {
    return (
        <Link href={href} className="mr-1 rounded-lg bg-blue-500 px-2.5 py-2 text-center text-sm font-medium text-white shadow-sm transition-all hover:bg-yellow-500 hover:text-black">
            {name}
        </Link>
    );
}
