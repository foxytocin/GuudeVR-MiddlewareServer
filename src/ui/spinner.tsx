export default function Spinner() {
    return (
        <div className="w-full flex justify-center mt-8">
            <div className="w-8 h-8 inline-block rounded-full border-4 border-r-black border-solid animate-spin" role="status"></div>
        </div>
    );
}
