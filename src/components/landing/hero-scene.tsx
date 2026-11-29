import Image from 'next/image';
import Landscape from '@/images/background.jpeg';
import GreetingBubbles from './greeting-bubbles';

// Key visual with greetings floating in front of it.
export default function HeroScene() {
    return (
        <div className="absolute inset-0 overflow-hidden">
            <div className="hero-drift pointer-events-none absolute inset-0" aria-hidden="true">
                <Image src={Landscape} alt="" fill priority sizes="110vw" className="object-cover object-[60%_50%]" />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-night-950/90 via-night-950/40 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-night-950 to-transparent" />
            <GreetingBubbles />
        </div>
    );
}
