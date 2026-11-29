export default function Footer() {
    return (
        <footer className="bg-gray-800 fixed bottom-0 w-screen">
            <div className="container flex flex-col items-center justify-between px-6 py-4 mx-auto lg:flex-row">
                {/* <a href="#">
                    <Image className="w-auto h-7" width={200} height={200} src="https://merakiui.com/images/full-logo.svg" alt="" />
                </a> */}

                <div className="flex flex-wrap items-center justify-center gap-4 mt-0 lg:gap-6 lg:mt-0">
                    <a href="https://sprachen.h-da.de/ueber-uns/aktivitaeten/projekt-daf2l/freiraum-2023" target="_blank" className="text-sm text-gray-400 transition-colors duration-300 dark:text-gray-200 hover:text-blue-500 dark:hover:text-blue-400">
                        DaF2L
                    </a>
                    <a href="https://er.mediencampus.h-da.de" target="_blank" className="text-sm text-gray-400 transition-colors duration-300 dark:text-gray-200 hover:text-blue-500 dark:hover:text-blue-400">
                        h_da
                    </a>
                    <a href="/impressum" className="text-sm text-gray-400 transition-colors duration-300 dark:text-gray-200 hover:text-blue-500 dark:hover:text-blue-400">
                        Impressum
                    </a>
                    <a href="/datenschutz" className="text-sm text-gray-400 transition-colors duration-300 dark:text-gray-200 hover:text-blue-500 dark:hover:text-blue-400">
                        Datenschutz
                    </a>
                    <a href="/app-privacy-policy" className="text-sm text-gray-400 transition-colors duration-300 dark:text-gray-200 hover:text-blue-500 dark:hover:text-blue-400">
                        App Privacy
                    </a>
                </div>
                <p className="mt-3 text-xs text-gray-600 lg:mt-0 dark:text-gray-400">© Copyright 2026 Andreas Fuchs</p>
            </div>
        </footer>
    );
}
